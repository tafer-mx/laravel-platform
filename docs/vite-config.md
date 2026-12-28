# Shared Vite configuration

This document is the source of truth for the Vite configuration shared by the
resort applications. Read it before changing `resources/js/vite.mjs` or a
consumer's `vite.config.js`.

## Architecture

`resources/js/vite.mjs` exports `createPlatformViteConfig()`. It owns the
defaults common to all resorts:

- the `@tafer/laravel-platform` alias;
- the Laravel Vite plugin;
- the Tailwind Vite plugin;
- the default inputs (`resources/css/app-new.css` and `resources/js/app.js`);
- `server.cors = true`.

Each resort keeps a small `vite.config.js`. The resort remains responsible for
loading its local Node dependencies and passes the plugin factories to the
shared helper:

```js
import { defineConfig } from 'vite';
import laravel from 'laravel-vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import { createPlatformViteConfig } from
    './vendor/tafer-mx/laravel-platform/resources/js/vite.mjs';

export default defineConfig(createPlatformViteConfig({
    laravelPlugin: laravel,
    tailwindPlugin: tailwindcss,
}));
```

The package does not import Vite, `laravel-vite-plugin`, or Tailwind itself.
Those are Node dependencies of each consumer, not Composer dependencies of
`laravel-platform`.

## Supported options

The helper accepts these options:

- `laravelPlugin`: required Laravel Vite plugin factory.
- `tailwindPlugin`: required Tailwind Vite plugin factory.
- `input`: optional Laravel Vite input list.
- `aliases`: additional aliases merged into the shared aliases.
- `laravelOptions`: extra options for the Laravel plugin.
- `tailwindOptions`: extra options for the Tailwind plugin.
- `server`: server overrides merged over the shared defaults.
- `resolve`: additional Vite resolve options and aliases.
- `plugins`: additional consumer-specific Vite plugins.
- Any remaining options are copied to the returned Vite configuration.

Use an override only when the behavior is genuinely specific to a consumer.
Do not duplicate the common plugins or the platform alias in resort configs.

## Local development

The local Composer workflow symlinks the package into each consumer:

```text
consumer/vendor/tafer-mx/laravel-platform
    -> ../laravel-platform
```

Run the consumer's local platform setup before starting Vite:

```bash
composer platform:local
npm run dev
```

`platform:local` is required when the package path changes, when a consumer
has a stale copied package, or when a new file such as `resources/js/vite.mjs`
is added to the package.

## Production and releases

The shared helper is distributed as part of the Composer package because it
lives under `resources/`, which is not excluded by `.gitattributes`.

Before deploying a consumer:

1. Publish a `laravel-platform` version containing the helper.
2. Update the consumer's `composer.json` constraint and `composer.lock`.
3. Confirm Composer installs a package that contains `resources/js/vite.mjs`.
4. Run the frontend build with the installed package, not with an accidental
   checkout-only path.

A consumer must not reference `vite.mjs` until the installed package version
contains it. The local symlink can hide a missing production release during
development.

## Safe extension rules

- Keep the shared helper framework-neutral apart from Vite plugin contracts.
- Keep resort-specific inputs, HMR hosts, and development server settings in
  the consumer config.
- Add a new shared default only when all consumers can safely use it.
- Prefer an explicit option over a resort-name conditional inside the helper.
- Do not add browser-only imports to `vite.mjs`; it runs in Node while Vite
  loads the configuration.
- Validate all four consumer configs after changing the helper.

Example validation from the workspace root:

```bash
for project in garzablanca-vallarta-be hotel-mousai sierra-lago-resort villa-palmar-cancun; do
    (cd "$project" && node --input-type=module -e \
        "const { default: config } = await import('./vite.config.js'); console.log(config.plugins.length)")
done
```
