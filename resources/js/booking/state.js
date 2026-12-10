import {
    applyCampaignDateOverride,
    canNavigateBookingMonth,
    clearBookingDates,
    createDateDraft,
    formatBookingDateRange,
    getBookingNights,
    isBookingDateRangeValid,
    isBookingDateSelectable,
    isDateInBookingRange,
    selectBookingDate,
} from '../booking/dates.js';
import {
    DEFAULT_GUEST_LIMITS,
    adjustBookingGuests,
    formatBookingGuestSummary,
    getBookingChildrenAges,
    getBookingKidAgeOptions,
} from '../booking/guests.js';
import {
    beginAirportLookup as beginAirportSearch,
    failAirportLookup as failAirportSearch,
    resolveAirportLookup as resolveAirportSearch,
    selectAirport as chooseAirport,
} from '../booking/airports.js';
import {
    canSubmitBooking,
    createSubmissionSnapshot,
    failBookingSubmission,
    finishBookingSubmission,
} from '../booking/submission.js';
import {
    AIRPORT_LOOKUP_STATE,
    BOOKING_MODE,
    BOOKING_SUBMISSION_STATE,
} from '../booking/constants.js';
import { normalizeBookingConfig } from '../booking/config.js';

const VALID_MODES = new Set(Object.values(BOOKING_MODE));

function normalizeConfig(config) {
    const normalized = normalizeBookingConfig(config);
    return { ...normalized, guestLimits: { ...DEFAULT_GUEST_LIMITS, ...normalized.guestLimits } };
}

function makeDraft(config, mode) {
    return {
        ...createDateDraft(config),
        adults: 2,
        kids: 0,
        infants: 0,
        kidAges: [],
        promoCode: config.promoCode || '',
        campaignOverride: null,
        airport: mode === BOOKING_MODE.HOTEL_FLIGHT
            ? { query: '', selected: null, status: AIRPORT_LOOKUP_STATE.IDLE, results: [], defaults: [], requestId: 0 }
            : null,
    };
}

