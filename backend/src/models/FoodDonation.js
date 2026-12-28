import mongoose from "mongoose";

const foodDonationSchema = new mongoose.Schema(
  {
    donor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    foodName: { type: String, required: true, trim: true, maxlength: 100 },
    category: { type: String, required: true, enum: ["produce", "bakery", "prepared", "dairy", "pantry", "other"], index: true },
    quantityKg: { type: Number, required: true, min: 0.1 },
    remainingKg: { type: Number, min: 0 },
    preparedAt: { type: Date },
    expiresAt: { type: Date, required: true, index: true },
    pickupLocation: {
      address: { type: String, required: true, trim: true },
      city: { type: String, required: true, trim: true },
      coordinates: { type: [Number], default: undefined }
    },
    description: { type: String, trim: true, maxlength: 1000 },
    safetyConfirmed: { type: Boolean, required: true, validate: { validator: (value) => value === true, message: "Food safety must be confirmed." } },
    allergens: [{ type: String, trim: true }],
    status: { type: String, enum: ["available", "partially_reserved", "reserved", "collected", "expired", "cancelled"], default: "available", index: true }
  },
  { timestamps: true }
);

foodDonationSchema.index({ status: 1, expiresAt: 1, category: 1 });
foodDonationSchema.pre("validate", function validateDates() {
  if (this.preparedAt && this.expiresAt <= this.preparedAt) {
    this.invalidate("expiresAt", "Expiry must be after the preparation date.");
  }
  if (this.isNew && this.remainingKg == null) this.remainingKg = this.quantityKg;
});

export default mongoose.model("FoodDonation", foodDonationSchema);
