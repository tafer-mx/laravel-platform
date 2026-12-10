export const BOOKING_MODE = Object.freeze({
    HOTEL_ONLY: 'hotel-only',
    HOTEL_FLIGHT: 'hotel-flight',
});

export const DATE_RANGE_STATE = Object.freeze({
    AWAITING_CHECK_IN: 'awaiting-check-in',
    AWAITING_CHECK_OUT: 'awaiting-check-out',
    COMPLETE: 'complete',
});

export const AIRPORT_LOOKUP_STATE = Object.freeze({
    IDLE: 'idle',
    LOADING_DEFAULTS: 'loading-defaults',
    SEARCHING: 'searching',
    RESULTS: 'results',
    EMPTY: 'empty',
    ERROR: 'error',
    SELECTED: 'selected',
});

export const BOOKING_SUBMISSION_STATE = Object.freeze({
    IDLE: 'idle',
    SUBMITTING: 'submitting',
    REDIRECTING: 'redirecting',
    FAILED: 'failed',
});
