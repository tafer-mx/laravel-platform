<?php

namespace TAFER\Core\View\Components\Storyblok;

use Illuminate\Http\Request;
use Illuminate\View\Component;
use Illuminate\View\View;
use TAFER\Core\Context\RequestCtx;
use TAFER\Core\Contracts\PhoneResolver;

final class BasicTextLink extends Component
{
    public string $text = '';

    public string $href = '';

    public bool $openNewTab = false;

    public bool $isPhoneLink = false;

    public bool $hasIcon = false;

    public ?array $iconTextlink = null;

    public string $iconPosition = 'none';

    public string $iconGapClass = 'gap-3';

    public string $classString = '';

    public string $iconClassString = '';

    public string $trackCategory = 'Link';

    public bool $isMenuButton = false;

    public bool $footerMode = false;

    public function __construct(
        RequestCtx $requestCtx,
        PhoneResolver $phoneResolver,
        Request $request,
        public array $blok = [],
        public mixed $globalConfig = null,
        public mixed $tafer_rewards_mode = false,
        public mixed $footer_mode = false,
        public mixed $preserve_original_colors = false,
        public mixed $footer_logo = false,
        public mixed $mobile_full_width = false,
        public mixed $is_menu_button = false,
        public mixed $nav_variant = null,
        public mixed $text_color_override = null,
    ) {
        $this->isMenuButton = (bool) $this->is_menu_button;
        $this->footerMode = (bool) $this->footer_mode;
        $this->trackCategory = $this->isMenuButton
            ? 'Main Menu'
            : ($this->footerMode ? 'Footer Menu' : 'Link');

        $this->resolveLink($requestCtx, $phoneResolver, $request);
        $this->resolveIcon();
        $this->classString = $this->buildClasses();
        $this->iconClassString = $this->buildIconClasses();
    }

    public function render(): View
    {
        return view('tafer::components.storyblok.basic.basic-text-link');
    }

    private function resolveLink(
        RequestCtx $requestCtx,
        PhoneResolver $phoneResolver,
        Request $request,
    ): void {
        $this->text = trim((string) ($this->blok['text_link'] ?? ''));

        $link = is_array($this->blok['link'] ?? null)
            ? $this->blok['link']
            : null;

        $this->href = resolve_link($link, $requestCtx->locale->value);
        $this->openNewTab = ($link['target'] ?? '') === '_blank';
        $this->isPhoneLink = str_starts_with($this->href, 'tel:');

        $basePhone = $phoneResolver->basePhone(
            $requestCtx->locale,
            $requestCtx->location,
        );

        if (! $this->isCampaignPhone($basePhone?->url)) {
            return;
        }

        $phone = $phoneResolver->forContext($request, $requestCtx);

        if ($phone === null) {
            return;
        }

        $this->href = $phone->url;

        if (($this->blok['phone_text_mode'] ?? 'localized') !== 'preserve') {
            $this->text = $phone->buttonText;
        }
    }

    private function resolveIcon(): void
    {
        $this->iconTextlink = is_array($this->blok['icon_textlink'] ?? null)
            ? $this->blok['icon_textlink']
            : null;
        $this->hasIcon = ! empty($this->iconTextlink['filename']);
        $this->iconPosition = match ($this->blok['icon_position'] ?? 'none') {
            'left', 'right' => $this->blok['icon_position'],
            default => 'none',
        };
        $this->iconGapClass = $this->resolveIconGapClass();
    }

    private function buildClasses(): string
    {
        $classes = ['items-center', 'cursor-pointer', 'relative', 'z-10'];
        $underlineMode = $this->underlineMode();

        if ($underlineMode === 'always') {
            $classes[] = 'underline';
            $classes[] = 'hover:underline';
        } elseif ($underlineMode === 'hover') {
            $classes[] = 'no-underline';
            $classes[] = 'hover:underline';
        } else {
            $classes[] = 'no-underline';
        }

        if ($this->isMenuButton) {
            $classes[] = 'font-light';
            $classes[] = 'text-lg';
            $classes[] = 'menu-textlink-no-underline';
            $classes[] = match ($this->nav_variant) {
                'dark' => 'text-gray-900',
                'brand' => 'text-primary-500',
                'light' => 'text-primary-100',
                default => 'text-primary-100 hover:text-white',
            };
        } else {
            $textColor = $this->textColor();

            $classes[] = 'font-normal';
            $classes[] = 'transition-colors';
            $classes[] = 'duration-300';
            $classes[] = 'ease-in-out';
            $classes[] = 'text-'.$textColor;
            $classes[] = $this->hoverColor($textColor);
            $classes[] = match ($this->blok['button_size'] ?? 'button-sm') {
                'button-xs' => 'text-xs',
                'button-sm' => 'text-sm',
                'button-md' => 'text-base',
                'button-lg' => 'text-lg',
                'button-xl' => 'text-xl',
                default => 'text-sm',
            };
        }

        if ($this->footerMode) {
            $classes[] = 'footer-link-no-arrow';
        }

        return implode(' ', $classes);
    }

    private function resolveIconGapClass(): string
    {
        $gap = (string) ($this->blok['icon_gap'] ?? '3');
        $allowedGaps = [
            '0',
            '1',
            '2',
            '3',
            '4',
            '5',
            '6',
            '8',
            '10',
            '12',
        ];

        return in_array($gap, $allowedGaps, true) ? 'gap-'.$gap : 'gap-3';
    }

    private function buildIconClasses(): string
    {
        $classes = [
            'inline-flex',
            'w-5',
            'h-5',
            'flex-shrink-0',
            'text-inherit',
        ];

        $underlineMode = $this->underlineMode();

        if ($underlineMode === 'always') {
            $classes[] = 'underline';
            $classes[] = 'hover:underline';
        } elseif ($underlineMode === 'hover') {
            $classes[] = 'no-underline';
            $classes[] = 'hover:underline';
        } else {
            $classes[] = 'no-underline';
        }

        if (! $this->isMenuButton) {
            $textColor = $this->textColor();
            $classes[] = 'text-'.$textColor;
            $classes[] = $this->hoverColor($textColor);
        }

        return implode(' ', $classes);
    }

    private function textColor(): string
    {
        $color = $this->text_color_override ?: ($this->blok['text_color'] ?? 'gray-800');
        $color = str_replace('!', '', (string) $color);

        return $color !== '' ? $color : 'gray-800';
    }

    private function hoverColor(string $color): string
    {
        if (str_contains($color, 'primary-') && str_contains($color, '500')) {
            return 'hover:text-primary-700';
        }

        if (str_contains($color, 'secondary-') && str_contains($color, '500')) {
            return 'hover:text-secondary-700';
        }

        return 'hover:opacity-80';
    }

    private function underlineMode(): string
    {
        $mode = $this->blok['underline_mode'] ?? 'none';

        return in_array($mode, ['none', 'hover', 'always'], true) ? $mode : 'none';
    }

    private function isCampaignPhone(?string $basePhone): bool
    {
        return $this->isPhoneLink
            && $basePhone !== null
            && $this->normalizePhone($this->href) === $this->normalizePhone($basePhone);
    }

    private function normalizePhone(string $phone): string
    {
        return preg_replace('/\D+/', '', $phone) ?? '';
    }
}
