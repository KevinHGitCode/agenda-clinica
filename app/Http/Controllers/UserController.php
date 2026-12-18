<?php

namespace App\Http\Controllers;

use App\Enums\Role;
use App\Http\Requests\UserRequest;
use App\Models\Site;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

/** Las cuentas no se borran: se desactivan para conservar el historial. */
class UserController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('users/index', [
            'users' => User::with(['site', 'doctor'])->orderBy('name')->get()->map(fn (User $user) => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role?->value,
                'active' => $user->active,
                'site_id' => $user->site_id,
                'site' => $user->site?->name,
                'specialty' => $user->doctor?->specialty,
            ]),
            'sites' => Site::orderBy('name')->get(['id', 'name', 'active']),
        ]);
    }

    public function store(UserRequest $request): RedirectResponse
    {
        $this->save(new User, $request);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Usuario creado.']);

        return to_route('users.index');
    }

    public function update(UserRequest $request, User $user): RedirectResponse
    {
        $this->save($user, $request);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Usuario actualizado.']);

        return to_route('users.index');
    }

    public function toggle(Request $request, User $user): RedirectResponse
    {
        abort_if($user->is($request->user()), 403, 'No puedes desactivar tu propia cuenta.');

        $user->forceFill(['active' => ! $user->active])->save();

        Inertia::flash('toast', ['type' => 'success', 'message' => $user->active ? 'Usuario activado.' : 'Usuario desactivado.']);

        return to_route('users.index');
    }

    private function save(User $user, UserRequest $request): void
    {
        $data = $request->validated();
        $role = Role::from($data['role']);

        DB::transaction(function () use ($user, $data, $role) {
            $user->fill(['name' => $data['name'], 'email' => $data['email']]);

            if (filled($data['password'] ?? null)) {
                $user->password = $data['password'];
            }

            // La cuenta la crea el administrador: el correo queda verificado.
            $user->forceFill([
                'role' => $role,
                'site_id' => $role === Role::Reception ? $data['site_id'] : null,
                'email_verified_at' => $user->email_verified_at ?? now(),
            ])->save();

            if ($role === Role::Doctor) {
                $user->doctor()->updateOrCreate([], ['specialty' => $data['specialty']]);
            }
        });
    }
}