export function createBookingState(config = {}) {
    const normalizedConfig = normalizeConfig(config);

    return {
        config: normalizedConfig,
        configInitialized: Object.keys(config).length > 0,
        activeMode: normalizedConfig.bookingModes[0],
        selectedDestination: '',
        selectedDestinationName: '',
        drafts: {
            [BOOKING_MODE.HOTEL_ONLY]: makeDraft(normalizedConfig, BOOKING_MODE.HOTEL_ONLY),
            [BOOKING_MODE.HOTEL_FLIGHT]: makeDraft(normalizedConfig, BOOKING_MODE.HOTEL_FLIGHT),
        },
        submission: { status: BOOKING_SUBMISSION_STATE.IDLE, snapshot: null },

        setMode(mode) {
            if (!VALID_MODES.has(mode) || !this.config.bookingModes.includes(mode)) return false;
            this.activeMode = mode;
            return true;
        },

        selectDestination(value) {
            const destination = this.config.destinations.find(destination => destination.value === value);
            if (!destination) return false;
            this.selectedDestination = value;
            this.selectedDestinationName = destination.label || '';
            return true;
        },

        hasRequiredDestination() {
            return this.config.destinationSelection !== 'required' || Boolean(this.selectedDestination);
        },

        configure(config) {
            if (this.configInitialized || !config || Object.keys(config).length === 0) return false;
            this.config = normalizeConfig(config);
            this.activeMode = this.config.bookingModes[0];
            this.selectedDestination = '';
            this.selectedDestinationName = '';
            this.drafts[BOOKING_MODE.HOTEL_ONLY] = makeDraft(this.config, BOOKING_MODE.HOTEL_ONLY);
            this.drafts[BOOKING_MODE.HOTEL_FLIGHT] = makeDraft(this.config, BOOKING_MODE.HOTEL_FLIGHT);
            this.configInitialized = true;
            return true;
        },

        draft(mode = this.activeMode) {
            return VALID_MODES.has(mode) ? this.drafts[mode] : null;
        },

        getNights(mode = this.activeMode) {
            return getBookingNights(this.draft(mode));
        },

        isDateInRange(mode, dateValue) {
            return isDateInBookingRange(this.draft(mode), dateValue);
        },

        canSelectDate(mode, dateValue) {
            return isBookingDateSelectable(this.config, this.draft(mode), dateValue);
        },

        canNavigateMonth(mode, year, month) {
            return canNavigateBookingMonth(this.config, this.draft(mode), year, month);
        },

        adjustGuests(mode, type, amount) {
            const draft = this.draft(mode);
            return draft ? adjustBookingGuests(draft, this.config.guestLimits, type, amount) : false;
        },

        kidAgeOptions() {
            return getBookingKidAgeOptions(this.config.guestLimits);
        },

        childrenAges(mode = this.activeMode) {
            const draft = this.draft(mode);
            return draft ? getBookingChildrenAges(draft) : [];
        },

        guestSummary(mode, translations) {
            return formatBookingGuestSummary(this.draft(mode), translations);
        },

        dateRangeText(mode, locale, translations) {
            return formatBookingDateRange(this.draft(mode), locale, translations);
        },

        selectDate(mode, dateValue) {
            const draft = this.draft(mode);
            return draft ? selectBookingDate(this.config, draft, dateValue) : false;
        },

        clearDates(mode) {
            const draft = this.draft(mode);
            if (!draft) return false;
            clearBookingDates(draft);
            return true;
        },

        applyCampaignOverride(mode, detail) {
            const draft = this.draft(mode);
            return draft ? applyCampaignDateOverride(this.config, draft, detail) : false;
        },

        clearCampaignOverride(mode) {
            const draft = this.draft(mode);
            if (!draft) return false;
            draft.campaignOverride = null;
            return true;
        },

        canSubmit(mode = this.activeMode) {
            const draft = this.draft(mode);
            return Boolean(draft && this.hasRequiredDestination() && canSubmitBooking(this.config, this.submission, mode, draft));
        },

        hasValidDateRange(mode = this.activeMode) {
            const draft = this.draft(mode);
            return Boolean(draft && isBookingDateRangeValid(this.config, draft));
        },

        beginSubmission(mode = this.activeMode) {
            if (!this.canSubmit(mode)) return null;
            const snapshot = createSubmissionSnapshot(mode, this.draft(mode));
            this.submission.snapshot = snapshot;
            this.submission.status = BOOKING_SUBMISSION_STATE.SUBMITTING;
            return snapshot;
        },

        finishSubmission(url) {
            return finishBookingSubmission(this.submission, url);
        },

        failSubmission() {
            failBookingSubmission(this.submission);
        },

        beginAirportLookup(query, options) {
            return beginAirportSearch(this.drafts[BOOKING_MODE.HOTEL_FLIGHT].airport, query, options);
        },

        resolveAirportLookup(requestId, results, options) {
            return resolveAirportSearch(this.drafts[BOOKING_MODE.HOTEL_FLIGHT].airport, requestId, results, options);
        },

        failAirportLookup(requestId, options) {
            return failAirportSearch(this.drafts[BOOKING_MODE.HOTEL_FLIGHT].airport, requestId, options);
        },

        selectAirport(city) {
            return chooseAirport(this.drafts[BOOKING_MODE.HOTEL_FLIGHT].airport, city);
        },
    };
}

const SHARED_DRAFT_FIELDS = ['checkInDate', 'checkOutDate', 'adults', 'kids', 'infants', 'kidAges', 'promoCode', 'campaignOverride'];

