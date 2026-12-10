import { healthSchema } from "@starter/shared";

export async function fetchHealth(signal: AbortSignal) {
  const response = await fetch(`${__API_ORIGIN__}/api/v1/health`, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(8_000)]),
  });
  if (!response.ok) throw new Error("API unavailable");
  return healthSchema.parse(await response.json());
}
