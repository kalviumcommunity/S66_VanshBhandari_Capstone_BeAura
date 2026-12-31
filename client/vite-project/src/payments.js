const api = (import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api';

export async function createCodOrder(cart, expectedTotalPaise, requestId, token, signal, delivery) {
  return fetch(api + '/orders/cod', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ items: cart.map(({ productId, count }) => ({ productId, count })), expectedTotalPaise, requestId, delivery }),
    signal
  });
}

let razorpayScriptPromise = null;

/**
 * Dynamically loads Razorpay Checkout v1 script once.
 */
export function loadRazorpayScript() {
  if (typeof window !== 'undefined' && window.Razorpay) {
    return Promise.resolve(true);
  }
  if (razorpayScriptPromise) return razorpayScriptPromise;
  razorpayScriptPromise = new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => {
      razorpayScriptPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });
  return razorpayScriptPromise;
}

/**
 * Creates a server-verified Razorpay order from cart items.
 */
export async function createPaymentOrder(cart, token, signal, delivery) {
  const items = cart.map(({ productId, count }) => ({ productId, count }));
  const response = await fetch(api + '/payments/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ items, delivery }),
    signal,
    cache: 'no-store'
  });
  const data = await response.json().catch(() => ({}));
  return { status: response.status, ok: response.ok, data };
}

/**
 * Verifies Razorpay checkout signature on the backend and marks the order paid.
 */
export async function verifyRazorpayPayment(payload, token) {
  const response = await fetch(api + '/payments/verify', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload),
    cache: 'no-store'
  });
  const data = await response.json().catch(() => ({}));
  return { status: response.status, ok: response.ok, data };
}

/**
 * Fetches the authenticated user's persisted Razorpay orders.
 */
export async function listOrders(token, signal) {
  const response = await fetch(api + '/orders', {
    headers: { Authorization: `Bearer ${token}` },
    signal,
    cache: 'no-store'
  });
  const data = await response.json().catch(() => ({}));
  return { status: response.status, ok: response.ok, data };
}
