import assert from 'node:assert/strict';
import test from 'node:test';

import { createBookingLifecycle } from '../../resources/js/booking/lifecycle.js';
import { postBookingRequest } from '../../resources/js/booking/http.js';
import { bindBookingComponent, createBookingState } from '../../resources/js/booking/state.js';
import { buildBookingMonthGrid } from '../../resources/js/booking/calendar.js';
import { normalizeBookingConfig } from '../../resources/js/booking/config.js';
import { submitBookingRequest } from '../../resources/js/booking/service.js';
import * as Booking from '../../resources/js/index.js';
import { RESORT, RESORTS, getResortBookingConfig, getResortDestinations } from '../../resources/js/booking/resorts.js';

const fixedToday = new Date(2024, 1, 1);

test('exports the complete booking API through the package barrel', () => {
    for (const api of [
        'createBookingState',
        'bindBookingComponent',
        'buildBookingMonthGrid',
        'postBookingRequest',
        'normalizeBookingConfig',
        'registerBooking',
        'getResortBookingConfig',
        'getResortDestinations',
    ]) {
        assert.equal(typeof Booking[api], 'function', `${api} is exported from index.js`);
    }
});

test('resort enum matches PHP resort and region identifiers with booking metadata', () => {
    assert.deepEqual(Object.values(RESORT), [
        'garza-blanca',
        'mousai',
        'villa-palmar-cancun',
        'sanctuary',
        'sierra-lago',
    ]);
    assert.equal(RESORTS[RESORT.GARZA_BLANCA].regions['los-cabos'].code, 'GBLC');
    assert.equal(RESORTS[RESORT.MOUSAI].regions.cancun.code, 'MSCN');
    assert.equal(RESORTS[RESORT.VILLA_PALMAR_CANCUN].regions.corp.code, 'VPCN');
    assert.equal(RESORTS[RESORT.SANCTUARY].parent, RESORT.GARZA_BLANCA);
    assert.equal(RESORTS[RESORT.SANCTUARY].booking.guestPolicy, 'family');
    assert.equal(RESORTS[RESORT.SIERRA_LAGO].regions.mascota.code, 'SLPV');
});

test('resort booking configs preserve corporate destinations and adults-only Mousai policy', () => {
    const garza = getResortBookingConfig(RESORT.GARZA_BLANCA, 'corp');
    const mousai = getResortBookingConfig(RESORT.MOUSAI, 'corp', { locale: 'es' });
    const villa = getResortBookingConfig(RESORT.VILLA_PALMAR_CANCUN, 'corp');

    assert.equal(garza.destinationSelection, 'required');
    assert.deepEqual(garza.destinations.map(destination => destination.value), ['cancun', 'los-cabos', 'puerto-vallarta']);
    assert.equal(mousai.guestPolicy, 'adults-only');
    assert.equal(mousai.guestLimits.kidsMax, 0);
    assert.equal(mousai.guestLimits.infantsMax, 0);
    assert.equal(mousai.destinations[0].label, 'Mousai Cancún');
    assert.equal(villa.destinationSelection, 'none');
    assert.deepEqual(getResortDestinations(RESORT.SANCTUARY), []);
});

test('Sanctuary resolves its hotel by booking mode without becoming a corporate destination', () => {
    const hotelOnly = getResortBookingConfig(RESORT.SANCTUARY, 'puerto-vallarta');
    const hotelFlight = getResortBookingConfig(RESORT.SANCTUARY, 'puerto-vallarta', { mode: 'hotel-flight' });

    assert.equal(hotelOnly.hotelName, 'tafer-garza-sanctuary');
    assert.equal(hotelFlight.hotelName, 'tafer-garza-vallarta');
    assert.equal(hotelOnly.hotelDisplayName, 'sanctuary');
    assert.equal(hotelFlight.hotelDisplayName, 'sanctuary');
    assert.deepEqual(hotelOnly.bookingModes, ['hotel-only', 'hotel-flight']);
    assert.equal(hotelOnly.destinationSelection, 'none');
    assert.deepEqual(getResortDestinations(RESORT.SANCTUARY), []);
    assert.deepEqual(getResortDestinations(RESORT.GARZA_BLANCA).map(destination => destination.value), [
        'cancun', 'los-cabos', 'puerto-vallarta',
    ]);
});

test('Sierra Lago booking enum exposes Paraty and Roiback identifiers and currencies', () => {
    const paraty = getResortBookingConfig(RESORT.SIERRA_LAGO, 'mascota');
    const roiback = getResortBookingConfig(RESORT.SIERRA_LAGO, 'mascota', { engine: 'roiback' });

    assert.equal(paraty.hotelName, 'tafer-sierra');
    assert.equal(roiback.hotelName, 'sl');
    assert.deepEqual(roiback.engineConfigurations.roiback.currencyByLocale, { en: 'usd', es: 'mxn' });
});

