<?php

namespace App\Http\Requests;

use App\Enums\Role;
use App\Models\Doctor;
use App\Models\Service;
use App\Models\Site;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/** El permiso lo controla el middleware role: de la ruta. */
class AppointmentRequest extends FormRequest
{
    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        $today = CarbonImmutable::now(config('app.clinic_timezone'))->toDateString();

        return [
            // Al reprogramar el paciente no cambia.
            'patient_id' => $this->isMethod('post') ? ['required', Rule::exists('patients', 'id')->whereNull('deleted_at')] : ['prohibited'],
            'doctor_id' => ['required', Rule::exists('doctors', 'id')],
            'service_id' => ['required', Rule::exists('services', 'id')->where('active', true)],
            'site_id' => ['required', Rule::exists('sites', 'id')->where('active', true)],
            'date' => ['required', 'date_format:Y-m-d', "after_or_equal:$today"],
            'time' => ['required', 'date_format:H:i'],
            'duration_minutes' => ['nullable', 'integer', 'between:5,480'],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'patient_id.*' => 'Elige el paciente.',
            'doctor_id.*' => 'Elige el médico.',
            'service_id.*' => 'Elige un servicio activo.',
            'site_id.*' => 'Elige una sede activa.',
            'date.after_or_equal' => 'No se puede agendar en una fecha pasada.',
            'date.*' => 'Elige la fecha.',
            'time.*' => 'Elige la hora.',
            'duration_minutes.*' => 'La duración va de 5 a 480 minutos.',
        ];
    }

    public function doctor(): Doctor
    {
        return Doctor::with('user')->findOrFail($this->integer('doctor_id'));
    }

    public function site(): Site
    {
        return Site::findOrFail($this->integer('site_id'));
    }

    /** Lo que impide usar este médico con este servicio, o null. */
    public function doctorProblem(Doctor $doctor): ?string
    {
        if (! $doctor->user->active || $doctor->user->role !== Role::Doctor) {
            return 'Ese médico no está activo.';
        }

        return $doctor->services()->whereKey($this->integer('service_id'))->exists() ? null : 'El médico no atiende ese servicio.';
    }

    /** Lo pedido, si no lo propio del médico, y si no la del servicio. */
    public function duration(Doctor $doctor): int
    {
        if ($this->filled('duration_minutes')) {
            return $this->integer('duration_minutes');
        }

        $service = $doctor->services()->find($this->integer('service_id'));

        return $service?->pivot->getAttribute('duration_minutes')
            ?? Service::findOrFail($this->integer('service_id'))->duration_minutes;
    }
}
