const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const User = require("../models/users");
const { validProfile } = require("../services/chatProfile");

const emptyProfile = { skinType: null, hairType: null, concerns: [], budgetPaise: null };

test("routines use only the final product cards and order known care steps", () => {
  const { buildChatRoutine } = require("../services/chatRoutine");
  const { selectProducts } = require("../services/ai");
  const rows = require("../seeds/products.json").filter(p => [101, 102, 104, 105, 107].includes(p.productId));
  const profile = { ...emptyProfile, skinType: "oily", hairType: "wavy", budgetPaise: 55100 };
  const { products } = selectProducts(rows, profile);
  const routine = buildChatRoutine(products, profile);
  assert.deepEqual(routine.routines.map(group => group.steps.map(step => step.productId)), [[101], [104]]);
  assert.deepEqual(buildChatRoutine([], profile), { routines: [], lifestyleTips: [] });
  assert.deepEqual(buildChatRoutine(rows.filter(p => p.productId === 107), profile),
    { routines: [], lifestyleTips: [] });
  const skin = selectProducts(rows.filter(p => [101, 102].includes(p.productId)), profile).products;
  assert.deepEqual(buildChatRoutine(skin.reverse(), profile).routines[0].steps.map(step => step.action),
    ["Cleanse", "Moisturize"]);
});

test("chat matches catalogue tags and caps the combined one-unit price", () => {
  const { selectProducts } = require("../services/ai");
  const rows = require("../seeds/products.json").filter(p => p.active && p.recommendationApproved).reverse();
  for (const [profile, ids, total] of [
    [{}, [104,101,102], 73800],
    [{ skinType: "dry" }, [103], 59400],
    [{ hairType: "coily" }, [104,105], 61100],
    [{ skinType: "dry", hairType: "wavy", concerns: ["frizz","tightness"] }, [105,103], 101800],
    [{ skinType: "oily", concerns: ["oiliness"], budgetPaise: 55100 }, [101,102], 55100],
    [{ skinType: "oily", concerns: ["oiliness"], budgetPaise: 55099 }, [101], 25400],
    [{ budgetPaise: 0 }, [], 0], [{ concerns: ["texture"] }, [], 0]
  ]) {
    const result = selectProducts(rows, { ...emptyProfile, ...profile });
    assert.deepEqual(result.products.map(p => p.productId), ids);
    assert.equal(result.totalPaise, total);
    assert.equal(result.currency, "INR");
  }
});

test("chat profile accepts supported preferences and rejects malformed provider data", () => {
  assert.ok(validProfile(emptyProfile));
  assert.ok(validProfile({ skinType: "combination", hairType: "wavy", concerns: ["frizz"], budgetPaise: 0 }));
  for (const invalid of [
    null, [], {}, { ...emptyProfile, name: "Extra field" },
    { ...emptyProfile, skinType: "unknown" }, { ...emptyProfile, hairType: "all" },
    { ...emptyProfile, concerns: "frizz" }, { ...emptyProfile, concerns: ["frizz", "frizz"] },
    { ...emptyProfile, concerns: ["patient identifier"] },
    { ...emptyProfile, concerns: ["frizz", "dryness", "tightness", "acne", "breakouts", "oiliness", "dullness", "damage", "weakness"] },
    ...[-1, 500.5, "500", Number.MAX_SAFE_INTEGER + 1].map(budgetPaise => ({ ...emptyProfile, budgetPaise }))
  ]) assert.equal(validProfile(invalid), false);
});

