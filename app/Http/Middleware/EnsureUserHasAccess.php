<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

/** Expulsa a quien tiene sesión pero está inactivo o sin rol, sin importar cómo entró. */
class EnsureUserHasAccess
{
    /** @param Closure(Request): Response $next */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user === null || ($user->active && $user->role !== null)) {
            return $next($request);
        }

        // La API entra con token: no hay sesión que cerrar.
        abort_unless($request->hasSession(), 403);

        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        abort_if($request->expectsJson(), 403);

        return to_route('login')->withErrors(['email' => 'Tu cuenta no tiene acceso. Habla con el administrador.']);
    }
}
