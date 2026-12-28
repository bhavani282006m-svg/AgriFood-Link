import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ["donor", "recipient", "admin"], required: true, index: true },
    organization: { type: String, trim: true, maxlength: 120 },
    phone: { type: String, trim: true, maxlength: 30 },
    address: { type: String, trim: true, maxlength: 250 },
    location: {
      city: { type: String, trim: true },
      coordinates: {
        type: [Number],
        default: undefined,
        validate: {
          validator: (value) => value.length === 0 || (value.length === 2 && value[0] >= -180 && value[0] <= 180 && value[1] >= -90 && value[1] <= 90),
          message: "Coordinates must be [longitude, latitude]."
        }
      }
    },
    demandCategories: [{ type: String, trim: true }],
    capacityKg: { type: Number, min: 0 },
    weeklyDemandKg: { type: Number, min: 0 },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

userSchema.index({ "location.coordinates": "2d" }, { sparse: true });
userSchema.methods.verifyPassword = function verifyPassword(password) {
  return bcrypt.compare(password, this.passwordHash);
};
userSchema.methods.toJSON = function toJSON() {
  const value = this.toObject();
  delete value.passwordHash;
  delete value.__v;
  return value;
};

export default mongoose.model("User", userSchema);
