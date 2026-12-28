import { fileURLToPath } from 'node:url';

// Agent guide: see ../../docs/vite-config.md before changing this helper.

const DEFAULT_INPUT = [
    'resources/css/app-new.css',
    'resources/js/app.js',
];

const PLATFORM_ENTRY = fileURLToPath(new URL('./index.js', import.meta.url));

/**
 * Build the shared Vite configuration used by the resort applications.
 *
 * Vite and its plugins remain dependencies of each consumer. The consumer
 * passes their factories here so this Composer package does not need to own a
 * second Node dependency tree.
 */
export function createPlatformViteConfig({
    laravelPlugin,
    tailwindPlugin,
    input = DEFAULT_INPUT,
    aliases = {},
    laravelOptions = {},
    tailwindOptions = {},
    server = {},
    resolve = {},
    plugins = [],
    ...rest
} = {}) {
    if (typeof laravelPlugin !== 'function') {
        throw new TypeError('createPlatformViteConfig requires laravelPlugin');
    }

    if (typeof tailwindPlugin !== 'function') {
        throw new TypeError('createPlatformViteConfig requires tailwindPlugin');
    }

    const { alias: resolveAliases = {}, ...resolveOptions } = resolve;

    return {
        ...rest,
        resolve: {
            ...resolveOptions,
            alias: {
                '@tafer/laravel-platform': PLATFORM_ENTRY,
                ...resolveAliases,
                ...aliases,
            },
        },
        plugins: [
            laravelPlugin({
                input,
                refresh: true,
                ...laravelOptions,
            }),
            tailwindPlugin(tailwindOptions),
            ...plugins,
        ],
        server: {
            cors: true,
            ...server,
        },
    };
}
