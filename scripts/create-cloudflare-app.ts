import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { enableModules } from "./enable-modules";
import { readJson, resolveModules } from "./modules";

const template = fileURLToPath(new URL("../", import.meta.url));
const profiles: Record<string, string[]> = {
  static: [],
  fullstack: [],
  saas: ["dashboard"],
  "ai-rag": ["rag-app"],
};
const ignore = new Set([
  ".git",
  "node_modules",
  ".wrangler",
  "dist",
  "test-results",
  "playwright-report",
  "worker-configuration.d.ts",
]);
const names = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const reserved = /^(?:con|prn|aux|nul|com[0-9]|lpt[0-9])$/i;
const templateEntries = [
  ".gitattributes",
  ".gitignore",
  ".github",
  "AGENTS.md",
  "ARCHITECTURE.md",
  "README.md",
  "SPEC.md",
  "TASKS.md",
  "CHANGELOG.md",
  "LICENSE",
  "LICENSE.md",
  "apps",
  "packages",
  "docs",
  "modules",
  "examples",
  "skills",
  "scripts",
  "scaffolding",
  "e2e",
  "biome.json",
  "bun.lock",
  "package.json",
  "playwright.config.ts",
  "tsconfig.base.json",
  "tsconfig.json",
];

const help = `Usage: bun scripts/create-cloudflare-app.ts [name] [--profile static|fullstack|saas|ai-rag]
       [--modules d1,auth,...] [--dry-run] [--no-install]
Run without a name in a terminal to choose interactively.
Enable modules later with bun scripts/enable-modules.ts <module>.`;

function present(path: string) {
  try {
    lstatSync(path);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
    throw error;
  }
}

function copyTemplate(stage: string, staticOnly: boolean) {
  const omitted = new Set(
    staticOnly
      ? [
          "apps/api",
          "packages/shared",
          ".github/workflows/deploy-worker.yml",
          "e2e/health.spec.ts",
          "apps/web/src/features/health",
          "apps/web/src/pages/home.tsx",
        ]
      : [],
  );
  for (const entry of templateEntries) {
    const from = join(template, entry);
    if (!existsSync(from)) continue;
    cpSync(from, join(stage, entry), {
      recursive: true,
      force: false,
      errorOnExist: true,
      filter(path) {
        const name = basename(path);
        const relative = path.slice(template.length).replaceAll("\\", "/");
        if (
          ignore.has(name) ||
          omitted.has(relative) ||
          relative === "scripts/create-cloudflare-app.test.ts"
        )
          return false;
        if (
          /^\.(?:env|dev\.vars)(?:\.|$)/.test(name) &&
          !name.endsWith(".example")
        )
          return false;
        if (lstatSync(path).isSymbolicLink())
          throw new Error(`Template contains a symlink: ${relative}`);
        return true;
      },
    });
  }
  if (staticOnly)
    cpSync(join(template, "scaffolding/static"), stage, { recursive: true });
}

