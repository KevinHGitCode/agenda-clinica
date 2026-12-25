<?php

use App\Enums\Role;
use App\Models\Appointment;
use App\Models\TimeBlock;
use App\Models\User;

beforeEach(function () {
    $this->data = ['doctor_id' => 'all', 'site_id' => 'all', 'date_from' => '2027-01-04', 'date_to' => '2027-01-04', 'reason' => 'Festivo'];
});

test('only administrators manage time blocks', function (Role $role) {
    $this->actingAs(User::factory()->create(['role' => $role]));

    $this->get(route('time-blocks.index'))->assertForbidden();
    $this->post(route('time-blocks.store'), $this->data)->assertForbidden();
})->with([Role::Reception, Role::Doctor]);

test('a block without hours covers whole days in clinic time', function () {
    $this->actingAs(User::factory()->admin()->create());

    $this->post(route('time-blocks.store'), $this->data)->assertSessionHasNoErrors();
    $block = TimeBlock::sole();

    // Medianoche en Bogotá son las 05:00 UTC.
    expect($block->starts_at->toDateTimeString())->toBe('2027-01-04 05:00:00')
        ->and($block->ends_at->toDateTimeString())->toBe('2027-01-05 05:00:00')
        ->and($block->doctor_id)->toBeNull();

    $this->get(route('time-blocks.index'))->assertOk();
    $this->delete(route('time-blocks.destroy', $block));
    $this->assertDatabaseCount('time_blocks', 0);
});

test('a block with hours keeps them and warns about affected appointments', function () {
    $this->actingAs(User::factory()->admin()->create());
    Appointment::factory()->create(['starts_at' => '2027-01-04 14:00', 'ends_at' => '2027-01-04 14:30']);

    $this->post(route('time-blocks.store'), [...$this->data, 'start_time' => '08:00', 'end_time' => '10:00'])
        ->assertInertiaFlash('toast.type', 'warning');

    expect(TimeBlock::sole()->starts_at->toDateTimeString())->toBe('2027-01-04 13:00:00');
});

test('invalid ranges are rejected', function (array $change, string $field) {
    $this->actingAs(User::factory()->admin()->create());

    $this->post(route('time-blocks.store'), [...$this->data, ...$change])->assertSessionHasErrors($field);
    $this->assertDatabaseCount('time_blocks', 0);
})->with([
    'ends before it starts' => [['date_to' => '2027-01-03'], 'date_to'],
    'same day hours reversed' => [['start_time' => '10:00', 'end_time' => '08:00'], 'end_time'],
    'only one hour' => [['start_time' => '10:00'], 'end_time'],
    'no reason' => [['reason' => ''], 'reason'],
]);
