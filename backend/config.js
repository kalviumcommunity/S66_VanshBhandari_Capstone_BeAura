const { JWT_SECRET, MONGO_URI, CLIENT_ORIGIN, NODE_ENV } = process.env;
if (!JWT_SECRET || JWT_SECRET.trim().length < 32) {
  throw new Error("Set JWT_SECRET to a random secret of at least 32 characters");
}
if (!MONGO_URI) throw new Error("Set MONGO_URI");
const origin = CLIENT_ORIGIN || "http://localhost:3000";
const url = new URL(origin);
if (url.origin !== origin || (url.protocol !== "https:" &&
    !(NODE_ENV !== "production" && url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname)))) {
  throw new Error("Set CLIENT_ORIGIN to the frontend HTTPS origin without a trailing slash");
}
module.exports = { secret: JWT_SECRET, origin };
