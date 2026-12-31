const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const mongoose = require("mongoose");
const User = require("../models/users");
const jwt = require("jsonwebtoken");

test("reject missing and weak configuration", () => {
  const check = env => require("node:child_process").spawnSync(process.execPath,
    ["-e", "require('./config')"], { cwd: require("node:path").resolve(__dirname, ".."),
      env: { ...process.env, NODE_ENV: "production", MONGO_URI: "mongodb://localhost/test",
        CLIENT_ORIGIN: "https://example.org", JWT_SECRET: "", ...env } }).status;
  const JWT_SECRET = crypto.randomBytes(32).toString("hex");
  assert.equal(check({}), 1);
  assert.equal(check({ JWT_SECRET: "short" }), 1);
  assert.equal(check({ JWT_SECRET, CLIENT_ORIGIN: "http://localhost:5173" }), 1);
  assert.equal(check({ JWT_SECRET }), 0);
});

test("signup, login, authorization, recovery and revocation", async t => {
  const secret = crypto.randomBytes(32).toString("hex");
  Object.assign(process.env, { JWT_SECRET: secret, MONGO_URI: "mongodb://localhost/test",
    CLIENT_ORIGIN: "https://test.example", RESEND_API_KEY: "", RESET_FROM: "" });
  t.mock.method(mongoose, "connect", async () => {});
  let user, link;
  const id = new mongoose.Types.ObjectId().toString();
  t.mock.method(User, "create", async fields => {
    user = { ...fields, _id: id, sessionVersion: 0 };
    return user;
  });
  t.mock.method(User, "findOne", async q => q.email === user.email ? user : null);
  t.mock.method(User, "findOneAndUpdate", async (q, update) =>
    q.email === user.email ? Object.assign(user, update) : null);
  t.mock.method(User, "updateOne", async (q, update) => {
    if (q.resetDigest !== user.resetDigest || user.resetPasswordExpires <= q.resetPasswordExpires.$gt)
      return { modifiedCount: 0 };
    Object.assign(user, update.$set);
    user.sessionVersion += update.$inc.sessionVersion;
    for (const key of Object.keys(update.$unset)) delete user[key];
    return { modifiedCount: 1 };
  });
  t.mock.method(User, "exists", async q => q._id === id &&
    (q.sessionVersion.$in || [q.sessionVersion]).includes(user.sessionVersion));
  const server = require("../server").listen(0, "127.0.0.1");
  await require("events").once(server, "listening");
  t.after(() => server.close());
  const base = "http://127.0.0.1:" + server.address().port + "/api/";
  const request = global.fetch;
  for (const route of ["phone", "phone/send-otp", "phone/verify-otp"]) {
    const response = await request(base + "auth/" + route, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: "{}"
    });
    assert.equal(response.status, 404);
  }
  t.mock.method(global, "fetch", async (url, options) => {
    assert.equal(url, "https://api.resend.com/emails");
    link = JSON.parse(options.body).text.split(" ").pop();
    return { ok: true };
  });
  const post = (path, body) => request(base + "auth/" + path, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
  });
  const account = { name: "Sam", email: "sam@example.org", password: "test passphrase" };
  assert.equal((await post("signup", { ...account, password: "short" })).status, 400);
  const signup = await post("signup", account);
  assert.equal(signup.status, 201);
  assert.equal(signup.headers.get("cache-control"), "no-store");
  assert.notEqual(user.password, account.password);
  assert.equal((await signup.json()).user.password, undefined);
  assert.equal((await post("login", { ...account, email: {} })).status, 400);
  assert.equal((await post("login", { ...account, password: "wrong" })).status, 401);
  const { token } = await (await post("login", account)).json();
  assert.equal(jwt.verify(token, secret).id, id);
  const profile = (key, method, bearer = token) => request(base + "user/" + key,
    { method, headers: { Authorization: "Bearer " + bearer } });
  for (const method of ["GET", "PUT"]) {
    assert.equal((await profile("b".repeat(24), method)).status, 403);
  }
  assert.equal((await profile(id, "GET", "invalid")).status, 401);
  t.mock.method(User, "findByIdAndUpdate", (_id, updates) => ({
    select: async () => {
      Object.assign(user, updates);
      return { _id: id, preferredCollection: user.preferredCollection, setupCompleted: user.setupCompleted };
    }
  }));
  const saveSetup = body => request(base + "user/" + id, {
    method: "PUT",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  assert.equal((await saveSetup({ preferredCollection: "invalid" })).status, 400);
  assert.equal((await saveSetup({ preferredCollection: "women", setupCompleted: true })).status, 200);
  const returning = await (await post("login", account)).json();
  assert.equal(returning.user.preferredCollection, "women");
  assert.equal(returning.user.setupCompleted, true);
  assert.equal((await profile(id, "GET", jwt.sign({ id, version: 0 }, secret, { expiresIn: -1 }))).status, 401);
  const forgot = email => post("forgot-password", { email });
  process.env.RESEND_API_KEY = "";
  process.env.RESET_FROM = "";
  assert.equal((await forgot(account.email)).status, 503);
  process.env.RESEND_API_KEY = "fixture";
  process.env.RESET_FROM = "fixture@example.org";
  const unknown = await forgot("absent@example.org");
  const known = await forgot(account.email);
  assert.equal(known.status, 202);
  assert.equal(known.status, unknown.status);
  assert.deepEqual(await known.json(), await unknown.json());
  assert.ok(link.startsWith("https://test.example/reset-password#"));
  const raw = link.split("#")[1];
  assert.equal(user.resetDigest, crypto.createHash("sha256").update(raw).digest("hex"));
  const reset = () => post("reset-password", { token: raw, password: "replacement password" });
  const expiry = user.resetPasswordExpires;
  user.resetPasswordExpires = new Date(0);
  assert.equal((await reset()).status, 400);
  user.resetPasswordExpires = expiry;
  assert.equal((await reset()).status, 200);
  assert.equal((await reset()).status, 400);
  assert.equal((await profile(id, "GET")).status, 401);
  assert.equal((await post("login", account)).status, 401);
  assert.equal((await post("login", { ...account, password: "replacement password" })).status, 200);
  assert.equal((await forgot(account.email)).status, 429);
});

