import assert from "node:assert/strict";
import { once } from "node:events";
import test, { type TestContext } from "node:test";
import express from "express";
import { apiProtection } from "../src/middleware/traffic";

async function fixture(t: TestContext) {
  const app = express();
  app.set("trust proxy", 1);
  app.use("/api", apiProtection());
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => {
    server.close();
    server.closeAllConnections();
  });
  const address = server.address();
  assert.ok(address && typeof address === "object");
  const base = "http://127.0.0.1:" + address.port + "/api";
  return { app, base };
}

function json(data: object) {
  return {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  };
}

test("API burst limits apply to one visitor and provide a retry time", async (t) => {
  const { app, base } = await fixture(t);
  app.get("/api/example", (_req, res) => res.sendStatus(204));
  const visit = (ip: string) => fetch(base + "/example", {
    headers: { "X-Forwarded-For": ip },
  });
  for (let i = 0; i < 60; i++)
    assert.equal((await visit("192.0.2.1")).status, 204);
  const limited = await visit("192.0.2.1");
  assert.equal(limited.status, 429);
  assert.ok(Number(limited.headers.get("Retry-After")) > 0);
  assert.equal((await visit("192.0.2.2")).status, 204);
});

test("successful logins do not consume the failed login quota", async (t) => {
  const { app, base } = await fixture(t);
  app.post("/api/auth/signin", (req, res) => res.sendStatus(req.body.ok ? 204 : 401));
  const url = base + "/auth/signin";
  for (const ok of [true, false]) {
    for (let i = 0; i < 10; i++)
      assert.equal((await fetch(url, json({ ok }))).status, ok ? 204 : 401);
  }
  // Rate limiting happens before JSON parsing.
  assert.equal((await fetch(url, { ...json({}), body: "{" })).status, 429);
});

test("large JSON is limited to photo routes and PDF bytes reach the raw parser", async (t) => {
  const { app, base } = await fixture(t);
  app.post("/api/resources", express.raw({ type: "application/pdf", limit: 4_000_000 }),
    (req, res) => res.json({ bytes: req.body.length }));
  app.use((_req, res) => res.sendStatus(204));
  app.use(((err, _req, res, _next) => res.sendStatus(err.status)) as express.ErrorRequestHandler);
  const photo = json({ avatarUrl: "a".repeat(666_668) });
  for (const path of ["/auth/signup", "/profiles/me", "/profiles/admin/1"])
    assert.equal((await fetch(base + path, photo)).status, 204);
  assert.equal((await fetch(base + "/auth/signin", photo)).status, 413);
  const compressed = { ...photo, headers: { ...photo.headers, "Content-Encoding": "gzip" } };
  assert.equal((await fetch(base + "/auth/signup", compressed)).status, 415);
  const pdf = await fetch(base + "/resources", {
    method: "POST", headers: { "Content-Type": "application/pdf" }, body: new Uint8Array(4_000_000),
  });
  assert.deepEqual(await pdf.json(), { bytes: 4_000_000 });
});

test("busy PDF rendering leaves ordinary routes available and recovers", async (t) => {
  const { app, base } = await fixture(t);
  const held: express.Response[] = [];
  let ready: () => void;
  const full = new Promise<void>((resolve) => { ready = resolve; });
  app.get("/api/resources/1/pages/1", (_req, res) => {
    held.push(res);
    if (held.length === 4) ready();
  });
  app.use((_req, res) => res.sendStatus(204));
  const url = base + "/resources/1/pages/";
  const requests = Array.from({ length: 4 }, () => fetch(url + "1"));
  await full;
  const busy = await fetch(url + "2");
  assert.equal(busy.status, 503);
  assert.equal(busy.headers.get("Retry-After"), "5");
  assert.equal((await fetch(base + "/club/community")).status, 204);
  for (const res of held) res.sendStatus(204);
  await Promise.all(requests);
  assert.equal((await fetch(url + "2")).status, 204);
});
