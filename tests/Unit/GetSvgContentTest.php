<?php

use Illuminate\Support\Facades\Cache;
use Orchestra\Testbench\TestCase;

uses(TestCase::class);

it('returns non-storyblok urls untouched', function () {
    expect(getSvgContent('https://example.com/icon.svg'))->toBe('https://example.com/icon.svg');
});

it('processes a cached svg without downloading it', function () {
    $url = 'https://a.storyblok.com/f/1/icono-cacheado.svg';
    Cache::put('svg-source:'.sha1($url), '<svg><path fill="#000" d="M0 0"/></svg>', 60);

    $svg = getSvgContent($url, ['w-4'], 'x', '#fff');

    expect($svg)
        ->toContain('class="w-4"')
        ->toContain('style="color: #fff;"')
        ->toContain('fill="currentColor"')
        ->not->toContain('#000');
});

it('returns the original url when the download fails', function () {
    $url = 'http://127.0.0.1:1/a.storyblok.com/roto.svg';

    expect(getSvgContent($url))->toBe($url)
        ->and(Cache::get('svg-source:'.sha1($url)))->toBeNull();
});
