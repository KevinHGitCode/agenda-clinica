<?php

use App\Http\Controllers\Api\ReminderController;
use App\Http\Middleware\EnsureUserHasAccess;
use Illuminate\Support\Facades\Route;

// Token de un administrador con permiso "reminders": php artisan reminders:token correo
Route::middleware(['auth:sanctum', EnsureUserHasAccess::class, 'role:admin', 'ability:reminders', 'throttle:120,1'])->group(function () {
    Route::get('reminders', [ReminderController::class, 'index'])->name('api.reminders.index');
    Route::patch('reminders/{reminder}', [ReminderController::class, 'update'])->name('api.reminders.update');
});
