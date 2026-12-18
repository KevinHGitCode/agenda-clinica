<?php

namespace App\Http\Middleware;

use App\Http\Controllers\DemoLoginController;
use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

/**
 * Con APP_DEMO=true nadie puede dejar a otro visitante sin las cuentas demo.
 * Solo afecta a esas tres. Para quitar la protección: borrar este archivo y su línea en bootstrap/app.php.
 */
class ProtectDemoAccounts
{
    public const MESSAGE = 'Las cuentas demo no se pueden modificar: las usan todos los visitantes.';

    public function handle(Request $request, Closure $next): Response
    {
        if (config('app.demo') && $this->touchesDemoAccount($request)) {
            Inertia::flash('toast', ['type' => 'error', 'message' => self::MESSAGE]);

            return back()->withErrors(['password' => self::MESSAGE, 'email' => self::MESSAGE]);
        }

        return $next($request);
    }

    private function touchesDemoAccount(Request $request): bool
    {
        $own = $request->user()?->email;
        $target = $request->route('user');

        return match ($request->route()?->getName()) {
            // Cambiar la contraseña propia o bloquear el acceso con doble factor.
            'user-password.update', 'two-factor.enable' => $this->isDemo($own),
            // "Olvidé mi contraseña".
            'password.email', 'password.update' => $this->isDemo($request->input('email')),
            // El correo es lo que identifica a la cuenta demo.
            'profile.update' => $this->isDemo($own) && $this->differs($request->input('email'), $own),
            'users.toggle' => $target instanceof User && $this->isDemo($target->email),
            'users.update' => $target instanceof User && $this->isDemo($target->email)
                && ($request->filled('password')
                    || $this->differs($request->input('email'), $target->email)
                    || $request->input('role') !== $target->role?->value),
            default => false,
        };
    }

    private function isDemo(mixed $email): bool
    {
        return is_string($email) && in_array(Str::lower($email), DemoLoginController::ACCOUNTS, true);
    }

    private function differs(mixed $new, ?string $current): bool
    {
        return ! is_string($new) || Str::lower($new) !== Str::lower((string) $current);
    }
}
