<?php

use App\Enums\Role;
use App\Models\Site;
use App\Models\User;

beforeEach(function () {
    $this->admin = User::factory()->admin()->create();
});

test('only administrators can manage sites', function (Role $role) {
    $site = Site::factory()->create();
    $this->actingAs(User::factory()->create(['role' => $role]));

    $this->get(route('sites.index'))->assertForbidden();
    $this->post(route('sites.store'), ['name' => 'Norte'])->assertForbidden();
    $this->put(route('sites.update', $site), ['name' => 'Norte'])->assertForbidden();

    $this->assertDatabaseMissing('sites', ['name' => 'Norte']);
})->with([Role::Reception, Role::Doctor]);

test('an administrator can list, create, edit and deactivate sites', function () {
    $this->actingAs($this->admin);

    $this->post(route('sites.store'), ['name' => 'Norte', 'address' => 'Calle 9'])->assertRedirect(route('sites.index'));
    $site = Site::sole();
    expect($site->fresh()->active)->toBeTrue();

    $this->put(route('sites.update', $site), ['name' => 'Norte', 'address' => null, 'active' => false])->assertSessionHasNoErrors();
    expect($site->fresh())->active->toBeFalse()->address->toBeNull();

    $this->get(route('sites.index'))->assertInertia(fn ($page) => $page->component('sites/index')->has('sites', 1));
});

test('site names are required and unique', function () {
    Site::factory()->create(['name' => 'Centro']);
    $this->actingAs($this->admin);

    $this->post(route('sites.store'), ['name' => 'Centro'])->assertSessionHasErrors('name');
    $this->post(route('sites.store'), ['name' => ''])->assertSessionHasErrors('name');

    $this->assertDatabaseCount('sites', 1);
});
