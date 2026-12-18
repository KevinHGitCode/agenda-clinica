<?php

namespace App\Models;

use App\Enums\AppointmentStatus;
use Carbon\CarbonImmutable;
use Database\Factories\AppointmentFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property CarbonImmutable $starts_at
 * @property CarbonImmutable $ends_at
 * @property AppointmentStatus $status
 * @property string|null $note_draft
 * @property CarbonImmutable|null $note_draft_at
 */
#[Fillable(['patient_id', 'doctor_id', 'service_id', 'site_id', 'starts_at', 'ends_at', 'status', 'cancel_reason'])]
class Appointment extends Model
{
    /** @use HasFactory<AppointmentFactory> */
    use HasFactory;

    /** El borrador es dato clínico: no viaja al serializar la cita. */
    protected $hidden = ['note_draft', 'note_draft_at'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'status' => AppointmentStatus::class,
            'note_draft_at' => 'datetime',
        ];
    }

    /** Se puede atender si ya es su hora o el paciente está en sala. */
    public function canBeSeen(): bool
    {
        return in_array($this->status, [AppointmentStatus::Arrived, AppointmentStatus::Attended], true) || ! $this->starts_at->isFuture();
    }

    /** Admite la nota de la consulta: está abierta, o la cerraron sin que el médico anotara. */
    public function acceptsNote(): bool
    {
        if (! $this->canBeSeen()) {
            return false;
        }

        return in_array($this->status, AppointmentStatus::PENDING, true)
            || ($this->status === AppointmentStatus::Attended && ! $this->clinicalNotes()->exists());
    }

    /** @return BelongsTo<Patient, $this> */
    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class)->withTrashed();
    }

    /** @return BelongsTo<Doctor, $this> */
    public function doctor(): BelongsTo
    {
        return $this->belongsTo(Doctor::class);
    }

    /** @return BelongsTo<Service, $this> */
    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class);
    }

    /** @return BelongsTo<Site, $this> */
    public function site(): BelongsTo
    {
        return $this->belongsTo(Site::class);
    }

    /** @return BelongsTo<User, $this> */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /** @return HasMany<ClinicalNote, $this> */
    public function clinicalNotes(): HasMany
    {
        return $this->hasMany(ClinicalNote::class);
    }

    /** @return HasMany<Reminder, $this> */
    public function reminders(): HasMany
    {
        return $this->hasMany(Reminder::class);
    }
}
