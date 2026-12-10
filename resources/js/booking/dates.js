import { addDays, formatDateValue, nightsBetween, parseDateValue, parseEffectiveDate, startOfDay } from './dateUtils.js';
import { DATE_RANGE_STATE } from './constants.js';

export function getEffectiveBounds(config, draft) {
    const today = startOfDay(new Date());
    const configuredMin = parseEffectiveDate(config.minDate);
    return {
        min: parseEffectiveDate(draft.campaignOverride?.travelStart)
            || (configuredMin && configuredMin > today ? configuredMin : today),
        max: parseEffectiveDate(draft.campaignOverride?.travelEnd) || parseEffectiveDate(config.maxDate),
    };
}

export function getBookingNights(draft) {
    return draft ? nightsBetween(draft.checkInDate, draft.checkOutDate) : 0;
}

export function isDateInBookingRange(draft, dateValue) {
    return Boolean(draft?.checkInDate && draft?.checkOutDate
        && dateValue > draft.checkInDate && dateValue < draft.checkOutDate);
}

export function isBookingDateSelectable(config, draft, dateValue) {
    const date = parseDateValue(dateValue);
    if (!draft || !date) return false;

    const { min, max } = getEffectiveBounds(config, draft);
    if (date < min || (max && date > max)) return false;

    const minNights = config.minNights;
    if (draft.rangeState === DATE_RANGE_STATE.AWAITING_CHECK_OUT) {
        const checkIn = parseDateValue(draft.checkInDate);
        return Boolean(checkIn && date >= addDays(checkIn, minNights));
    }

    return !max || date <= addDays(max, -minNights);
}

export function canNavigateBookingMonth(config, draft, year, month) {
    if (!draft) return false;
    const { min, max } = getEffectiveBounds(config, draft);
    const target = new Date(year, month, 1);
    const targetEnd = new Date(year, month + 1, 0);
    const minimumMonth = new Date(min.getFullYear(), min.getMonth(), 1);
    const maximumMonth = max ? new Date(max.getFullYear(), max.getMonth(), 1) : null;
    return targetEnd >= minimumMonth && (!maximumMonth || target <= maximumMonth);
}

export function isBookingDateRangeValid(config, draft) {
    const { min, max } = getEffectiveBounds(config, draft);
    const checkIn = parseDateValue(draft.checkInDate);
    const checkOut = parseDateValue(draft.checkOutDate);
    return Boolean(draft.rangeState === DATE_RANGE_STATE.COMPLETE && checkIn && checkOut
        && checkIn >= min && checkOut > checkIn
        && getBookingNights(draft) >= config.minNights
        && (!max || (checkIn <= max && checkOut <= max)));
}

export function createDateDraft(config) {
    const today = startOfDay(new Date());
    const minDate = parseEffectiveDate(config.minDate);
    const maxDate = parseEffectiveDate(config.maxDate);
    const requestedStart = parseEffectiveDate(config.startDate);
    const earliest = minDate && minDate > today ? minDate : today;
    const checkIn = requestedStart && requestedStart > earliest ? requestedStart : earliest;
    // Preserve the three-night preselection used by the existing widgets.
    // Submission guards decide whether this range satisfies the page limits.
    const checkOut = addDays(checkIn, 3);

    return {
        checkInDate: formatDateValue(checkIn),
        checkOutDate: formatDateValue(checkOut),
        calendarMonth: new Date(checkIn.getFullYear(), checkIn.getMonth(), 1),
        rangeState: 3 >= config.minNights && (!maxDate || checkOut <= maxDate)
            ? DATE_RANGE_STATE.COMPLETE : DATE_RANGE_STATE.AWAITING_CHECK_IN,
    };
}

export function selectBookingDate(config, draft, dateValue) {
    const selectedDate = parseDateValue(dateValue);
    if (!selectedDate || !isBookingDateSelectable(config, draft, dateValue)) return false;

    if (draft.rangeState === DATE_RANGE_STATE.AWAITING_CHECK_OUT && parseDateValue(draft.checkInDate)) {
        draft.checkOutDate = dateValue;
        draft.rangeState = DATE_RANGE_STATE.COMPLETE;
        return true;
    }

    draft.checkInDate = dateValue;
    draft.checkOutDate = '';
    draft.rangeState = DATE_RANGE_STATE.AWAITING_CHECK_OUT;
    return true;
}

export function clearBookingDates(draft) {
    draft.checkInDate = '';
    draft.checkOutDate = '';
    draft.rangeState = DATE_RANGE_STATE.AWAITING_CHECK_IN;
}

export function applyCampaignDateOverride(config, draft, detail = {}) {
    const today = startOfDay(new Date());
    const requestedStart = parseDateValue(detail.travelStart);
    const travelStart = requestedStart && requestedStart > today ? requestedStart : today;
    const travelEnd = parseEffectiveDate(detail.travelEnd);
    const nights = Math.max(0, Number.parseInt(detail.nights, 10) || 0);
    const configuredMax = parseEffectiveDate(config.maxDate);

    if (travelEnd && travelEnd < travelStart) return false;

    const checkOut = nights > 0 ? addDays(travelStart, nights) : null;
    const endLimit = travelEnd || configuredMax;
    const preselectionFits = Boolean(checkOut && (!endLimit || checkOut <= endLimit) && nights >= config.minNights);

    draft.campaignOverride = {
        travelStart: formatDateValue(travelStart),
        travelEnd: travelEnd ? formatDateValue(travelEnd) : null,
        nights,
    };
    draft.checkInDate = formatDateValue(travelStart);
    draft.checkOutDate = preselectionFits ? formatDateValue(checkOut) : '';
    draft.calendarMonth = new Date(travelStart.getFullYear(), travelStart.getMonth(), 1);
    draft.rangeState = preselectionFits ? DATE_RANGE_STATE.COMPLETE : DATE_RANGE_STATE.AWAITING_CHECK_OUT;
    return true;
}

export function formatBookingDateRange(draft, locale, translations) {
    if (!draft?.checkInDate) return translations.selectDates;
    const checkIn = parseDateValue(draft.checkInDate);
    const checkOut = draft.checkOutDate ? parseDateValue(draft.checkOutDate) : null;
    const format = date => date.toLocaleDateString(locale, { month: 'short', day: 'numeric' });
    return checkOut
        ? `${format(checkIn)} - ${format(checkOut)}`
        : `${format(checkIn)} - ${translations.selectEndDate}`;
}