test('builds the complete leap-year month with Sunday-first alignment', () => {
    const days = buildBookingMonthGrid(2024, 1, {
        minDate: '2024-02-01',
        today: fixedToday,
    });
    const dates = days.filter(day => day.isCurrentMonth).map(day => day.date);

    assert.equal(days.length, 35);
    assert.equal(days[0].isEmpty, true);
    assert.equal(days[4].date, '2024-02-01');
    assert.equal(dates.length, 29);
    assert.equal(dates.at(-1), '2024-02-29');
});

test('keeps the six-row calendar stable and does not leak days into another month', () => {
    const days = buildBookingMonthGrid(2025, 1, {
        minDate: '2025-02-01',
        today: new Date(2025, 1, 1),
        rows: 6,
    });

    assert.equal(days.length, 42);
    assert.equal(days.filter(day => day.isCurrentMonth).length, 28);
    assert.equal(days.some(day => day.date === '2025-03-01'), false);
});

test('disables check-in and check-out dates that violate sale bounds and minimum nights', () => {
    const checkInMonth = buildBookingMonthGrid(2024, 1, {
        minDate: '2024-02-10',
        maxDate: '2024-02-23',
        minNights: 3,
        today: fixedToday,
    });
    const checkInDay = date => checkInMonth.find(day => day.date === date);

    assert.equal(checkInDay('2024-02-09').disabled, true);
    assert.equal(checkInDay('2024-02-20').disabled, false);
    assert.equal(checkInDay('2024-02-21').disabled, true);
    assert.equal(checkInDay('2024-02-23').disabled, true);

    const checkOutMonth = buildBookingMonthGrid(2024, 1, {
        minDate: '2024-02-10',
        maxDate: '2024-02-23',
        minNights: 3,
        checkInDate: '2024-02-20',
        today: fixedToday,
    });
    const checkOutDay = date => checkOutMonth.find(day => day.date === date);

    assert.equal(checkOutDay('2024-02-22').disabled, true);
    assert.equal(checkOutDay('2024-02-23').disabled, false);
});

test('adult-only policy rejects child and infant counts in the shared guest limits', () => {
    const state = createBookingState(normalizeBookingConfig({ guestPolicy: 'adults-only' }));

    assert.equal(state.config.guestPolicy, 'adults-only');
    assert.equal(state.config.guestLimits.kidsMax, 0);
    assert.equal(state.config.guestLimits.infantsMax, 0);
    state.adjustGuests(state.activeMode, 'kids', 1);
    state.adjustGuests(state.activeMode, 'infants', 1);
    assert.equal(state.draft().kids, 0);
    assert.equal(state.draft().infants, 0);
});

test('corporate destination is required and becomes shared selection state', () => {
    const state = createBookingState(normalizeBookingConfig({
        destinationSelection: 'required',
        destinations: [{ value: 'cancun', label: 'Garza Blanca Cancun' }],
    }));
    const hero = bindBookingComponent({}, state);
    const mobile = bindBookingComponent({}, state);

    assert.equal(state.hasRequiredDestination(), false);
    assert.equal(hero.selectedResort, '');
    hero.selectedResort = 'cancun';
    assert.equal(mobile.selectedResort, 'cancun');
    assert.equal(mobile.selectedResortName, 'Garza Blanca Cancun');
    assert.equal(state.hasRequiredDestination(), true);
});

test('date and guest fields stay synchronized between booking views', () => {
    const state = createBookingState();
    const hero = bindBookingComponent({}, state);
    const modal = bindBookingComponent({}, state);

    hero.checkInDate = '2027-03-10';
    hero.adults = 4;
    hero.currentMonth = 2;
    hero.currentYear = 2027;

    assert.equal(modal.checkInDate, '2027-03-10');
    assert.equal(modal.adults, 4);
    assert.equal(modal.currentMonth, 2);
    assert.equal(modal.currentYear, 2027);
});

test('supports both numeric-month and Date-month component bindings', () => {
    const state = createBookingState();
    const dateBasedView = bindBookingComponent({ currentMonth: new Date(2026, 10, 1) }, state);
    const numericView = bindBookingComponent({ currentMonth: 0 }, state);

    assert.equal(dateBasedView.currentMonth instanceof Date, true);
    dateBasedView.currentMonth = new Date(2026, 10, 1);
    assert.equal(dateBasedView.currentMonth.getMonth(), 10);
    numericView.currentMonth = 11;
    numericView.currentYear = 2026;
    assert.equal(dateBasedView.currentMonth.getMonth(), 11);
    assert.equal(dateBasedView.currentMonth.getFullYear(), 2026);
});