test("Google Sign-In verifies ID token, creates passwordless user, and blocks password login", async t => {
  const secret = crypto.randomBytes(32).toString("hex");
  const googleClientId = "test-google-client.apps.googleusercontent.com";
  Object.assign(process.env, {
    JWT_SECRET: secret,
    MONGO_URI: "mongodb://127.0.0.1/test",
    CLIENT_ORIGIN: "https://test.example",
    PRODUCT_DB_NAME: "beaura_dev",
    GOOGLE_CLIENT_ID: ""
  });
  const mongoose = require("mongoose");
  const User = require("../models/users");
  t.mock.method(mongoose, "connect", async () => {});

  const users = [];
  t.mock.method(User, "findOne", async query => {
    const match = users.find(u => {
      if (query.$or) {
        return query.$or.some(cond => (cond.googleId && u.googleId === cond.googleId) || (cond.email && u.email === cond.email));
      }
      return (!query.email || u.email === query.email) && (!query.googleId || u.googleId === query.googleId);
    });
    if (!match) return null;
    return { ...match, save: async function () { Object.assign(match, this); return this; } };
  });
  t.mock.method(User, "create", async data => {
    const created = { _id: new mongoose.Types.ObjectId(), skinType: "", hairType: "", faceType: "", sessionVersion: 0, ...data };
    users.push(created);
    return created;
  });

  const realFetch = global.fetch;
  let tokenPayload = {
    iss: "https://accounts.google.com",
    aud: googleClientId,
    sub: "google-sub-123",
    email: "googleuser@example.org",
    email_verified: "true",
    name: "Google User",
    exp: String(Math.floor(Date.now() / 1000) + 3600)
  };
  t.mock.method(global, "fetch", async (url, opts) => {
    if (String(url).startsWith("https://oauth2.googleapis.com/tokeninfo")) {
      return new Response(JSON.stringify(tokenPayload), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    return realFetch(url, opts);
  });

  const server = require("../server").listen(0, "127.0.0.1");
  await require("node:events").once(server, "listening");
  t.after(() => server.close());
  const base = "http://127.0.0.1:" + server.address().port + "/api/auth/";
  const postGoogle = body => fetch(base + "google", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });

  // 503 when GOOGLE_CLIENT_ID is missing
  assert.equal((await postGoogle({ credential: "mock.id.token" })).status, 503);

  process.env.GOOGLE_CLIENT_ID = googleClientId;

  // 401 when audience mismatches
  tokenPayload = { ...tokenPayload, aud: "wrong-client-id" };
  assert.equal((await postGoogle({ credential: "mock.id.token" })).status, 401);

  // 200 creates passwordless Google user and issues BeAura JWT
  tokenPayload = { ...tokenPayload, aud: googleClientId };
  const okRes = await postGoogle({ credential: "mock.id.token" });
  assert.equal(okRes.status, 200);
  const data = await okRes.json();
  assert.equal(data.user.email, "googleuser@example.org");
  assert.ok(data.token);
  assert.equal(users[0].password, undefined);
  assert.equal(users[0].authProvider, "google");

  // Password login must reject passwordless Google accounts
  const pwLogin = await fetch(base + "login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "googleuser@example.org", password: "any-password-1234" })
  });
  assert.equal(pwLogin.status, 401);
});
