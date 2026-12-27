
const express = require("express");
const router = express.Router();
const userController = require("../controllers/userController");
const auth = require("../middleware/auth");


router.get("/:id", auth, userController.getProfile);


router.put("/:id", auth, require("../middleware/jsonObject"), userController.updateProfile);

module.exports = router;
