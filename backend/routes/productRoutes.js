const router = require("express").Router();
const { parseFilters, findProducts } = require("../services/catalogue");

router.get("/", async (req, res) => {
  const filters = parseFilters(req.query, false);
  if (!filters) return res.status(400).json({ message: "Invalid product filters" });
  const products = await findProducts(filters);
  res.json({ count: products.length, products });
});

router.get("/:id", async (req, res) => {
  const productId = Number(req.params.id);
  if (!/^[1-9]\d*$/.test(req.params.id) || !Number.isSafeInteger(productId))
    return res.status(400).json({ message: "Invalid product ID" });
  const [product] = await findProducts({ productId });
  if (!product) return res.status(404).json({ message: "Product unavailable" });
  res.json(product);
});

module.exports = router;
