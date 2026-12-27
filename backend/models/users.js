
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true,
    unique: true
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
    enum: ["local", "google"],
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
  resetDigest: { type: String, select: false },
  resetPasswordExpires: {
    type: Date
  }
});

module.exports = mongoose.model("User", userSchema);
