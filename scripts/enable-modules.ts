import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { planModules } from "./modules";

export function enableModules(
  root: string,
  names: string[],
  dryRun: boolean,
  install: boolean,
) {
  const { changes, modules } = planModules(root, root, names);
  if (!modules.length) {
    console.log("All selected modules are already present.");
    return;
  }
  console.log(`Modules: ${modules.map(({ id }) => id).join(", ")}`);
  for (const path of changes.keys()) console.log(`  ${relative(root, path)}`);
  if (dryRun) return;

  for (const [path, content] of changes) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
  }
  if (!install) return;
  const bun = process.execPath;
  if (
    spawnSync(bun, ["install"], { cwd: root, stdio: "inherit" }).status !== 0
  ) {
    throw new Error(
      "Bun install failed. Module files are present. Retry bun install after fixing the dependency error.",
    );
  }
  const files = [...changes.keys()].map((path) => relative(root, path));
  if (
    spawnSync(
      bun,
      ["x", "--no-install", "biome", "check", "--write", ...files],
      { cwd: root, stdio: "inherit" },
    ).status !== 0
  ) {
    throw new Error("Module formatting failed. Review the paths above.");
  }
}

if (resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const flags = new Set(args.filter((arg) => arg.startsWith("--")));
  const names = args.filter((arg) => !arg.startsWith("--"));
  try {
    if (
      !names.length ||
      [...flags].some((flag) => !["--dry-run", "--no-install"].includes(flag))
    ) {
      throw new Error(
        "Usage: bun scripts/enable-modules.ts <module> [...] [--dry-run] [--no-install]",
      );
    }
    enableModules(
      resolve("."),
      names,
      flags.has("--dry-run"),
      !flags.has("--no-install"),
    );
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
