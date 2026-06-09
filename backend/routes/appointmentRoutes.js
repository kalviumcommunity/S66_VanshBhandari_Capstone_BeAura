
const express = require("express");
const router = express.Router();
const appointmentController = require("../controllers/appointmentController");
const auth = require("../middleware/auth");


router.post("/book", auth, appointmentController.book);


router.get("/:userId", auth, appointmentController.getUserAppointments);

module.exports = router;
