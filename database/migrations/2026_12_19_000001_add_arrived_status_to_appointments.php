<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $this->statuses(['scheduled', 'confirmed', 'arrived', 'attended', 'no_show', 'cancelled']);
    }

    public function down(): void
    {
        DB::table('appointments')->where('status', 'arrived')->update(['status' => 'confirmed']);
        $this->statuses(['scheduled', 'confirmed', 'attended', 'no_show', 'cancelled']);
    }

    /** @param list<string> $values */
    private function statuses(array $values): void
    {
        Schema::table('appointments', function (Blueprint $table) use ($values) {
            $table->enum('status', $values)->default('scheduled')->change();
        });
    }
};
