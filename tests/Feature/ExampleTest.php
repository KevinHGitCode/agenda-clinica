<?php

use App\Models\User;

test('guests see the landing page and members skip it', function () {
    $response = $this->get(route('home'));

    $response->assertInertia(fn ($page) => $page->component('welcome'));

    $this->actingAs(User::factory()->create())->get(route('home'))->assertRedirect(route('dashboard'));
});
