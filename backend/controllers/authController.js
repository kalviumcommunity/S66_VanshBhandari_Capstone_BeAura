const User = require("../models/users");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("node:crypto");
const { secret, origin } = require("../config");
const { verifyGoogleIdToken } = require("../services/googleAuth");

const validEmail = email => typeof email === "string" && email.length <= 254 &&
  /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email);
const strongEnough = p => typeof p === "string" && [...p].length >= 8 && Buffer.byteLength(p) <= 72;
const passwordMessage = "Use at least 8 characters and at most 72 UTF-8 bytes.";
const digest = token => crypto.createHash("sha256").update(token).digest("hex");

function session({ _id, name, email, phone, skinType, hairType, faceType, preferredCollection, setupCompleted, sessionVersion }) {
  const token = jwt.sign({ id: String(_id), version: sessionVersion ?? 0 }, secret,
    { algorithm: "HS256", expiresIn: "1h" });
  return { token, user: { _id, name, email: email || "", phone: phone || "", skinType, hairType, faceType, preferredCollection, setupCompleted } };
}

exports.signup = async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!validEmail(email) || typeof name !== "string" || !name.trim() || name.length > 100)
    return res.status(400).json({ message: "Enter a valid name and email" });
  if (!strongEnough(password)) return res.status(400).json({ message: passwordMessage });
  try {
    const user = await User.create({ name: name.trim(), email, password: await bcrypt.hash(password, 12) });
    res.status(201).json(session(user));
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: "Unable to register this account" });
    throw err;
  }
};

const dummyHash = bcrypt.hashSync(crypto.randomBytes(32).toString("hex"), 12);
exports.login = async (req, res) => {
  const { email, password } = req.body || {};
  if (!validEmail(email) || typeof password !== "string" || !password)
    return res.status(400).json({ message: "Enter an email and password" });
  const user = await User.findOne({ email });
  const matches = await bcrypt.compare(password, user?.password || dummyHash);
  if (!user || !matches) return res.status(401).json({ message: "Invalid email or password" });
  res.json(session(user));
};

exports.forgotPassword = async (req, res) => {
  const { email } = req.body || {};
  if (!validEmail(email)) return res.status(400).json({ message: "Enter a valid email" });
  const { RESEND_API_KEY, RESET_FROM } = process.env;
  if (!RESEND_API_KEY || !RESET_FROM)
    return res.status(503).json({ message: "Password recovery is currently unavailable." });
  const token = crypto.randomBytes(32).toString("hex");
  const user = await User.findOneAndUpdate({ email }, {
    resetDigest: digest(token), resetPasswordExpires: new Date(Date.now() + 900000)
  });
  res.status(202).json({ message: "If an account exists, check your inbox for a reset link." });
  if (!user) return;
  try {
    const result = await fetch("https://api.resend.com/emails", {
      method: "POST", signal: AbortSignal.timeout(8000),
      headers: { Authorization: "Bearer " + RESEND_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ from: RESET_FROM, to: [user.email], subject: "Reset your BeAura password",
        text: "This link expires in 15 minutes. " + origin + "/reset-password#" + token })
    });
    if (!result.ok) throw new Error();
  } catch {
    console.error("Password recovery email delivery failed");
  }
};

exports.resetPassword = async (req, res) => {
  const { token, password } = req.body || {};
  const invalid = () => res.status(400).json({ message: "Invalid or expired reset link" });
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) return invalid();
  if (!strongEnough(password)) return res.status(400).json({ message: passwordMessage });
  const hash = await bcrypt.hash(password, 12);
  const result = await User.updateOne({
    resetDigest: digest(token), resetPasswordExpires: { $gt: new Date() }
  }, {
    $set: { password: hash }, $inc: { sessionVersion: 1 },
    $unset: { resetDigest: 1, resetPasswordExpires: 1 }
  });
  if (!result.modifiedCount) return invalid();
  res.json({ message: "Password updated successfully" });
};

exports.googleSignIn = async (req, res) => {
  const clientId = (process.env.GOOGLE_CLIENT_ID || "").trim();
  if (!clientId) {
    return res.status(503).json({ message: "Google Sign-In is not configured." });
  }

  const { credential } = req.body || {};
  if (Object.keys(req.body || {}).length !== 1 ||
      typeof credential !== "string" || !credential.trim() || credential.length > 4096) {
    return res.status(400).json({ message: "Invalid Google credential" });
  }

  let profile;
  try {
    profile = await verifyGoogleIdToken(credential, clientId);
  } catch (err) {
    if (err.name === "TimeoutError" || err.name === "AbortError") {
      return res.status(504).json({ message: "Google verification timed out" });
    }
    return res.status(502).json({ message: "Unable to verify Google account" });
  }

  if (!profile || !validEmail(profile.email)) {
    return res.status(401).json({ message: "Invalid or expired Google credential" });
  }

  let user = await User.findOne({ $or: [{ googleId: profile.sub }, { email: profile.email }] });
  if (user) {
    if (!user.googleId) {
      user.googleId = profile.sub;
      await user.save();
    }
  } else {
    user = await User.create({
      name: profile.name,
      email: profile.email,
      googleId: profile.sub,
      authProvider: "google"
    });
  }

  return res.json(session(user));
};
