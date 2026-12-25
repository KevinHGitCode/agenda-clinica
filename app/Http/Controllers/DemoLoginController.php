<?php

namespace App\Http\Controllers;

use App\Enums\Role;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

/**
 * Entrada de un clic para la demo pública. Apagada salvo APP_DEMO=true y limitada
 * a las tres cuentas ficticias del seeder.
 */
class DemoLoginController extends Controller
{
    public const ACCOUNTS = [
        'admin' => 'admin@ejemplo.test',
        'reception' => 'recepcion@ejemplo.test',
        'doctor' => 'perez@ejemplo.test',
    ];

    public function __invoke(Request $request, Role $role): RedirectResponse
    {
        abort_unless(config('app.demo'), 404);

        $user = User::where('email', self::ACCOUNTS[$role->value])->where('role', $role)->where('active', true)->first();

        abort_if($user === null, 404);

        Auth::login($user);
        $request->session()->regenerate();

        return to_route('dashboard');
    }
}
