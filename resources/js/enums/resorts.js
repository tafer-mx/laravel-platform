/** String enum aligned with TAFER\\Core\\Enums\\Resort. */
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
 * Shared resort identity and region metadata, independent of any frontend
 * feature. Region codes and parents mirror TAFER\\Core\\Enums\\Resort.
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
            },
            [RESORT_LOCATION.PUERTO_VALLARTA]: {
                code: 'GBPV',
                label: { en: 'Garza Blanca Puerto Vallarta', es: 'Garza Blanca Puerto Vallarta' },
            },
            [RESORT_LOCATION.LOS_CABOS]: {
                code: 'GBLC',
                label: { en: 'Garza Blanca Los Cabos', es: 'Garza Blanca Los Cabos' },
            },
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
            },
            [RESORT_LOCATION.PUERTO_VALLARTA]: {
                code: 'MSPV',
                label: { en: 'Mousai Puerto Vallarta', es: 'Mousai Puerto Vallarta' },
            },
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
            },
            [RESORT_LOCATION.CORPORATE]: {
                code: 'VPCN',
                label: { en: 'Villa del Palmar Cancun', es: 'Villa del Palmar Cancún' },
            },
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
            },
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
            },
            [RESORT_LOCATION.PUERTO_VALLARTA]: {
                code: 'SLPV',
                label: { en: 'Puerto Vallarta', es: 'Puerto Vallarta' },
            },
        },
    },
});

export function getResort(resortSlug) {
    return RESORTS[resortSlug] || null;
}

export function getResortRegion(resortSlug, locationSlug) {
    return getResort(resortSlug)?.regions?.[locationSlug] || null;
}
