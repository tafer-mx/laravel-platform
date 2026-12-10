import { createBookingState } from './state.js';
import { bookingWidget } from './widget.js';
import { bookingCTA } from './cta.js';
import { submitBookingRequest, setBookingSearchTracker } from './service.js';

export function registerBooking(Alpine, bookingConfig, { onSearch } = {}) {
    const configNode = document.getElementById('booking-core-config');
    let pageConfig = {};

    if (configNode?.textContent) {
        try {
            pageConfig = JSON.parse(configNode.textContent);
        } catch {
            pageConfig = {};
        }
    }

    setBookingSearchTracker(onSearch);
    const config = typeof bookingConfig === 'function' ? bookingConfig(pageConfig) : bookingConfig;
    Alpine.store('booking', createBookingState(config));
    Alpine.data('bookingWidget', bookingWidget);
    Alpine.data('bookingCTA', bookingCTA);
    window.submitBookingRequest = submitBookingRequest;
}
