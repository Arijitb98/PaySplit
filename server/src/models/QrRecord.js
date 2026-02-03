const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const QrRecordSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", index: true },
    templateId: { type: Schema.Types.ObjectId, ref: "Template" },
    vpa: { type: String, required: true },
    payeeName: { type: String },
    amount: { type: Number },
    currency: { type: String, default: "INR" },
    note: { type: String },
    qrDataUrl: { type: String }, // base64 data URL
    shareSlug: { type: String, index: true },
    provider: { type: String, enum: ["none", "razorpay"], default: "none" },
    providerOrderId: { type: String },
    status: {
      type: String,
      enum: ["created", "paid", "failed"],
      default: "created",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("QrRecord", QrRecordSchema);
