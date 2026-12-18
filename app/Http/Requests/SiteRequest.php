<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/** El permiso lo controla el middleware role:admin de la ruta. */
class SiteRequest extends FormRequest
{
    /** @return array<string, array<int, ValidationRule|\Illuminate\Contracts\Validation\Rule|\Stringable|string>> */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255', Rule::unique('sites')->ignore($this->route('site'))],
            'address' => ['nullable', 'string', 'max:255'],
            'active' => ['sometimes', 'boolean'],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'name.required' => 'Escribe el nombre de la sede.',
            'name.unique' => 'Ya existe una sede con ese nombre.',
            'max' => 'Usa máximo :max caracteres.',
        ];
    }
}
