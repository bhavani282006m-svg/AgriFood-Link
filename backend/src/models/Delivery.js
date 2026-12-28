import mongoose from "mongoose";

const deliverySchema = new mongoose.Schema(
  {
    request: { type: mongoose.Schema.Types.ObjectId, ref: "DonationRequest", required: true, unique: true },
    status: { type: String, enum: ["scheduled", "picked_up", "delivered", "issue_reported"], default: "scheduled", index: true },
    pickupAt: { type: Date },
    deliveredAt: { type: Date },
    notes: { type: String, trim: true, maxlength: 500 },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
  },
  { timestamps: true }
);

export default mongoose.model("Delivery", deliverySchema);
