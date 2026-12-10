export function createBookingLifecycle() {
    let destroyed = false;
    const cleanups = new Set();

    return {
        get destroyed() {
            return destroyed;
        },

        listen(target, eventName, handler, options) {
            if (destroyed || !target?.addEventListener) return () => {};
            target.addEventListener(eventName, handler, options);

            const cleanup = () => {
                target.removeEventListener(eventName, handler, options);
                cleanups.delete(cleanup);
            };
            cleanups.add(cleanup);
            return cleanup;
        },

        destroy() {
            if (destroyed) return;
            destroyed = true;
            for (const cleanup of [...cleanups]) cleanup();
        },
    };
}
