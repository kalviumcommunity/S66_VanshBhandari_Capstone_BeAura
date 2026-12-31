const mongoose = require("mongoose");

const states = "Andaman and Nicobar Islands|Andhra Pradesh|Arunachal Pradesh|Assam|Bihar|Chandigarh|Chhattisgarh|Dadra and Nagar Haveli and Daman and Diu|Delhi|Goa|Gujarat|Haryana|Himachal Pradesh|Jammu and Kashmir|Jharkhand|Karnataka|Kerala|Ladakh|Lakshadweep|Madhya Pradesh|Maharashtra|Manipur|Meghalaya|Mizoram|Nagaland|Odisha|Puducherry|Punjab|Rajasthan|Sikkim|Tamil Nadu|Telangana|Tripura|Uttar Pradesh|Uttarakhand|West Bengal".split("|");
const fields = {
  recipient: { type: String, required: true, maxlength: 100 },
  phone: { type: String, required: true, match: /^[6-9]\d{9}$/ },
  street: { type: String, required: true, maxlength: 240 },
  city: { type: String, required: true, maxlength: 100 },
  state: { type: String, required: true, enum: states },
  pin: { type: String, required: true, match: /^[1-9]\d{5}$/ },
  country: { type: String, enum: ["IN"], default: "IN" }
};
const AddressBook = mongoose.model("AddressBook", new mongoose.Schema({
  _id: mongoose.Schema.Types.ObjectId,
  addresses: [new mongoose.Schema(fields)],
  defaultId: mongoose.Schema.Types.ObjectId
}, { optimisticConcurrency: true }));

function normalizeAddress(input) {
  if (!input || typeof input !== "object" || (input.country != null && input.country !== "IN")) return null;
  const address = { country: "IN" };
  for (const key of Object.keys(fields).filter(key => key !== "country")) {
    const value = typeof input[key] === "string" ? input[key].trim() : "";
    const rule = fields[key];
    if (!value || value.length > (rule.maxlength ?? 100) ||
        (rule.match && !rule.match.test(value)) || (rule.enum && !rule.enum.includes(value))) return null;
    address[key] = value;
  }
  return address;
}

async function resolveAddress(userId, selection) {
  if (typeof selection?.addressId === "string" && /^[a-f0-9]{24}$/i.test(selection.addressId)) {
    const book = await AddressBook.findById(userId);
    return normalizeAddress(book?.addresses.id(selection.addressId));
  }
  return normalizeAddress(selection?.address);
}

module.exports = { AddressBook, fields, states, normalizeAddress, resolveAddress };
