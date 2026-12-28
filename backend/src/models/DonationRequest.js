import mongoose from "mongoose";

const donationRequestSchema = new mongoose.Schema(
  {
    donation: { type: mongoose.Schema.Types.ObjectId, ref: "FoodDonation", required: true, index: true },
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    quantityKg: { type: Number, required: true, min: 0.1 },
    message: { type: String, trim: true, maxlength: 500 },
    status: { type: String, enum: ["pending", "accepted", "rejected", "cancelled", "collected", "delivered"], default: "pending", index: true },
    decisionAt: { type: Date }
  },
  { timestamps: true }
);

donationRequestSchema.index({ donation: 1, recipient: 1, status: 1 });
export default mongoose.model("DonationRequest", donationRequestSchema);
