# Optional modules

Enable these capabilities in a project created from the template. Start with local Wrangler bindings and check Cloudflare quotas before provisioning. Each named Wrangler environment needs its own bindings, resource IDs, and secrets. Keep `remote` disabled for local development. Apply reviewed migrations to preview before production.

## D1 and Drizzle

1. From `apps/api`, run `bun add drizzle-orm` and `bun add -d drizzle-kit`.
2. Add a `d1_databases` entry to the top-level Wrangler config for local development. The example ID identifies an isolated local database. Use real, distinct IDs for remote environments only after provisioning is approved.

   ```json
   {
     "binding": "DB",
     "database_name": "starter-local",
     "database_id": "00000000-0000-0000-0000-000000000001",
     "migrations_dir": "drizzle"
   }
   ```

3. Define tables with `drizzle-orm/sqlite-core` in `src/db/schema.ts`. Within the Worker, add `DB: D1Database` to the Hono bindings and use `drizzle(c.env.DB)` from `drizzle-orm/d1` in the appropriate feature. Put the schema and migrations in `packages/database` once they need to be shared by multiple workspaces.
4. From `apps/api`, generate, review, and apply the migration locally. Commit the generated migration files and schema. Match Wrangler's migration pattern to the SQL layout emitted by the Drizzle Kit version you use.

   ```sh
   bun x --no-install drizzle-kit generate --dialect sqlite --schema ./src/db/schema.ts --out ./drizzle
   bun x --no-install wrangler d1 migrations apply DB --local
   ```

[Drizzle D1 setup](https://orm.drizzle.team/docs/sqlite/connect-cloudflare-d1) · [Wrangler D1 migrations](https://developers.cloudflare.com/d1/reference/migrations/)

## Better Auth

Build on D1 and Drizzle. Add `better-auth` and the supported Drizzle adapter to the API workspace. Configure Better Auth with the SQLite Drizzle adapter and generate its schema from the chosen plugins, then apply the schema through the D1 migration workflow. Mount the Hono handler at `/api/auth/*` for GET and POST and pass `c.req.raw`. Use environment bindings for the authentication secret and base URL. For local secrets, put the values in the ignored `apps/api/.dev.vars` file.

Use same-site frontend/API custom domains in production, such as `app.example.com` and `api.example.com`. Configure exact trusted origins, credentialed frontend requests and route-specific credentialed CORS for session endpoints. Keep Better Auth's CSRF checks enabled, enforce permissions in the Worker, and rate-limit sensitive routes. Test session cookies across origins, logout, unauthorized access, and rejected untrusted origins before release.

[Better Auth Drizzle adapter](https://better-auth.com/docs/adapters/drizzle) · [Better Auth with Hono](https://better-auth.com/docs/integrations/hono)

## R2

Add `r2_buckets: [{ "binding": "FILES", "bucket_name": "starter-files-local" }]` to the local Wrangler configuration. Add `FILES: R2Bucket` to Hono's bindings and call `c.env.FILES.get(key)` or `put(key, body)` from the feature. Authorize file access and validate upload type and size. Use a separate bucket for each deployed environment. Check R2's current free allowance and billing setup before enabling it. [R2 local development](https://developers.cloudflare.com/r2/local-development/)

## KV

Add `kv_namespaces: [{ "binding": "CACHE", "id": "00000000000000000000000000000001" }]` for local use. Add `CACHE: KVNamespace` to Hono's bindings and use it for read-heavy configuration or disposable caches. Set TTLs where data can expire and account for eventual consistency. Use separate namespace IDs for deployed environments. [Local bindings](https://developers.cloudflare.com/workers/local-development/local-data/)
