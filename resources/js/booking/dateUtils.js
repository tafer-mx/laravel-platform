export const startOfDay = date => new Date(date.getFullYear(), date.getMonth(), date.getDate());

export function parseDateValue(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : null;
}

export function formatDateValue(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

export function addDays(date, days) {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
}

export function parseEffectiveDate(value) {
    const date = parseDateValue(value);
    return date ? startOfDay(date) : null;
}

export function nightsBetween(checkInValue, checkOutValue) {
    const checkIn = parseDateValue(checkInValue);
    const checkOut = parseDateValue(checkOutValue);
    return checkIn && checkOut && checkOut > checkIn
        ? Math.ceil((checkOut - checkIn) / 86400000)
        : 0;
}
