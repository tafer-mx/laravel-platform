const DEFAULT_MIDDLEWARE_URL = 'https://middleware.taferresorts.com';

function dispatchLoading(eventTarget, eventName) {
    if (eventTarget?.dispatchEvent && typeof Event !== 'undefined') {
        eventTarget.dispatchEvent(new Event(eventName));
    }
}

export async function postBookingRequest(payload, {
    engine = 'paraty',
    middlewareBaseUrl = '',
    fetcher = globalThis.fetch,
    eventTarget = globalThis.window,
    loadingStarted = false,
} = {}) {
    if (!loadingStarted) dispatchLoading(eventTarget, 'loading-start');

    const configuredUrl = String(middlewareBaseUrl || import.meta.env?.VITE_MIDDLEWARE_BASE_URL || '').trim();
    const baseUrl = configuredUrl || DEFAULT_MIDDLEWARE_URL;

    try {
        const endpointUrl = new URL('/api/booking-url', baseUrl);
        endpointUrl.searchParams.set('engine', engine);

        const response = await fetcher(endpointUrl.toString(), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });
        const data = await response.json();

        if (!data?.url) dispatchLoading(eventTarget, 'loading-stop');
        return data;
    } catch (error) {
        dispatchLoading(eventTarget, 'loading-stop');
        throw error;
    }
}
