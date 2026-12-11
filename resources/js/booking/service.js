import { postBookingRequest } from './http.js';
let bookingSearchTracker = null;

export function setBookingSearchTracker(tracker) {
    bookingSearchTracker = typeof tracker === 'function' ? tracker : null;
}

export async function submitBookingRequest(params) {
    const childrenAges = params.childrenAgesArray ? params.childrenAgesArray() : [];
    const bookingState = window.Alpine?.store('booking');
    const bookingConfig = bookingState?.config || {};
    const selectedDestination = bookingConfig.destinations?.find(item => item.value === bookingState?.selectedDestination);
    const engine = params.engine || bookingConfig.engine || 'paraty';
    const engineConfig = bookingConfig.engineConfigurations?.[engine] || {};
    const destinationEngineConfig = selectedDestination?.engineConfigurations?.[engine] || {};
    const hotelName = params.hotelName || destinationEngineConfig.hotelName || engineConfig.hotelName || selectedDestination?.hotelName || bookingConfig.hotelName || bookingConfig.brand || '';
    const hotelDisplayName = params.hotelDisplayName || selectedDestination?.hotelDisplayName || bookingConfig.hotelDisplayName || hotelName;
    const lang = document.documentElement.lang || 'en';
    const currency = params.currency
        || destinationEngineConfig.currencyByLocale?.[lang]
        || engineConfig.currencyByLocale?.[lang]
        || bookingConfig.currencyByLocale?.[lang];

    bookingSearchTracker?.({
        flightHotel: params.flightHotel,
        origen: params.origin,
        hotel: hotelDisplayName,
        checkin: params.checkInDate,
        checkout: params.checkOutDate,
        noches: params.nights,
        adultos: params.adults,
        childrenAges,
        habitaciones: params.rooms || 1,
        promo: params.promoCode,
        tipoUsuario: params.isMember ? 'miembro' : 'normal',
    });

    const payload = {
        params: {
            DateIn: params.checkInDate,
            DateOut: params.checkOutDate,
            adultos: params.adults,
            childrenAges,
            hotelName,
            lang,
            promoCode: params.promoCode || '',
            roomSearch: params.roomSearch || params.roomSlug || '',
            flightHotel: params.flightHotel || '',
        },
    };
    if (params.roomFilter) payload.params.roomFilter = params.roomFilter;
    if (currency) payload.params.currency = currency;

    const middlewareBaseUrl = String(params.middlewareBaseUrl || bookingConfig.middlewareBaseUrl || import.meta.env?.VITE_MIDDLEWARE_BASE_URL || '').trim()
        || 'https://middleware.taferresorts.com';

    return postBookingRequest(payload, {
        engine,
        middlewareBaseUrl,
        eventTarget: window,
    });
}
