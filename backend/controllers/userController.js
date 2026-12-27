const User = require("../models/users");
const profileFields = "name email skinType hairType faceType";

function sendProfile(res, user) {
  if (!user) return res.status(404).json({ message: "User not found" });
  res.json(user);
}

exports.getProfile = async (req, res) => {
  const user = await User.findById(req.user.id).select(profileFields);
  sendProfile(res, user);
};

exports.updateProfile = async (req, res) => {
  const updates = {};
  for (const key of ["name", "skinType", "hairType", "faceType"]) {
    if (!Object.hasOwn(req.body, key)) continue;
    const value = req.body[key];
    if (typeof value !== "string" || value.length > 100 || (key === "name" && !value.trim())) {
      return res.status(400).json({ message: "Invalid " + key });
    }
    updates[key] = value.trim();
  }
  if (!Object.keys(updates).length) return res.status(400).json({ message: "No editable fields" });

  const user = await User.findByIdAndUpdate(req.user.id, updates,
    { new: true, runValidators: true }).select(profileFields);
  sendProfile(res, user);
};
