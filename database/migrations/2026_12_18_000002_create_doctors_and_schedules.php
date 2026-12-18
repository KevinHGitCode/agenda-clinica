<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('doctors', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained();
            $table->string('specialty');
            $table->timestamps();
        });

        Schema::create('services', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique();
            $table->unsignedSmallInteger('duration_minutes');
            $table->decimal('price', 12, 2)->nullable();
            $table->boolean('active')->default(true);
            $table->timestamps();
        });

        Schema::create('doctor_services', function (Blueprint $table) {
            $table->id();
            $table->foreignId('doctor_id')->constrained()->cascadeOnDelete();
            $table->foreignId('service_id')->constrained()->cascadeOnDelete();
            // Vacío = usa la duración del servicio.
            $table->unsignedSmallInteger('duration_minutes')->nullable();
            $table->timestamps();
            $table->unique(['doctor_id', 'service_id']);
        });

        Schema::create('work_schedules', function (Blueprint $table) {
            $table->id();
            $table->foreignId('doctor_id')->constrained()->cascadeOnDelete();
            $table->foreignId('site_id')->constrained();
            $table->unsignedTinyInteger('weekday'); // 0 = domingo, como Carbon::dayOfWeek
            $table->time('start_time'); // hora local de la sede
            $table->time('end_time');
            $table->timestamps();
            $table->index(['doctor_id', 'weekday']);
        });

        Schema::create('time_blocks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('doctor_id')->nullable()->constrained()->cascadeOnDelete(); // vacío = todos
            $table->foreignId('site_id')->nullable()->constrained()->cascadeOnDelete(); // vacío = todas
            $table->dateTime('starts_at');
            $table->dateTime('ends_at');
            $table->string('reason')->nullable();
            $table->timestamps();
            $table->index(['starts_at', 'ends_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('time_blocks');
        Schema::dropIfExists('work_schedules');
        Schema::dropIfExists('doctor_services');
        Schema::dropIfExists('services');
        Schema::dropIfExists('doctors');
    }
};
