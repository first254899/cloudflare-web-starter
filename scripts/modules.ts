import { existsSync, lstatSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";

type Json = Record<string, unknown>;

export interface Module {
  id: string;
  requires?: string[];
  api?: string;
  web?: string;
  worker?: string[];
  handlers?: string[];
  migration?: Record<string, unknown>;
  dependencies?: Record<string, Record<string, string>>;
  scripts?: Record<string, string>;
  overrides?: Record<string, Record<string, string>>;
  wrangler?: Record<string, Record<string, unknown>>;
}

export function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

export function resolveModules(root: string, requested: string[]): Module[] {
  const catalog = new Map<string, Module>();
  for (const entry of readdirSync(join(root, "modules"), {
    withFileTypes: true,
  })) {
    if (!entry.isDirectory()) continue;
    const module = readJson<Module>(
      join(root, "modules", entry.name, "module.json"),
    );
    if (module.id !== entry.name)
      throw new Error(`Invalid module manifest: ${entry.name}`);
    catalog.set(module.id, module);
  }
  const result = new Map<string, Module>();
  const active = new Set<string>();
  function visit(id: string) {
    if (result.has(id)) return;
    if (active.has(id)) throw new Error(`Circular module dependency: ${id}`);
    const module = catalog.get(id);
    if (!module)
      throw new Error(
        `Unknown module "${id}". Available: ${[...catalog.keys()].join(", ")}`,
      );
    active.add(id);
    for (const dependency of module.requires ?? []) visit(dependency);
    active.delete(id);
    result.set(id, module);
  }
  for (const id of requested) visit(id);
  return [...result.values()];
}

function within(root: string, path: string) {
  const absolute = resolve(root, path);
  const rel = relative(root, absolute);
  if (!rel || rel === ".." || rel.startsWith(`..${sep}`)) {
    throw new Error(`Path outside project: ${path}`);
  }
  let current = absolute;
  while (current !== root) {
    try {
      if (lstatSync(current).isSymbolicLink())
        throw new Error(`Symlink in module path: ${rel}`);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
    current = dirname(current);
  }
  return absolute;
}

export function filesUnder(path: string): string[] {
  return readdirSync(path, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isSymbolicLink())
      throw new Error(`Unexpected symlink: ${entry.name}`);
    return entry.isDirectory()
      ? filesUnder(join(path, entry.name))
      : [join(path, entry.name)];
  });
}

function mergeNamed(target: Json, entries: Json, label: string) {
  for (const [key, value] of Object.entries(entries)) {
    if (key in target && target[key] !== value)
      throw new Error(`Conflicting ${label}: ${key}`);
    target[key] = value;
  }
}

function bindingKey(value: unknown) {
  const binding = value as {
    binding?: string;
    name?: string;
    tag?: string;
    queue?: string;
  };
  return binding.binding ?? binding.name ?? binding.tag ?? binding.queue;
}

function mergeWrangler(target: Json, patch: Json) {
  for (const [key, value] of Object.entries(patch)) {
    if (Array.isArray(value)) {
      target[key] ??= [];
      const current = target[key] as unknown[];
      for (const entry of value) {
        if (current.some((item) => bindingKey(item) === bindingKey(entry))) {
          throw new Error(
            `Conflicting Wrangler entry in ${key}: ${bindingKey(entry)}`,
          );
        }
        current.push(entry);
      }
    } else if (
      key === "vars" ||
      key === "durable_objects" ||
      key === "queues"
    ) {
      target[key] ??= {};
      const section = target[key] as Json;
      if (key === "vars") mergeNamed(section, value as Json, key);
      else mergeWrangler(section, value as Json);
    } else {
      mergeNamed(target, { [key]: value }, "Wrangler field");
    }
  }
}

