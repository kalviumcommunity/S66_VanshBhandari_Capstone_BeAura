
const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");
const jsonObject = require("../middleware/jsonObject");

// Per-process limits. Use a shared gateway limit for multiple instances.
const attempts = new Map();
setInterval(() => attempts.clear(), 60000).unref();
router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
function limit(max) {
  return (req, res, next) => {
    const key = req.route.path + ":" + req.ip;
    const count = (attempts.get(key) || 0) + 1;
    attempts.set(key, count);
    if (count > max) return res.status(429).json({ message: "Try again in a minute." });
    next();
  };
}


router.post("/signup", limit(5), jsonObject, authController.signup);


router.post("/login", limit(10), jsonObject, authController.login);


router.post("/google", limit(10), jsonObject, authController.googleSignIn);


router.post("/forgot-password", limit(3), jsonObject, authController.forgotPassword);


router.post("/reset-password", limit(5), jsonObject, authController.resetPassword);

module.exports = router;
