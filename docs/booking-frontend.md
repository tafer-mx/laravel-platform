# Shared booking frontend

`resources/js/booking` is the shared booking domain source distributed with the Composer package. Vite in each resort compiles these imports into that resort's normal frontend assets; the browser does not load a remote microfrontend.

## Consumer contract

- Import the package once with `import * as Booking from '.../resources/js/index.js'`; use that namespace for the shared API instead of importing internal modules directly.
- Create one Alpine store with `Booking.createBookingState(pageConfig)` before `Alpine.start()`.
- Keep each resort's booking configuration in that resort application and pass the normalized configuration to the shared package. Use `bindBookingComponent(component, store, { config, mode })` from each booking view factory to bind dates, guests, resort selection, airports, calendar month, and in-flight submission state to the page store.
- Keep each resort's payload and tracking mapper beside its provider integration, and send it through the shared `postBookingRequest(payload, options)` transport so loader/error behavior stays consistent.
- Alpine calls a component's `destroy()` hook when it removes the component. Use `createBookingLifecycle().listen(...)` for global listeners and call `destroy()` from that hook.
- Keep Blade markup, localization, icons, and CSS in the resort. The shared calendar returns semantic day metadata only; each design system renders it with its own tokens and styles.

## Configuration

The normalized contract includes `brand`, `locale`, `guestPolicy` (`family` or `adults-only`), `guestLimits`, enabled `bookingModes` (`hotel-only`, `hotel-flight`), `destinations`, `destinationSelection` (`none`, `optional`, `required`), `provider`, and date bounds / minimum nights. Provider-specific settings such as `hotelName`, `hotelDisplayName`, `engine`, and `middlewareBaseUrl` stay in each resort's local configuration. A required destination starts unselected and blocks submission until the visitor selects one. Resort configuration can be overridden by page settings where needed.

## Calendar and verification

`buildBookingMonthGrid(year, month, options)` is the common month and date-boundary generator. It uses local calendar dates, Sunday-first alignment by default, complete leap-year month lengths, explicit bounds, and minimum-stay rules. Rendered month headings remain localized in the host.

Run the shared domain checks with `node --test tests/js/booking.test.mjs` from the package root. Consumer JavaScript imports `vendor/tafer-mx/laravel-platform/resources/js`; for local development, link the checkout with the existing `composer platform:local` command. Production builds require a published Composer version containing the imported modules.
