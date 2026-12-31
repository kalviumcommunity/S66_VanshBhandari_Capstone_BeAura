
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: false,
    unique: true,
    sparse: true
  },
  phone: {
    type: String,
    unique: true,
    sparse: true
  },
  phoneVerified: {
    type: Boolean,
    default: false
  },
  password: {
    type: String,
    required: false
  },
  googleId: {
    type: String,
    unique: true,
    sparse: true
  },
  authProvider: {
    type: String,
    enum: ["local", "google", "phone"],
    default: "local"
  },
  skinType: {
    type: String,
    default: ""
  },
  hairType: {
    type: String,
    default: ""
  },
  faceType: {
    type: String,
    default: ""
  },
  sessionVersion: { type: Number, default: 0 },
  preferredCollection: { type: String, enum: ["men", "women", ""], default: "" },
  setupCompleted: { type: Boolean, default: false },
  resetDigest: { type: String, select: false },
  resetPasswordExpires: {
    type: Date
  }
});

module.exports = mongoose.model("User", userSchema);
