<?php

namespace App\Http\Requests;

use Closure;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/** El permiso lo controla el middleware role:admin de la ruta. */
class DoctorRequest extends FormRequest
{
    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            // Sin elementos, el formulario envía el arreglo vacío; debe estar presente.
            'services' => ['present', 'array'],
            'services.*.id' => ['required', 'distinct', Rule::exists('services', 'id')],
            'services.*.duration_minutes' => ['nullable', 'integer', 'between:5,480'],
            'schedules' => ['present', 'array', 'max:50'],
            'schedules.*.weekday' => ['required', 'integer', 'between:0,6'],
            'schedules.*.site_id' => ['required', Rule::exists('sites', 'id')],
            'schedules.*.start_time' => ['required', 'date_format:H:i'],
            'schedules.*.end_time' => ['required', 'date_format:H:i', 'after:schedules.*.start_time'],
        ];
    }

    /**
     * Un médico no puede estar en dos franjas a la vez, ni siquiera en sedes distintas.
     *
     * @return array<int, Closure(Validator): void>
     */
    public function after(): array
    {
        return [function (Validator $validator): void {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }

            $rows = array_values($this->array('schedules'));

            foreach ($rows as $i => $row) {
                foreach (array_slice($rows, 0, $i) as $other) {
                    if ($row['weekday'] == $other['weekday'] && $row['start_time'] < $other['end_time'] && $row['end_time'] > $other['start_time']) {
                        $validator->errors()->add("schedules.$i.start_time", 'Se cruza con otra franja del mismo día.');
                        break;
                    }
                }
            }
        }];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'services.*.duration_minutes.*' => 'La duración va de 5 a 480 minutos.',
            'schedules.*.site_id.*' => 'Elige la sede.',
            'schedules.*.start_time.*' => 'Hora de inicio no válida.',
            'schedules.*.end_time.after' => 'La hora final debe ser posterior a la inicial.',
            'schedules.*.end_time.*' => 'Hora final no válida.',
        ];
    }
}
