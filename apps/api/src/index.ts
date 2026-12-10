import { app } from "./app";

// worker exports

export default {
  fetch: app.fetch,
  // worker events
} satisfies ExportedHandler<Env>;
