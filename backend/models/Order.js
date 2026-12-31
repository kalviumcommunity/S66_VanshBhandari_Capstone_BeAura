const mongoose = require("mongoose");

const { fields } = require("./AddressBook");

const integer = { type: Number, required: true, min: 1, validate: Number.isSafeInteger };
const text = { type: String, trim: true, required: true };

const orderItemSchema = new mongoose.Schema({
  productId: { ...integer, min: 10 },
  brand: text,
  category: { ...text, enum: ["skincare", "haircare", "beardcare"] },
  name: text,
  quantity: integer,
  unit: { ...text, enum: ["ml", "g"] },
  count: { ...integer, max: 99 },
  pricePaise: integer,
  linePaise: integer
}, { _id: false });

const orderSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  shippingAddress: { type: new mongoose.Schema(fields, { _id: false }) },
  items: { type: [orderItemSchema], validate: a => Array.isArray(a) && a.length > 0 && a.length <= 100 },
  totalPaise: integer,
  currency: { ...text, enum: ["INR"], default: "INR" },
  status: {
    type: String,
    enum: ["created", "paid", "failed", "refunded", "confirmed"],
    default: "created",
    index: true
  },
  provider: { type: String, enum: ["razorpay", "cod"], default: "razorpay", required: true },
  receipt: { ...text, unique: true },
  razorpayOrderId: { ...text, unique: true, index: true },
  razorpayPaymentId: { type: String, trim: true, default: null },
  failureReason: { type: String, trim: true, default: null },
  deliveredAt: { type: Date, default: null },
  paidAt: { type: Date, default: null },
  webhookEvents: { type: [String], default: [] }
}, { timestamps: true, versionKey: false });

module.exports = mongoose.model("Order", orderSchema);
