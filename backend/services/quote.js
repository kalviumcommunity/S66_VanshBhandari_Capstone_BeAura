const { findProducts } = require("./catalogue");

/**
 * Validates cart items and computes an authoritative INR quote from the catalogue.
 */
async function buildCartQuote(body) {
  const { items } = body;
  if (Object.keys(body).length !== 1 || !Array.isArray(items) || !items.length || items.length > 100) {
    return { status: 400, error: { message: "Provide 1–100 cart items" } };
  }

  const ids = new Set();
  for (const item of items) {
    if (!item || Object.keys(item).length !== 2 ||
        !Number.isSafeInteger(item.productId) || item.productId < 1 || ids.has(item.productId) ||
        !Number.isInteger(item.count) || item.count < 1 || item.count > 99) {
      return { status: 400, error: { message: "Invalid or duplicate cart item" } };
    }
    ids.add(item.productId);
  }

  const products = await findProducts({ productIds: [...ids] });
  const byId = new Map(products.map(p => [p.productId, p]));
  const unavailable = [...ids].filter(id => !byId.has(id));
  if (unavailable.length) {
    return { status: 409, error: { message: "Review unavailable items", unavailable } };
  }

  let totalPaise = 0;
  const lines = items.map(({ productId, count }) => {
    const { name, brand, category, quantity, unit, pricePaise } = byId.get(productId);
    const linePaise = pricePaise * count;
    totalPaise += linePaise;
    if (!Number.isSafeInteger(pricePaise) || pricePaise <= 0 || !Number.isSafeInteger(totalPaise)) {
      throw new Error("Invalid catalogue total");
    }
    return { productId, brand, category, name, quantity, unit, count, pricePaise, linePaise };
  });

  return { status: 200, quote: { items: lines, totalPaise, currency: "INR" } };
}

module.exports = { buildCartQuote };
