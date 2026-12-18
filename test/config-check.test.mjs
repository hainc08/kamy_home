import { test } from "node:test";
import assert from "node:assert/strict";
import { checkConfig } from "../local/config-check.mjs";

const PROD = { KAMY_ENV: "production", KAMY_SIGNUP: "invite", OWNER_EMAILS: "a@b.vn", KAMY_DB: "mysql", KAMY_DATA_DIR: "/x" };

test("production thiếu OWNER_EMAILS thì lỗi", () => {
  const { OWNER_EMAILS, ...env } = PROD;
  assert.ok(checkConfig(env).errors.some((e) => e.includes("OWNER_EMAILS")));
});
test("production cấm KAMY_AUTH=none", () => {
  assert.ok(checkConfig({ ...PROD, KAMY_AUTH: "none" }).errors.some((e) => e.includes("KAMY_AUTH")));
});
test("production phải KAMY_SIGNUP=invite", () => {
  assert.ok(checkConfig({ ...PROD, KAMY_SIGNUP: "open" }).errors.some((e) => e.includes("KAMY_SIGNUP")));
});
test("production phải dùng MySQL và có KAMY_DATA_DIR", () => {
  const { KAMY_DATA_DIR, ...env } = PROD;
  const r = checkConfig({ ...env, KAMY_DB: "file" });
  assert.ok(r.errors.some((e) => e.includes("KAMY_DB")));
  assert.ok(r.errors.some((e) => e.includes("KAMY_DATA_DIR")));
});
test("production đủ cấu hình thì không lỗi", () => {
  assert.deepEqual(checkConfig(PROD).errors, []);
});
test("demo KAMY_AUTH=none thiếu KAMY_NOINDEX chỉ cảnh báo", () => {
  const r = checkConfig({ KAMY_AUTH: "none" });
  assert.deepEqual(r.errors, []);
  assert.ok(r.warnings.some((w) => w.includes("KAMY_NOINDEX")));
});

test("production: config.json đặt auth none cũng bị chặn", async () => {
  const { checkConfig, effectiveEnv } = await import("../local/config-check.mjs");
  const env = effectiveEnv({ KAMY_ENV: "production", KAMY_SIGNUP: "invite", OWNER_EMAILS: "a@b.vn", KAMY_DB: "mysql", KAMY_DATA_DIR: "/d" }, { auth: "none" });
  assert.ok(checkConfig(env).errors.some((e) => /KAMY_AUTH=none/.test(e)));
  const env2 = effectiveEnv({ KAMY_ENV: "production", OWNER_EMAILS: "a@b.vn", KAMY_DB: "mysql", KAMY_DATA_DIR: "/d" }, { signup: "invite" });
  assert.equal(checkConfig(env2).errors.length, 0);
});
