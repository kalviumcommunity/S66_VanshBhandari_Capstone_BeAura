

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const app = express();


app.use(cors());


app.use(express.json());


const authRoutes = require("./routes/authRoutes");
const appointmentRoutes = require("./routes/appointmentRoutes");
const recommendRoutes = require("./routes/recommendRoutes");
const userRoutes = require("./routes/userRoutes");



app.use("/api/auth", authRoutes);


app.use("/api/appointments", appointmentRoutes);


app.use("/api/recommend", recommendRoutes);


app.use("/api/user", userRoutes);


app.get("/", (req, res) => {
  res.send("BeAura API is running smoothly!");
});


mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB Connected Successfully"))
  .catch((err) => console.error("Database connection error: ", err));


if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

module.exports = app;