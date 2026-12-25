<?php

namespace App\Http\Controllers\Api;

use App\Enums\AppointmentStatus;
use App\Enums\ReminderChannel;
use App\Enums\ReminderStatus;
use App\Http\Controllers\Controller;
use App\Models\Appointment;
use App\Models\Reminder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;

/** n8n pide los recordatorios pendientes, los envía y reporta el resultado. */
class ReminderController extends Controller
{
    private const HOURS_BEFORE = 24;

    public function index(): JsonResponse
    {
        $appointments = Appointment::with(['patient', 'doctor.user', 'site'])
            ->whereIn('status', [AppointmentStatus::Scheduled, AppointmentStatus::Confirmed])
            ->where('starts_at', '>', now())
            ->where('starts_at', '<=', now()->addHours(self::HOURS_BEFORE))
            ->whereHas('patient', fn ($q) => $q->whereNull('deleted_at')->whereNotNull('email'))
            ->orderBy('starts_at')->get();

        $pending = [];

        foreach ($appointments as $appointment) {
            // La hora programada identifica el aviso: si la cita se reprograma, sale uno nuevo.
            // shortcut: sin índice único; con más de un consumidor simultáneo habría que agregarlo.
            $reminder = $appointment->reminders()->firstOrCreate([
                'channel' => ReminderChannel::Email,
                'scheduled_for' => $appointment->starts_at->subHours(self::HOURS_BEFORE),
            ], ['status' => ReminderStatus::Pending]);

            if ($reminder->getAttribute('status') !== ReminderStatus::Pending) {
                continue;
            }

            $when = $appointment->starts_at->setTimezone(config('app.clinic_timezone'))->settings(['locale' => 'es']);

            $pending[] = [
                'id' => $reminder->getKey(),
                'to' => $appointment->patient->email,
                'subject' => 'Recordatorio de tu cita',
                'message' => sprintf(
                    'Hola %s, te recordamos tu cita el %s a las %s con %s en %s.',
                    $appointment->patient->first_name,
                    $when->isoFormat('dddd D [de] MMMM'),
                    $when->format('H:i'),
                    $appointment->doctor->user->name,
                    $appointment->site->name,
                ),
            ];
        }

        return response()->json($pending);
    }

    public function update(Request $request, Reminder $reminder): Response
    {
        $input = $request->validate([
            'status' => ['required', Rule::in([ReminderStatus::Sent->value, ReminderStatus::Failed->value])],
            'error' => ['nullable', 'string', 'max:2000'],
        ]);

        // Un aviso ya enviado no vuelve atrás aunque el reporte llegue repetido.
        if ($reminder->getAttribute('status') !== ReminderStatus::Sent) {
            $sent = $input['status'] === ReminderStatus::Sent->value;

            $reminder->update([
                'status' => $input['status'],
                'sent_at' => $sent ? now() : null,
                'error' => $sent ? null : ($input['error'] ?? null),
            ]);
        }

        return response()->noContent();
    }
}
