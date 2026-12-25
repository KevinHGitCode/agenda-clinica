<?php

use App\Http\Controllers\AppointmentController;
use App\Http\Controllers\ClinicalNoteController;
use App\Http\Controllers\ConsultationController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DemoLoginController;
use App\Http\Controllers\DoctorController;
use App\Http\Controllers\PatientController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\ServiceController;
use App\Http\Controllers\SiteController;
use App\Http\Controllers\TimeBlockController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', fn () => auth()->check()
    ? to_route('dashboard')
    : Inertia::render('welcome', ['demo' => (bool) config('app.demo')]))->name('home');

Route::inertia('obtener', 'contact')->name('contact');

Route::post('demo-login/{role}', DemoLoginController::class)->middleware(['guest', 'throttle:20,1'])->name('demo.login');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');
});

Route::middleware(['auth', 'verified'])->group(function () {
    Route::patch('agenda/{appointment}/status', [AppointmentController::class, 'status'])->name('agenda.status');
    Route::post('agenda/{appointment}/notes', [ClinicalNoteController::class, 'store'])->name('agenda.notes.store');
    Route::middleware('role:admin,reception')->group(function () {
        Route::get('agenda', [AppointmentController::class, 'index'])->name('agenda.index');
        Route::get('agenda/slots', [AppointmentController::class, 'slots'])->name('agenda.slots');
        Route::get('agenda/patients', [AppointmentController::class, 'patients'])->name('agenda.patients');
        Route::post('agenda', [AppointmentController::class, 'store'])->name('agenda.store');
        Route::put('agenda/{appointment}', [AppointmentController::class, 'update'])->name('agenda.update');
    });

    Route::middleware('role:doctor')->group(function () {
        Route::get('consultas', [ConsultationController::class, 'index'])->name('consultations.index');
        Route::get('consultas/{appointment}', [ConsultationController::class, 'show'])->name('consultations.show');
        Route::put('consultas/{appointment}/draft', [ConsultationController::class, 'draft'])->name('consultations.draft');
        Route::post('consultas/{appointment}', [ConsultationController::class, 'finish'])->name('consultations.finish');
    });

    Route::get('reports', [ReportController::class, 'index'])->middleware('role:admin,reception')->name('reports.index');

    Route::resource('patients', PatientController::class)->only(['index', 'show']);
    Route::resource('patients', PatientController::class)->only(['store', 'update'])->middleware('role:admin,reception');
});

Route::middleware(['auth', 'verified', 'role:admin'])->group(function () {
    Route::resource('time-blocks', TimeBlockController::class)->only(['index', 'store', 'destroy']);
    Route::resource('sites', SiteController::class)->only(['index', 'store', 'update']);
    Route::resource('services', ServiceController::class)->only(['index', 'store', 'update']);
    Route::resource('doctors', DoctorController::class)->only(['index', 'update']);
    Route::resource('users', UserController::class)->only(['index', 'store', 'update']);
    Route::patch('users/{user}/active', [UserController::class, 'toggle'])->name('users.toggle');
});

require __DIR__.'/settings.php';
