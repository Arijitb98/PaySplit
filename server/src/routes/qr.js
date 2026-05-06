// server/src/routes/qr.js
const express = require("express");
const router = express.Router();
const QRCode = require("qrcode");
const { buildUpiLink } = require("../helper/upi");
const isProd = process.env.NODE_ENV === "production";

// Generate UPI QR code
router.post("/", async (req, res) => {
  try {
    const { upiId, name, amount, note } = req.body;
    if (!upiId) return res.status(400).json({ error: "UPI ID is required" });
    const upiLink = buildUpiLink({
      vpa: String(upiId).trim(),
      payeeName: name ? String(name).trim() : "Receiver",
      amount: amount === "" || amount == null ? null : amount,
      note: note ? String(note).trim() : undefined,
    });

    const qrCodeDataURL = await QRCode.toDataURL(upiLink, {
      errorCorrectionLevel: "M",
      margin: 2,
      scale: 8,
    });
    res.json({ qrCode: qrCodeDataURL, upiLink });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: isProd ? "server error" : err.message });
  }
});

module.exports = router;
