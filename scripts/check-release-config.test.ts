import assert from "node:assert/strict";
import { test } from "node:test";
import { checkReleaseConfig } from "./check-release-config";

const fixture = () => ({
  env: {
    preview: {
      name: "preview-api",
      vars: { FRONTEND_ORIGINS: "https://preview.example.test" },
      r2_buckets: [{ bucket_name: "preview-files" }],
    },
    production: {
      name: "production-api",
      vars: { FRONTEND_ORIGINS: "https://app.example.test" },
      r2_buckets: [{ bucket_name: "production-files" }],
    },
  },
});

test("allows separately named, explicitly configured environments", () => {
  assert.doesNotThrow(() => checkReleaseConfig(fixture(), "preview"));
  assert.doesNotThrow(() => checkReleaseConfig(fixture(), "production"));
});

test("rejects placeholders and wildcard origins in the selected environment", () => {
  const config = fixture();
  config.env.production.vars.FRONTEND_ORIGINS =
    "https://replace-me.example.test";
  assert.throws(() => checkReleaseConfig(config, "production"), /placeholder/);
  config.env.production.vars.FRONTEND_ORIGINS = "*";
  assert.throws(() => checkReleaseConfig(config, "production"), /exact HTTPS/);
  assert.throws(
    () => checkReleaseConfig(config, "local"),
    /preview or production/,
  );
});

test("rejects reuse across release environments", () => {
  const config = fixture();
  config.env.production.r2_buckets[0].bucket_name = "preview-files";
  assert.throws(
    () => checkReleaseConfig(config, "preview"),
    /share a r2_buckets/,
  );
  config.env.production.vars.FRONTEND_ORIGINS = "https://preview.example.test";
  assert.throws(
    () => checkReleaseConfig(config, "preview"),
    /separate frontend origins/,
  );
});

test("rejects wildcard hostnames in frontend and auth origins", () => {
  const config = fixture();
  for (const origin of ["https://*.example.test", "https://%2A.example.test"]) {
    config.env.production.vars.FRONTEND_ORIGINS = origin;
    assert.throws(
      () => checkReleaseConfig(config, "production"),
      /exact HTTPS/,
    );
  }
  config.env.production.vars.FRONTEND_ORIGINS = "https://app.example.test";
  const vars = Object.assign(config.env.production.vars, {
    BETTER_AUTH_URL: "https://*.example.test",
  });
  assert.throws(
    () => checkReleaseConfig(config, "production"),
    /BETTER_AUTH_URL/,
  );
  vars.BETTER_AUTH_URL = "https://api.example.test";
  assert.doesNotThrow(() => checkReleaseConfig(config, "production"));
});

test("requires distinct auth URLs when both environments configure auth", () => {
  const config = fixture();
  const preview = Object.assign(config.env.preview.vars, {
    BETTER_AUTH_URL: "https://preview-api.example.test",
  });
  assert.doesNotThrow(() => checkReleaseConfig(config, "production"));
  const production = Object.assign(config.env.production.vars, {
    BETTER_AUTH_URL: "https://production-api.example.test",
  });
  assert.doesNotThrow(() => checkReleaseConfig(config, "preview"));
  assert.doesNotThrow(() => checkReleaseConfig(config, "production"));

  production.BETTER_AUTH_URL = preview.BETTER_AUTH_URL;
  for (const target of ["preview", "production"]) {
    assert.throws(
      () => checkReleaseConfig(config, target),
      /separate BETTER_AUTH_URL/,
    );
  }
});
