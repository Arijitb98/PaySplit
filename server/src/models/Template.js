const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const TemplateSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", index: true },
    name: { type: String, required: true },
    vpa: { type: String, required: true },
    payeeName: { type: String },
    defaultAmount: { type: Number },
    amountMode: {
      type: String,
      enum: ["fixed", "variable"],
      default: "variable",
    },
    note: { type: String },
    category: { 
      type: String, 
      enum: ["utilities", "rent", "food", "shopping", "subscription", "personal", "other"],
      default: "other" 
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Template", TemplateSchema);
