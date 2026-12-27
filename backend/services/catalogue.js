const Product = require("../models/Product");

const options = {
  category: ["skincare", "haircare", "beardcare"],
  audience: ["men", "women"],
  skinType: ["dry", "oily", "sensitive", "combination", "normal"],
  hairType: ["dry", "normal", "oily", "curly", "straight", "wavy", "coily"],
  faceType: ["oval", "round", "square", "heart", "diamond"]
};

function parseFilters(input, recommend) {
  const filters = {};
  for (const [key, raw] of Object.entries(input)) {
    if (key === "budgetPaise") {
      const amount = !recommend && typeof raw === "string" && /^\d+$/.test(raw) ? Number(raw) : raw;
      if (!Number.isSafeInteger(amount) || amount < 0) return null;
      filters.budgetPaise = amount;
    } else if (key === "excludeIngredients") {
      if (!recommend || !Array.isArray(raw) || raw.length > 25 ||
          raw.some(v => typeof v !== "string" || !v.trim() || v.length > 120)) return null;
      filters.excludeIngredients = raw.map(v => v.trim().toLowerCase());
    } else {
      if (typeof raw !== "string" || !raw.trim() || raw.length > 80) return null;
      const value = raw.trim().toLowerCase();
      if (key !== "concern" && (!Object.hasOwn(options, key) || !options[key].includes(value))) return null;
      filters[key] = value;
    }
  }
  return filters;
}

async function findProducts(filters, recommend = false) {
  const query = { active: true, availability: "listed", ingredientCoverage: "full", currency: "INR" };
  if (recommend) query.recommendationApproved = true;
  if (filters.productId) query.productId = filters.productId;
  if (filters.productIds) query.productId = { $in: filters.productIds };
  if (filters.category) query.category = filters.category;
  if (filters.audience) query.audience = filters.audience;
  if (filters.concern) query.concerns = filters.concern;
  if (filters.budgetPaise !== undefined) query.pricePaise = { $lte: filters.budgetPaise };
  const matches = [];
  if (filters.skinType) matches.push({ skinTypes: filters.skinType });
  if (filters.hairType) matches.push({ hairTypes: { $in: ["all", filters.hairType] } });
  if (matches.length) query.$or = matches;
  else if (filters.faceType) return []; // No verified face-shape tags.
  if (recommend && !filters.category) query.category = { $ne: "beardcare" };

  const products = await Product.find(query).select("-_id -active -recommendationApproved -ref")
    .sort({ pricePaise: 1, productId: 1 }).lean();
  return products.filter(p => !filters.excludeIngredients?.some(term =>
    p.ingredients.some(name => name.toLowerCase().includes(term))));
}

module.exports = { parseFilters, findProducts, skinTypes: options.skinType, hairTypes: options.hairType };
