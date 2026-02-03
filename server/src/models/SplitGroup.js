const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const SplitGroupSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User" },
    // Client-side (percentage-based) split groups
    name: { type: String },
    members: [
      {
        name: { type: String },
        percentage: { type: Number },
      },
    ],

    // Existing (amount-based) split groups
    title: { type: String },
    totalAmount: { type: Number },
    currency: { type: String, default: "INR" },
    
    // Payee details for QR generation
    payeeUpiId: { type: String },
    payeeName: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model("SplitGroup", SplitGroupSchema);
