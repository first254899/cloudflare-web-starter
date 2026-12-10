import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";
import { drizzle } from "drizzle-orm/d1";
import * as schema from "../../db/auth.schema";

export type AuthBindings = Env &
  Partial<
    Record<
      | "BETTER_AUTH_SECRET"
      | "GOOGLE_CLIENT_ID"
      | "GOOGLE_CLIENT_SECRET"
      | "GITHUB_CLIENT_ID"
      | "GITHUB_CLIENT_SECRET",
      string
    >
  >;

export function trustedOrigins(env: AuthBindings) {
  return [
    new URL(env.BETTER_AUTH_URL).origin,
    ...env.FRONTEND_ORIGINS.split(",")
      .map((origin) => origin.trim())
      .filter(Boolean),
  ];
}

export function createAuth(env: AuthBindings) {
  if (!env.BETTER_AUTH_SECRET || env.BETTER_AUTH_SECRET.length < 32) {
    throw new Error(
      "Configure BETTER_AUTH_SECRET using a randomly generated secret of 32 or more characters.",
    );
  }
  const baseURL = new URL(env.BETTER_AUTH_URL);
  return betterAuth({
    baseURL: baseURL.origin,
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(drizzle(env.DB), { provider: "sqlite", schema }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 12,
      maxPasswordLength: 128,
    },
    trustedOrigins: trustedOrigins(env),
    user: {
      additionalFields: {
        role: { type: ["user", "admin"], input: false, defaultValue: "user" },
      },
    },
    advanced: { useSecureCookies: baseURL.protocol === "https:" },
    socialProviders: {
      ...(env.GOOGLE_CLIENT_ID &&
        env.GOOGLE_CLIENT_SECRET && {
          google: {
            clientId: env.GOOGLE_CLIENT_ID,
            clientSecret: env.GOOGLE_CLIENT_SECRET,
          },
        }),
      ...(env.GITHUB_CLIENT_ID &&
        env.GITHUB_CLIENT_SECRET && {
          github: {
            clientId: env.GITHUB_CLIENT_ID,
            clientSecret: env.GITHUB_CLIENT_SECRET,
          },
        }),
    },
    rateLimit: { enabled: true, storage: "database" },
    logger: { disabled: true },
  });
}

export async function getSession(env: AuthBindings, headers: Headers) {
  return createAuth(env).api.getSession({ headers });
}
