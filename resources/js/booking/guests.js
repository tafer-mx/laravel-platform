export const DEFAULT_GUEST_LIMITS = {
    adultsMax: 8,
    kidsMax: 4,
    infantsMax: 2,
    kidAgeMin: 4,
    kidAgeMax: 12,
};

export function adjustBookingGuests(draft, limits, type, amount) {
    if (type === 'adults') {
        draft.adults = Math.max(1, Math.min(limits.adultsMax, draft.adults + amount));
    } else if (type === 'kids') {
        const next = Math.max(0, Math.min(limits.kidsMax, draft.kids + amount));
        while (draft.kidAges.length < next) draft.kidAges.push(limits.kidAgeMin);
        while (draft.kidAges.length > next) draft.kidAges.pop();
        draft.kids = next;
    } else if (type === 'infants') {
        draft.infants = Math.max(0, Math.min(limits.infantsMax, draft.infants + amount));
    } else {
        return false;
    }

    return true;
}

export function getBookingKidAgeOptions(limits) {
    return Array.from(
        { length: limits.kidAgeMax - limits.kidAgeMin + 1 },
        (_, index) => limits.kidAgeMin + index
    );
}

export function getBookingChildrenAges(draft) {
    return [...draft.kidAges.map(Number), ...Array(draft.infants).fill(1)];
}

export function formatBookingGuestSummary(draft, translations) {
    if (!draft || !translations?.adult) return '';
    let summary = `${draft.adults} ${draft.adults === 1 ? translations.adult : translations.adults}`;
    if (draft.kids > 0) summary += `, ${draft.kids} ${draft.kids === 1 ? translations.kid : translations.kids}`;
    if (draft.infants > 0) summary += `, ${draft.infants} ${draft.infants === 1 ? translations.infant : translations.infants}`;
    return summary;
}
