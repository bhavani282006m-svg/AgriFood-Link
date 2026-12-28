import mongoose from "mongoose";

const feedbackSchema = new mongoose.Schema(
  {
    request: { type: mongoose.Schema.Types.ObjectId, ref: "DonationRequest", required: true, index: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, trim: true, maxlength: 1000 }
  },
  { timestamps: true }
);

feedbackSchema.index({ request: 1, author: 1 }, { unique: true });
export default mongoose.model("Feedback", feedbackSchema);
