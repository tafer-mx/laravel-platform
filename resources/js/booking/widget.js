import * as Booking from '../index.js';
import { submitBookingRequest } from './service.js';
import { fetchDefaultAirports, searchAirports } from './airportClient.js';

const DEFAULT_CONFIG = {
    maxDate: null,
    minDate: null,
    minNights: 1,
    locale: 'en',
    translations: {
        selectDates: 'Select dates',
        selectEndDate: 'Select dates',
        adult: 'Adult',
        adults: 'Adults',
        kid: 'Kid',
        kids: 'Kids',
        infant: 'Infant',
        infants: 'Infants',
    },
    guestLimits: Booking.DEFAULT_GUEST_LIMITS,
    middlewareBaseUrl: 'https://middleware.taferresorts.com',
};

function getBookingConfig(props) {
    let pageConfig = window.bookingCoreConfig;
    if (!pageConfig) {
        const configNode = document.getElementById('booking-core-config');
        try {
            pageConfig = configNode?.textContent ? JSON.parse(configNode.textContent) : {};
            window.bookingCoreConfig = pageConfig;
        } catch {
            pageConfig = {};
        }
    }

    return {
        ...DEFAULT_CONFIG,
        ...pageConfig,
        ...Object.fromEntries(['maxDate', 'minDate', 'startDate', 'minNights', 'locale', 'guestLimits', 'promoCode', 'middlewareBaseUrl']
            .filter(key => props[key] !== undefined && props[key] !== null)
            .map(key => [key, props[key]])),
        translations: props.bookingTranslations || props.translations || pageConfig?.translations || DEFAULT_CONFIG.translations,
    };
}

function middlewareBaseUrl(config) {
    if (config.middlewareBaseUrl) return config.middlewareBaseUrl;
    return import.meta.env?.VITE_MIDDLEWARE_BASE_URL || DEFAULT_CONFIG.middlewareBaseUrl;
}

function hasCampaign(detail) {
    return Boolean(detail && (detail.travelStart || detail.travelEnd || detail.nights));
}

