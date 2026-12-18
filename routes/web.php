<?php

use App\Http\Controllers\SiteController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::inertia('dashboard', 'dashboard')->name('dashboard');
});

Route::middleware(['auth', 'verified', 'role:admin'])->group(function () {
    Route::resource('sites', SiteController::class)->only(['index', 'store', 'update']);
    Route::resource('users', UserController::class)->only(['index', 'store', 'update']);
    Route::patch('users/{user}/active', [UserController::class, 'toggle'])->name('users.toggle');
});

require __DIR__.'/settings.php';
