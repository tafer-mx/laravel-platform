@if($href && $text)
    <a href="{{ $href }}"
        class="inline-flex {{ $classString }} @if($hasIcon) {{ $iconGapClass }} @endif"
        data-basic-text-link
        data-track-event="menu_trackevent"
        data-track-category="{{ $trackCategory }}"
        data-track-label="{{ $text }}"
        @if($isMenuButton) data-analytics-event="click_to_call" data-cta-location="header" data-contact-destination="reservations" @endif
        @if($openNewTab && ! $isPhoneLink) target="_blank" rel="noopener noreferrer" @endif
        @if($isPhoneLink) aria-label="Call {{ $text }}" @endif>
        @if($hasIcon && $iconPosition === 'left')
            @if(str_ends_with($iconTextlink['filename'], '.svg'))
                {!! getSvgContent($iconTextlink['filename'], ['w-5', 'h-5', 'flex-shrink-0'], $iconTextlink['alt'] ?? '') !!}
            @else
                <img src="{{ storyblokImage($iconTextlink['filename']) }}"
                     alt="{{ $iconTextlink['alt'] ?? '' }}"
                     class="w-5 h-5 flex-shrink-0" loading="lazy">
            @endif
        @endif

        <span>{{ $text }}</span>

        @if($hasIcon && $iconPosition === 'right')
            @if(str_ends_with($iconTextlink['filename'], '.svg'))
                {!! getSvgContent($iconTextlink['filename'], ['w-5', 'h-5', 'flex-shrink-0'], $iconTextlink['alt'] ?? '') !!}
            @else
                <img src="{{ storyblokImage($iconTextlink['filename']) }}"
                     alt="{{ $iconTextlink['alt'] ?? '' }}"
                     class="w-5 h-5 flex-shrink-0" loading="lazy">
            @endif
        @endif
    </a>
@elseif($text)
    <span class="inline-flex {{ $classString }}">
        <span>{{ $text }}</span>
    </span>
@endif
