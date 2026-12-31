const { parseFilters, findProducts } = require("../services/catalogue");

exports.getRecommendations = async (req, res) => {
  const filters = parseFilters(req.body, true);
  if (!filters) return res.status(400).json({ message: "Invalid recommendation filters" });
  const candidates = await findProducts(filters, true);
  const recommendations = [];
  let totalPaise = 0;
  for (const product of candidates) {
    if (filters.budgetPaise !== undefined && totalPaise + product.pricePaise > filters.budgetPaise) break;
    recommendations.push(product);
    totalPaise += product.pricePaise;
  }
  res.json({ count: recommendations.length, recommendations, totalPaise, currency: "INR" });
};
