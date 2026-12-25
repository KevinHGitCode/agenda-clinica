<?php

namespace App\Http\Controllers;

use App\Http\Requests\SiteRequest;
use App\Models\Site;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

/** Las sedes no se borran: se desactivan para conservar el historial de citas. */
class SiteController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('sites/index', [
            'sites' => Site::orderBy('name')->get(['id', 'name', 'address', 'active']),
        ]);
    }

    public function store(SiteRequest $request): RedirectResponse
    {
        Site::create($request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Sede creada.']);

        return to_route('sites.index');
    }

    public function update(SiteRequest $request, Site $site): RedirectResponse
    {
        $site->update($request->validated());

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Sede actualizada.']);

        return to_route('sites.index');
    }
}
