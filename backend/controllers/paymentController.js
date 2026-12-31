const crypto = require("node:crypto");
const { resolveAddress } = require("../models/AddressBook");
const Order = require("../models/Order");
const { buildCartQuote } = require("../services/quote");
const {
  getRazorpayConfig,
  isRazorpayConfigured,
  isWebhookConfigured,
  createRazorpayOrder,
  verifyCheckoutSignature,
  verifyWebhookSignature
} = require("../services/razorpay");

function serializeOrder(order) {
  return {
    id: String(order._id),
    items: order.items,
    shippingAddress: order.shippingAddress ?? null,
    totalPaise: order.totalPaise,
    currency: order.currency,
    status: order.status,
    provider: order.provider,
    receipt: order.receipt,
    razorpayOrderId: order.provider === "cod" ? null : order.razorpayOrderId,
    razorpayPaymentId: order.razorpayPaymentId || null,
    failureReason: order.failureReason || null,
    deliveredAt: order.deliveredAt ?? null,
    paidAt: order.paidAt || null,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt
  };
}

exports.createOrder = async (req, res) => {
  res.set("Cache-Control", "no-store");
  if (!isRazorpayConfigured()) {
    return res.status(503).json({ message: "Payments are not configured" });
  }

  const shippingAddress = await resolveAddress(req.user.id, req.body.delivery);
  if (!shippingAddress) return res.status(400).json({ message: "Choose a valid delivery address." });
  const result = await buildCartQuote({ items: req.body.items });
  if (result.error) {
    return res.status(result.status).json(result.error);
  }

  const { items, totalPaise, currency } = result.quote;
  const receipt = "rcpt_" + crypto.randomBytes(12).toString("hex");

  let rzpOrder;
  try {
    rzpOrder = await createRazorpayOrder({
      amountPaise: totalPaise,
      currency,
      receipt,
      notes: { userId: req.user.id }
    });
  } catch (err) {
    if (err.name === "TimeoutError" || err.name === "AbortError") {
      return res.status(504).json({ message: "Payment provider timed out" });
    }
    return res.status(502).json({ message: "Unable to create payment order" });
  }

  const order = await Order.create({
    userId: req.user.id,
    shippingAddress,
    items,
    totalPaise,
    currency,
    status: "created",
    provider: "razorpay",
    receipt,
    razorpayOrderId: rzpOrder.id
  });

  return res.status(201).json({
    orderId: String(order._id),
    razorpayOrderId: order.razorpayOrderId,
    amountPaise: order.totalPaise,
    currency: order.currency,
    keyId: getRazorpayConfig().keyId,
    items: order.items
  });
};

exports.verifyPayment = async (req, res) => {
  res.set("Cache-Control", "no-store");
  if (!isRazorpayConfigured()) {
    return res.status(503).json({ message: "Payments are not configured" });
  }

  const keys = Object.keys(req.body);
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  const validStrings = [razorpay_order_id, razorpay_payment_id, razorpay_signature]
    .every(v => typeof v === "string" && v.trim().length > 0 && v.length <= 200);

  if (keys.length !== 3 || !validStrings) {
    return res.status(400).json({ message: "Provide valid Razorpay verification fields" });
  }

  const order = await Order.findOne({ razorpayOrderId: razorpay_order_id.trim(), userId: req.user.id, provider: "razorpay" });
  if (!order) {
    return res.status(404).json({ message: "Order not found" });
  }

  const valid = verifyCheckoutSignature({
    razorpayOrderId: razorpay_order_id.trim(),
    razorpayPaymentId: razorpay_payment_id.trim(),
    razorpaySignature: razorpay_signature.trim()
  });

  if (!valid) {
    return res.status(400).json({ message: "Invalid payment signature" });
  }

  if (order.status !== "paid") {
    order.status = "paid";
    order.razorpayPaymentId = razorpay_payment_id.trim();
    order.failureReason = null;
    order.paidAt = order.paidAt || new Date();
    await order.save();
  }

  return res.json({ order: serializeOrder(order) });
};

