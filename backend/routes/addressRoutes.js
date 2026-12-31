const express = require("express");
const { requireSession } = require("../middleware/auth");
const { AddressBook, states, normalizeAddress } = require("../models/AddressBook");

const router = express.Router();
router.use(requireSession, (_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

function serialize(book) {
  return { addresses: book?.addresses ?? [], defaultId: book?.defaultId ?? null, states };
}

router.get("/", async (req, res) => res.json(serialize(await AddressBook.findById(req.user.id))));

async function change(req, res) {
  const existing = await AddressBook.findById(req.user.id);
  const book = existing ?? new AddressBook({ _id: req.user.id });
  const entry = req.params.id && /^[a-f0-9]{24}$/i.test(req.params.id) ? book.addresses.id(req.params.id) : null;
  if (req.params.id && !entry) return res.status(404).json({ message: "Address not found." });

  if (req.method === "DELETE") {
    entry.deleteOne();
    if (book.defaultId?.equals(entry._id)) book.defaultId = book.addresses[0]?._id ?? null;
  } else {
    const address = normalizeAddress(req.body?.address);
    if (!address) return res.status(400).json({ message: "Enter a valid Indian delivery address." });
    const saved = entry ?? book.addresses.create(address);
    if (entry) entry.set(address);
    else {
      if (book.addresses.length >= 20) return res.status(400).json({ message: "Remove a saved address before adding another." });
      book.addresses.push(saved);
    }
    if (req.body.makeDefault === true || !book.defaultId) book.defaultId = saved._id;
    try {
      await book.save();
    } catch (error) {
      if (error.name === "VersionError" || error.code === 11000) return res.status(409).json({ message: "Addresses changed. Reload and try again." });
      throw error;
    }
    return res.json({ ...serialize(book), savedId: saved._id });
  }

  try {
    await book.save();
  } catch (error) {
    if (error.name === "VersionError") return res.status(409).json({ message: "Addresses changed. Reload and try again." });
    throw error;
  }
  return res.json(serialize(book));
}

router.post("/", change);
router.put("/:id", change);
router.delete("/:id", change);
module.exports = router;
