<?php

use App\Enums\Role;
use App\Models\User;
use Illuminate\Support\Facades\Route;

test('inactive users and users without role are logged out', function (array $state) {
    $this->actingAs(User::factory()->create($state))
        ->get(route('dashboard'))
        ->assertRedirect(route('login'))
        ->assertSessionHasErrors('email');

    $this->assertGuest();
})->with([
    'inactive' => [['active' => false]],
    'without role' => [['role' => null]],
]);

test('an inactive user cannot get in through the login form', function () {
    $user = User::factory()->create(['active' => false]);

    $this->post(route('login.store'), ['email' => $user->email, 'password' => 'password']);
    $this->get(route('dashboard'))->assertRedirect(route('login'));

    $this->assertGuest();
});

test('routes are limited to the listed roles', function (Role $role, int $status) {
    Route::middleware(['web', 'auth', 'role:admin,reception'])->get('/_solo_agenda', fn () => 'ok');

    $this->actingAs(User::factory()->create(['role' => $role]))
        ->get('/_solo_agenda')
        ->assertStatus($status);
})->with([
    'admin' => [Role::Admin, 200],
    'reception' => [Role::Reception, 200],
    'doctor' => [Role::Doctor, 403],
]);
