import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  baseURL: __API_ORIGIN__ || window.location.origin,
  fetchOptions: { credentials: "include" },
});
