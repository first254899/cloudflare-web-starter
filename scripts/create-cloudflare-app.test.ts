import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

test("the generated SaaS guide prepares a lint-clean project after --no-install", {
  timeout: 60_000,
}, (t) => {
  const temporaryRoot = realpathSync(tmpdir());
  const sandbox = mkdtempSync(join(temporaryRoot, "cloudflare-starter-test-"));
  t.after(() => {
    assert.equal(dirname(sandbox), temporaryRoot);
    rmSync(sandbox, { recursive: true, force: true });
  });

  function run(args: string[], cwd: string) {
    const result = spawnSync(process.execPath, args, { cwd, encoding: "utf8" });
    if (result.error) throw result.error;
    assert.equal(
      result.status,
      0,
      `${args.join(" ")}\n${result.stdout}\n${result.stderr}`,
    );
  }

  const script = fileURLToPath(
    new URL("./create-cloudflare-app.ts", import.meta.url),
  );
  run([script, "sample-saas", "--profile", "saas", "--no-install"], sandbox);
  const project = join(sandbox, "sample-saas");
  assert.equal(existsSync(join(project, "node_modules")), false);
  assert.equal(
    existsSync(join(project, "scripts", "create-cloudflare-app.test.ts")),
    false,
  );
  const guide = readFileSync(join(project, "PROJECT.md"), "utf8");
  const setup = guide.match(
    /## Finish setup after --no-install\s+```sh\n([\s\S]+?)\n```/,
  );
  assert.ok(setup, "PROJECT.md must include the deferred setup commands");
  for (const command of setup[1].split("\n")) {
    const [runner, ...args] = command.split(" ");
    assert.equal(runner, "bun");
    run(args, project);
  }
  run(["install", "--frozen-lockfile"], project);
  run(["run", "lint"], project);
});
