const initializedRoots = new WeakSet();

export function initBasicRadioValidation(root = document) {
    if (!root || typeof root.querySelectorAll !== 'function') return;

    if (root.readyState === 'loading' && root.nodeType === 9) {
        root.addEventListener('DOMContentLoaded', () => initBasicRadioValidation(root), { once: true });
        return;
    }

    if (initializedRoots.has(root)) return;
    initializedRoots.add(root);

    const radioGroups = Array.from(root.querySelectorAll('[data-basic-radio-group]'));

    const syncGroup = (radios, activeRadio) => {
        radios.forEach((radio) => {
            if (radio !== activeRadio) {
                radio.checked = false;
            }
        });
    };

    radioGroups.forEach((group) => {
        const radios = Array.from(group.querySelectorAll('[data-basic-radio-input]'));

        if (radios.length <= 1) {
            return;
        }

        const checkedRadios = radios.filter((radio) => radio.checked);

        if (checkedRadios.length > 1) {
            syncGroup(radios, checkedRadios[checkedRadios.length - 1]);
        }

        radios.forEach((radio) => {
            radio.addEventListener('change', () => {
                if (!radio.checked) {
                    return;
                }

                syncGroup(radios, radio);
            });
        });
    });
}

