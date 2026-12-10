import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseConfigFileTextToJson } from "typescript";

type RecordData = Record<string, unknown>;
const bindings = [
  ["d1_databases", "database_id"],
  ["kv_namespaces", "id"],
  ["r2_buckets", "bucket_name"],
  ["workflows", "name"],
  ["vectorize", "index_name"],
] as const;

function bareHttps(raw: unknown) {
  if (typeof raw !== "string") return false;
  try {
    const url = new URL(raw);
    return (
      url.protocol === "https:" &&
      url.origin === raw &&
      !url.hostname.includes("*")
    );
  } catch {
    return false;
  }
}

function sections(config: RecordData, key: string, property: string) {
  return ((config[key] ?? []) as RecordData[]).map((entry) => entry[property]);
}

function shared(left: unknown[], right: unknown[]) {
  return left.some((value) => value !== undefined && right.includes(value));
}

function checkScope(name: string, config: RecordData) {
  const values = JSON.stringify(config);
  if (
    /replace-me|00000000-0000-0000-0000-00000000000[123]|0{31}[123]/i.test(
      values,
    )
  ) {
    throw new Error(
      `Replace placeholder origins and resource identifiers for ${name}.`,
    );
  }
  const vars = config.vars as RecordData | undefined;
  const origins =
    typeof vars?.FRONTEND_ORIGINS === "string"
      ? vars.FRONTEND_ORIGINS.split(",").map((origin) => origin.trim())
      : [];
  if (!origins.length || !origins.every(bareHttps))
    throw new Error(
      `Configure an exact HTTPS FRONTEND_ORIGINS allowlist for ${name}.`,
    );
  if (vars?.BETTER_AUTH_URL !== undefined && !bareHttps(vars.BETTER_AUTH_URL))
    throw new Error(`Use a bare HTTPS BETTER_AUTH_URL for ${name}.`);
}

export function checkReleaseConfig(config: RecordData, target: string) {
  if (!["preview", "production"].includes(target))
    throw new Error("Use preview or production.");
  const env = config.env as Record<string, RecordData> | undefined;
  const preview = env?.preview;
  const production = env?.production;
  if (
    !preview ||
    !production ||
    typeof preview.name !== "string" ||
    typeof production.name !== "string" ||
    preview.name === production.name
  ) {
    throw new Error("Set distinct Worker names for preview and production.");
  }
  checkScope(target, target === "preview" ? preview : production);
  const previewVars = preview.vars as RecordData | undefined;
  const productionVars = production.vars as RecordData | undefined;
  const previewAuth = previewVars?.BETTER_AUTH_URL;
  if (
    typeof previewAuth === "string" &&
    previewAuth === productionVars?.BETTER_AUTH_URL
  ) {
    throw new Error(
      "Preview and production must use separate BETTER_AUTH_URL values.",
    );
  }
  const left = previewVars?.FRONTEND_ORIGINS;
  const right = productionVars?.FRONTEND_ORIGINS;
  if (
    typeof left === "string" &&
    typeof right === "string" &&
    shared(
      left.split(",").map((value) => value.trim()),
      right.split(",").map((value) => value.trim()),
    )
  ) {
    throw new Error(
      "Preview and production must use separate frontend origins.",
    );
  }
  for (const [key, property] of bindings) {
    if (
      shared(
        sections(preview, key, property),
        sections(production, key, property),
      )
    )
      throw new Error(`Preview and production share a ${key} resource.`);
  }
  const queueNames = (scope: RecordData) =>
    Object.values((scope.queues ?? {}) as RecordData).flatMap((entries) =>
      (entries as RecordData[]).flatMap(({ queue, dead_letter_queue }) => [
        queue,
        dead_letter_queue,
      ]),
    );
  if (shared(queueNames(preview), queueNames(production)))
    throw new Error("Preview and production share a queue.");
}

if (resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)) {
  try {
    const file = "apps/api/wrangler.jsonc";
    const parsed = parseConfigFileTextToJson(file, readFileSync(file, "utf8"));
    if (parsed.error)
      throw new Error("Wrangler configuration could not be parsed.");
    checkReleaseConfig(parsed.config, process.argv[2]);
    console.log("Release config passed local validation.");
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
