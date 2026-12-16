<?php

use Illuminate\Support\Facades\Blade;
use Orchestra\Testbench\TestCase;
use TAFER\Core\TAFERServiceProvider;
use TAFER\Core\View\Components\Storyblok\BasicTextLink;
use TAFER\Core\View\Components\StoryblokResolver;

uses(TestCase::class);

beforeEach(function () {
    $this->app->register(TAFERServiceProvider::class);
});

it('resolves registered package components by the Storyblok alias convention', function () {
    $resolver = app(StoryblokResolver::class);

    expect($resolver->resolveDynamicComponent([
        'component' => 'basic-text-link',
    ]))->toBe('storyblok.basic-text-link');
});

it('resolves any registered package component without a component-specific condition', function () {
    Blade::component('storyblok.test-package-block', BasicTextLink::class);

    $resolver = app(StoryblokResolver::class);

    expect($resolver->resolveDynamicComponent([
        'component' => 'test-package-block',
    ]))->toBe('storyblok.test-package-block');
});

it('returns null for an unregistered component without a matching legacy view', function () {
    $resolver = app(StoryblokResolver::class);

    expect($resolver->resolveDynamicComponent([
        'component' => 'missing-package-block',
    ]))->toBeNull();
});
