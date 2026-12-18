<?php

namespace Database\Seeders;

use App\Enums\AppointmentStatus;
use App\Models\Appointment;
use App\Models\Doctor;
use App\Models\Patient;
use App\Models\Service;
use App\Models\Site;
use App\Models\TimeBlock;
use App\Models\User;
use App\Support\DayAvailability;
use Carbon\CarbonImmutable;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class DatabaseSeeder extends Seeder
{
    /**
     * Datos 100 % ficticios. Todas las cuentas usan la contraseña de UserFactory ("password").
     */
    public function run(): void
    {
        // Las cuentas tienen una contraseña conocida: nunca en producción.
        if (app()->isProduction()) {
            throw new RuntimeException('Los datos de prueba no se cargan en producción.');
        }

        DB::transaction(function () {
            $site = Site::create(['name' => 'Sede Centro', 'address' => 'Calle 1 # 2-3']);

            User::factory()->admin()->create(['name' => 'Admin Demo', 'email' => 'admin@ejemplo.test', 'password' => '123456']);
            $reception = User::factory()->reception()->create(['name' => 'Recepción Demo', 'email' => 'recepcion@ejemplo.test', 'site_id' => $site->id]);

            $north = Site::create(['name' => 'Sede Norte', 'address' => 'Carrera 45 # 120-10']);

            $services = collect([['Consulta', 30, 70000], ['Control', 15, 40000], ['Terapia', 60, 90000], ['Limpieza', 45, 110000], ['Valoración', 30, 60000]])
                ->map(fn (array $s) => Service::create(['name' => $s[0], 'duration_minutes' => $s[1], 'price' => $s[2]]));

            // Mañanas los siete días, para que la demo nunca se vea vacía; tardes entre semana.
            $doctors = collect([
                ['Dra. Pérez', 'perez', 'Medicina general', [0, 1, 4]],
                ['Dr. Gómez', 'gomez', 'Fisioterapia', [2, 1, 4]],
                ['Dra. Rojas', 'rojas', 'Odontología', [3, 1, 4]],
            ])->map(function (array $d) use ($site, $north, $services) {
                $user = User::factory()->doctor()->create(['name' => $d[0], 'email' => "{$d[1]}@ejemplo.test"]);
                $doctor = Doctor::create(['user_id' => $user->id, 'specialty' => $d[2]]);
                $offered = $services->only($d[3]);
                $doctor->services()->attach($offered->pluck('id'));

                foreach (range(0, 6) as $weekday) {
                    $doctor->workSchedules()->create(['site_id' => $site->id, 'weekday' => $weekday, 'start_time' => '08:00', 'end_time' => '12:00']);
                }

                // La Dra. Rojas pasa las tardes de martes y jueves en la otra sede.
                foreach (range(1, 5) as $weekday) {
                    $place = $d[1] === 'rojas' && in_array($weekday, [2, 4], true) ? $north : $site;
                    $doctor->workSchedules()->create(['site_id' => $place->id, 'weekday' => $weekday, 'start_time' => '14:00', 'end_time' => '18:00']);
                }

                return ['model' => $doctor, 'services' => $offered->values()];
            });

            $firstNames = ['Ana', 'Luis', 'Marta', 'Juan', 'Sara', 'Pedro', 'Nora', 'Iván', 'Elsa', 'Hugo'];
            $lastNames = ['Ruiz', 'Díaz', 'Gil', 'Mora', 'Peña', 'Sol', 'Cruz', 'Lora', 'Ríos', 'Vera'];

            $patients = collect(range(0, 29))->map(fn (int $i) => Patient::factory()->create([
                'first_name' => $firstNames[$i % 10],
                'last_name' => $lastNames[($i * 3 + intdiv($i, 10)) % 10],
                'birth_date' => now()->subYears(19 + ($i * 7) % 50)->subDays($i * 11)->toDateString(),
            ]));

            $today = CarbonImmutable::now(config('app.clinic_timezone'))->startOfDay();

            // Un día libre futuro, para mostrar los bloqueos.
            $holiday = $today->addDays(6);
            TimeBlock::create([
                'doctor_id' => $doctors[1]['model']->id,
                'starts_at' => $holiday->utc(),
                'ends_at' => $holiday->addDay()->utc(),
                'reason' => 'Congreso de fisioterapia',
            ]);

            $count = 0;

            foreach (range(-14, 10) as $offset) {
                $day = $today->addDays($offset);

                foreach ($doctors as $n => ['model' => $doctor, 'services' => $offered]) {
                    if ($n === 1 && $day->equalTo($holiday)) {
                        continue;
                    }

                    foreach ($doctor->workSchedules()->where('weekday', $day->dayOfWeek)->orderBy('start_time')->get() as $window) {
                        $cursor = DayAvailability::minutes($window->start_time);
                        $close = DayAvailability::minutes($window->end_time);

                        while (true) {
                            $count++;
                            $service = $offered[$count % $offered->count()];
                            $end = $cursor + $service->duration_minutes;

                            if ($end > $close) {
                                break;
                            }

                            // Uno de cada tres turnos queda libre.
                            if ($count % 3 !== 0) {
                                $start = $day->addMinutes($cursor)->utc();
                                $status = match (true) {
                                    $count % 17 === 0 => AppointmentStatus::Cancelled,
                                    $start->isFuture() => $count % 2 === 0 ? AppointmentStatus::Confirmed : AppointmentStatus::Scheduled,
                                    $count % 11 === 0 => AppointmentStatus::NoShow,
                                    default => AppointmentStatus::Attended,
                                };

                                // Cerca de la hora actual hay pacientes en sala.
                                if ($status !== AppointmentStatus::Cancelled && $start->between(now()->subMinutes(30), now()->addMinutes(90))) {
                                    $status = AppointmentStatus::Arrived;
                                }

                                $appointment = Appointment::forceCreate([
                                    'patient_id' => $patients[$count % $patients->count()]->id,
                                    'doctor_id' => $doctor->id,
                                    'service_id' => $service->id,
                                    'site_id' => $window->site_id,
                                    'created_by' => $reception->id,
                                    'starts_at' => $start,
                                    'ends_at' => $day->addMinutes($end)->utc(),
                                    'status' => $status,
                                    'cancel_reason' => $status === AppointmentStatus::Cancelled ? 'El paciente avisó que no puede asistir.' : null,
                                ]);

                                if ($status === AppointmentStatus::Attended) {
                                    $note = $appointment->clinicalNotes()->make(['body' => [
                                        'Nota de demostración: evolución favorable, control en un mes.',
                                        'Nota de demostración: refiere molestias leves. Se dan indicaciones y ejercicios en casa.',
                                        'Nota de demostración: examen sin hallazgos relevantes. Continúa igual.',
                                        'Nota de demostración: mejora frente a la visita anterior. Se programa seguimiento.',
                                    ][$count % 4]]);
                                    $note->doctor()->associate($doctor);
                                    $note->save();
                                }
                            }

                            $cursor = $end;
                        }
                    }
                }
            }
        });
    }
}
