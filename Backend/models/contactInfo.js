const mongoose = require("mongoose");

const contactInfoSchema = new mongoose.Schema({
    contactNumber: { type: String, required: true },
    email: { type: String, required: true },
}, { timestamps: true });

module.exports = mongoose.model("ContactInfo", contactInfoSchema);
