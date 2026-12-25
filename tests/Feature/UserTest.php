<?php

use App\Enums\Role;
use App\Models\Site;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

beforeEach(function () {
    $this->admin = User::factory()->admin()->create();
    $this->data = ['name' => 'Nueva Persona', 'email' => 'Nueva@Ejemplo.test', 'password' => 'clave-ficticia-1'];
});

test('only administrators can manage users', function (Role $role) {
    $this->actingAs(User::factory()->create(['role' => $role]));

    $this->get(route('users.index'))->assertForbidden();
    $this->post(route('users.store'), [...$this->data, 'role' => 'admin'])->assertForbidden();
    $this->put(route('users.update', $this->admin), [...$this->data, 'role' => 'admin'])->assertForbidden();
    $this->patch(route('users.toggle', $this->admin))->assertForbidden();
})->with([Role::Reception, Role::Doctor]);

test('an administrator creates a doctor who can log in', function () {
    $this->actingAs($this->admin)
        ->post(route('users.store'), [...$this->data, 'role' => 'doctor', 'specialty' => 'Pediatría'])
        ->assertSessionHasNoErrors();

    $user = User::where('email', 'nueva@ejemplo.test')->sole();
    expect($user->role)->toBe(Role::Doctor)
        ->and($user->email_verified_at)->not->toBeNull()
        ->and($user->doctor->specialty)->toBe('Pediatría')
        ->and(Hash::check('clave-ficticia-1', $user->password))->toBeTrue();
});

test('reception needs a site and doctors need a specialty', function () {
    $this->actingAs($this->admin);

    $this->post(route('users.store'), [...$this->data, 'role' => 'reception'])->assertSessionHasErrors('site_id');
    $this->post(route('users.store'), [...$this->data, 'role' => 'doctor'])->assertSessionHasErrors('specialty');
    $this->post(route('users.store'), [...$this->data, 'role' => 'reception', 'site_id' => Site::factory()->create()->id])->assertSessionHasNoErrors();
});

test('editing without a password keeps the current one', function () {
    $user = User::factory()->create();
    $password = $user->password;

    $this->actingAs($this->admin)
        ->put(route('users.update', $user), ['name' => 'Otro nombre', 'email' => $user->email, 'role' => 'admin', 'password' => ''])
        ->assertSessionHasNoErrors();

    expect($user->refresh())->password->toBe($password)->name->toBe('Otro nombre');
});

test('an administrator can deactivate others but cannot lock themselves out', function () {
    $user = User::factory()->create();
    $this->actingAs($this->admin);

    $this->patch(route('users.toggle', $user));
    expect($user->refresh()->active)->toBeFalse();

    $this->patch(route('users.toggle', $this->admin))->assertForbidden();
    $this->put(route('users.update', $this->admin), ['name' => 'A', 'email' => $this->admin->email, 'role' => 'doctor', 'specialty' => 'X'])
        ->assertSessionHasErrors('role');
    expect($this->admin->refresh())->active->toBeTrue()->role->toBe(Role::Admin);
});
