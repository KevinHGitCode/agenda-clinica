<?php

test('anyone can see how to get the system', function () {
    $this->get(route('contact'))->assertOk()->assertInertia(fn ($page) => $page->component('contact'));
});
