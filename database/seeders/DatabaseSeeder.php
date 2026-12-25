<?php

namespace Database\Seeders;

use App\Enums\AppointmentStatus;
use App\Enums\Role;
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
     * Datos 100 % ficticios. Sin factories: en el servidor no se instala Faker.
     */
    public function run(): void
    {
        // Las cuentas tienen una contraseña conocida: en producción solo si es la demo pública.
        if (app()->isProduction() && ! config('app.demo')) {
            throw new RuntimeException('Los datos de prueba no se cargan en producción.');
        }

        DB::transaction(function () {
            $account = fn (Role $role, array $data) => User::forceCreate($data + [
                'role' => $role, 'password' => 'password', 'email_verified_at' => now(), 'active' => true,
            ]);

            $site = Site::create(['name' => 'Sede Centro', 'address' => 'Calle 1 # 2-3']);

            $account(Role::Admin, ['name' => 'Admin Demo', 'email' => 'admin@ejemplo.test', 'password' => '123456']);
            $reception = $account(Role::Reception, ['name' => 'Recepción Demo', 'email' => 'recepcion@ejemplo.test', 'site_id' => $site->id]);

            $north = Site::create(['name' => 'Sede Norte', 'address' => 'Carrera 45 # 120-10']);

            $services = collect([['Consulta', 30, 70000], ['Control', 15, 40000], ['Terapia', 60, 90000], ['Limpieza', 45, 110000], ['Valoración', 30, 60000]])
                ->map(fn (array $s) => Service::create(['name' => $s[0], 'duration_minutes' => $s[1], 'price' => $s[2]]));

            // Mañanas los siete días, para que la demo nunca se vea vacía; tardes entre semana.
            $doctors = collect([
                ['Dra. Pérez', 'perez', 'Medicina general', [0, 1, 4]],
                ['Dr. Gómez', 'gomez', 'Fisioterapia', [2, 1, 4]],
                ['Dra. Rojas', 'rojas', 'Odontología', [3, 1, 4]],
            ])->map(function (array $d) use ($site, $north, $services, $account) {
                $user = $account(Role::Doctor, ['name' => $d[0], 'email' => "{$d[1]}@ejemplo.test"]);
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

            $patients = collect(range(0, 29))->map(fn (int $i) => Patient::create([
                'document_type' => 'CC',
                'document_number' => sprintf('000%06d', $i + 1),
                'phone' => sprintf('300%07d', $i + 1),
                'email' => "paciente{$i}@ejemplo.test",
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
            $visits = [];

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
                                    $patient = $count % $patients->count();
                                    $visit = $visits[$doctor->id][$patient] ?? 0;
                                    $visits[$doctor->id][$patient] = $visit + 1;

                                    $note = $appointment->clinicalNotes()->make(['body' => DemoStories::note($doctor->specialty, $patient, $visit)]);
                                    $note->doctor()->associate($doctor);
                                    // Fechada el día de la consulta, no el de la siembra.
                                    $note->forceFill(['created_at' => $appointment->ends_at, 'updated_at' => $appointment->ends_at]);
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
