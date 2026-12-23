import { BOOKING_MODE } from './constants.js';

/** String enum aligned with TAFER\Core\Enums\Resort. */
export const RESORT = Object.freeze({
    GARZA_BLANCA: 'garza-blanca',
    MOUSAI: 'mousai',
    VILLA_PALMAR_CANCUN: 'villa-palmar-cancun',
    SANCTUARY: 'sanctuary',
    SIERRA_LAGO: 'sierra-lago',
});

export const RESORT_LOCATION = Object.freeze({
    CANCUN: 'cancun',
    PUERTO_VALLARTA: 'puerto-vallarta',
    LOS_CABOS: 'los-cabos',
    MASCOTA: 'mascota',
    CORPORATE: 'corp',
});

function deepFreeze(value) {
    if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value;
    Object.values(value).forEach(deepFreeze);
    return Object.freeze(value);
}

/**
 * Resort and booking metadata observed in the Laravel consumers.
 * `regions` mirrors the PHP ResortRegion codes; `booking` contains the
 * JavaScript defaults and engine identifiers used by the booking package.
 */
export const RESORTS = deepFreeze({
    [RESORT.GARZA_BLANCA]: {
        slug: RESORT.GARZA_BLANCA,
        label: 'Garza Blanca',
        code: 'GB',
        parent: null,
        regions: {
            [RESORT_LOCATION.CANCUN]: {
                code: 'GBCN',
                label: { en: 'Garza Blanca Cancun', es: 'Garza Blanca Cancún' },
                booking: { hotelName: 'tafer-garza-blanca', hotelDisplayName: 'cancun' },
            },
            [RESORT_LOCATION.PUERTO_VALLARTA]: {
                code: 'GBPV',
                label: { en: 'Garza Blanca Puerto Vallarta', es: 'Garza Blanca Puerto Vallarta' },
                booking: { hotelName: 'tafer-garza-vallarta', hotelDisplayName: 'puerto-vallarta' },
            },
            [RESORT_LOCATION.LOS_CABOS]: {
                code: 'GBLC',
                label: { en: 'Garza Blanca Los Cabos', es: 'Garza Blanca Los Cabos' },
                booking: { hotelName: 'tafer-garza-los-cabos', hotelDisplayName: 'los-cabos' },
            },
        },
        booking: {
            guestPolicy: 'family',
            guestLimits: { adultsMax: 8, kidsMax: 4, infantsMax: 2, kidAgeMin: 4, kidAgeMax: 12 },
            bookingModes: [BOOKING_MODE.HOTEL_ONLY, BOOKING_MODE.HOTEL_FLIGHT],
            provider: 'tafer-middleware',
            defaultEngine: 'paraty',
            corporateDestinationSelection: 'required',
            corporateDestinationValues: [
                RESORT_LOCATION.CANCUN,
                RESORT_LOCATION.LOS_CABOS,
                RESORT_LOCATION.PUERTO_VALLARTA,
            ],
        },
    },
    [RESORT.MOUSAI]: {
        slug: RESORT.MOUSAI,
        label: 'Hotel Mousai',
        code: 'MS',
        parent: null,
        regions: {
            [RESORT_LOCATION.CANCUN]: {
                code: 'MSCN',
                label: { en: 'Mousai Cancun', es: 'Mousai Cancún' },
                booking: { hotelName: 'tafer-mousai', hotelDisplayName: 'cancun' },
            },
            [RESORT_LOCATION.PUERTO_VALLARTA]: {
                code: 'MSPV',
                label: { en: 'Mousai Puerto Vallarta', es: 'Mousai Puerto Vallarta' },
                booking: { hotelName: 'tafer-mousai-pv', hotelDisplayName: 'puerto-vallarta' },
            },
        },
        booking: {
            guestPolicy: 'adults-only',
            guestLimits: { adultsMax: 8, kidsMax: 0, infantsMax: 0 },
            bookingModes: [BOOKING_MODE.HOTEL_ONLY, BOOKING_MODE.HOTEL_FLIGHT],
            provider: 'tafer-middleware',
            defaultEngine: 'paraty',
            corporateDestinationSelection: 'required',
            corporateDestinationValues: [RESORT_LOCATION.CANCUN, RESORT_LOCATION.PUERTO_VALLARTA],
        },
    },
    [RESORT.VILLA_PALMAR_CANCUN]: {
        slug: RESORT.VILLA_PALMAR_CANCUN,
        label: 'Villa Palmar Cancun',
        code: 'VP',
        parent: null,
        regions: {
            [RESORT_LOCATION.CANCUN]: {
                code: 'VPCN',
                label: { en: 'Villa del Palmar Cancun', es: 'Villa del Palmar Cancún' },
                booking: { hotelName: 'tafer-villa-palmar', hotelDisplayName: 'Villa del Palmar Cancun' },
            },
            [RESORT_LOCATION.CORPORATE]: {
                code: 'VPCN',
                label: { en: 'Villa del Palmar Cancun', es: 'Villa del Palmar Cancún' },
                booking: { hotelName: 'tafer-villa-palmar', hotelDisplayName: 'Villa del Palmar Cancun' },
            },
        },
        booking: {
            guestPolicy: 'family',
            guestLimits: { adultsMax: 8, kidsMax: 4, infantsMax: 2, kidAgeMin: 4, kidAgeMax: 12 },
            bookingModes: [BOOKING_MODE.HOTEL_ONLY, BOOKING_MODE.HOTEL_FLIGHT],
            provider: 'tafer-middleware',
            defaultEngine: 'paraty',
            corporateDestinationSelection: 'none',
            corporateDestinationValues: [],
        },
    },
    [RESORT.SANCTUARY]: {
        slug: RESORT.SANCTUARY,
        label: 'Sanctuary',
        code: 'SNCTRY',
        parent: RESORT.GARZA_BLANCA,
        regions: {
            [RESORT_LOCATION.PUERTO_VALLARTA]: {
                code: 'SNCTRY',
                label: { en: 'Sanctuary', es: 'Sanctuary' },
                booking: { hotelDisplayName: 'sanctuary' },
            },
        },
        booking: {
            guestPolicy: 'family',
            guestLimits: { adultsMax: 8, kidsMax: 4, infantsMax: 2, kidAgeMin: 4, kidAgeMax: 12 },
            bookingModes: [BOOKING_MODE.HOTEL_ONLY, BOOKING_MODE.HOTEL_FLIGHT],
            provider: 'tafer-middleware',
            defaultEngine: 'paraty',
            hotelNamesByMode: {
                [BOOKING_MODE.HOTEL_ONLY]: 'tafer-garza-sanctuary',
                [BOOKING_MODE.HOTEL_FLIGHT]: 'tafer-garza-vallarta',
            },
            corporateDestinationSelection: 'none',
            corporateDestinationValues: [],
        },
    },
    [RESORT.SIERRA_LAGO]: {
        slug: RESORT.SIERRA_LAGO,
        label: 'Sierra Lago Resort & Spa',
        code: 'SL',
        parent: null,
        regions: {
            [RESORT_LOCATION.MASCOTA]: {
                code: 'SLPV',
                label: { en: 'Mascota', es: 'Mascota' },
                booking: { hotelName: 'tafer-sierra', hotelDisplayName: 'Sierra Lago' },
            },
            [RESORT_LOCATION.PUERTO_VALLARTA]: {
                code: 'SLPV',
                label: { en: 'Puerto Vallarta', es: 'Puerto Vallarta' },
                booking: { hotelName: 'tafer-sierra', hotelDisplayName: 'Sierra Lago' },
            },
        },
        booking: {
            guestPolicy: 'family',
            guestLimits: { adultsMax: 8, kidsMax: 4, infantsMax: 2, kidAgeMin: 4, kidAgeMax: 12 },
            bookingModes: [BOOKING_MODE.HOTEL_ONLY],
            provider: 'tafer-middleware',
            defaultEngine: 'paraty',
            corporateDestinationSelection: 'none',
            corporateDestinationValues: [],
            engines: {
                paraty: { hotelName: 'tafer-sierra' },
                roiback: {
                    hotelName: 'sl',
                    currencyByLocale: { en: 'usd', es: 'mxn' },
                },
            },
        },
    },
});

