<?php

namespace Database\Seeders;

use App\Enums\AppointmentStatus;
use App\Models\Appointment;
use App\Models\Doctor;
use App\Models\Patient;
use App\Models\Service;
use App\Models\Site;
use App\Models\User;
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

            $services = collect([['Consulta', 30], ['Control', 15], ['Terapia', 60], ['Limpieza', 45], ['Valoración', 30]])
                ->map(fn (array $s) => Service::create(['name' => $s[0], 'duration_minutes' => $s[1]]));

            $doctors = collect([['Dra. Pérez', 'perez', 'Medicina general'], ['Dr. Gómez', 'gomez', 'Fisioterapia'], ['Dra. Rojas', 'rojas', 'Odontología']])
                ->map(function (array $d) use ($site, $services) {
                    $user = User::factory()->doctor()->create(['name' => $d[0], 'email' => "{$d[1]}@ejemplo.test"]);
                    $doctor = Doctor::create(['user_id' => $user->id, 'specialty' => $d[2]]);
                    $doctor->services()->attach($services->pluck('id'));

                    foreach (range(1, 5) as $weekday) {
                        $doctor->workSchedules()->create(['site_id' => $site->id, 'weekday' => $weekday, 'start_time' => '08:00', 'end_time' => '12:00']);
                    }

                    return $doctor;
                });

            $patients = collect([['Ana', 'Ruiz'], ['Luis', 'Díaz'], ['Marta', 'Gil'], ['Juan', 'Mora'], ['Sara', 'Peña']])
                ->map(fn (array $p) => Patient::factory()->create(['first_name' => $p[0], 'last_name' => $p[1]]));

            // Hora local de la sede, guardada en UTC.
            $day = now('America/Bogota')->startOfDay();
            $statuses = [AppointmentStatus::Attended, AppointmentStatus::Confirmed, AppointmentStatus::Confirmed, AppointmentStatus::NoShow, AppointmentStatus::Scheduled];

            foreach ($patients as $i => $patient) {
                $start = $day->copy()->setTime(8 + intdiv($i, 3), 0)->utc();
                $service = $services[$i];

                Appointment::factory()->create([
                    'patient_id' => $patient->id,
                    'doctor_id' => $doctors[$i % 3]->id,
                    'service_id' => $service->id,
                    'site_id' => $site->id,
                    'created_by' => $reception->id,
                    'starts_at' => $start,
                    'ends_at' => $start->copy()->addMinutes($service->duration_minutes),
                    'status' => $statuses[$i],
                ]);
            }
        });
    }
}
