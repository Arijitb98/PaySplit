const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const SplitItemSchema = new Schema(
  {
    splitGroupId: {
      type: Schema.Types.ObjectId,
      ref: "SplitGroup",
      index: true,
    },
    name: { type: String },
    email: { type: String },
    amount: { type: Number },
    vpa: { type: String },
    status: {
      type: String,
      enum: ["pending", "paid", "partial"],
      default: "pending",
    },
    qrRecordId: { type: Schema.Types.ObjectId, ref: "QrRecord" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("SplitItem", SplitItemSchema);
