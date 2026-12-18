<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('patients', function (Blueprint $table) {
            $table->id();
            $table->string('document_type', 10);
            $table->string('document_number', 30);
            $table->string('first_name');
            $table->string('last_name');
            $table->date('birth_date')->nullable();
            $table->string('phone', 30)->nullable();
            $table->string('email')->nullable();
            $table->timestamps();
            $table->softDeletes();
            $table->unique(['document_type', 'document_number']);
            $table->index(['last_name', 'first_name']);
        });

        Schema::create('appointments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('patient_id')->constrained();
            $table->foreignId('doctor_id')->constrained();
            $table->foreignId('service_id')->constrained();
            $table->foreignId('site_id')->constrained();
            $table->foreignId('created_by')->constrained('users');
            $table->dateTime('starts_at'); // UTC
            $table->dateTime('ends_at');
            $table->enum('status', ['scheduled', 'confirmed', 'attended', 'no_show', 'cancelled'])->default('scheduled');
            $table->string('cancel_reason')->nullable();
            $table->timestamps();
            $table->index(['doctor_id', 'starts_at']);
            $table->index(['site_id', 'starts_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('appointments');
        Schema::dropIfExists('patients');
    }
};