export function getResort(resortSlug) {
    return RESORTS[resortSlug] || null;
}

export function getResortDestinations(resortSlug, locale = 'en') {
    const resort = getResort(resortSlug);
    const values = resort?.booking?.corporateDestinationValues || [];

    return values.map(locationSlug => {
        const region = resort.regions[locationSlug];
        if (!region?.booking?.hotelName) return null;

        return {
            value: locationSlug,
            label: region.label[locale] || region.label.en,
            code: region.code,
            ...region.booking,
        };
    }).filter(Boolean);
}

export function getResortBookingConfig(resortSlug, locationSlug = null, { engine, mode, locale = 'en' } = {}) {
    const resort = getResort(resortSlug);
    if (!resort?.booking) return null;

    const booking = resort.booking;
    const region = locationSlug ? resort.regions[locationSlug] : null;
    const selectedEngine = engine || booking.defaultEngine;
    const selectedMode = mode || booking.bookingModes[0];
    const engineConfig = booking.engines?.[selectedEngine] || {};
    const isCorporate = locationSlug === RESORT_LOCATION.CORPORATE;
    const corporateDestinations = isCorporate ? getResortDestinations(resortSlug, locale) : [];

    return {
        brand: resort.slug,
        brandLabel: resort.label,
        resortCode: resort.code,
        location: locationSlug,
        locationLabel: region?.label[locale] || region?.label.en || null,
        regionCode: region?.code || null,
        guestPolicy: booking.guestPolicy,
        allowChildren: booking.guestPolicy !== 'adults-only',
        guestLimits: { ...booking.guestLimits },
        bookingModes: [...booking.bookingModes],
        hotelNamesByMode: { ...(booking.hotelNamesByMode || {}) },
        provider: booking.provider,
        engine: selectedEngine,
        engineConfigurations: booking.engines || {},
        hotelName: booking.hotelNamesByMode?.[selectedMode] || engineConfig.hotelName || region?.booking?.hotelName || null,
        hotelDisplayName: region?.booking?.hotelDisplayName || resort.label,
        destinationSelection: isCorporate ? booking.corporateDestinationSelection : 'none',
        destinations: corporateDestinations,
    };
}
