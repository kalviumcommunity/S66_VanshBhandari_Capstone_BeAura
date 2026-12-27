const mongoose = require("mongoose");
const rows = require("./products.json");

async function seed(Product) {
  if (Product.db.name !== "beaura_dev") throw new Error("Unexpected database");
  const docs = rows.map(row => new Product(row));
  await Promise.all(docs.map(doc => doc.validate()));
  await Product.init();
  const existing = await Product.find({ productId: { $in: rows.map(row => row.productId) } }).lean();
  for (const record of existing) {
    const row = rows.find(item => item.productId === record.productId);
    if (record.sourceUrl !== row.sourceUrl || record.quantity !== row.quantity || record.unit !== row.unit) {
      throw new Error("Product ID conflict");
    }
  }
  // Never overwrite reviewed changes or re-enable a manually disabled product.
  const result = await Product.bulkWrite(docs.map(doc => ({
    updateOne: {
      filter: { productId: doc.productId, sourceUrl: doc.sourceUrl, quantity: doc.quantity, unit: doc.unit },
      update: { $setOnInsert: doc.toObject() },
      upsert: true
    }
  })));
  return { inserted: result.upsertedCount, unchanged: result.matchedCount };
}

module.exports = seed;

if (require.main === module) {
  require("dotenv").config({ path: require("node:path").join(__dirname, "../.env"), quiet: true });
  async function run() {
    if (process.env.NODE_ENV === "production" || (process.env.PRODUCT_DB_NAME && process.env.PRODUCT_DB_NAME !== "beaura_dev")) {
      throw new Error("Development only");
    }
    const Product = require("../models/Product");
    await mongoose.connect(process.env.MONGO_URI, { dbName: "beaura_dev", serverSelectionTimeoutMS: 12000 });
    console.log(await seed(Product));
    console.log("Active records:", await Product.countDocuments({ active: true }));
  }
  run().catch(err => {
    console.error("Catalogue seed failed", err.name, err.code || "");
    process.exitCode = 1;
  }).finally(() => mongoose.disconnect());
}
