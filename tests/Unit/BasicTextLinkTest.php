<?php

use Illuminate\Http\Request;
use Orchestra\Testbench\TestCase;
use TAFER\Core\Context\RequestCtx;
use TAFER\Core\Contracts\PhoneResolver;
use TAFER\Core\Enums\Device;
use TAFER\Core\Enums\Locale;
use TAFER\Core\Enums\Location;
use TAFER\Core\Records\PhoneNumber;
use TAFER\Core\TAFERServiceProvider;
use TAFER\Core\View\Components\Storyblok\BasicTextLink;

uses(TestCase::class);

beforeEach(function () {
    $this->app->register(TAFERServiceProvider::class);

    $context = (new RequestCtx('mousai'))
        ->setLocale(Locale::English)
        ->setLocation(Location::PuertoVallarta)
        ->setSlug('/')
        ->setIsPreview(false)
        ->setDevice(Device::Desktop);

    $this->app->instance(RequestCtx::class, $context);
    $this->app->instance('request', Request::create('/', 'GET'));
});

it('prepares the new component without a section id', function () {
    $component = app(BasicTextLink::class, [
        'blok' => [
            'text_link' => 'View details',
            'link' => ['linktype' => 'url', 'url' => '#details'],
            'underline_mode' => 'hover',
        ],
    ]);

    expect($component->text)->toBe('View details')
        ->and($component->href)->toBe('#details')
        ->and($component->classString)->toContain('hover:underline')
        ->and($component->classString)->toContain('no-underline');
});

it('localizes campaign phone text unless preserve mode is selected', function () {
    $resolver = \Mockery::mock(PhoneResolver::class);
    $resolver->shouldReceive('basePhone')
        ->andReturn(new PhoneNumber('+18009314613', '+1 800 931 4613'));
    $resolver->shouldReceive('forContext')
        ->andReturn(new PhoneNumber('+18009314613', 'Call reservations'));
    $this->app->instance(PhoneResolver::class, $resolver);

    $localized = app(BasicTextLink::class, [
        'blok' => [
            'text_link' => 'Call to book',
            'link' => ['linktype' => 'url', 'url' => 'tel:+18009314613'],
        ],
    ]);
    $preserved = app(BasicTextLink::class, [
        'blok' => [
            'text_link' => 'Prefer Room Only? Call to book.',
            'link' => ['linktype' => 'url', 'url' => 'tel:+18009314613'],
            'phone_text_mode' => 'preserve',
        ],
    ]);

    expect($localized->text)->toBe('Call reservations')
        ->and($preserved->text)->toBe('Prefer Room Only? Call to book.')
        ->and($localized->href)->toBe('tel:+18009314613');
});

it('supports CMS left and right icon positions and always underline', function () {
    $component = app(BasicTextLink::class, [
        'blok' => [
            'text_link' => 'Call center',
            'link' => ['linktype' => 'url', 'url' => 'tel:+18009314613'],
            'icon_textlink' => ['filename' => 'https://a.storyblok.com/f/123/icon.png'],
            'icon_position' => 'right',
            'icon_gap' => '6',
            'underline_mode' => 'always',
        ],
    ]);

    expect($component->hasIcon)->toBeTrue()
        ->and($component->iconPosition)->toBe('right')
        ->and($component->iconGapClass)->toBe('gap-6')
        ->and($component->classString)->toContain('underline')
        ->and($component->iconClassString)->toContain('underline')
        ->and($component->classString)->not->toContain('gap-3');
});
