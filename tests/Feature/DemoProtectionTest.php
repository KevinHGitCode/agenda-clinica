<?php

use App\Models\User;

beforeEach(function () {
    config(['app.demo' => true]);
    $this->demo = User::factory()->admin()->create(['email' => 'admin@ejemplo.test']);
    $this->other = User::factory()->admin()->create();
    $this->hash = $this->demo->password;
    $this->passwords = ['current_password' => 'password', 'password' => 'nueva-clave-123', 'password_confirmation' => 'nueva-clave-123'];
    $this->data = ['name' => $this->demo->name, 'email' => $this->demo->email, 'role' => 'admin'];
});

test('nobody can change or lock a demo account', function () {
    $this->actingAs($this->demo)->put(route('user-password.update'), $this->passwords)->assertSessionHasErrors('password');
    $this->patch(route('profile.update'), ['name' => 'x', 'email' => 'otro@example.com'])->assertSessionHasErrors('email');

    $this->actingAs($this->other);
    $this->put(route('users.update', $this->demo), [...$this->data, 'password' => 'nueva-clave-123'])->assertSessionHasErrors('password');
    $this->put(route('users.update', $this->demo), [...$this->data, 'email' => 'otro@example.com'])->assertSessionHasErrors('email');
    $this->patch(route('users.toggle', $this->demo))->assertSessionHasErrors();

    auth()->logout();
    $this->post(route('password.email'), ['email' => 'ADMIN@ejemplo.test'])->assertSessionHasErrors('email');
    $this->post(route('password.update'), ['token' => 'x', 'email' => $this->demo->email, ...$this->passwords])->assertSessionHasErrors('password');

    expect($this->demo->refresh()->password)->toBe($this->hash)
        ->and($this->demo->email)->toBe('admin@ejemplo.test')
        ->and($this->demo->active)->toBeTrue();
});

test('other accounts keep every option, and so do demo ones outside demo mode', function () {
    $this->actingAs($this->demo)->post(route('users.store'), [
        'name' => 'Nueva', 'email' => 'nueva@example.com', 'role' => 'admin', 'password' => 'nueva-clave-123',
    ])->assertSessionHasNoErrors();
    $this->put(route('users.update', $this->other), ['name' => 'Otra', 'email' => $this->other->email, 'role' => 'admin', 'password' => 'nueva-clave-123'])
        ->assertSessionHasNoErrors();
    $this->actingAs($this->other->refresh())->put(route('user-password.update'), ['current_password' => 'nueva-clave-123', ...collect($this->passwords)->except('current_password')])
        ->assertSessionHasNoErrors();

    config(['app.demo' => false]);
    $this->actingAs($this->demo)->put(route('user-password.update'), $this->passwords)->assertSessionHasNoErrors();
    expect($this->demo->refresh()->password)->not->toBe($this->hash);
});
