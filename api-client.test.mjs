import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import axios from "axios";
import ts from "typescript";

const source = ts.transpileModule(
  readFileSync(new URL("./api/baseAPI.ts", import.meta.url), "utf8"),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
).outputText;

function loadApi(platform = "android", baseURL = "http://localhost:3000/api/retailer") {
  const exports = {};
  const loadPackage = (name) => {
    if (name === "expo-constants") return {};
    if (name === "react-native") return { Platform: { OS: platform } };
    if (name === "axios") return axios;
    throw new Error(`Unexpected import ${name}`);
  };
  new Function("exports", "require", "__DEV__", "process", source)(
    exports, loadPackage, false, { env: { EXPO_PUBLIC_API_URL: baseURL } },
  );
  const calls = [];
  let response;
  exports.api.defaults.adapter = async (config) => {
    calls.push(config);
    if (!response) throw new axios.AxiosError("offline", "ERR_NETWORK", config);
    const result = { config, headers: {}, ...response };
    if (!config.validateStatus(result.status)) {
      throw new axios.AxiosError("HTTP error", "ERR_BAD_REQUEST", config, {}, result);
    }
    return result;
  };
  return {
    ...exports,
    calls,
    reply(status, data) {
      response = { status, data };
    },
  };
}

test("native login uses the retailer JWT contract; protected requests send Bearer auth", async () => {
  const { api, calls, reply } = loadApi();
  reply(200, { success: true, data: { token: "fixture" } });
  const login = await api.post("/login", {
    phone: "9999900002", password: "fixture-password", session_transport: "bearer",
  });
  assert.equal(calls[0].withCredentials, false);
  assert.equal(calls[0].headers.get("Authorization"), undefined);
  assert.equal(JSON.parse(calls[0].data).session_transport, "bearer");
  api.defaults.headers.common.Authorization = `Bearer ${login.data.data.token}`;
  reply(200, { success: true, data: { name: "Retailer" } });
  assert.equal((await api.get("/profile")).data.data.name, "Retailer");
  assert.equal(calls[1].headers.get("Authorization"), "Bearer fixture");
});

test("web keeps the cookie flow and retailer query parameters", async () => {
  const { api, calls, reply } = loadApi("web");
  reply(200, { success: true, data: [] });
  await api.get("/wallet/ledger?page=2");
  assert.equal(calls[0].baseURL, "http://localhost:3000/api/retailer");
  assert.equal(calls[0].url, "/wallet/ledger?page=2");
  assert.equal(calls[0].withCredentials, true);
  assert.equal(calls[0].headers.get("Authorization"), undefined);
});

test("only backend session errors are classified as expiration", async () => {
  const { api, reply, isExpiredSession } = loadApi();
  for (const [status, message, expires] of [
    [401, "Invalid phone number or password.", false],
    [401, "Incorrect current password.", false],
    [401, "Your session has expired. Please log in again.", true],
    [401, "Invalid or expired token.", true],
    [401, "Authentication required.", true],
    [403, "Your phone is not verified.", false],
    [409, "Insufficient wallet balance.", false],
    [503, "API unavailable.", false],
  ]) {
    reply(status, { success: false, message });
    await assert.rejects(api.get("/profile"), (error) => {
      assert.equal(error.message, message);
      assert.equal(error.status, status);
      assert.equal(isExpiredSession(error), expires);
      return true;
    });
  }
});

test("a network failure does not invalidate the session or retry a recharge", async () => {
  const { api, calls, isExpiredSession } = loadApi();
  await assert.rejects(api.post("/transactions", { idempotency_key: "fixture" }), (error) => {
    assert.equal(error.status, 0);
    assert.equal(isExpiredSession(error), false);
    return true;
  });
  assert.equal(calls.length, 1);
});

test("password reset keeps the top-level verification proof", async () => {
  const { api, reply } = loadApi();
  reply(200, { success: true, encrypted_email: "reset-proof" });
  const response = await api.post("/verify-reset-otp", { email: "retailer@example.test", otp: "123456" });
  assert.equal(response.data.encrypted_email, "reset-proof");
});

test("missing base URL and invalid response envelopes fail clearly", async () => {
  const missingApi = loadApi("android", "");
  await assert.rejects(missingApi.api.get("/profile"), { message: "The API address is not configured." });
  assert.equal(missingApi.calls.length, 0);

  const { api, reply } = loadApi();
  reply(200, "<html>not the retailer API</html>");
  await assert.rejects(api.get("/profile"), { message: "The server returned an invalid response." });
});
