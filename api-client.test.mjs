import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
const source = ts.transpileModule(
  readFileSync(new URL("./data/api-client.ts", import.meta.url), "utf8"),
  {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  },
).outputText;
const { createApiClient } = await import(
  `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`
);
function mockApi(t) {
  const original = globalThis.fetch;
  const calls = [];
  const responses = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url, init });
    return responses.shift();
  };
  t.after(() => { globalThis.fetch = original; });
  return {
    calls,
    reply(status, body) {
      responses.push(new Response(JSON.stringify(body), { status }));
    },
  };
}

test("phone login, profile and logout use the retailer session cookie", async (t) => {
  const mock = mockApi(t);
  mock.reply(200, { success: true, data: {} });
  mock.reply(200, { success: true, data: { name: "Retailer" } });
  mock.reply(200, { success: true });
  const client = createApiClient("http://localhost:3000/api/retailer/");
  await client.request("login", { phone: "9999900002", password: "fixture" }, { public: true });
  assert.equal((await client.request("profile")).data.name, "Retailer");
  await client.request("logout", {});
  assert.deepEqual(mock.calls.map(({ url, init }) => [new URL(url).pathname, init.method, init.credentials]), [
    ["/api/retailer/login", "POST", "include"],
    ["/api/retailer/profile", "GET", "include"],
    ["/api/retailer/logout", "POST", "include"],
  ]);
  assert.deepEqual(JSON.parse(mock.calls[0].init.body), { phone: "9999900002", password: "fixture" });
});

test("backend messages survive and only protected 401s clear the local session", async (t) => {
  const mock = mockApi(t);
  const client = createApiClient("http://localhost:3000/api/retailer");
  let cleared = 0;
  client.onSignedOut(() => { cleared++; });
  mock.reply(401, { success: false, message: "Invalid phone number or password." });
  await assert.rejects(client.request("login", {}, { public: true }), { status: 401, message: "Invalid phone number or password." });
  assert.equal(cleared, 0);
  mock.reply(403, { success: false, message: "Your phone is not verified." });
  await assert.rejects(client.request("wallet"), { status: 403 });
  assert.equal(cleared, 0);
  mock.reply(401, { success: false, message: "Authentication required." });
  await assert.rejects(client.request("profile"), { status: 401 });
  assert.equal(cleared, 1);
});

test("retailer routes retain filters and reject unrelated or unsupported calls", async (t) => {
  const mock = mockApi(t);
  const client = createApiClient("http://localhost:3000/api/retailer");
  mock.reply(200, { success: true, data: [] });
  await client.request("wallet/ledger?page=2");
  assert.equal(new URL(mock.calls[0].url).search, "?page=2");
  for (const path of ["../admin", "wallet/topups", "transactions/123/gift-code", "refresh"]) {
    await assert.rejects(client.request(path), { status: 0 });
  }
  assert.equal(mock.calls.length, 1);
});

test("password reset uses the API's top-level verification value", async (t) => {
  const mock = mockApi(t);
  const client = createApiClient("http://localhost:3000/api/retailer");
  mock.reply(200, { success: true, encrypted_email: "reset-proof" });
  const result = await client.request("verify-reset-otp", { email: "retailer@example.test", otp: "123456" }, { public: true });
  assert.equal(result.encrypted_email, "reset-proof");
});
