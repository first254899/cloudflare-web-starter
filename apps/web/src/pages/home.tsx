import { Cloud, Terminal } from "lucide-react";
import { HealthStatus } from "@/features/health/health-status";

export function Home() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-14 sm:py-24">
      <div className="mb-6 inline-flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
        <Cloud aria-hidden="true" />
      </div>
      <h1 className="max-w-xl text-4xl leading-tight font-semibold tracking-tight sm:text-6xl">
        Cloudflare Web Starter
      </h1>
      <p className="mt-5 max-w-lg text-lg leading-relaxed text-muted-foreground">
        A React frontend on Cloudflare Pages and a Hono API on a separate
        Cloudflare Worker.
      </p>
      <div className="mt-10 grid gap-4 sm:grid-cols-[3fr_2fr]">
        <section
          aria-labelledby="worker-heading"
          className="rounded-xl border border-border bg-card p-5"
        >
          <h2 id="worker-heading" className="text-lg font-semibold">
            Worker status
          </h2>
          <p className="mt-1 mb-5 text-sm text-muted-foreground">
            <code>GET /api/v1/health</code>
          </p>
          <HealthStatus />
        </section>
        <section
          aria-labelledby="local-heading"
          className="rounded-xl border border-border bg-card p-5"
        >
          <h2 id="local-heading" className="text-lg font-semibold">
            Local development
          </h2>
          <p className="mt-1 mb-5 text-sm text-muted-foreground">
            Run both apps from the workspace root.
          </p>
          <div className="flex items-center gap-2 rounded-md bg-accent px-3 py-2.5 text-sm text-accent-foreground">
            <Terminal aria-hidden="true" className="size-4" />
            <code>bun run dev</code>
          </div>
        </section>
      </div>
    </main>
  );
}
