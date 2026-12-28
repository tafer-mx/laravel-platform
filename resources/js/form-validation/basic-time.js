const initializedRoots = new WeakSet();

export function initBasicTimeValidation(root = document) {
    if (!root || typeof root.querySelectorAll !== 'function') return;

    if (root.readyState === 'loading' && root.nodeType === 9) {
        root.addEventListener('DOMContentLoaded', () => initBasicTimeValidation(root), { once: true });
        return;
    }

    if (initializedRoots.has(root)) return;
    initializedRoots.add(root);

    const timeInputs = Array.from(root.querySelectorAll('[data-basic-time]'));

    timeInputs.forEach((input) => {
        const openPicker = () => {
            if (typeof input.showPicker === 'function') {
                try {
                    input.showPicker();
                } catch (_error) {
                    // No-op: some browsers restrict programmatic picker open.
                }
            }
        };

        input.addEventListener('pointerdown', () => {
            openPicker();
        });

        input.addEventListener('focus', openPicker);
        input.addEventListener('click', openPicker);
        input.addEventListener('keydown', (event) => {
            if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowDown') {
                openPicker();
            }
        });
    });
}

