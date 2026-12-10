import { AIRPORT_LOOKUP_STATE } from './constants.js';

export function beginAirportLookup(airport, query, { defaults = false } = {}) {
    const normalizedQuery = String(query || '');
    airport.requestId++;
    airport.query = normalizedQuery;
    if (airport.selected && airport.selected.label !== normalizedQuery) airport.selected = null;
    airport.results = [];

    if (!defaults && normalizedQuery.length < 2) {
        airport.status = AIRPORT_LOOKUP_STATE.IDLE;
        return null;
    }

    airport.status = defaults ? AIRPORT_LOOKUP_STATE.LOADING_DEFAULTS : AIRPORT_LOOKUP_STATE.SEARCHING;
    return airport.requestId;
}

export function resolveAirportLookup(airport, requestId, results, { defaults = false } = {}) {
    if (requestId !== airport.requestId) return false;
    const safeResults = Array.isArray(results) ? results : [];
    airport.results = safeResults;
    if (defaults) airport.defaults = safeResults;
    airport.status = safeResults.length > 0 ? AIRPORT_LOOKUP_STATE.RESULTS : AIRPORT_LOOKUP_STATE.EMPTY;
    return true;
}

export function failAirportLookup(airport, requestId, { defaults = false } = {}) {
    if (requestId !== airport.requestId) return false;
    airport.results = [];
    if (defaults) airport.defaults = [];
    airport.status = AIRPORT_LOOKUP_STATE.ERROR;
    return true;
}

export function selectAirport(airport, city) {
    if (!city?.code || !city?.label) return false;
    airport.requestId++;
    airport.query = city.label;
    airport.selected = { code: city.code, label: city.label };
    airport.status = AIRPORT_LOOKUP_STATE.SELECTED;
    return true;
}
