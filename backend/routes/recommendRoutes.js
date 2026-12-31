
const express = require("express");
const router = express.Router();
const recommendController = require("../controllers/recommendController");


router.post("/", require("../middleware/jsonObject"), recommendController.getRecommendations);

module.exports = router;
