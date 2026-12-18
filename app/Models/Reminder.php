<?php

namespace App\Models;

use App\Enums\ReminderChannel;
use App\Enums\ReminderStatus;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['appointment_id', 'channel', 'scheduled_for', 'sent_at', 'status', 'error'])]
class Reminder extends Model
{
    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'channel' => ReminderChannel::class,
            'scheduled_for' => 'datetime',
            'sent_at' => 'datetime',
            'status' => ReminderStatus::class,
        ];
    }

    /** @return BelongsTo<Appointment, $this> */
    public function appointment(): BelongsTo
    {
        return $this->belongsTo(Appointment::class);
    }
}