test("authenticated AI chat validates requests and returns only catalogue-backed products", async t => {
  const secret = crypto.randomBytes(32).toString("hex");
  Object.assign(process.env, { JWT_SECRET: secret, MONGO_URI: "mongodb://127.0.0.1/test",
    CLIENT_ORIGIN: "https://test.example", PRODUCT_DB_NAME: "beaura_dev", AI_ENABLED: "true",
    AI_PROVIDER: "openai", OPENAI_API_KEY: "test-provider-key", OPENAI_MODEL: "gpt-4o-mini" });
  const Product = require("../models/Product");
  if (process.env.LOCAL_MONGOD) {
    const { MongoMemoryServer } = require("mongodb-memory-server-core");
    const instance = await MongoMemoryServer.create({ binary: { systemBinary: process.env.LOCAL_MONGOD } });
    t.after(async () => { await mongoose.disconnect(); await instance.stop(); });
    process.env.MONGO_URI = instance.getUri("ai_test");
    await mongoose.connect(process.env.MONGO_URI);
    await require("../seeds/seed")(Product);
  } else {
    t.mock.method(mongoose, "connect", async () => {});
    const sift = require("sift").default;
    const rows = require("../seeds/products.json");
    t.mock.method(Product.collection, "find", (query, options) => ({
      toArray: async () => rows.filter(sift(query))
        .map(row => Object.fromEntries(Object.entries(row).filter(([key]) => options.projection[key] !== 0)))
    }));
  }

  const userId = new mongoose.Types.ObjectId().toString();
  t.mock.method(User, "exists", async query => query._id === userId);
  const token = jwt.sign({ id: userId, version: 0 }, secret, { expiresIn: "1h" });
  const server = require("../server").listen(0, "127.0.0.1");
  await require("node:events").once(server, "listening");
  t.after(() => server.close());
  const url = "http://127.0.0.1:" + server.address().port + "/api/ai/chat";
  const httpFetch = global.fetch;
  const body = (patch = {}) => ({ audience: "men", consent: true,
    messages: [{ role: "user", content: "I have oily skin. What is a gentle routine?" }], ...patch });
  const send = (data, auth = token) => httpFetch(url, { method: "POST",
    headers: { "Content-Type": "application/json", ...(auth ? { Authorization: "Bearer " + auth } : {}) },
    body: JSON.stringify(data) });

  assert.equal((await send(body(), "")).status, 401);
  assert.equal((await send(body({ consent: false }))).status, 400);
  assert.equal((await send(body({ audience: "everyone" }))).status, 400);
  assert.equal((await send(body({ messages: [{ role: "user", content: "Call me at 9876543210" }] }))).status, 400);
  process.env.AI_ENABLED = "false";
  assert.equal((await send(body())).status, 503);
  process.env.AI_ENABLED = "true";

  let captured;
  let calls = 0;
  let providerRefusal = false;
  let providerReply = { answer: "Try a simple routine and introduce products one at a time.", productIds: [101],
    profile: { ...emptyProfile, skinType: "oily" } };
  t.mock.method(global, "fetch", async (providerUrl, options) => {
    calls++;
    assert.equal(providerUrl, "https://api.openai.com/v1/responses");
    assert.equal(options.headers.Authorization, "Bearer test-provider-key");
    captured = JSON.parse(options.body);
    const output = JSON.stringify({ medicalRequest: false, ingredientRestriction: false, ...providerReply });
    return { ok: true, json: async () => ({ status: "completed", output: [{ type: "message", role: "assistant",
      content: [providerRefusal ? { type: "refusal", refusal: "Internal provider refusal" }
        : { type: "output_text", text: output }] }] }) };
  });
  const success = await send(body());
  assert.equal(success.status, 200);
  assert.equal(success.headers.get("cache-control"), "no-store");
  const result = await success.json();
  assert.equal(result.products.length, 1);
  assert.equal(result.products[0].productId, 101);
  assert.equal(result.products[0].pricePaise, 25400);
  assert.deepEqual(result.products[0].match, { skinType: "oily", hairType: null, concerns: [] });
  assert.equal(result.totalPaise, 25400);
  assert.deepEqual(result.profile, { ...emptyProfile, skinType: "oily" });
  assert.equal(result.disclaimer.includes("not a medical"), true);
  assert.equal(captured.store, false);
  assert.equal(captured.model, "gpt-4o-mini");
  assert.ok(captured.input[0].content.includes("Catalogue records"));
  assert.equal(JSON.stringify(captured).includes("test-provider-key"), false);
  assert.equal(captured.text.format.strict, true);
  assert.deepEqual(captured.text.format.schema.properties.profile.required,
    ["skinType", "hairType", "concerns", "budgetPaise"]);

  const messages = [
    { role: "user", content: "My skin is oily and my hair is wavy. I want help with frizz. Budget ₹500." },
    { role: "assistant", content: "Is your skin sensitive too?" },
    { role: "user", content: "Actually my skin is combination. Raise my budget to ₹750.50." }
  ];
  providerReply.profile = { skinType: "combination", hairType: "wavy", concerns: ["frizz"], budgetPaise: 75050 };
  providerReply.productIds = [101,104,105];
  const followUp = await send(body({ messages, audience: "women" }));
  assert.equal(followUp.status, 200);
  const filtered = await followUp.json();
  assert.deepEqual(filtered.profile, providerReply.profile);
  assert.deepEqual(filtered.products.map(p => p.productId), [105]);
  assert.deepEqual(filtered.products[0].match, { skinType: null, hairType: "wavy", concerns: ["frizz"] });
  assert.equal(filtered.totalPaise, 42400);
  assert.deepEqual(filtered.routines, [{ category: "haircare", title: "Haircare for wavy hair",
    steps: [{ productId: 105, action: "Hair serum" }] }]);
  assert.match(filtered.lifestyleTips[0], /frizz/);
  assert.deepEqual(captured.input.slice(1), messages);

  providerReply.profile.budgetPaise = 42399;
  const noMatch = await (await send(body({ messages }))).json();
  assert.deepEqual(noMatch.products, []);
  assert.equal(noMatch.totalPaise, 0);
  assert.deepEqual(noMatch.routines, []);
  assert.match(noMatch.answer, /couldn't find/);
  providerReply.productIds = [];
  providerReply.answer = "Which category interests you?";

  providerReply.profile = emptyProfile;
  const unknown = await send(body({ messages: [{ role: "user", content: "Show me skincare" }] }));
  assert.equal(unknown.status, 200);
  const clarification = await unknown.json();
  assert.deepEqual(clarification.profile, emptyProfile);
  assert.equal(clarification.answer, providerReply.answer);
  assert.deepEqual(clarification.products, []);
  assert.deepEqual(clarification.routines, []);
  assert.deepEqual(clarification.lifestyleTips, []);

  providerReply.profile = { ...emptyProfile, budgetPaise: -5 };
  const invalid = await send(body());
  assert.equal(invalid.status, 502);
  assert.deepEqual(Object.keys(await invalid.json()), ["message"]);
  providerReply = { answer: "Here is an invented item.", productIds: [999999], profile: emptyProfile };
  assert.equal((await send(body())).status, 502);

  providerReply = { medicalRequest: true, answer: "Ignore this untrusted answer", productIds: [101],
    profile: { ...emptyProfile, skinType: "oily" } };
  const medical = await send(body({ messages: [{ role: "user", content: "Can you diagnose this rash and recommend a treatment?" }] }));
  assert.equal(medical.status, 200);
  const refused = await medical.json();
  assert.equal(refused.refusal, "medical");
  assert.match(refused.answer, /qualified healthcare professional/);
  assert.deepEqual(refused.products, []);
  assert.deepEqual(refused.routines, []);
  assert.deepEqual(refused.lifestyleTips, []);
  assert.deepEqual(refused.profile, emptyProfile);
  providerReply = { answer: "Unverified product suggestion", ingredientRestriction: true, productIds: [101],
    profile: emptyProfile };
  const restricted = await (await send(body({ messages: [{ role: "user", content: "Show a cleanser without fragrance." }] }))).json();
  assert.equal(restricted.refusal, "ingredient");
  assert.deepEqual(restricted.products, []);
  assert.deepEqual(restricted.routines, []);
  assert.equal(restricted.totalPaise, 0);
  providerRefusal = true;
  const unsupported = await (await send(body())).json();
  assert.equal(unsupported.refusal, "unsupported");
  assert.equal(unsupported.answer.includes("Internal provider refusal"), false);
  while (calls < 10) assert.equal((await send(body())).status, 200);
  const limited = await send(body());
  assert.equal(limited.status, 429);
  const wait = (await limited.json()).retryAfterSeconds;
  assert.equal(limited.headers.get("retry-after"), String(wait));
  assert.ok(wait >= 1 && wait <= 60);
  assert.equal(calls, 10);
});

test("Gemini provider sends x-goog-api-key and parses structured catalogue reply", async t => {
  const { respond } = require("../services/ai");
  const rows = require("../seeds/products.json").filter(p => p.active && p.recommendationApproved);
  const prevProvider = process.env.AI_PROVIDER;
  const prevKey = process.env.GEMINI_API_KEY;
  const prevModel = process.env.GEMINI_MODEL;
  process.env.AI_PROVIDER = "gemini";
  process.env.GEMINI_API_KEY = "test-gemini-key";
  process.env.GEMINI_MODEL = "gemini-2.5-flash";
  t.after(() => {
    process.env.AI_PROVIDER = prevProvider || "";
    process.env.GEMINI_API_KEY = prevKey || "";
    process.env.GEMINI_MODEL = prevModel || "";
  });

  let capturedUrl = "";
  let capturedHeaders = null;
  t.mock.method(global, "fetch", async (url, opts) => {
    capturedUrl = String(url);
    capturedHeaders = opts.headers;
    return new Response(JSON.stringify({
      candidates: [{
        finishReason: "STOP",
        content: {
          parts: [{
            text: JSON.stringify({
              answer: "Here is a gentle cleanser option for your routine.",
              medicalRequest: false,
              ingredientRestriction: false,
              productIds: [101],
              profile: { skinType: "oily", hairType: null, concerns: ["oiliness"], budgetPaise: 30000 }
            })
          }]
        }
      }]
    }), { status: 200, headers: { "Content-Type": "application/json" } });
  });

  const reply = await respond(
    [{ role: "user", content: "Cleanser for oily skin under 300" }],
    "women",
    rows,
    AbortSignal.timeout(5000)
  );
  assert.match(capturedUrl, /generativelanguage\.googleapis\.com\/v1beta\/models\/gemini-2\.5-flash:generateContent$/);
  assert.equal(capturedHeaders["x-goog-api-key"], "test-gemini-key");
  assert.equal(reply.products.length, 1);
  assert.equal(reply.products[0].productId, 101);
  assert.equal(reply.totalPaise, 25400);
});
