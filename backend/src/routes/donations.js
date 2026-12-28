import { Router } from "express";
import { z } from "zod";
import FoodDonation from "../models/FoodDonation.js";
import DonationRequest from "../models/DonationRequest.js";
import User from "../models/User.js";
import { authenticate, allowRoles } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { estimateSurplus, scoreDonationForRecipient } from "../services/matching.js";

const router = Router();
const donationInput = z.object({
  foodName: z.string().trim().min(2).max(100),
  category: z.enum(["produce", "bakery", "prepared", "dairy", "pantry", "other"]),
  quantityKg: z.number().min(0.1).max(100000),
  preparedAt: z.string().datetime().optional().or(z.literal("")),
  expiresAt: z.string().datetime(),
  pickupLocation: z.object({
    address: z.string().trim().min(3).max(250),
    city: z.string().trim().min(2).max(100),
    coordinates: z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]).optional()
  }),
  description: z.string().trim().max(1000).optional(),
  safetyConfirmed: z.literal(true),
  allergens: z.array(z.string().trim().max(40)).max(30).optional()
});

function validate(schema, body) {
  const result = schema.safeParse(body);
  if (!result.success) {
    const error = new Error("Please check the submitted information.");
    error.status = 400;
    error.details = result.error.issues.map((issue) => issue.message);
    throw error;
  }
  return result.data;
}

const liveDonationFilter = { status: { $in: ["available", "partially_reserved"] }, expiresAt: { $gt: new Date() }, remainingKg: { $gt: 0 } };

router.get("/", asyncHandler(async (req, res) => {
  const query = { ...liveDonationFilter };
  if (req.query.category) query.category = req.query.category;
  if (req.query.city) query["pickupLocation.city"] = new RegExp(String(req.query.city).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const donations = await FoodDonation.find(query).populate("donor", "name organization").sort({ expiresAt: 1 }).limit(100);
  res.json({ donations });
}));

router.get("/mine", authenticate, allowRoles("donor"), asyncHandler(async (req, res) => {
  const donations = await FoodDonation.find({ donor: req.user.id }).sort({ createdAt: -1 });
  res.json({ donations });
}));

router.get("/recommendations", authenticate, allowRoles("recipient"), asyncHandler(async (req, res) => {
  const started = performance.now();
  const donations = await FoodDonation.find(liveDonationFilter).populate("donor", "name organization");
  const recommendations = donations
    .map((donation) => ({ donation, match: scoreDonationForRecipient(donation, req.user) }))
    .filter((entry) => entry.match)
    .sort((a, b) => b.match.score - a.match.score || a.match.hoursUntilExpiry - b.match.hoursUntilExpiry)
    .slice(0, 50);
  res.json({ recommendations, responseMs: Number((performance.now() - started).toFixed(2)), scoring: "Deterministic rule-based ranking; no trained ML model is used." });
}));

router.post("/estimate", authenticate, allowRoles("donor"), asyncHandler(async (req, res) => {
  const { quantityKg, category } = validate(
    z.object({ quantityKg: z.number().positive().max(100000), category: z.enum(["produce", "bakery", "prepared", "dairy", "pantry", "other"]) }),
    req.body
  );
  const recipients = await User.find({ role: "recipient", isActive: true, $or: [{ demandCategories: category }, { demandCategories: { $size: 0 } }] }).select("weeklyDemandKg capacityKg");
  const demandKg = recipients.reduce((sum, user) => sum + Number(user.weeklyDemandKg || user.capacityKg || 0), 0);
  res.json({ estimate: estimateSurplus(quantityKg, demandKg), eligibleRecipientCount: recipients.length });
}));

router.get("/:id", asyncHandler(async (req, res) => {
  const donation = await FoodDonation.findById(req.params.id).populate("donor", "name organization location.city");
  if (!donation) return res.status(404).json({ message: "Donation not found." });
  res.json({ donation });
}));

router.post("/", authenticate, allowRoles("donor"), asyncHandler(async (req, res) => {
  const data = validate(donationInput, req.body);
  const expiresAt = new Date(data.expiresAt);
  if (expiresAt <= new Date()) return res.status(400).json({ message: "Expiry date must be in the future; expired food cannot be listed." });
  if (data.preparedAt && new Date(data.preparedAt) > new Date()) return res.status(400).json({ message: "Preparation date cannot be in the future." });
  if (data.preparedAt && expiresAt <= new Date(data.preparedAt)) return res.status(400).json({ message: "Expiry must be after the preparation date." });
  const donation = await FoodDonation.create({ ...data, donor: req.user.id });
  res.status(201).json({ donation });
}));

router.patch("/:id", authenticate, allowRoles("donor"), asyncHandler(async (req, res) => {
  const donation = await FoodDonation.findOne({ _id: req.params.id, donor: req.user.id });
  if (!donation) return res.status(404).json({ message: "Donation not found." });
  if (!["available", "partially_reserved"].includes(donation.status)) return res.status(409).json({ message: "Only active donations can be edited." });
  const data = validate(donationInput.partial(), req.body);
  if (data.expiresAt && new Date(data.expiresAt) <= new Date()) return res.status(400).json({ message: "Expiry date must be in the future." });
  const reservedKg = donation.quantityKg - donation.remainingKg;
  if (data.quantityKg !== undefined && data.quantityKg < reservedKg) {
    return res.status(409).json({ message: "Quantity cannot be reduced below the amount already reserved for accepted requests." });
  }
  Object.assign(donation, data);
  if (data.quantityKg !== undefined) {
    donation.remainingKg = Math.max(0, data.quantityKg - reservedKg);
  }
  await donation.save();
  res.json({ donation });
}));

router.delete("/:id", authenticate, allowRoles("donor"), asyncHandler(async (req, res) => {
  const donation = await FoodDonation.findOne({ _id: req.params.id, donor: req.user.id });
  if (!donation) return res.status(404).json({ message: "Donation not found." });
  if (await DonationRequest.exists({ donation: donation.id, status: "accepted" })) {
    return res.status(409).json({ message: "Donation cannot be cancelled while an accepted request is being fulfilled." });
  }
  donation.status = "cancelled";
  await donation.save();
  res.json({ donation });
}));

export default router;
