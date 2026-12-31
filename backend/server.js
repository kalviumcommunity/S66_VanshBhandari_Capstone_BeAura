

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, ".env"), quiet: true });
if (process.env.NODE_ENV !== "production") {
  const local = {};
  require("dotenv").config({ path: path.join(__dirname, ".env.local"), quiet: true, processEnv: local });
  for (const [key, value] of Object.entries(local)) {
    if (!process.env[key]) process.env[key] = value;
  }
}
const { origin } = require("./config");

const app = express();


app.disable("x-powered-by");
app.use((req, res, next) => {
  res.set("X-Content-Type-Options", "nosniff");
  next();
});
app.use(cors({ origin }));

const { handleWebhook } = require("./controllers/paymentController");
app.post("/api/payments/webhook", express.raw({ type: "application/json", limit: "64kb" }), handleWebhook);

app.use(express.json({ limit: "16kb" }));


const authRoutes = require("./routes/authRoutes");
const recommendRoutes = require("./routes/recommendRoutes");
const userRoutes = require("./routes/userRoutes");



app.use("/api/auth", authRoutes);
app.use("/api/ai", require("./routes/aiRoutes"));


app.use("/api/recommend", recommendRoutes);
app.use("/api/products", require("./routes/productRoutes"));
app.post("/api/checkout/preview", require("./middleware/jsonObject"), require("./controllers/checkout"));
app.use("/api", require("./routes/paymentRoutes"));


app.use("/api/user", userRoutes);
app.use("/api/addresses", require("./routes/addressRoutes"));


app.get("/", (req, res) => {
  res.send("BeAura API is running smoothly!");
});

app.get("/healthz", (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.set("Cache-Control", "no-store");
  res.status(connected ? 200 : 503).json({ status: connected ? "ready" : "unavailable" });
});


app.use((req, res) => res.status(404).json({ message: "Route not found" }));

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.type === "entity.too.large") return res.status(413).json({ message: "Request too large" });
  if (err.status === 415) return res.status(415).json({ message: "Unsupported media type" });
  if (err instanceof mongoose.Error.MongooseServerSelectionError ||
      err.name === "MongoServerSelectionError" || err.name === "MongoNetworkError") {
    return res.status(503).json({ message: "Database temporarily unavailable" });
  }
  if (err instanceof mongoose.Error.ValidationError || err instanceof mongoose.Error.CastError) {
    return res.status(400).json({ message: "Invalid field value" });
  }
  if (err.status === 400) return res.status(400).json({ message: "Invalid request" });
  res.status(500).json({ message: "Request failed" });
});

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB Connected Successfully"))
  .catch(() => console.error("Database connection failed"));


if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

module.exports = app;
