const express = require("express");
const { requireSession } = require("../middleware/auth");
const jsonObject = require("../middleware/jsonObject");
const {
  createOrder,
  createCodOrder,
  verifyPayment,
  listOrders,
  getOrder
} = require("../controllers/paymentController");

const router = express.Router();

router.post("/payments/orders", requireSession, jsonObject, createOrder);
router.post("/payments/verify", requireSession, jsonObject, verifyPayment);
router.get("/orders", requireSession, listOrders);
router.post("/orders/cod", requireSession, jsonObject, createCodOrder);
router.get("/orders/:id", requireSession, getOrder);

module.exports = router;
