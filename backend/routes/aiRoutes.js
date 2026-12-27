const router = require("express").Router();
const { requireSession } = require("../middleware/auth");
const jsonObject = require("../middleware/jsonObject");
const { findProducts } = require("../services/catalogue");
const { respond } = require("../services/ai");

// Per-process guardrail. A shared store is required when the API is scaled out.
const counts = new Map();
let total = 0;
let resetAt = 0;
function allow(id) {
  const now = Date.now();
  if (now >= resetAt) {
    counts.clear();
    total = 0;
    resetAt = now + 60000;
  }
  const used = counts.get(id) || 0;
  if (used >= 10 || total >= 60) return false;
  counts.set(id, used + 1);
  total++;
  return true;
}

function safeMessages(value) {
  if (!Array.isArray(value) || value.length < 1 || value.length > 12) return null;
  const messages = [];
  for (const item of value) {
    if (!item || Object.keys(item).length !== 2 || !["user", "assistant"].includes(item.role) ||
        typeof item.content !== "string" || !item.content.trim() || item.content.length > 500) return null;
    const content = item.content.trim();
    if (/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}|\b(?:sk-|mongodb(?:\+srv)?:\/\/|bearer\s)|\b\d{10,}\b/i.test(content)) return null;
    messages.push({ role: item.role, content });
  }
  if (messages.at(-1).role !== "user") return null;
  return messages;
}

router.post("/chat", requireSession, jsonObject, async (req, res) => {
  const { audience, consent, messages } = req.body;
  const history = safeMessages(messages);
  if (Object.keys(req.body).length !== 3 || consent !== true || !["men", "women"].includes(audience) || !history) {
    return res.status(400).json({ message: "Check consent, collection and message format, then try again." });
  }
  const hasProviderKey = Boolean(process.env.GEMINI_API_KEY?.trim() || process.env.OPENAI_API_KEY?.trim());
  if (process.env.AI_ENABLED !== "true" || !hasProviderKey) {
    return res.status(503).json({ message: "AI chat is unavailable. You can still browse the catalogue." });
  }
  if (!allow(req.user.id)) {
    const retryAfterSeconds = Math.max(1, Math.ceil((resetAt - Date.now()) / 1000));
    res.set("Retry-After", String(retryAfterSeconds));
    return res.status(429).json({ message: "Chat limit reached. Please try again shortly.", retryAfterSeconds });
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  const cancel = () => { if (!res.writableEnded) controller.abort(); };
  res.once("close", cancel);
  try {
    const [general, beard] = await Promise.all([
      findProducts({ audience }, true),
      findProducts({ audience, category: "beardcare" }, true)
    ]);
    const products = [...general, ...beard].sort((a, b) => a.pricePaise - b.pricePaise || a.productId - b.productId);
    const result = await respond(history, audience, products, controller.signal);
    if (!result) return res.status(502).json({ message: "AI service unavailable. Please try again later." });
    return res.json({ ...result, disclaimer: "General shopping guidance only; not a medical diagnosis or treatment." });
  } catch {
    if (res.destroyed) return;
    if (controller.signal.aborted) return res.status(504).json({ message: "AI request timed out." });
    return res.status(502).json({ message: "AI service unavailable. Please try again later." });
  } finally {
    clearTimeout(timer);
    res.off("close", cancel);
  }
});

module.exports = router;
