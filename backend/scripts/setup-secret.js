const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const root = path.join(__dirname, "..");
require("dotenv").config({ path: path.join(root, ".env"), quiet: true });
if (process.env.NODE_ENV === "production" || process.env.JWT_SECRET) {
  console.log("Skipping local secret creation. Production or existing JWT_SECRET detected.");
} else {
  fs.writeFileSync(path.join(root, ".env.local"),
    "JWT_SECRET=" + crypto.randomBytes(32).toString("hex") + "\n",
    { flag: "wx", mode: 0o600 });
  console.log("Created a local signing secret in backend/.env.local");
}
