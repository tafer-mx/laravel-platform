import { submitBookingRequest } from './service.js';

export function bookingCTA(props = {}) {
    return {
        roomSlug: props.roomSlug,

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