export function bookingWidget(props = {}) {
    const variant = ['hero', 'modal', 'sticky', 'inline'].includes(props.variant) ? props.variant : 'hero';
    const isSticky = variant === 'sticky';
    const isModal = variant === 'modal';
    const isHero = variant === 'hero';
    const config = getBookingConfig(props);
    const store = window.Alpine.store('booking');
    store.configure(config);

    const locale = config.locale === 'es' ? 'es-MX' : 'en-US';
    const fixedMode = isSticky ? Booking.BOOKING_MODE.HOTEL_ONLY : null;
    const mode = () => fixedMode || store.activeMode;
    const draft = () => store.draft(mode());
    const flightDraft = () => store.drafts[Booking.BOOKING_MODE.HOTEL_FLIGHT];

    const component = {
        variant,
        bookingModes: Booking.BOOKING_MODE,
        alwaysVisible: Boolean(props.alwaysVisible),
        locale,
        translations: config.translations,
        guestLimits: config.guestLimits,
        today: Booking.startOfDay(new Date()),
        showBookingWidget: Boolean(props.alwaysVisible),
        alpineReady: false,
        show: false,
        showDatePicker: false,
        showDatePicker2: false,
        showGuestSelector: false,
        showOriginCityDropdown: false,
        showResortSelector: false,
        isCorp: config.destinationSelection === 'required',
        debounceTimer: null,
        lifecycle: Booking.createBookingLifecycle(),

        init() {
            this.today = Booking.startOfDay(new Date());
            if (draft()?.calendarMonth) draft().calendarMonth = new Date(draft().calendarMonth);

            if (isHero) {
                this.showBookingWidget = this.alwaysVisible || window.scrollY < 100;
                this.alpineReady = true;
                if (!this.alwaysVisible) this.lifecycle.listen(window, 'scroll', () => this.checkScroll(), { passive: true });
            }

            if (isSticky) {
                this.lifecycle.listen(window, 'open-booking-calendar', event => {
                    if (hasCampaign(event.detail)) this.applyCampaignOverride(event.detail);
                    this.showDatePicker = true;
                });
            }

            if (isModal) {
                this.lifecycle.listen(window, 'open-booking-modal', () => this.open());
                this.lifecycle.listen(window, 'open-booking-calendar-mobile', event => {
                    if (hasCampaign(event.detail)) this.applyCampaignOverride(event.detail);
                    this.open();
                });
            }
        },

        destroy() {
            this.lifecycle.destroy();
            if (this.debounceTimer) clearTimeout(this.debounceTimer);
        },

        checkScroll() {
            if (isHero && !this.alwaysVisible) this.showBookingWidget = window.scrollY < 100;
        },

        open() {
            if (isModal) this.show = true;
        },

        close() {
            if (!isModal) return;
            this.show = false;
            if (this.campaignOverride) this.clearCampaignOverride();
            this.closeAllDropdowns();
        },

        applyCampaignOverride(detail) {
            store.applyCampaignOverride(mode(), detail);
            draft().calendarMonth = new Date(draft().calendarMonth);
        },

        clearCampaignOverride() {
            store.clearCampaignOverride(mode());
        },

        getDateRangeText() {
            return store.dateRangeText(mode(), locale, this.translations);
        },

        getNights() {
            return store.getNights(mode());
        },

        hasValidDateRange() {
            return store.hasValidDateRange(mode());
        },

        canSubmitBooking() {
            return store.canSubmit(mode());
        },

        applyDateSelection() {
            if (!this.hasValidDateRange()) return;
            this.showDatePicker = false;
            this.showDatePicker2 = false;
        },

        incrementGuests(type) {
            store.adjustGuests(mode(), type, 1);
        },

        decrementGuests(type) {
            store.adjustGuests(mode(), type, -1);
        },

        getGuestSummary() {
            return store.guestSummary(mode(), this.translations);
        },

        kidAgeOptions() {
            return store.kidAgeOptions();
        },

        childrenAgesArray() {
            return store.childrenAges(mode());
        },

        getCurrentMonthName() {
            const month = draft().calendarMonth;
            return month.toLocaleDateString(locale, { month: 'long', year: 'numeric' });
        },

        getNextMonthName() {
            const month = draft().calendarMonth;
            return new Date(month.getFullYear(), month.getMonth() + 1, 1).toLocaleDateString(locale, { month: 'long', year: 'numeric' });
        },

        getCurrentMonthDays() {
            return this.getMonthDays(draft().calendarMonth);
        },

        getNextMonthDays() {
            const month = draft().calendarMonth;
            return this.getMonthDays(new Date(month.getFullYear(), month.getMonth() + 1, 1));
        },

        getMonthDays(month) {
            const year = month.getFullYear();
            const monthIndex = month.getMonth();
            return Booking.buildBookingMonthGrid(year, monthIndex, {
                minDate: store.config.minDate,
                maxDate: draft().campaignOverride?.travelEnd || store.config.maxDate,
                minNights: store.config.minNights,
                checkInDate: draft().checkInDate,
                checkOutDate: draft().checkOutDate,
                today: this.today,
                rows: variant === 'sticky' ? 'auto' : 6,
                isDateInRange: dateValue => store.isDateInRange(mode(), dateValue),
            }).map(day => ({ ...day, disabled: day.isEmpty || !store.canSelectDate(mode(), day.date) }));
        },

        selectDate(dateString) {
            return store.selectDate(mode(), dateString);
        },

        previousMonth() {
            const month = draft().calendarMonth;
            const target = new Date(month.getFullYear(), month.getMonth() - 1, 1);
            if (store.canNavigateMonth(mode(), target.getFullYear(), target.getMonth())) draft().calendarMonth = target;
        },

        nextMonth() {
            const month = draft().calendarMonth;
            const target = new Date(month.getFullYear(), month.getMonth() + 1, 1);
            if (store.canNavigateMonth(mode(), target.getFullYear(), target.getMonth())) draft().calendarMonth = target;
        },

        clearDates() {
            store.clearDates(mode());
        },

        closeAllDropdowns() {
            this.showDatePicker = false;
            this.showDatePicker2 = false;
            this.showGuestSelector = false;
            this.showOriginCityDropdown = false;
        },

        toggleDatePicker() {
            this.showGuestSelector = false;
            this.showOriginCityDropdown = false;
            this.showDatePicker2 = false;
            this.showDatePicker = !this.showDatePicker;
            if (isSticky && !this.showDatePicker && this.campaignOverride) this.clearCampaignOverride();
        },

        toggleDatePicker2() {
            this.showGuestSelector = false;
            this.showOriginCityDropdown = false;
            this.showDatePicker = false;
            this.showDatePicker2 = !this.showDatePicker2;
        },

        toggleGuestSelector() {
            this.showDatePicker = false;
            this.showDatePicker2 = false;
            this.showOriginCityDropdown = false;
            this.showGuestSelector = !this.showGuestSelector;
        },

        toggleResortSelector() {
            this.showResortSelector = !this.showResortSelector;
        },

        selectResort(resort) {
            if (!store.selectDestination(resort?.value)) return false;
            this.showResortSelector = false;
            return true;
        },

        async submitBooking() {
            if (!this.canSubmitBooking()) return;
            const submitRequest = isSticky
                ? params => submitBookingRequest({ ...params, nights: undefined })
                : submitBookingRequest;
            const response = await Booking.submitBookingDraft(store, mode(), submitRequest);
            if (response?.url) {
                window.location.href = response.url;
                return;
            }
            if (isModal) this.close();
        },

        handleOriginCityInput(event) {
            const requestId = store.beginAirportLookup(event.target.value);
            if (this.debounceTimer) clearTimeout(this.debounceTimer);
            if (requestId === null) return;
            this.debounceTimer = setTimeout(() => this.fetchOriginCities(requestId), 350);
        },

        fetchDefaultOriginCities() {
            const requestId = store.beginAirportLookup(flightDraft().airport.query, { defaults: true });
            return fetchDefaultAirports({ baseUrl: middlewareBaseUrl(config), locale: config.locale })
                .then(data => {
                    store.resolveAirportLookup(requestId, data, { defaults: true });
                    return data;
                })
                .catch(() => {
                    store.failAirportLookup(requestId, { defaults: true });
                    return [];
                });
        },

        fetchOriginCities(requestId) {
            const query = flightDraft().airport.query;
            searchAirports({ baseUrl: middlewareBaseUrl(config), locale: config.locale, query })
                .then(data => {
                    if (store.resolveAirportLookup(requestId, data)) this.showOriginCityDropdown = true;
                })
                .catch(() => {
                    if (store.failAirportLookup(requestId)) this.showOriginCityDropdown = true;
                });
        },

        selectOriginCity(city, event) {
            event.preventDefault();
            store.selectAirport(city);
            this.showOriginCityDropdown = false;
        },

        openOriginCityDropdown() {
            if (this.showOriginCityDropdown) return;
            this.showOriginCityDropdown = true;
            if (!flightDraft().airport.query || flightDraft().airport.query.length < 2) this.fetchDefaultOriginCities();
        },
    };

    Object.defineProperties(component, {
        activeTab: {
            get: () => store.activeMode,
            set: value => {
                if (fixedMode) return;
                store.setMode(value);
            },
        },
        checkInDate: { get: () => draft().checkInDate, set: value => { draft().checkInDate = value; } },
        checkOutDate: { get: () => draft().checkOutDate, set: value => { draft().checkOutDate = value; } },
        adults: { get: () => draft().adults, set: value => { draft().adults = value; } },
        kids: { get: () => draft().kids, set: value => { draft().kids = value; } },
        infants: { get: () => draft().infants, set: value => { draft().infants = value; } },
        kidAges: { get: () => draft().kidAges, set: value => { draft().kidAges = value; } },
        rangeState: { get: () => draft().rangeState },
        isSelectingCheckIn: { get: () => draft().rangeState !== Booking.DATE_RANGE_STATE.AWAITING_CHECK_OUT },
        promoCode: { get: () => draft().promoCode, set: value => { draft().promoCode = value; } },
        campaignOverride: { get: () => draft().campaignOverride },
        currentMonth: { get: () => draft().calendarMonth, set: value => { draft().calendarMonth = value; } },
        isSubmitting: { get: () => [Booking.BOOKING_SUBMISSION_STATE.SUBMITTING, Booking.BOOKING_SUBMISSION_STATE.REDIRECTING].includes(store.submission.status) },
        originCityQuery: { get: () => flightDraft().airport.query, set: value => { flightDraft().airport.query = value; } },
        selectedOriginCity: { get: () => flightDraft().airport.selected?.label || flightDraft().airport.query },
        originCityCode: { get: () => flightDraft().airport.selected?.code || '' },
        filteredOriginCities: { get: () => flightDraft().airport.results },
        defaultOriginCities: { get: () => flightDraft().airport.defaults },
        isLoadingCities: { get: () => [Booking.AIRPORT_LOOKUP_STATE.LOADING_DEFAULTS, Booking.AIRPORT_LOOKUP_STATE.SEARCHING].includes(flightDraft().airport.status) },
        resorts: { get: () => store.config.destinations },
        selectedResort: {
            get: () => store.selectedDestination,
            set: value => {
                const destination = store.config.destinations.find(item => item.value === value);
                if (destination) store.selectDestination(value);
            },
        },
        selectedResortName: {
            get: () => store.selectedDestinationName,
            set: value => { store.selectedDestinationName = value; },
        },
    });

    return component;
}
