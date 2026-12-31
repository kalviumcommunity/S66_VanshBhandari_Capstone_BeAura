const mongoose = require("mongoose");

const text = { type: String, trim: true, required: true };
const integer = { type: Number, required: true, min: 1, validate: Number.isSafeInteger };
const productSchema = new mongoose.Schema({
  productId: { ...integer, min: 10, unique: true, immutable: true },
  ref: text,
  brand: text,
  name: text,
  quantity: integer,
  unit: { ...text, enum: ["ml", "g"] },
  category: { ...text, enum: ["skincare", "haircare", "beardcare"] },
  audience: { type: [String], enum: ["men", "women"], validate: a => a.length > 0 },
  currency: { ...text, enum: ["INR"] },
  pricePaise: integer,
  referencePricePaise: { type: Number, min: 1, validate: v => v == null || Number.isSafeInteger(v) },
  sourceUrl: { ...text, match: /^https:\/\// },
  imageUrl: {
    type: String,
    trim: true,
    validate: value => value === "" || (typeof value === "string" &&
      value.startsWith("https://") && URL.canParse(value) &&
      new URL(value).protocol === "https:")
  },
  checkedAt: { type: Date, required: true },
  skinTypes: [String],
  hairTypes: [String],
  concerns: [String],
  benefits: [String],
  minAge: { type: Number, min: 0 },
  ingredients: { type: [text], validate: a => a.length > 0 },
  ingredientCoverage: { ...text, enum: ["full", "partial"] },
  availability: { type: String, enum: ["listed", "unknown", "unavailable"], default: "unknown" },
  active: { type: Boolean, default: false },
  recommendationApproved: { type: Boolean, default: false }
}, { strict: "throw", versionKey: false });

productSchema.pre("validate", function () {
  if (this.active && (this.ingredientCoverage !== "full" || this.availability !== "listed")) {
    this.invalidate("active", "Check ingredients and availability before activation");
  }
  if (this.recommendationApproved && !this.active) {
    this.invalidate("recommendationApproved", "Inactive products cannot be recommended");
  }
});

// Keep existing user accounts in the original database.
const dbName = process.env.PRODUCT_DB_NAME || (process.env.NODE_ENV === "production" ? null : "beaura_dev");
if (!dbName || (process.env.NODE_ENV === "production" && dbName === "beaura_dev")) {
  throw new Error("Set a dedicated PRODUCT_DB_NAME for production");
}
module.exports = mongoose.connection.useDb(dbName, { useCache: true }).model("Product", productSchema);
