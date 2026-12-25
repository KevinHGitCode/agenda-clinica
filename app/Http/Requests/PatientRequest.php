<?php

namespace App\Http\Requests;

use App\Models\Patient;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/** El permiso lo controla el middleware role: de la ruta. */
class PatientRequest extends FormRequest
{
    public const DOCUMENT_TYPES = ['CC', 'TI', 'CE', 'RC', 'PA'];

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'document_type' => ['required', Rule::in(self::DOCUMENT_TYPES)],
            'document_number' => [
                'required', 'string', 'max:30', 'alpha_dash:ascii',
                Rule::unique(Patient::class)->where('document_type', $this->input('document_type'))->ignore($this->route('patient')),
            ],
            'first_name' => ['required', 'string', 'max:255'],
            'last_name' => ['required', 'string', 'max:255'],
            'birth_date' => ['nullable', 'date_format:Y-m-d', 'before_or_equal:today', 'after:1900-01-01'],
            'phone' => ['nullable', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:255'],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'document_type.*' => 'Elige el tipo de documento.',
            'document_number.required' => 'Escribe el número de documento.',
            'document_number.unique' => 'Ya existe un paciente con ese documento.',
            'document_number.alpha_dash' => 'Usa solo letras, números y guiones, sin puntos ni espacios.',
            'first_name.required' => 'Escribe los nombres.',
            'last_name.required' => 'Escribe los apellidos.',
            'birth_date.*' => 'Escribe una fecha de nacimiento válida.',
            'email.email' => 'Escribe un correo válido.',
            'max' => 'Usa máximo :max caracteres.',
        ];
    }
}
