const { buildCartQuote } = require("../services/quote");

// Read-only quote. Only the catalogue supplies product identity and prices.
module.exports = async (req, res) => {
  res.set("Cache-Control", "no-store");
  const result = await buildCartQuote(req.body);
  if (result.error) {
    return res.status(result.status).json(result.error);
  }
  return res.json(result.quote);
};
