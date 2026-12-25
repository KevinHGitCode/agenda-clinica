<?php

use App\Enums\AppointmentStatus;
use App\Models\Appointment;
use App\Models\Doctor;
use App\Models\Patient;
use App\Models\Service;
use App\Models\Site;
use App\Models\TimeBlock;
use App\Models\User;

beforeEach(function () {
    $this->travelTo('2027-01-20 15:00:00');
    $this->doctor = Doctor::factory()->create();
    $this->site = Site::factory()->create();
    $service = Service::factory()->create(['duration_minutes' => 60]);
    $service->forceFill(['price' => 50000])->save();
    // Lunes 4 de enero: 08:00-12:00 y 14:00-18:00.
    foreach ([['08:00', '12:00'], ['14:00', '18:00']] as [$start, $end]) {
        $this->doctor->workSchedules()->create(['site_id' => $this->site->id, 'weekday' => 1, 'start_time' => $start, 'end_time' => $end]);
    }
    $patient = Patient::factory()->create(['first_name' => '=HYPERLINK', 'last_name' => 'Prueba']);

    foreach ([['13:00', AppointmentStatus::Attended], ['14:00', AppointmentStatus::Attended], ['15:00', AppointmentStatus::NoShow], ['19:00', AppointmentStatus::Cancelled]] as [$hour, $status]) {
        Appointment::factory()->create([
            'doctor_id' => $this->doctor->id, 'site_id' => $this->site->id, 'service_id' => $service->id, 'patient_id' => $patient->id,
            'starts_at' => "2027-01-04 $hour", 'ends_at' => date('Y-m-d H:i', strtotime("2027-01-04 $hour +1 hour")), 'status' => $status,
        ]);
    }

    $this->range = ['from' => '2027-01-04', 'to' => '2027-01-04'];
});

test('each report computes its figures', function (string $type, array $stats) {
    TimeBlock::create(['starts_at' => '2027-01-04 21:00', 'ends_at' => '2027-01-04 23:00', 'reason' => 'Reunión']);
    $this->actingAs(User::factory()->admin()->create());

    $this->get(route('reports.index', ['type' => $type, ...$this->range]))->assertOk()
        ->assertInertia(fn ($page) => $page->where('report.stats', fn ($s) => collect($s)->pluck('value')->all() === $stats));
})->with([
    'appointments' => ['appointments', ['4', '2', '1', '1']],
    'absences' => ['absences', ['4', '2', '25 %', '25 %']],
    // 8 h de horario menos 2 h bloqueadas; 3 h ocupadas (la cancelada no cuenta).
    'occupancy' => ['occupancy', ['6 h', '3 h', '3 h', '50 %']],
    'income' => ['income', ['$ 100.000', '2', '$ 50.000', '0']],
]);

test('the table is paginated by twelve', function () {
    $first = Appointment::firstOrFail();
    foreach (range(1, 9) as $i) {
        Appointment::factory()->create([...$first->only(['doctor_id', 'site_id', 'service_id', 'patient_id']), 'starts_at' => '2027-01-04 20:00', 'ends_at' => '2027-01-04 23:30', 'status' => AppointmentStatus::Attended]);
    }
    $this->actingAs(User::factory()->admin()->create());

    foreach ([1 => 12, 2 => 1, 99 => 1] as $page => $rows) {
        $this->get(route('reports.index', [...$this->range, 'page' => $page]))
            ->assertInertia(fn ($p) => $p->where('report.rows', fn ($r) => count($r) === $rows)->where('report.total', 13)->where('report.pages', 2));
    }
});

test('downloads work and neutralize spreadsheet formulas', function () {
    $this->actingAs(User::factory()->admin()->create());

    $csv = $this->get(route('reports.index', [...$this->range, 'format' => 'csv']))->assertDownload()->streamedContent();
    expect($csv)->toContain("'=HYPERLINK Prueba")->toContain('No asistió');

    foreach (['appointments', 'occupancy'] as $type) {
        $this->get(route('reports.index', [...$this->range, 'type' => $type, 'format' => 'pdf']))
            ->assertOk()->assertHeader('content-type', 'application/pdf');
    }
});

test('reception only gets the appointment list and doctors nothing', function () {
    $this->actingAs(User::factory()->create());
    $this->get(route('reports.index'))->assertOk();
    foreach (['absences', 'occupancy', 'income'] as $type) {
        $this->get(route('reports.index', ['type' => $type]))->assertForbidden();
        $this->get(route('reports.index', ['type' => $type, 'format' => 'csv']))->assertForbidden();
    }

    $this->actingAs($this->doctor->user)->get(route('reports.index'))->assertForbidden();
});

test('reversed or huge ranges are rejected', function (string $from, string $to) {
    $this->actingAs(User::factory()->admin()->create())
        ->get(route('reports.index', ['from' => $from, 'to' => $to]))->assertSessionHasErrors('to');
})->with([['2027-02-01', '2027-01-01'], ['2025-01-01', '2027-01-01']]);