export function planModules(source: string, root: string, requested: string[]) {
  const changes = new Map<string, string>();
  const statePath = within(root, ".starter-modules.json");
  const installed = existsSync(statePath) ? readJson<string[]>(statePath) : [];
  const modules = resolveModules(source, requested).filter(
    ({ id }) => !installed.includes(id),
  );
  const json = new Map<string, Json>();
  function editJson(path: string) {
    const absolute = within(root, path);
    let data = json.get(absolute);
    if (!data) {
      const planned = changes.get(absolute);
      data = planned ? (JSON.parse(planned) as Json) : readJson<Json>(absolute);
      json.set(absolute, data);
    }
    return data;
  }
  function insert(path: string, anchor: string, content: string) {
    const absolute = within(root, path);
    const original = changes.get(absolute) ?? readFileSync(absolute, "utf8");
    if (!original.includes(anchor))
      throw new Error(`Missing module anchor in ${path}`);
    changes.set(
      absolute,
      original.replace(anchor, () => `${content}\n${anchor}`),
    );
  }

  for (const module of modules) {
    const overlay = join(source, "modules", module.id, "overlay");
    for (const file of existsSync(overlay) ? filesUnder(overlay) : []) {
      const target = within(root, relative(overlay, file));
      if (existsSync(target) || changes.has(target))
        throw new Error(`Module would overwrite ${relative(root, target)}`);
      changes.set(target, readFileSync(file, "utf8"));
    }
    if (module.api) {
      const entry = "apps/api/src/optional.ts";
      const symbol = `install_${module.id.replaceAll("-", "_")}`;
      insert(
        entry,
        "// module imports",
        `import { install as ${symbol} } from "${module.api}";`,
      );
      insert(entry, "  // module installers", `  ${symbol}(app);`);
    }
    if (module.web) {
      const entry = "apps/web/src/optional.tsx";
      const symbol = `Routes_${module.id.replaceAll("-", "_")}`;
      insert(
        entry,
        "// module imports",
        `import { routes as ${symbol} } from "${module.web}";`,
      );
      insert(entry, "  // module routes", `  ...${symbol},`);
    }
    for (const line of module.worker ?? [])
      insert("apps/api/src/index.ts", "// worker exports", line);
    for (const line of module.handlers ?? [])
      insert("apps/api/src/index.ts", "  // worker events", line);
    for (const [workspace, dependencies] of Object.entries(
      module.dependencies ?? {},
    )) {
      const [path, section = "dependencies"] = workspace.split(":");
      const pkg = editJson(`${path}/package.json`);
      pkg[section] ??= {};
      mergeNamed(pkg[section] as Json, dependencies, section);
    }
    if (module.overrides) {
      const pkg = editJson("package.json");
      pkg.overrides ??= {};
      const current = pkg.overrides as Json;
      for (const [key, values] of Object.entries(module.overrides)) {
        current[key] ??= {};
        if (
          typeof current[key] !== "object" ||
          current[key] === null ||
          Array.isArray(current[key])
        ) {
          throw new Error(`Conflicting dependency override: ${key}`);
        }
        mergeNamed(current[key] as Json, values, "dependency override");
      }
    }
    if (module.migration) {
      const journal = editJson(
        "apps/api/drizzle/migrations/meta/_journal.json",
      );
      const entries = journal.entries as Json[];
      if (entries.length !== module.migration.idx) {
        throw new Error(
          "The Drizzle migration history diverged. Integrate the module schema and generate a migration with your project history.",
        );
      }
      entries.push(module.migration);
    }
    if (module.scripts)
      mergeNamed(
        editJson("package.json").scripts as Json,
        module.scripts,
        "root script",
      );
    if (module.wrangler) {
      const config = editJson("apps/api/wrangler.jsonc");
      const env = config.env as Record<string, Json>;
      for (const [scope, patch] of Object.entries(module.wrangler)) {
        mergeWrangler(scope === "local" ? config : env[scope], patch);
      }
    }
  }
  for (const [file, data] of json)
    changes.set(file, `${JSON.stringify(data, null, 2)}\n`);
  if (modules.length)
    changes.set(
      statePath,
      `${JSON.stringify([...installed, ...modules.map((module) => module.id)], null, 2)}\n`,
    );
  return { changes, modules };
}
