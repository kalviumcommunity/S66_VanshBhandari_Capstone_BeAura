const jwt = require("jsonwebtoken");
const User = require("../models/users");
const { secret } = require("../config");

async function requireSession(req, res, next) {
  res.set("Cache-Control", "no-store");
  const token = /^Bearer (\S+)$/.exec(req.get("Authorization") || "")?.[1];
  const reject = () => res.status(401).json({ message: "Please log in again" });
  let claims;
  try {
    claims = jwt.verify(token, secret, { algorithms: ["HS256"], maxAge: "1h" });
  } catch {
    return reject();
  }
  const { id, version } = claims;
  if (typeof id !== "string" || !/^[a-f0-9]{24}$/.test(id) || !Number.isInteger(version)) return reject();
  // Existing records have no sessionVersion until the first password reset.
  const sessionVersion = version === 0 ? { $in: [0, null] } : version;
  if (!await User.exists({ _id: id, sessionVersion })) return reject();
  req.user = claims;
  return next();
}

module.exports = function requireProfileOwner(req, res, next) {
  return requireSession(req, res, () => {
    if (!/^[a-fA-F0-9]{24}$/.test(req.params.id)) return res.status(400).json({ message: "Invalid user ID" });
    if (req.user.id !== req.params.id.toLowerCase()) return res.status(403).json({ message: "Access denied" });
    return next();
  });
};
module.exports.requireSession = requireSession;
