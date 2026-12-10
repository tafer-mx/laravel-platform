const defaultAirportsCache = new Map();
const defaultAirportsRequests = new Map();

function airportsEndpoint(baseUrl, locale) {
    const baseWithSlash = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
    const url = new URL('api/airports', baseWithSlash);
    url.searchParams.set('limit', '10');
    url.searchParams.set('lang', locale);
    return url;
}

async function requestAirports(url) {
    const response = await fetch(url.toString());
    if (!response.ok) throw new Error(`Airport lookup failed: ${response.status}`);
    const data = await response.json();
    return Array.isArray(data) ? data : [];
}

export function fetchDefaultAirports({ baseUrl, locale }) {
    const cacheKey = `${baseUrl}|${locale}`;
    if (defaultAirportsCache.has(cacheKey)) return Promise.resolve(defaultAirportsCache.get(cacheKey));
    if (defaultAirportsRequests.has(cacheKey)) return defaultAirportsRequests.get(cacheKey);

    const url = airportsEndpoint(baseUrl, locale);
    const request = requestAirports(url)
        .then(results => {
            defaultAirportsCache.set(cacheKey, results);
            return results;
        })
        .finally(() => defaultAirportsRequests.delete(cacheKey));

    defaultAirportsRequests.set(cacheKey, request);
    return request;
}

export function searchAirports({ baseUrl, locale, query }) {
    const url = airportsEndpoint(baseUrl, locale);
    url.searchParams.set('search', query);
    return requestAirports(url);
}
