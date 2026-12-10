import { addDays, formatDateValue, parseDateValue, parseEffectiveDate, startOfDay } from './dateUtils.js';

function atMonth(year, month) {
    return new Date(year, month, 1);
}

function normalizeBoundary(value) {
    if (value instanceof Date && !Number.isNaN(value.getTime())) return startOfDay(value);
    return parseEffectiveDate(value);
}

export function buildBookingMonthGrid(year, month, {
    minDate = null,
    maxDate = null,
    minNights = 1,
    checkInDate = '',
    checkOutDate = '',
    selectingCheckOut = null,
    today = startOfDay(new Date()),
    weekStartsOn = 0,
    rows = 'auto',
    isDateInRange = () => false,
} = {}) {
    const normalizedYear = Number(year);
    const normalizedMonth = Number(month);
    const firstDay = atMonth(normalizedYear, normalizedMonth);
    const daysInMonth = new Date(normalizedYear, normalizedMonth + 1, 0).getDate();
    const leadingCells = (firstDay.getDay() - weekStartsOn + 7) % 7;
    const min = normalizeBoundary(minDate) || startOfDay(new Date());
    const max = normalizeBoundary(maxDate);
    const minimumNights = Math.max(1, Number.parseInt(minNights, 10) || 1);
    const checkIn = parseDateValue(checkInDate);
    const checkOut = parseDateValue(checkOutDate);
    const isSelectingCheckOut = selectingCheckOut ?? Boolean(checkIn && !checkOut);
    const days = [];

    for (let index = 0; index < leadingCells; index++) {
        days.push(emptyCell(`empty-start-${normalizedYear}-${normalizedMonth}-${index}`));
    }

    for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(normalizedYear, normalizedMonth, day);
        const dateString = formatDateValue(date);
        const latestCheckIn = max ? addDays(max, -minimumNights) : null;
        const disabled = date < min
            || Boolean(max && date > max)
            || Boolean(isSelectingCheckOut && checkIn && date < addDays(checkIn, minimumNights))
            || Boolean(!isSelectingCheckOut && latestCheckIn && date > latestCheckIn);

        days.push({
            key: `${normalizedYear}-${normalizedMonth}-${day}`,
            day,
            date: dateString,
            selected: dateString === checkInDate || dateString === checkOutDate,
            inRange: isDateInRange(dateString),
            disabled,
            isCurrentMonth: true,
            isToday: date.getTime() === startOfDay(today).getTime(),
            isEmpty: false,
        });
    }

    const cellCount = rows === 6 ? 42 : Math.ceil(days.length / 7) * 7;
    while (days.length < cellCount) {
        days.push(emptyCell(`empty-end-${normalizedYear}-${normalizedMonth}-${days.length}`));
    }

    return days;
}

function emptyCell(key) {
    return {
        key,
        day: '',
        date: '',
        selected: false,
        inRange: false,
        disabled: true,
        isCurrentMonth: false,
        isToday: false,
        isEmpty: true,
    };
}

export function getBookingMonthLabel(date, locale) {
    return new Date(date.getFullYear(), date.getMonth(), 1)
        .toLocaleDateString(locale, { month: 'long', year: 'numeric' });
}
