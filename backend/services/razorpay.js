const crypto = require("node:crypto");

const RAZORPAY_API_BASE = "https://api.razorpay.com/v1";

function getRazorpayConfig() {
  return {
    keyId: (process.env.RAZORPAY_KEY_ID || "").trim(),
    keySecret: (process.env.RAZORPAY_KEY_SECRET || "").trim(),
    webhookSecret: (process.env.RAZORPAY_WEBHOOK_SECRET || "").trim()
  };
}

function isRazorpayConfigured() {
  const { keyId, keySecret } = getRazorpayConfig();
  return Boolean(keyId && keySecret);
}

function isWebhookConfigured() {
  const { webhookSecret } = getRazorpayConfig();
  return Boolean(webhookSecret);
}

function timingSafeEqualHex(expectedHex, providedHex) {
  if (typeof providedHex !== "string" || !/^[a-f0-9]{64}$/i.test(providedHex)) {
    return false;
  }
  const expected = Buffer.from(expectedHex, "hex");
  const provided = Buffer.from(providedHex.toLowerCase(), "hex");
  return expected.length === provided.length && crypto.timingSafeEqual(expected, provided);
}

/**
 * Creates a Razorpay order via REST API using server-side credentials.
 */
async function createRazorpayOrder({ amountPaise, currency = "INR", receipt, notes = {} }) {
  const { keyId, keySecret } = getRazorpayConfig();
  if (!keyId || !keySecret) {
    throw new Error("Razorpay credentials are not configured");
  }

  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const response = await fetch(`${RAZORPAY_API_BASE}/orders`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency,
      receipt,
      notes
    }),
    signal: AbortSignal.timeout(10000)
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || !data || typeof data.id !== "string") {
    const err = new Error("Razorpay order creation failed");
    err.status = 502;
    throw err;
  }
  return data;
}

/**
 * Verifies Razorpay Checkout payment signature: HMAC-SHA256(order_id|payment_id, key_secret).
 */
function verifyCheckoutSignature({ razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
  const { keySecret } = getRazorpayConfig();
  if (!keySecret || typeof razorpayOrderId !== "string" || typeof razorpayPaymentId !== "string") {
    return false;
  }
  const expectedHex = crypto
    .createHmac("sha256", keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest("hex");
  return timingSafeEqualHex(expectedHex, razorpaySignature);
}

/**
 * Verifies Razorpay webhook signature against the raw request body buffer.
 */
function verifyWebhookSignature({ rawBody, signature }) {
  const { webhookSecret } = getRazorpayConfig();
  if (!webhookSecret || !Buffer.isBuffer(rawBody)) {
    return false;
  }
  const expectedHex = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody)
    .digest("hex");
  return timingSafeEqualHex(expectedHex, signature);
}

module.exports = {
  getRazorpayConfig,
  isRazorpayConfigured,
  isWebhookConfigured,
  createRazorpayOrder,
  verifyCheckoutSignature,
  verifyWebhookSignature
};