export async function main(args: string[]) {
  let name: string | undefined;
  let profile: string | undefined;
  let dryRun = false;
  let install = true;
  const modules: string[] = [];
  if (args.includes("--help")) {
    console.log(help);
    return;
  }
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--dry-run") dryRun = true;
    else if (arg === "--no-install") install = false;
    else if (arg === "--profile" || arg === "--modules") {
      const value = args[++i];
      if (!value || value.startsWith("-"))
        throw new Error(`Missing value for ${arg}`);
      if (arg === "--profile") profile = value;
      else modules.push(...value.split(",").map((item) => item.trim()));
    } else if (arg.startsWith("-") || name)
      throw new Error(`Unexpected argument: ${arg}`);
    else name = arg;
  }
  if (!name && process.stdin.isTTY && process.stdout.isTTY) {
    const prompt = createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    try {
      name = (await prompt.question("Project name? ")).trim();
      profile ??=
        (
          await prompt.question(
            "Profile [static / fullstack / saas / ai-rag] (fullstack)? ",
          )
        ).trim() || "fullstack";
      const extra = (
        await prompt.question("Extra modules (comma-separated, optional)? ")
      ).trim();
      if (extra) modules.push(...extra.split(",").map((item) => item.trim()));
    } finally {
      prompt.close();
    }
  }
  if (!name || !names.test(name) || reserved.test(name))
    throw new Error(
      "Use a valid project name with 1–63 lowercase letters, numbers, or internal hyphens.",
    );
  profile ??= "fullstack";
  if (!Object.hasOwn(profiles, profile))
    throw new Error(`Unknown profile: ${profile}`);
  if (profile === "static" && modules.length)
    throw new Error("Worker modules require a full-stack profile.");
  if (present(join(template, ".starter-modules.json")))
    throw new Error(
      "Run the scaffolder from a clean, unmodified template checkout.",
    );
  const selected = resolveModules(template, [
    ...profiles[profile],
    ...modules,
  ]).map(({ id }) => id);
  const target = resolve(name);
  if (present(target))
    throw new Error(`Project path already exists: ${target}`);
  console.log(
    `Project: ${target}\nProfile: ${profile}\nModules: ${selected.join(", ") || "none"}`,
  );
  if (dryRun) return;

  const parent = dirname(target);
  const stage = mkdtempSync(join(parent, ".cloudflare-starter-"));
  try {
    copyTemplate(stage, profile === "static");
    const rootPkg = join(stage, "package.json");
    const pkg = readJson<{
      name: string;
      scripts: Record<string, string>;
      workspaces: string[];
    }>(rootPkg);
    pkg.name = name;
    if (profile === "static") {
      delete pkg.scripts["dev:api"];
      delete pkg.scripts.test;
      pkg.scripts.dev = "bun run dev:web";
      pkg.scripts.typecheck =
        "bun run --filter @starter/web typecheck && tsc --noEmit";
      pkg.scripts.build = "bun run --filter @starter/web build";
      pkg.scripts.check = "bun run lint && bun run typecheck && bun run build";
      pkg.workspaces = ["apps/*"];
      const web = join(stage, "apps/web/package.json");
      const webPkg = readJson<{ dependencies: Record<string, string> }>(web);
      delete webPkg.dependencies["@starter/shared"];
      delete webPkg.dependencies["@tanstack/react-query"];
      writeFileSync(web, `${JSON.stringify(webPkg, null, 2)}\n`);
    }
    writeFileSync(rootPkg, `${JSON.stringify(pkg, null, 2)}\n`);
    const projectGuide = [
      `# ${name}`,
      "",
      `Profile: ${profile}`,
      "",
      `Modules: ${selected.join(", ") || "none"}`,
      "",
      ...(!install
        ? [
            "## Finish setup after --no-install",
            "",
            "```sh",
            "bun install",
            "bun x --no-install biome check --write .",
            "```",
            "",
          ]
        : []),
      "Run `bun run dev`. See the [starter guide](README.md) and [module catalog](docs/optional-modules.md).",
      "",
    ].join("\n");
    writeFileSync(join(stage, "PROJECT.md"), projectGuide);
    if (selected.length) enableModules(stage, selected, false, install);
    else if (
      install &&
      spawnSync(process.execPath, ["install"], { cwd: stage, stdio: "inherit" })
        .status !== 0
    ) {
      throw new Error(
        "Bun dependency installation failed. The destination was left untouched.",
      );
    }
    if (install) {
      const changed = [
        "package.json",
        "PROJECT.md",
        ...(profile === "static" ? ["apps/web/package.json"] : []),
      ];
      if (
        spawnSync(
          process.execPath,
          ["x", "--no-install", "biome", "check", "--write", ...changed],
          { cwd: stage, stdio: "inherit" },
        ).status !== 0
      ) {
        throw new Error("Could not format the generated project.");
      }
    }
    mkdirSync(target);
    for (const entry of readdirSync(stage)) {
      if (ignore.has(entry)) continue;
      cpSync(join(stage, entry), join(target, entry), {
        recursive: true,
        errorOnExist: true,
        force: false,
        filter: (path) => !ignore.has(basename(path)),
      });
    }
    if (
      install &&
      spawnSync(process.execPath, ["install", "--frozen-lockfile"], {
        cwd: target,
        stdio: "inherit",
      }).status !== 0
    ) {
      throw new Error(
        "The project was generated. Retry bun install --frozen-lockfile in the new project.",
      );
    }
    console.log(`Created ${name}. See ${join(target, "PROJECT.md")}.`);
  } finally {
    if (
      dirname(stage) === parent &&
      basename(stage).startsWith(".cloudflare-starter-")
    )
      rmSync(stage, { recursive: true, force: true });
  }
}

if (resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
