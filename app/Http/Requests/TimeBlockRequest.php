<?php

namespace App\Http\Requests;

use Carbon\CarbonImmutable;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/** El permiso lo controla el middleware role:admin de la ruta. */
class TimeBlockRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        // La lista desplegable no admite un valor vacío: "all" significa todos.
        foreach (['doctor_id', 'site_id'] as $field) {
            if ($this->input($field) === 'all') {
                $this->merge([$field => null]);
            }
        }
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'doctor_id' => ['nullable', Rule::exists('doctors', 'id')],
            'site_id' => ['nullable', Rule::exists('sites', 'id')],
            'date_from' => ['required', 'date_format:Y-m-d'],
            'date_to' => ['required', 'date_format:Y-m-d', 'after_or_equal:date_from'],
            'start_time' => ['nullable', 'required_with:end_time', 'date_format:H:i'],
            'end_time' => [
                'nullable', 'required_with:start_time', 'date_format:H:i',
                // En un mismo día la hora final debe ser posterior.
                ...($this->input('date_from') === $this->input('date_to') ? ['after:start_time'] : []),
            ],
            'reason' => ['required', 'string', 'max:255'],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'date_from.*' => 'Elige la fecha inicial.',
            'date_to.after_or_equal' => 'La fecha final no puede ser anterior a la inicial.',
            'date_to.*' => 'Elige la fecha final.',
            'start_time.*' => 'Escribe las dos horas o ninguna.',
            'end_time.after' => 'La hora final debe ser posterior a la inicial.',
            'end_time.*' => 'Escribe las dos horas o ninguna.',
            'reason.required' => 'Escribe el motivo.',
        ];
    }

    /**
     * Las fechas llegan en hora de la clínica y se guardan en UTC. Sin horas, son días completos.
     *
     * @return array<string, mixed>
     */
    public function blockData(): array
    {
        $zone = config('app.clinic_timezone');
        $local = fn (string $date, ?string $time) => CarbonImmutable::parse($date.' '.($time ?? '00:00'), $zone);

        $start = $local($this->validated('date_from'), $this->validated('start_time'));
        $end = $local($this->validated('date_to'), $this->validated('end_time'));

        if ($this->validated('end_time') === null) {
            $end = $end->addDay();
        }

        return [
            ...$this->safe()->only(['doctor_id', 'site_id', 'reason']),
            'starts_at' => $start->utc(),
            'ends_at' => $end->utc(),
        ];
    }
}
