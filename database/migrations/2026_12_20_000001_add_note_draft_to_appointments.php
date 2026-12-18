<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Borrador de la nota que el médico está escribiendo; se borra al finalizar.
        Schema::table('appointments', function (Blueprint $table) {
            $table->text('note_draft')->nullable();
            $table->timestamp('note_draft_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('appointments', function (Blueprint $table) {
            $table->dropColumn(['note_draft', 'note_draft_at']);
        });
    }
};
