import { submitBookingRequest } from './service.js';

export function bookingCTA(props = {}) {
    const normalize = value => typeof value === 'string'
        ? value.trim().toLowerCase().replace(/["']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
        : '';
    const roomSlug = normalize(props.roomSlug);
    const roomFilter = normalize(props.roomFilter);
    const isSanctuary = roomSlug === 'sanctuary' || roomFilter === 'sanctuary';

    return {
        roomSlug: isSanctuary ? '' : roomSlug,
        roomFilter: isSanctuary ? 'sanctuary' : roomFilter,

        submit() {
            const today = new Date();

            const checkIn = new Date(today);
            checkIn.setDate(today.getDate() + 15);

            const checkOut = new Date(today);
            checkOut.setDate(today.getDate() + 16);

            const formatDate = (date) => date.toISOString().split("T")[0];

            submitBookingRequest({
                checkInDate: formatDate(checkIn),
                checkOutDate: formatDate(checkOut),
                adults: 2,
                promoCode: "",
                roomSearch: this.roomSlug,
                roomFilter: this.roomFilter,
            }).then((response) => {
                if (response?.url) {
                    window.location.href = response.url;
                } else {
                    console.error("No URL returned from booking-url endpoint");
                }
            });
        },
    };
}