test('lifecycle removes event handlers on destroy and is safe to destroy twice', () => {
    const target = new EventTarget();
    const lifecycle = createBookingLifecycle();
    let calls = 0;
    lifecycle.listen(target, 'booking-test', () => calls++);

    target.dispatchEvent(new Event('booking-test'));
    lifecycle.destroy();
    lifecycle.destroy();
    target.dispatchEvent(new Event('booking-test'));

    assert.equal(calls, 1);
    assert.equal(lifecycle.destroyed, true);
});

test('shared middleware transport preserves engine, payload, and loader outcomes', async () => {
    const target = new EventTarget();
    const events = [];
    target.addEventListener('loading-start', () => events.push('start'));
    target.addEventListener('loading-stop', () => events.push('stop'));
    let request;
    const response = await postBookingRequest({ params: { DateIn: '2027-01-10' } }, {
        engine: 'roiback',
        middlewareBaseUrl: 'https://middleware.example.test',
        eventTarget: target,
        fetcher: async (url, options) => {
            request = { url, options };
            return { json: async () => ({ url: 'https://booking.example.test' }) };
        },
    });

    assert.equal(request.url, 'https://middleware.example.test/api/booking-url?engine=roiback');
    assert.deepEqual(JSON.parse(request.options.body), { params: { DateIn: '2027-01-10' } });
    assert.equal(response.url, 'https://booking.example.test');
    assert.deepEqual(events, ['start']);
});

test('shared middleware transport stops the loader for empty responses and failures', async () => {
    const target = new EventTarget();
    const events = [];
    target.addEventListener('loading-start', () => events.push('start'));
    target.addEventListener('loading-stop', () => events.push('stop'));

    await postBookingRequest({ params: {} }, {
        middlewareBaseUrl: 'https://middleware.example.test',
        eventTarget: target,
        fetcher: async () => ({ json: async () => ({}) }),
    });
    await assert.rejects(postBookingRequest({ params: {} }, {
        middlewareBaseUrl: 'https://middleware.example.test',
        eventTarget: target,
        fetcher: async () => ({ json: async () => { throw new SyntaxError('bad json'); } }),
    }), SyntaxError);

    assert.deepEqual(events, ['start', 'stop', 'start', 'stop']);
});

test('booking submissions start the redirect loader and keep it open for redirect responses', async () => {
    const previousFetch = globalThis.fetch;
    const previousWindow = globalThis.window;
    const previousDocument = globalThis.document;
    const events = [];
    const target = new EventTarget();
    target.addEventListener('loading-start', () => events.push('start'));
    target.addEventListener('loading-stop', () => events.push('stop'));

    try {
        globalThis.window = target;
        globalThis.document = { documentElement: { lang: 'en' } };
        globalThis.fetch = async () => ({ json: async () => ({ url: 'https://booking.example.test' }) });

        const response = await submitBookingRequest({
            checkInDate: '2027-01-10',
            checkOutDate: '2027-01-11',
            adults: 2,
        });

        assert.equal(response.url, 'https://booking.example.test');
        assert.deepEqual(events, ['start']);
    } finally {
        globalThis.fetch = previousFetch;
        if (previousWindow === undefined) delete globalThis.window;
        else globalThis.window = previousWindow;
        if (previousDocument === undefined) delete globalThis.document;
        else globalThis.document = previousDocument;
    }
});

test('booking service selects engine-specific hotel and currency from resort config', async () => {
    const previousFetch = globalThis.fetch;
    const previousWindow = globalThis.window;
    const previousDocument = globalThis.document;
    let request;
    const target = new EventTarget();
    const config = getResortBookingConfig(RESORT.SIERRA_LAGO, 'mascota');

    try {
        globalThis.window = Object.assign(target, {
            Alpine: { store: () => ({ config, selectedDestination: '' }) },
        });
        globalThis.document = { documentElement: { lang: 'es' } };
        globalThis.fetch = async (url, options) => {
            request = { url, payload: JSON.parse(options.body) };
            return { json: async () => ({ url: 'https://booking.example.test' }) };
        };

        await submitBookingRequest({
            engine: 'roiback',
            checkInDate: '2027-01-10',
            checkOutDate: '2027-01-11',
            adults: 2,
        });

        assert.match(request.url, /engine=roiback/);
        assert.equal(request.payload.params.hotelName, 'sl');
        assert.equal(request.payload.params.currency, 'mxn');
    } finally {
        globalThis.fetch = previousFetch;
        if (previousWindow === undefined) delete globalThis.window;
        else globalThis.window = previousWindow;
        if (previousDocument === undefined) delete globalThis.document;
        else globalThis.document = previousDocument;
    }
});