exports.handleWebhook = async (req, res) => {
  res.set("Cache-Control", "no-store");
  if (!isWebhookConfigured()) {
    return res.status(503).json({ message: "Payment webhooks are not configured" });
  }

  const signature = req.get("x-razorpay-signature");
  if (!Buffer.isBuffer(req.body) || !verifyWebhookSignature({ rawBody: req.body, signature })) {
    return res.status(400).json({ message: "Invalid webhook signature" });
  }

  let payload;
  try {
    payload = JSON.parse(req.body.toString("utf8"));
  } catch {
    return res.status(400).json({ message: "Invalid webhook payload" });
  }

  if (!payload || typeof payload !== "object") {
    return res.status(400).json({ message: "Invalid webhook payload" });
  }

  const event = payload.event;
  const eventId = req.get("x-razorpay-event-id");
  const paymentEntity = payload.payload?.payment?.entity;
  const orderEntity = payload.payload?.order?.entity;
  const razorpayOrderId = paymentEntity?.order_id || orderEntity?.id;

  if (typeof razorpayOrderId !== "string" || !razorpayOrderId.trim()) {
    return res.json({ received: true });
  }

  const order = await Order.findOne({ razorpayOrderId: razorpayOrderId.trim(), provider: "razorpay" });
  if (!order) {
    return res.json({ received: true });
  }

  if (eventId && Array.isArray(order.webhookEvents) && order.webhookEvents.includes(eventId)) {
    return res.json({ received: true, duplicate: true });
  }

  if (event === "payment.captured" || event === "order.paid") {
    if (order.status !== "paid") {
      order.status = "paid";
      if (typeof paymentEntity?.id === "string" && paymentEntity.id.trim()) {
        order.razorpayPaymentId = paymentEntity.id.trim();
      }
      order.failureReason = null;
      order.paidAt = order.paidAt || new Date();
    }
  } else if (event === "payment.failed") {
    if (order.status === "created") {
      order.status = "failed";
      if (typeof paymentEntity?.id === "string" && paymentEntity.id.trim()) {
        order.razorpayPaymentId = paymentEntity.id.trim();
      }
      order.failureReason = typeof paymentEntity?.error_description === "string" && paymentEntity.error_description.trim()
        ? paymentEntity.error_description.trim().slice(0, 200)
        : "Payment failed";
    }
  }

  if (eventId) {
    order.webhookEvents = [...(order.webhookEvents || []).slice(-49), eventId];
  }
  await order.save();

  return res.json({ received: true });
};

exports.createCodOrder = async (req, res) => {
  res.set("Cache-Control", "no-store");
  const { items, requestId, expectedTotalPaise } = req.body;
  if (typeof requestId !== "string" || !/^[0-9a-f-]{36}$/.test(requestId) ||
      !Number.isSafeInteger(expectedTotalPaise) || expectedTotalPaise < 1) {
    return res.status(400).json({ message: "Invalid order confirmation" });
  }
  const receipt = `cod_${req.user.id}_${requestId}`;
  const filter = { userId: req.user.id, receipt };
  const existing = await Order.findOne(filter).lean();
  if (existing) return res.json({ order: serializeOrder(existing) });
  const shippingAddress = await resolveAddress(req.user.id, req.body.delivery);
  if (!shippingAddress) return res.status(400).json({ message: "Choose a valid delivery address." });
  const result = await buildCartQuote({ items });
  if (result.error) return res.status(result.status).json(result.error);
  if (expectedTotalPaise !== result.quote.totalPaise) {
    return res.status(409).json({ message: "Prices changed. Review your cart again." });
  }
  const order = await Order.findOneAndUpdate(filter, { $setOnInsert: {
    ...result.quote, shippingAddress, status: "confirmed", provider: "cod", razorpayOrderId: receipt
  } }, { upsert: true, new: true, runValidators: true });
  return res.status(201).json({ order: serializeOrder(order) });
};

exports.listOrders = async (req, res) => {
  res.set("Cache-Control", "no-store");
  const orders = await Order.find({ userId: req.user.id }).sort({ createdAt: -1, _id: -1 }).lean();
  return res.json({ orders: orders.map(serializeOrder) });
};

exports.getOrder = async (req, res) => {
  res.set("Cache-Control", "no-store");
  if (!/^[a-fA-F0-9]{24}$/.test(req.params.id)) {
    return res.status(400).json({ message: "Invalid order ID" });
  }
  const order = await Order.findOne({ _id: req.params.id, userId: req.user.id }).lean();
  if (!order) {
    return res.status(404).json({ message: "Order not found" });
  }
  return res.json({ order: serializeOrder(order) });
};
