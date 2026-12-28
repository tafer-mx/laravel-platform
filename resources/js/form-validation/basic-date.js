const initializedRoots = new WeakSet();

export function initBasicDateValidation(root = document) {
    if (!root || typeof root.querySelectorAll !== 'function') return;

    const doc = root.nodeType === 9 ? root : root.ownerDocument;
    if (!doc) return;

    if (doc.readyState === 'loading' && root === doc) {
        doc.addEventListener('DOMContentLoaded', () => initBasicDateValidation(doc), { once: true });
        return;
    }

    if (initializedRoots.has(root)) return;
    initializedRoots.add(root);

    const browserWindow = doc.defaultView ?? globalThis.window;
    const InputElement = browserWindow?.HTMLInputElement ?? globalThis.HTMLInputElement;
    const SelectElement = browserWindow?.HTMLSelectElement ?? globalThis.HTMLSelectElement;
    const CustomEventConstructor = browserWindow?.CustomEvent ?? globalThis.CustomEvent;

    const dateInputs = Array.from(root.querySelectorAll('[data-basic-date]'));

    if (!dateInputs.length) {
        return;
    }

    const TODAY_MIN_AGE_YEARS = 120;

    const startOfDay = (date) => {
        const d = new Date(date);
        d.setHours(0, 0, 0, 0);
        return d;
    };

    const toISODate = (date) => {
        const yyyy = date.getFullYear();
        const mm = String(date.getMonth() + 1).padStart(2, '0');
        const dd = String(date.getDate()).padStart(2, '0');
        return `${yyyy}-${mm}-${dd}`;
    };

    const parseISODate = (value) => {
        if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
            return null;
        }

        const parsed = new Date(`${value}T00:00:00`);
        if (Number.isNaN(parsed.getTime())) {
            return null;
        }

        return startOfDay(parsed);
    };

    const isInputOrSelect = (field) => {
        return field instanceof InputElement || field instanceof SelectElement;
    };

    const isTimeField = (field) => {
        const mode = normalizeMode(field.dataset.dateMode, field.name);
        return mode === 'time' || mode === 'appointment_time' || (field instanceof InputElement && field.type === 'time');
    };

    const addDays = (date, days) => {
        const d = startOfDay(date);
        d.setDate(d.getDate() + days);
        return d;
    };

    const addYears = (date, years) => {
        const d = startOfDay(date);
        d.setFullYear(d.getFullYear() + years);
        return d;
    };

    const readInt = (value) => {
        if (value === undefined || value === null || value === '') {
            return null;
        }

        const parsed = Number.parseInt(value, 10);
        return Number.isNaN(parsed) ? null : parsed;
    };

    const getErrorEl = (input) => {
        return input.closest('.basic-input-group')?.querySelector('[data-basic-date-error]') ?? null;
    };

    const showError = (input, message) => {
        const errorEl = getErrorEl(input);

        if (errorEl) {
            errorEl.textContent = message;
            errorEl.classList.remove('hidden');
        }

        input.classList.add('border-red-600');
        input.setAttribute('aria-invalid', 'true');
        input.setCustomValidity(message);
    };

    const hideError = (input) => {
        const errorEl = getErrorEl(input);

        if (errorEl) {
            errorEl.classList.add('hidden');
        }

        input.classList.remove('border-red-600');
        input.setAttribute('aria-invalid', 'false');
        input.setCustomValidity('');
    };

    const normalizeMode = (rawMode, fieldName = '') => {
        const mode = String(rawMode || '').trim().toLowerCase();
        const name = String(fieldName || '').trim().toLowerCase();

        if (mode === 'dob' || mode === 'birth' || mode === 'birthday') {
            return 'dob';
        }

        if (mode === 'arrival' || mode === 'inbound' || mode === 'checkin' || mode === 'check_in') {
            return 'arrival';
        }

        if (mode === 'departure' || mode === 'outbound' || mode === 'checkout' || mode === 'check_out') {
            return 'departure';
        }

        if (mode === 'appointment' || mode === 'spa_appointment') {
            return 'appointment';
        }

        if (mode === 'time' || mode === 'appointment_time') {
            return mode;
        }

        if (name.includes('arrival') || name.includes('check_in') || name.includes('checkin')) {
            return 'arrival';
        }

        if (name.includes('inbound')) {
            return 'arrival';
        }

        if (name.includes('departure') || name.includes('check_out') || name.includes('checkout')) {
            return 'departure';
        }

        if (name.includes('outbound')) {
            return 'departure';
        }

        if (name.includes('birth') || name.includes('dob') || name.includes('birthday')) {
            return 'dob';
        }

        if (name.includes('appointment')) {
            return 'appointment';
        }

        return 'generic';
    };

    const getFieldByName = (input, name) => {
        if (!name) {
            return null;
        }

        const escapeName = (raw) => {
            if (browserWindow?.CSS && typeof browserWindow?.CSS.escape === 'function') {
                return browserWindow?.CSS.escape(raw);
            }

            return raw.replace(/["\\]/g, '\\$&');
        };

        const escapedName = escapeName(name);

        const form = input.closest('form');
        if (form) {
            const formMatch = form.querySelector(`[name="${escapedName}"]`);
            if (isInputOrSelect(formMatch)) {
                return formMatch;
            }
        }

        const globalMatch = doc.querySelector(`[name="${escapedName}"]`);
        return isInputOrSelect(globalMatch) ? globalMatch : null;
    };

    const getFirstFieldByNames = (input, names) => {
        for (const name of names) {
            const field = getFieldByName(input, name);
            if (field) {
                return field;
            }
        }

        return null;
    };

    const getFieldByMode = (input, targetMode) => {
        const form = input.closest('form');
        const scope = form ?? root;
        const all = Array.from(scope.querySelectorAll('[data-basic-date]'));

        for (const candidate of all) {
            if (!isInputOrSelect(candidate) || candidate === input) {
                continue;
            }

            const candidateMode = normalizeMode(candidate.dataset.dateMode, candidate.name);
            if (candidateMode === targetMode) {
                return candidate;
            }
        }

        return null;
    };

    const resolveMinMax = (input) => {
        const mode = normalizeMode(input.dataset.dateMode, input.name);
        const staticMin = parseISODate(input.dataset.staticMin || '');
        const staticMax = parseISODate(input.dataset.staticMax || '');
        const minOffset = readInt(input.dataset.dateMinOffset) ?? 0;
        const maxOffset = readInt(input.dataset.dateMaxOffset);
        const today = startOfDay(new Date());

        let dynamicMin = null;
        let dynamicMax = null;

        if (mode === 'dob') {
            const ageMin = readInt(input.dataset.dateAgeMin);
            const ageMax = readInt(input.dataset.dateAgeMax) ?? TODAY_MIN_AGE_YEARS;

            dynamicMin = addYears(today, -ageMax);
            dynamicMax = ageMin !== null ? addYears(today, -ageMin) : today;
        }

        if (mode === 'arrival') {
            dynamicMin = addDays(today, minOffset);
            if (maxOffset !== null) {
                dynamicMax = addDays(today, maxOffset);
            }
        }

        if (mode === 'departure') {
            const linkedField = getFieldByMode(input, 'arrival')
                ?? getFirstFieldByNames(input, ['arrival_date', 'arrival', 'check_in', 'checkin_date']);
            const linkedDate = parseISODate(linkedField?.value || '');

            if (linkedDate) {
                const departureOffset = minOffset > 0 ? minOffset : 1;
                dynamicMin = addDays(linkedDate, departureOffset);
            } else {
                dynamicMin = addDays(today, minOffset > 0 ? minOffset : 1);
            }

            if (maxOffset !== null) {
                dynamicMax = addDays(today, maxOffset);
            }
        }

        if (mode === 'appointment') {
            const linkedStartField = getFieldByMode(input, 'arrival')
                ?? getFirstFieldByNames(input, ['arrival_date', 'arrival', 'check_in', 'checkin_date']);
            const linkedEndField = getFieldByMode(input, 'departure')
                ?? getFirstFieldByNames(input, ['departure_date', 'departure', 'check_out', 'checkout_date']);
            const linkedStartDate = parseISODate(linkedStartField?.value || '');
            const linkedEndDate = parseISODate(linkedEndField?.value || '');

            dynamicMin = linkedStartDate ?? addDays(today, minOffset);

            if (linkedEndDate) {
                dynamicMax = linkedEndDate;
            } else if (maxOffset !== null) {
                dynamicMax = addDays(today, maxOffset);
            }
        }

        if (mode === 'generic' && maxOffset !== null) {
            dynamicMax = addDays(today, maxOffset);
        }

        const finalMin = [staticMin, dynamicMin]
            .filter(Boolean)
            .sort((a, b) => a - b)
            .pop() ?? null;

        const finalMax = [staticMax, dynamicMax]
            .filter(Boolean)
            .sort((a, b) => a - b)[0] ?? null;

        return {
            min: finalMin,
            max: finalMax,
        };
    };

    const applyConstraints = (input) => {
        if (isTimeField(input) || !(input instanceof InputElement)) {
            return;
        }

        const { min, max } = resolveMinMax(input);

        if (min) {
            input.min = toISODate(min);
        } else {
            input.removeAttribute('min');
        }

        if (max) {
            input.max = toISODate(max);
        } else {
            input.removeAttribute('max');
        }
    };

    const autoClearIfNowInvalid = (input) => {
        if (isTimeField(input) || !(input instanceof InputElement)) {
            return;
        }

        const mode = normalizeMode(input.dataset.dateMode, input.name);

        if (mode !== 'departure' && mode !== 'appointment') {
            return;
        }

        if (!input.value) {
            return;
        }

        const selected = parseISODate(input.value);
        const min = parseISODate(input.min || '');
        const max = parseISODate(input.max || '');

        const isBeforeMin = min && selected && selected < min;
        const isAfterMax = max && selected && selected > max;
        const isUnparseable = !selected;

        if (isBeforeMin || isAfterMax || isUnparseable) {
            input.value = '';
            input.dataset.dateTouched = 'false';
            hideError(input);
        }
    };

    const validateInput = (input, options = {}) => {
        const { showRequired = false } = options;
        const value = input.value;
        const mode = normalizeMode(input.dataset.dateMode, input.name);
        const requiredMessage = input.dataset.dateErrorRequired || 'Please select a date.';
        const invalidMessage = input.dataset.dateErrorMessage || 'Please enter a valid date.';
        const minMessage = input.dataset.dateErrorMin || 'Please choose a later date.';
        const maxMessage = input.dataset.dateErrorMax || 'Please choose an earlier date.';
        const rangeMessage = input.dataset.dateErrorRange || 'The selected date is outside the allowed range.';

        if (isTimeField(input)) {
            if (!value) {
                if (input.required) {
                    if (showRequired) {
                        showError(input, requiredMessage);
                    } else {
                        hideError(input);
                    }
                    return false;
                }

                hideError(input);
                return true;
            }

            hideError(input);
            return true;
        }

        if (!value) {
            if (input.required) {
                if (showRequired) {
                    showError(input, requiredMessage);
                } else {
                    hideError(input);
                }
                return false;
            }

            hideError(input);
            return true;
        }

        // Clear previous custom validity before re-checking native constraints.
        input.setCustomValidity('');

        const selected = parseISODate(value);
        if (!selected || !input.checkValidity()) {
            showError(input, invalidMessage);
            return false;
        }

        const min = parseISODate(input.min || '');
        const max = parseISODate(input.max || '');

        if (min && selected < min) {
            showError(input, minMessage);
            return false;
        }

        if (max && selected > max) {
            showError(input, maxMessage);
            return false;
        }

        if (mode === 'departure') {
            const linkedField = getFieldByMode(input, 'arrival')
                ?? getFirstFieldByNames(input, ['arrival_date', 'arrival', 'check_in', 'checkin_date']);
            const linkedDate = parseISODate(linkedField?.value || '');

            if (linkedDate && selected <= linkedDate) {
                showError(input, rangeMessage);
                return false;
            }
        }

        if (mode === 'appointment') {
            const linkedStartField = getFieldByMode(input, 'arrival')
                ?? getFirstFieldByNames(input, ['arrival_date', 'arrival', 'check_in', 'checkin_date']);
            const linkedEndField = getFieldByMode(input, 'departure')
                ?? getFirstFieldByNames(input, ['departure_date', 'departure', 'check_out', 'checkout_date']);
            const linkedStartDate = parseISODate(linkedStartField?.value || '');
            const linkedEndDate = parseISODate(linkedEndField?.value || '');

            if (linkedStartDate && selected < linkedStartDate) {
                showError(input, rangeMessage);
                return false;
            }

            if (linkedEndDate && selected > linkedEndDate) {
                showError(input, rangeMessage);
                return false;
            }
        }

        hideError(input);
        return true;
    };

    const refreshAll = () => {
        dateInputs.forEach((input) => {
            applyConstraints(input);
            autoClearIfNowInvalid(input);
            validateInput(input, { showRequired: input.dataset.dateTouched === 'true' });
        });
    };

    dateInputs.forEach((input) => {
        if (input instanceof InputElement && input.min) {
            input.dataset.staticMin = input.min;
        }

        if (input instanceof InputElement && input.max) {
            input.dataset.staticMax = input.max;
        }

        applyConstraints(input);
        hideError(input);

        input.addEventListener('blur', () => {
            input.dataset.dateTouched = 'true';
            validateInput(input, { showRequired: true });
        });

        input.addEventListener('change', () => {
            input.dataset.dateTouched = 'true';
            validateInput(input, { showRequired: true });
            doc.dispatchEvent(new CustomEventConstructor('basic-date:changed'));
        });

        input.addEventListener('click', () => {
            if (input instanceof InputElement && typeof input.showPicker === 'function') {
                input.showPicker();
            }
        });
    });

    const forms = Array.from(new Set(dateInputs.map((input) => input.closest('form')).filter(Boolean)));
    forms.forEach((form) => {
        form.addEventListener('submit', (event) => {
            let hasError = false;

            dateInputs
                .filter((input) => input.closest('form') === form)
                .forEach((input) => {
                    input.dataset.dateTouched = 'true';
                    const isValid = validateInput(input, { showRequired: true });
                    if (!isValid) {
                        hasError = true;
                    }
                });

            if (hasError) {
                event.preventDefault();
            }
        });
    });

    doc.addEventListener('basic-date:changed', refreshAll);
}

