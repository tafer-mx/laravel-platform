import assert from 'node:assert/strict';
import test from 'node:test';

import { submitBookingRequest } from '../../resources/js/booking/service.js';

test('booking request preserves Sanctuary room filter and Garza PV hotel', async () => {
    const originalWindow = globalThis.window;
    const originalDocument = globalThis.document;
    const originalFetch = globalThis.fetch;
    let requestBody;

    globalThis.window = {
        Alpine: {
            store: () => ({
                config: {
                    hotelName: 'tafer-garza-vallarta',
                    hotelDisplayName: 'puerto-vallarta',
                    engine: 'paraty',
                    middlewareBaseUrl: 'https://middleware.example.test',
                },
            }),
        },
        dispatchEvent() {},
    };
    globalThis.document = { documentElement: { lang: 'en' } };
    globalThis.fetch = async (_url, options) => {
        requestBody = JSON.parse(options.body);
        return { json: async () => ({ url: 'https://booking.example.test' }) };
    };

    try {
        await submitBookingRequest({
            checkInDate: '2027-02-10',
            checkOutDate: '2027-02-12',
            adults: 2,
            roomFilter: 'sanctuary',
        });

        assert.equal(requestBody.params.hotelName, 'tafer-garza-vallarta');
        assert.equal(requestBody.params.roomFilter, 'sanctuary');
        assert.equal(requestBody.params.roomSearch, '');
    } finally {
        globalThis.window = originalWindow;
        globalThis.document = originalDocument;
        globalThis.fetch = originalFetch;
    }
});
