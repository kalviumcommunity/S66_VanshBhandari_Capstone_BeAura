const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const User = require("../models/users");

test("recommendation API and JSON error responses", async t => {
  Object.assign(process.env, {
    JWT_SECRET: require("node:crypto").randomBytes(32).toString("hex"),
    MONGO_URI: "mongodb://localhost/test",
    CLIENT_ORIGIN: "https://test.example",
    PRODUCT_DB_NAME: "beaura_dev"
  });
  const Product = require("../models/Product");
  const rows = require("../seeds/products.json");
  const seed = require("../seeds/seed");
  const live = process.env.LOCAL_MONGOD;
  if (live) {
    const { MongoMemoryServer } = require("mongodb-memory-server-core");
    const instance = await MongoMemoryServer.create({ binary: { systemBinary: live } });
    t.after(async () => {
      await mongoose.disconnect();
      await instance.stop();
    });
    process.env.MONGO_URI = instance.getUri("accounts_test");
  } else {
    t.mock.method(mongoose, "connect", async () => {});
    const sift = require("sift").default;
    t.mock.method(Product.collection, "find", (query, options) => ({
      toArray: async () => rows.filter(sift(query)).sort((a,b) => a.pricePaise - b.pricePaise)
        .map(item => Object.fromEntries(Object.entries(item).filter(([key]) => options.projection[key] !== 0)))
    }));
  }
  const server = require("../server").listen(0, "127.0.0.1");
  await require("node:events").once(server, "listening");
  t.after(() => server.close());
  if (live) {
    await mongoose.connection.asPromise();
    assert.deepEqual(await seed(Product), { inserted: rows.length, unchanged: 0 });
    assert.deepEqual(await seed(Product), { inserted: 0, unchanged: rows.length });
    assert.equal(await Product.countDocuments({ active: true }), 12);
    assert.equal(await mongoose.connection.db.collection("products").countDocuments(), 0);
  }
  const base = "http://127.0.0.1:" + server.address().port + "/api/";
  await t.test("readiness reports only connection status", async () => {
    const response = await fetch(new URL("/healthz", base));
    assert.equal(response.status, live ? 200 : 503);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    assert.deepEqual(await response.json(), { status: live ? "ready" : "unavailable" });
  });
  const post = (body, type = "application/json") => fetch(base + "recommend", {
    method: "POST", body, headers: { "Content-Type": type }
  });

  await t.test("schema and disabled records", async () => {
    for (const row of rows) await new Product(row).validate();
    for (const patch of [{ pricePaise: 0.1 }, { productId: 1 }, { currency: "USD" },
      { ingredients: [] }, { availability: "unknown" }, { ingredientCoverage: "partial" }]) {
      await assert.rejects(new Product({ ...rows[0], ...patch }).validate());
    }
    await assert.rejects(seed({ db: { name: "wrong" } }));
  });

  await t.test("list, filter and detail share visibility", async () => {
    const get = path => fetch(base + "products" + path);
    const all = await (await get("")).json();
    assert.equal(all.count, 12);
    assert.deepEqual(all.products.map(p => p.productId), [104,111,101,102,109,114,107,112,105,103,110,113]);
    assert.equal(all.products[0].active, undefined);
    assert.deepEqual(await (await get("/104")).json(), all.products[0]);
    for (const id of [1,106,108,999]) assert.equal((await get("/" + id)).status, 404);
    for (const path of ["/101abc","?audience=other","?budgetPaise=-1","?active=true","?category=a&category=b"]) {
      assert.equal((await get(path)).status, 400);
    }
    const filtered = await (await get("?audience=women&category=skincare&budgetPaise=25400")).json();
    assert.deepEqual(filtered.products.map(p => p.productId), [111,101]);
  });

  for (const [filters, ids] of [
    [{}, [104,101,102,105,103]],
    [{ skinType: " OiLy " }, [101,102,103]],
    [{ hairType: "dry" }, [104,105]],
    [{ category: "beardcare", audience: "men" }, [109,114,107]],
    [{ category: "beardcare", audience: "women" }, [109]],
    [{ skinType: "sensitive", hairType: "normal", faceType: "heart" }, [104,105,103]],
    [{ skinType: "normal" }, [103]],
    [{ concern: "frizz" }, [105]],
    [{ concern: "not listed" }, []],
    [{ excludeIngredients: ["fragrance"], category: "haircare" }, [104]],
    [{ budgetPaise: 73800 }, [104,101,102]],
    [{ budgetPaise: 73700 }, [104,101]],
    [{ budgetPaise: 0 }, []],
    [{ faceType: "oval" }, []]
  ]) {
    await t.test(JSON.stringify(filters), async () => {
      const response = await post(JSON.stringify(filters));
      assert.equal(response.status, 200);
      const result = await response.json();
      assert.equal(result.count, ids.length);
      assert.deepEqual(result.recommendations.map(p => p.productId), ids);
      assert.equal(result.totalPaise, result.recommendations.reduce((sum, p) => sum + p.pricePaise, 0));
      if (filters.budgetPaise !== undefined) assert.ok(result.totalPaise <= filters.budgetPaise);
    });
  }

  const preview = body => fetch(base + "checkout/preview", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
  });
  await t.test("checkout computes INR line totals in cart order", async () => {
    const items = [{ productId: 101, count: 2 }, { productId: 104, count: 1 }];
    const response = await preview({ items });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "no-store");
    const quote = await response.json();
    assert.equal(quote.currency, "INR");
    assert.equal(quote.totalPaise, 69500);
    assert.deepEqual(quote.items.map(p => p.category), ["skincare", "haircare"]);
    assert.deepEqual(quote.items.map(p => p.linePaise), [50800, 18700]);
    assert.equal((await preview({ items: [{ productId: 101, count: 99 }] })).status, 200);
  });
  await t.test("checkout rejects client prices, bad quantities and duplicate IDs", async () => {
    const line = { productId: 104, count: 1 };
    for (const items of [[], null, [null], [line, line], [{ ...line, pricePaise: 1 }],
      [{ ...line, productId: "104" }], ...[0,-1,1.5,100,"2"].map(count => [{ ...line, count }])]) {
      assert.equal((await preview({ items })).status, 400);
    }
    assert.equal((await preview({ items: [line], totalPaise: 1 })).status, 400);
  });
  await t.test("unavailable products block the entire quote", async () => {
    const response = await preview({ items: [104, 106, 109, 1].map(productId => ({ productId, count: 1 })) });
    assert.equal(response.status, 409);
    assert.deepEqual((await response.json()).unavailable, [106,1]);
  });

  await t.test("invalid input never broadens the result", async () => {
    for (const value of [[], null, { skinType: 5 }, { hairType: [] }, { faceType: null },
      { skinType: " " }, { hairType: "unknown" }, { skinType: "dry", extra: true },
      { constructor: "dry" }, { skinType: { nested: "dry" } }, { budgetPaise: -1 },
      { budgetPaise: 1.5 }, { excludeIngredients: [null] }, { excludeIngredients: "oil" }]) {
      const response = await post(JSON.stringify(value));
      assert.equal(response.status, 400);
      assert.deepEqual(Object.keys(await response.json()), ["message"]);
    }
  });

  await t.test("transport errors use JSON", async () => {
    for (const [body, type, status] of [
      ["{", undefined, 400], ["", undefined, 400], ["{}", "text/plain", 415],
      [JSON.stringify({ skinType: "a".repeat(17000) }), undefined, 413]
    ]) {
      const response = await post(body, type);
      assert.equal(response.status, status);
      assert.deepEqual(Object.keys(await response.json()), ["message"]);
    }
    const missing = await fetch(base + "missing");
    assert.equal(missing.status, 404);
    assert.deepEqual(await missing.json(), { message: "Route not found" });
  });

  await t.test("internal exceptions are redacted", async () => {
    t.mock.method(User, "findOne", async () => { throw new Error("private details"); });
    const response = await fetch(base + "auth/login", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "test@example.org", password: "fixture" })
    });
    assert.equal(response.status, 500);
    assert.deepEqual(await response.json(), { message: "Request failed" });
  });

  if (live) await t.test("reseed preserves changes and the database enforces unique IDs", async () => {
    await assert.rejects(Product.create(rows[0]), { code: 11000 });
    const items = [{ productId: 104, count: 2 }];
    assert.equal((await (await preview({ items })).json()).totalPaise, 37400);
    await Product.updateOne({ productId: 104 }, { $set: { pricePaise: 19001 } });
    assert.equal((await (await preview({ items })).json()).totalPaise, 38002);
    await Product.updateOne({ productId: 104 }, { $set: { availability: "unavailable" } });
    assert.equal((await preview({ items })).status, 409);
    await Product.updateOne({ productId: 101 }, { $set: { recommendationApproved: false } });
    await Product.updateOne({ productId: 102 }, { $set: { active: false, recommendationApproved: false } });
    assert.deepEqual(await seed(Product), { inserted: 0, unchanged: rows.length });
    assert.equal((await fetch(base + "products/102")).status, 404);
    assert.equal((await fetch(base + "products/101")).status, 200);
    const result = await (await post(JSON.stringify({ category: "skincare" }))).json();
    assert.deepEqual(result.recommendations.map(p => p.productId), [103]);
    await Product.updateOne({ productId: 103 }, { $set: { quantity: 99 } });
    await assert.rejects(seed(Product), /conflict/);
  });
});
