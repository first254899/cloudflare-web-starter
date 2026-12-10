# Optional utility recipes

Use these in generated projects when the feature calls for them. Keep the base install unchanged.

## Turnstile and email

For a form using Turnstile, send the browser token to the Worker with the form submission. The Worker POSTs the token and its Worker-only secret to `https://challenges.cloudflare.com/turnstile/v0/siteverify`, rejects a missing or unsuccessful verification, and checks the expected hostname and action. Use Cloudflare's documented test keys for local browser tests and inject a fake verification function in unit tests. Use server-side rate limiting as well. [Server-side validation](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/)

Expose a small email sender interface at the feature boundary and inject an in-memory test sender locally. For production, choose a verified sender/domain and a supported Worker-compatible email service, store its credentials in Worker secrets, and use bounded retries with idempotency. Authentication messages should be single purpose and avoid logging live tokens or recipients. [Cloudflare email bindings](https://developers.cloudflare.com/email-routing/email-workers/send-email-workers/)

## Cron Triggers

Add a `triggers.crons` schedule to the specific Wrangler environment and a `scheduled` handler on the Worker default export. Schedule UTC intervals intentionally. Use the scheduled time as an idempotency key and keep long operations in a queue.

```ts
async function scheduled(event: ScheduledController, env: Env) {
  await enqueueDailyWork(
    env,
    new Date(event.scheduledTime).toISOString().slice(0, 10),
  );
}
```

Run Wrangler locally with `--test-scheduled` and request `/cdn-cgi/handler/scheduled` on the dev server. [Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/)

## Internationalization

Install `i18next` and `react-i18next` in the web workspace. Initialize i18next with `initReactI18next`, `fallbackLng: "en"`, and versioned resource files. Render labels with `useTranslation()` and mirror the selected language to the document's `lang` attribute. Keep interpolation escaped by React and render user content as text.

## PWA

Add a web manifest and the application's own icons under `apps/web/public`. Add a service worker only when offline behavior is required. Register it over HTTPS or loopback, cache build-versioned static assets, omit authenticated API responses, and clear old asset caches in `activate`. Test no-network behavior and the upgrade that replaces a stale application shell.

## Zustand, React Hook Form, and Recharts

- **Zustand**. Add `zustand` in the web workspace and keep small client-only state in a feature store. Store API state in TanStack Query. Avoid persisting session material.
- **React Hook Form**. Add `react-hook-form` and `@hookform/resolvers` and set `useForm({ resolver: zodResolver(formSchema) })`. Expose accessible validation messages and validate again on the Worker.
- **Recharts**. Add `recharts` and its required React peers in the web workspace. Put `ResponsiveContainer` in a wrapper with a defined height. Keep a table or text summary available and send only aggregate data to client charts when rows contain sensitive information.
