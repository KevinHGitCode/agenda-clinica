<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/** El permiso lo controla el middleware role:admin de la ruta. */
class ServiceRequest extends FormRequest
{
    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255', Rule::unique('services')->ignore($this->route('service'))],
            'duration_minutes' => ['required', 'integer', 'between:5,480'],
            'price' => ['nullable', 'numeric', 'min:0', 'max:9999999999'],
            'active' => ['sometimes', 'boolean'],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'name.required' => 'Escribe el nombre del servicio.',
            'name.unique' => 'Ya existe un servicio con ese nombre.',
            'duration_minutes.*' => 'La duración va de 5 a 480 minutos.',
            'price.*' => 'Escribe un precio válido o déjalo vacío.',
        ];
    }
}
