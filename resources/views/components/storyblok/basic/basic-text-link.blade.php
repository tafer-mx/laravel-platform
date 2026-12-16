@if($href && $text)
    <a href="{{ $href }}"
        class="inline-flex {{ $classString }}"
        @if($hasIcon) style="gap: {{ $iconGap }}px" @endif
        data-basic-text-link
        data-track-event="menu_trackevent"
        data-track-category="{{ $trackCategory }}"
        data-track-label="{{ $text }}"
        @if($isMenuButton) data-analytics-event="click_to_call" data-cta-location="header" data-contact-destination="reservations" @endif
        @if($openNewTab && ! $isPhoneLink) target="_blank" rel="noopener noreferrer" @endif
        @if($isPhoneLink) aria-label="Call {{ $text }}" @endif>
        @if($hasIcon && $iconPosition === 'left')
            <span class="{{ $iconClassString }}">
                @if(str_ends_with($iconTextlink['filename'], '.svg'))
                    {!! getSvgContent($iconTextlink['filename'], ['w-full', 'h-full'], $iconTextlink['alt'] ?? '') !!}
                @else
                    <img src="{{ storyblokImage($iconTextlink['filename']) }}"
                         alt="{{ $iconTextlink['alt'] ?? '' }}"
                         class="w-full h-full" loading="lazy">
                @endif
            </span>
        @endif

        <span>{{ $text }}</span>

        @if($hasIcon && $iconPosition === 'right')
            <span class="{{ $iconClassString }}">
                @if(str_ends_with($iconTextlink['filename'], '.svg'))
                    {!! getSvgContent($iconTextlink['filename'], ['w-full', 'h-full'], $iconTextlink['alt'] ?? '') !!}
                @else
                    <img src="{{ storyblokImage($iconTextlink['filename']) }}"
                         alt="{{ $iconTextlink['alt'] ?? '' }}"
                         class="w-full h-full" loading="lazy">
                @endif
            </span>
        @endif
    </a>
@elseif($text)
    <span class="inline-flex {{ $classString }}">
        <span>{{ $text }}</span>
    </span>
@endif
