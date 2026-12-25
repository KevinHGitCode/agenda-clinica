<?php

namespace App\Http\Requests;

use App\Enums\Role;
use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

/** El permiso lo controla el middleware role:admin de la ruta. */
class UserRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        if (is_string($this->input('email'))) {
            $this->merge(['email' => Str::lower($this->input('email'))]);
        }
    }

    /** @return array<string, array<int, mixed>> */
    public function rules(): array
    {
        $user = $this->route('user');
        // El administrador no puede quitarse su propio rol y quedarse sin acceso.
        $isSelf = $user instanceof User && $user->is($this->user());

        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique(User::class)->ignore($user)],
            'role' => ['required', $isSelf ? Rule::in([Role::Admin->value]) : Rule::enum(Role::class)],
            'site_id' => ['nullable', 'required_if:role,reception', Rule::exists('sites', 'id')],
            'specialty' => ['nullable', 'required_if:role,doctor', 'string', 'max:255'],
            'password' => [$user ? 'nullable' : 'required', 'string', Password::default()],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'name.required' => 'Escribe el nombre.',
            'email.required' => 'Escribe el correo.',
            'email.email' => 'Escribe un correo válido.',
            'email.unique' => 'Ya existe una cuenta con ese correo.',
            'role.required' => 'Elige un rol.',
            'role.in' => 'No puedes cambiar tu propio rol.',
            'site_id.required_if' => 'Recepción necesita una sede.',
            'specialty.required_if' => 'Escribe la especialidad del médico.',
            'password.required' => 'Escribe una contraseña.',
            'password.min' => 'La contraseña necesita al menos :min caracteres.',
            'max' => 'Usa máximo :max caracteres.',
        ];
    }
}
