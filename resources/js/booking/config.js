import { BOOKING_MODE } from './constants.js';

const VALID_MODES = new Set(Object.values(BOOKING_MODE));

export function normalizeBookingConfig(config = {}) {
    const adultsOnly = config.guestPolicy === 'adults-only' || config.adultsOnly === true;
    const bookingModes = (Array.isArray(config.bookingModes) ? config.bookingModes : Object.values(BOOKING_MODE))
        .filter(mode => VALID_MODES.has(mode));

    return {
        ...config,
        brand: config.brand || null,
        locale: config.locale || 'en',
        guestPolicy: adultsOnly ? 'adults-only' : 'family',
        allowChildren: !adultsOnly && config.allowChildren !== false,
        guestLimits: {
            adultsMax: 8,
            kidsMax: adultsOnly || config.allowChildren === false ? 0 : 4,
            infantsMax: adultsOnly || config.allowChildren === false ? 0 : 2,
            kidAgeMin: 4,
            kidAgeMax: 12,
            ...(config.guestLimits || {}),
            ...(adultsOnly || config.allowChildren === false ? { kidsMax: 0, infantsMax: 0 } : {}),
        },
        bookingModes: bookingModes.length ? bookingModes : [BOOKING_MODE.HOTEL_ONLY],
        destinations: Array.isArray(config.destinations) ? config.destinations : [],
        destinationSelection: ['none', 'optional', 'required'].includes(config.destinationSelection)
            ? config.destinationSelection
            : 'none',
        provider: config.provider || null,
        minNights: Math.max(1, Number.parseInt(config.minNights, 10) || 1),
    };
}

export function assertBookingConfig(config) {
    const normalized = normalizeBookingConfig(config);
    const destinationValues = new Set(normalized.destinations.map(destination => destination?.value).filter(Boolean));

    if (normalized.destinationSelection === 'required' && destinationValues.size === 0) {
        throw new TypeError('A required booking destination needs at least one configured destination.');
    }

    if (normalized.bookingModes.length === 0) {
        throw new TypeError('Booking config must enable at least one booking mode.');
    }

    return normalized;
}
