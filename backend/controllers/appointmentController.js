
const Appointment = require("../models/appointment");
const User = require("../models/users");
const mongoose = require("mongoose");


const DOCTOR_MAP = {
  1: "Dr. Julian Vance",
  2: "Dr. Elena Rossi"
};


exports.getUserAppointments = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ message: "Invalid user ID format" });
    }

    const appointments = await Appointment.find({ user: userId }).populate("user", "name email skinType hairType faceType");
    res.status(200).json(appointments);

  } catch (err) {
    res.status(500).json({ message: "Server error retrieving appointments: " + err.message });
  }
};
