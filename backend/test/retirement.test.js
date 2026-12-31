const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const User = require("../models/users");

test("API after retirement of appointments", async t => {
  process.env.JWT_SECRET = require("crypto").randomBytes(32).toString("hex");
  t.mock.method(mongoose, "connect", async () => {});
  process.env.MONGO_URI = "mongodb://127.0.0.1/beaura_test";
  process.env.CLIENT_ORIGIN = "https://test.example";
  t.mock.method(User, "exists", async () => true);
  const app = require("../server");
  const server = app.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await require("events").once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port;
  const id = new mongoose.Types.ObjectId().toString();
  const headers = {
    Authorization: "Bearer " + jwt.sign({ id, version: 0 }, process.env.JWT_SECRET, { expiresIn: "1h" }),
    "Content-Type": "application/json"
  };
  const legacy = { name: "Sam", appointment: ["old"], password: "hidden", resetPasswordToken: "hidden" };
  function query(record) {
    return {
      select(fields) {
        return Object.fromEntries(Object.entries(record).filter(([key]) => fields.split(" ").includes(key)));
      }
    };
  }
  t.mock.method(User, "findById", () => query(legacy));
  t.mock.method(User, "findByIdAndUpdate", (key, changes) => {
    assert.equal(key, id);
    assert.deepEqual(changes, { skinType: "dry" });
    return query({ ...legacy, ...changes });
  });

  assert.equal((await fetch(base)).status, 200);
  assert.equal((await fetch(base + "/api/appointments/book", { method: "POST", headers })).status, 404);
  assert.equal((await fetch(base + "/api/appointments/" + id, { headers })).status, 404);
  const profile = base + "/api/user/" + id;
  assert.equal((await fetch(profile)).status, 401);
  assert.equal((await fetch(base + "/api/user/invalid", { headers })).status, 400);
  for (const value of [{}, { name: "  " }, { hairType: [] }, { skinType: "x".repeat(101) }]) {
    const invalid = await fetch(profile, { method: "PUT", headers, body: JSON.stringify(value) });
    assert.equal(invalid.status, 400);
  }
  assert.deepEqual(await (await fetch(profile, { headers })).json(), { name: "Sam" });
  const body = JSON.stringify({ skinType: "dry", appointment: [], password: "ignored" });
  const response = await fetch(profile, { method: "PUT", headers, body });
  assert.deepEqual(await response.json(), { name: "Sam", skinType: "dry" });
  assert.deepEqual(legacy.appointment, ["old"]);
  assert.equal(User.schema.path("appointment"), undefined);
});
