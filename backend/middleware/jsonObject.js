module.exports = function jsonObject(req, res, next) {
  if (!req.is("application/json")) {
    return res.status(415).json({ message: "Use application/json" });
  }
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body) ||
      req.get("content-length") === "0") {
    return res.status(400).json({ message: "Expected a JSON object" });
  }
  next();
};
