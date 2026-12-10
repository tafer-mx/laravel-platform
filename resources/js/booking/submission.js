import { getBookingChildrenAges } from './guests.js';
import { getBookingNights, isBookingDateRangeValid } from './dates.js';
import { BOOKING_MODE, BOOKING_SUBMISSION_STATE } from './constants.js';

export function canSubmitBooking(config, submission, mode, draft) {
    if (!isBookingDateRangeValid(config, draft)) return false;
    if (mode === BOOKING_MODE.HOTEL_FLIGHT && !draft.airport?.selected?.code) return false;
    return submission.status !== BOOKING_SUBMISSION_STATE.SUBMITTING
        && submission.status !== BOOKING_SUBMISSION_STATE.REDIRECTING;
}

export function createSubmissionSnapshot(mode, draft) {
    return {
        mode,
        checkInDate: draft.checkInDate,
        checkOutDate: draft.checkOutDate,
        adults: draft.adults,
        childrenAges: getBookingChildrenAges(draft),
        promoCode: draft.promoCode || '',
        nights: getBookingNights(draft),
        flightHotel: mode === BOOKING_MODE.HOTEL_FLIGHT ? draft.airport.selected.code : '',
        origin: mode === BOOKING_MODE.HOTEL_FLIGHT ? draft.airport.selected.label : '',
    };
}

export function finishBookingSubmission(submission, url) {
    if (url) {
        submission.status = BOOKING_SUBMISSION_STATE.REDIRECTING;
        return BOOKING_SUBMISSION_STATE.REDIRECTING;
    }
    submission.status = BOOKING_SUBMISSION_STATE.FAILED;
    submission.snapshot = null;
    return BOOKING_SUBMISSION_STATE.FAILED;
}

export function failBookingSubmission(submission) {
    submission.status = BOOKING_SUBMISSION_STATE.FAILED;
    submission.snapshot = null;
}

export async function submitBookingDraft(store, mode, submitRequest) {
    const snapshot = store.beginSubmission(mode);
    if (!snapshot) return null;

    try {
        const response = await submitRequest({
            ...snapshot,
            childrenAgesArray: () => [...snapshot.childrenAges],
        });
        store.finishSubmission(response?.url);
        return response;
    } catch (error) {
        store.failSubmission();
        throw error;
    }
}
