<?php

use App\Enums\Role;
use App\Models\User;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('reminders:token {email}', function (string $email) {
    $admin = User::where('email', $email)->where('role', Role::Admin)->where('active', true)->first();

    if ($admin === null) {
        $this->error('No hay un administrador activo con ese correo.');

        return 1;
    }

    $admin->tokens()->where('name', 'n8n')->delete();
    $this->line($admin->createToken('n8n', ['reminders'])->plainTextToken);

    return 0;
})->purpose('Genera el token que usa n8n para los recordatorios');