export function bindBookingComponent(component, store, { config = {}, mode = null } = {}) {
    store.configure(config);
    const selectedMode = mode && store.config.bookingModes.includes(mode)
        ? mode
        : store.config.bookingModes[0];
    const draft = () => store.draft(selectedMode);
    const dateMonthShape = component.currentMonth instanceof Date;

    for (const field of SHARED_DRAFT_FIELDS) {
        Object.defineProperty(component, field, {
            enumerable: true,
            configurable: true,
            get: () => draft()?.[field],
            set: value => {
                if (draft()) draft()[field] = value;
            },
        });
    }

    Object.defineProperties(component, {
        currentMonth: {
            enumerable: true,
            configurable: true,
            get: () => dateMonthShape
                ? draft()?.calendarMonth || new Date()
                : draft()?.calendarMonth?.getMonth() ?? new Date().getMonth(),
            set: value => {
                const current = draft()?.calendarMonth || new Date();
                if (!draft()) return;
                draft().calendarMonth = value instanceof Date
                    ? new Date(value.getFullYear(), value.getMonth(), 1)
                    : new Date(current.getFullYear(), Number(value), 1);
            },
        },
        currentYear: {
            enumerable: true,
            configurable: true,
            get: () => draft()?.calendarMonth?.getFullYear() ?? new Date().getFullYear(),
            set: value => {
                const current = draft()?.calendarMonth || new Date();
                if (draft()) draft().calendarMonth = new Date(Number(value), current.getMonth(), 1);
            },
        },
        selectedResort: {
            enumerable: true,
            configurable: true,
            get: () => store.selectedDestination,
            set: value => {
                store.selectedDestination = value;
                const selected = store.config.destinations.find(destination => destination.value === value);
                store.selectedDestinationName = selected?.label || '';
            },
        },
        selectedResortName: {
            enumerable: true,
            configurable: true,
            get: () => store.selectedDestinationName,
            set: value => { store.selectedDestinationName = value; },
        },
        isSubmitting: {
            enumerable: true,
            configurable: true,
            get: () => [BOOKING_SUBMISSION_STATE.SUBMITTING, BOOKING_SUBMISSION_STATE.REDIRECTING].includes(store.submission.status),
            set: value => {
                store.submission.status = value
                    ? BOOKING_SUBMISSION_STATE.SUBMITTING
                    : BOOKING_SUBMISSION_STATE.IDLE;
            },
        },
        originCityQuery: {
            enumerable: true,
            configurable: true,
            get: () => store.drafts[BOOKING_MODE.HOTEL_FLIGHT].airport.query,
            set: value => {
                const airport = store.drafts[BOOKING_MODE.HOTEL_FLIGHT].airport;
                airport.query = value;
                if (airport.selected?.label !== value) airport.selected = null;
            },
        },
        selectedOriginCity: {
            enumerable: true,
            configurable: true,
            get: () => store.drafts[BOOKING_MODE.HOTEL_FLIGHT].airport.selected?.label || store.originCityText || '',
            set: value => {
                store.originCityText = value;
                const airport = store.drafts[BOOKING_MODE.HOTEL_FLIGHT].airport;
                if (airport.selected?.label !== value) airport.selected = null;
            },
        },
        originCityCode: {
            enumerable: true,
            configurable: true,
            get: () => store.drafts[BOOKING_MODE.HOTEL_FLIGHT].airport.selected?.code || null,
            set: value => {
                const airport = store.drafts[BOOKING_MODE.HOTEL_FLIGHT].airport;
                airport.selected = value ? { label: store.originCityText || airport.query, code: value } : null;
            },
        },
        originCities: {
            enumerable: true,
            configurable: true,
            get: () => store.drafts[BOOKING_MODE.HOTEL_FLIGHT].airport.results,
            set: value => { store.drafts[BOOKING_MODE.HOTEL_FLIGHT].airport.results = value || []; },
        },
        filteredOriginCities: {
            enumerable: true,
            configurable: true,
            get: () => store.drafts[BOOKING_MODE.HOTEL_FLIGHT].airport.results,
            set: value => { store.drafts[BOOKING_MODE.HOTEL_FLIGHT].airport.results = value || []; },
        },
        defaultOriginCities: {
            enumerable: true,
            configurable: true,
            get: () => store.drafts[BOOKING_MODE.HOTEL_FLIGHT].airport.defaults,
            set: value => { store.drafts[BOOKING_MODE.HOTEL_FLIGHT].airport.defaults = value || []; },
        },
        isLoadingCities: {
            enumerable: true,
            configurable: true,
            get: () => ['loading-defaults', 'searching'].includes(store.drafts[BOOKING_MODE.HOTEL_FLIGHT].airport.status),
            set: value => {
                store.drafts[BOOKING_MODE.HOTEL_FLIGHT].airport.status = value ? 'searching' : 'idle';
            },
        },
    });

    return component;
}
