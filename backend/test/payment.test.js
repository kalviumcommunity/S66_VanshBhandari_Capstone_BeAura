const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

const delivery = { address: {
  recipient: "Test Buyer", phone: "9123456789", street: "1 Example Road",
  city: "Jalandhar", state: "Punjab", pin: "144001"
} };

test("Razorpay payment orders, verification, webhooks and order history", async t => {
  const jwtSecret = crypto.randomBytes(32).toString("hex");
  const keyId = "rzp_test_mock_key_id";
  const keySecret = "rzp_test_mock_key_secret_123456";
  const webhookSecret = "rzp_webhook_mock_secret_123456";

  Object.assign(process.env, {
    JWT_SECRET: jwtSecret,
    MONGO_URI: "mongodb://localhost/test",
    CLIENT_ORIGIN: "https://test.example",
    PRODUCT_DB_NAME: "beaura_dev",
    RAZORPAY_KEY_ID: keyId,
    RAZORPAY_KEY_SECRET: keySecret,
    RAZORPAY_WEBHOOK_SECRET: webhookSecret
  });

  t.mock.method(mongoose, "connect", async () => {});

  const Product = require("../models/Product");
  const User = require("../models/users");
  const Order = require("../models/Order");
  const rows = require("../seeds/products.json");
  const sift = require("sift").default;

  t.mock.method(Product.collection, "find", (query, options) => ({
    toArray: async () => rows.filter(sift(query)).sort((a, b) => a.pricePaise - b.pricePaise)
      .map(item => Object.fromEntries(Object.entries(item).filter(([key]) => options.projection[key] !== 0)))
  }));

  const userId = new mongoose.Types.ObjectId().toString();
  const otherUserId = new mongoose.Types.ObjectId().toString();
  const token = jwt.sign({ id: userId, version: 0 }, jwtSecret, { algorithm: "HS256", expiresIn: "1h" });
  const otherToken = jwt.sign({ id: otherUserId, version: 0 }, jwtSecret, { algorithm: "HS256", expiresIn: "1h" });

  t.mock.method(User, "exists", async ({ _id }) => _id === userId || _id === otherUserId);

  const orders = [];
  function wrapOrder(doc) {
    return {
      ...doc,
      save: async function () {
        const idx = orders.findIndex(o => String(o._id) === String(this._id));
        if (idx >= 0) orders[idx] = { ...this };
        return this;
      }
    };
  }

  t.mock.method(Order, "create", async data => {
    const doc = {
      _id: new mongoose.Types.ObjectId(),
      ...data,
      razorpayPaymentId: null,
      failureReason: null,
      paidAt: null,
      webhookEvents: [],
      createdAt: new Date(),
      updatedAt: new Date()
    };
    orders.push(doc);
    return wrapOrder(doc);
  });

  t.mock.method(Order, "findOne", filter => {
    const match = orders.find(o => {
      if (filter._id && String(o._id) !== String(filter._id)) return false;
      if (filter.userId && String(o.userId) !== String(filter.userId)) return false;
      if (filter.razorpayOrderId && o.razorpayOrderId !== filter.razorpayOrderId) return false;
      if (filter.receipt && o.receipt !== filter.receipt) return false;
      if (filter.provider && o.provider !== filter.provider) return false;
      return true;
    });
    const result = match ? wrapOrder(match) : null;
    if (result) {
      result.lean = async () => match;
    }
    return Object.assign(Promise.resolve(result), { lean: async () => match || null });
  });

  t.mock.method(Order, "find", filter => {
    const list = orders
      .filter(o => !filter.userId || String(o.userId) === String(filter.userId))
      .sort((a, b) => b.createdAt - a.createdAt);
    return {
      sort: () => ({
        lean: async () => list
      })
    };
  });

  let capturedRazorpayRequest = null;
  let orderCounter = 0;
  const realFetch = globalThis.fetch;
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    if (String(url) === "https://api.razorpay.com/v1/orders") {
      capturedRazorpayRequest = JSON.parse(opts.body);
      orderCounter += 1;
      return new Response(JSON.stringify({
        id: `order_rzp_test_${String(orderCounter).padStart(3, "0")}`,
        amount: capturedRazorpayRequest.amount,
        currency: "INR",
        receipt: capturedRazorpayRequest.receipt,
        status: "created"
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    return realFetch(url, opts);
  });

  const server = require("../server").listen(0, "127.0.0.1");
  await require("node:events").once(server, "listening");
  t.after(() => server.close());

  const base = "http://127.0.0.1:" + server.address().port + "/api/";

  await t.test("rejects unauthenticated access to payment and order endpoints", async () => {
    for (const [method, path, body] of [
      ["POST", "payments/orders", JSON.stringify({ delivery, items: [{ productId: 101, count: 1 }] })],
      ["POST", "payments/verify", JSON.stringify({ razorpay_order_id: "x", razorpay_payment_id: "y", razorpay_signature: "z" })],
      ["GET", "orders", undefined]
    ]) {
      const res = await fetch(base + path, {
        method,
        headers: body ? { "Content-Type": "application/json" } : {},
        body
      });
      assert.equal(res.status, 401);
    }
  });

  await t.test("returns 503 when Razorpay keys are missing", async () => {
    process.env.RAZORPAY_KEY_ID = "";
    const res = await fetch(base + "payments/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ delivery, items: [{ productId: 101, count: 1 }] })
    });
    assert.equal(res.status, 503);
    process.env.RAZORPAY_KEY_ID = keyId;
  });

  await t.test("saved addresses are visible and usable only by their owner", async () => {
    const { AddressBook } = require("../models/AddressBook");
    const book = new AddressBook({ _id: userId, addresses: [delivery.address] });
    const addressId = String(book.addresses[0]._id);
    const mock = t.mock.method(AddressBook, "findById", async id => String(id) === userId ? book : null);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const otherHeaders = { Authorization: `Bearer ${otherToken}`, "Content-Type": "application/json" };
      assert.equal((await (await fetch(base + "addresses", { headers })).json()).addresses.length, 1);
      assert.deepEqual((await (await fetch(base + "addresses", { headers: otherHeaders })).json()).addresses, []);
      const response = await fetch(base + "payments/orders", {
        method: "POST", headers: otherHeaders,
        body: JSON.stringify({ items: [{ productId: 101, count: 1 }], delivery: { addressId } })
      });
      assert.equal(response.status, 400);
    } finally {
      mock.mock.restore();
    }
  });

  await t.test("creates Razorpay order using server-computed INR total", async () => {
    // Rejects client-supplied price tampering
    const badRes = await fetch(base + "payments/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ delivery, items: [{ productId: 101, count: 1, pricePaise: 1 }] })
    });
    assert.equal(badRes.status, 400);

    // Rejects unavailable products
    const unavailRes = await fetch(base + "payments/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ delivery, items: [{ productId: 99999, count: 1 }] })
    });
    assert.equal(unavailRes.status, 409);

    const res = await fetch(base + "payments/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ delivery, items: [{ productId: 101, count: 2 }, { productId: 104, count: 1 }] })
    });
    assert.equal(res.status, 201);
    const data = await res.json();
    assert.equal(data.razorpayOrderId, "order_rzp_test_001");
    assert.equal(data.amountPaise, 69500);
    assert.equal(data.currency, "INR");
    assert.equal(data.keyId, keyId);
    assert.equal(capturedRazorpayRequest.amount, 69500);
    assert.equal(orders.length, 1);
    assert.equal(orders[0].status, "created");
    assert.equal(orders[0].shippingAddress.pin, "144001");
  });

  await t.test("verifies valid checkout signature and rejects tampered signatures or wrong owner", async () => {
    const rzpPaymentId = "pay_rzp_test_001";
    const validSig = crypto
      .createHmac("sha256", keySecret)
      .update(`order_rzp_test_001|${rzpPaymentId}`)
      .digest("hex");

    // Wrong user cannot verify someone else's order
    const otherRes = await fetch(base + "payments/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${otherToken}` },
      body: JSON.stringify({
        razorpay_order_id: "order_rzp_test_001",
        razorpay_payment_id: rzpPaymentId,
        razorpay_signature: validSig
      })
    });
    assert.equal(otherRes.status, 404);

    // Invalid signature is rejected
    const badSigRes = await fetch(base + "payments/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        razorpay_order_id: "order_rzp_test_001",
        razorpay_payment_id: rzpPaymentId,
        razorpay_signature: "0".repeat(64)
      })
    });
    assert.equal(badSigRes.status, 400);
    assert.equal(orders[0].status, "created");

    // Valid signature marks order paid
    const okRes = await fetch(base + "payments/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        razorpay_order_id: "order_rzp_test_001",
        razorpay_payment_id: rzpPaymentId,
        razorpay_signature: validSig
      })
    });
    assert.equal(okRes.status, 200);
    const body = await okRes.json();
    assert.equal(body.order.status, "paid");
    assert.equal(body.order.razorpayPaymentId, rzpPaymentId);
  });

  await t.test("verifies webhook raw-body signature and handles idempotency", async () => {
    // Create a second order to test webhook transition from created -> failed -> paid
    const createRes = await fetch(base + "payments/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ delivery, items: [{ productId: 101, count: 1 }] })
    });
    assert.equal(createRes.status, 201);

    const failPayload = JSON.stringify({
      event: "payment.failed",
      payload: {
        payment: {
          entity: {
            id: "pay_fail_001",
            order_id: "order_rzp_test_001",
            error_description: "Insufficient funds"
          }
        }
      }
    });

    // Reject invalid webhook signature
    const badHook = await fetch(base + "payments/webhook", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-razorpay-signature": "f".repeat(64) },
      body: failPayload
    });
    assert.equal(badHook.status, 400);

    // Valid webhook on already-paid order does not downgrade it to failed
    const failSig = crypto.createHmac("sha256", webhookSecret).update(failPayload).digest("hex");
    const hookRes = await fetch(base + "payments/webhook", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-razorpay-signature": failSig,
        "x-razorpay-event-id": "evt_001"
      },
      body: failPayload
    });
    assert.equal(hookRes.status, 200);
    assert.equal(orders[0].status, "paid");

    // Duplicate event id is acknowledged idempotently
    const dupRes = await fetch(base + "payments/webhook", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-razorpay-signature": failSig,
        "x-razorpay-event-id": "evt_001"
      },
      body: failPayload
    });
    assert.equal(dupRes.status, 200);
    const dupData = await dupRes.json();
    assert.equal(dupData.duplicate, true);
  });

  await t.test("lists and retrieves orders for the authenticated owner", async () => {
    const listRes = await fetch(base + "orders", {
      headers: { Authorization: `Bearer ${token}` }
    });
    assert.equal(listRes.status, 200);
    const listData = await listRes.json();
    assert.equal(listData.orders.length, 2);

    const singleRes = await fetch(base + `orders/${orders[0]._id}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    assert.equal(singleRes.status, 200);

    const forbiddenRes = await fetch(base + `orders/${orders[0]._id}`, {
      headers: { Authorization: `Bearer ${otherToken}` }
    });
    assert.equal(forbiddenRes.status, 404);
  });

  await t.test("saves a COD order once and includes it in the owner's history", async () => {
    t.mock.method(Order, "findOneAndUpdate", async (filter, update) => Order.create({ ...filter, ...update.$setOnInsert }));
    const requestId = crypto.randomUUID();
    const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
    const body = { delivery, requestId, expectedTotalPaise: 25400, items: [{ productId: 101, count: 1 }] };
    const post = data => fetch(base + "orders/cod", { method: "POST", headers, body: JSON.stringify(data) });
    assert.equal((await post({ ...body, delivery: undefined })).status, 400);
    assert.equal((await post({ ...body, expectedTotalPaise: 1 })).status, 409);
    const created = await post(body);
    assert.equal(created.status, 201);
    const { order } = await created.json();
    assert.equal(order.provider, "cod");
    assert.equal(order.status, "confirmed");
    assert.equal(order.razorpayOrderId, null);
    assert.equal((await (await post(body)).json()).order.id, order.id);
    const history = await (await fetch(base + "orders", { headers })).json();
    assert.equal(history.orders.filter(entry => entry.id === order.id).length, 1);
  });
});
