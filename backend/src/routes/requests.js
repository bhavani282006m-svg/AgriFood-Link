import { Router } from "express";
import { z } from "zod";
import DonationRequest from "../models/DonationRequest.js";
import FoodDonation from "../models/FoodDonation.js";
import Delivery from "../models/Delivery.js";
import { authenticate, allowRoles } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();

router.get("/", authenticate, asyncHandler(async (req, res) => {
  let filter = {};
  if (req.user.role === "recipient") filter.recipient = req.user.id;
  else if (req.user.role === "donor") {
    const owned = await FoodDonation.find({ donor: req.user.id }).distinct("_id");
    filter.donation = { $in: owned };
  } else if (req.user.role !== "admin") {
    return res.status(403).json({ message: "You do not have permission to view requests." });
  }
  const requests = await DonationRequest.find(filter)
    .populate({ path: "donation", populate: { path: "donor", select: "name organization" } })
    .populate("recipient", "name organization")
    .sort({ createdAt: -1 });
  res.json({ requests });
}));

router.post("/", authenticate, allowRoles("recipient"), asyncHandler(async (req, res) => {
  const parsed = z.object({
    donationId: z.string().regex(/^[a-f\d]{24}$/i),
    quantityKg: z.number().positive().max(100000),
    message: z.string().trim().max(500).optional()
  }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Invalid request details.", details: parsed.error.issues.map((issue) => issue.message) });
  const { donationId, quantityKg, message } = parsed.data;
  const donation = await FoodDonation.findOne({
    _id: donationId,
    status: { $in: ["available", "partially_reserved"] },
    expiresAt: { $gt: new Date() },
    remainingKg: { $gte: quantityKg }
  });
  if (!donation) return res.status(409).json({ message: "Donation is unavailable, expired, or has insufficient quantity." });
  const recipientLimit = Math.min(
    Number(req.user.capacityKg ?? Number.POSITIVE_INFINITY),
    Number(req.user.weeklyDemandKg ?? Number.POSITIVE_INFINITY)
  );
  if (quantityKg > recipientLimit) {
    return res.status(400).json({ message: `Requested quantity exceeds your stated demand or pickup capacity (${recipientLimit} kg).` });
  }
  const priorRequest = await DonationRequest.exists({ donation: donation.id, recipient: req.user.id, status: { $in: ["pending", "accepted"] } });
  if (priorRequest) return res.status(409).json({ message: "You already have an active request for this donation." });
  const request = await DonationRequest.create({ donation: donation.id, recipient: req.user.id, quantityKg, message });
  res.status(201).json({ request });
}));

router.patch("/:id/status", authenticate, asyncHandler(async (req, res) => {
  const parsed = z.object({ status: z.enum(["accepted", "rejected", "cancelled"]) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Invalid request status." });
  const request = await DonationRequest.findById(req.params.id).populate("donation");
  if (!request) return res.status(404).json({ message: "Request not found." });
  const { status } = parsed.data;

  if (req.user.role === "donor") {
    if (String(request.donation.donor) !== req.user.id) return res.status(403).json({ message: "This request does not belong to your donation." });
    if (!["accepted", "rejected"].includes(status)) return res.status(400).json({ message: "Donors can accept or reject pending requests." });
    if (request.status !== "pending") return res.status(409).json({ message: "Only pending requests can be decided." });
    if (status === "rejected") {
      request.status = "rejected";
      request.decisionAt = new Date();
      await request.save();
      return res.json({ request });
    }

    const claimed = await DonationRequest.findOneAndUpdate(
      { _id: request.id, status: "pending" },
      { $set: { status: "accepted", decisionAt: new Date() } },
      { new: true }
    );
    if (!claimed) return res.status(409).json({ message: "Request has already been updated." });
    const donation = await FoodDonation.findOneAndUpdate(
      { _id: request.donation.id, expiresAt: { $gt: new Date() }, remainingKg: { $gte: request.quantityKg }, status: { $in: ["available", "partially_reserved"] } },
      [{ $set: { remainingKg: { $subtract: ["$remainingKg", request.quantityKg] } } }],
      { new: true }
    );
    if (!donation) {
      await DonationRequest.updateOne({ _id: request.id, status: "accepted" }, { $set: { status: "pending", decisionAt: null } });
      return res.status(409).json({ message: "Not enough unreserved food remains to accept this request." });
    }
    donation.status = donation.remainingKg <= 0 ? "reserved" : "partially_reserved";
    await donation.save();
    await Delivery.create({ request: request.id, updatedBy: req.user.id });
    return res.json({ request: claimed });
  }

  if (req.user.role === "recipient" && String(request.recipient) === req.user.id && status === "cancelled") {
    if (request.status !== "pending") return res.status(409).json({ message: "Only pending requests can be cancelled." });
    request.status = "cancelled";
    request.decisionAt = new Date();
    await request.save();
    return res.json({ request });
  }
  return res.status(403).json({ message: "You do not have permission to change this request." });
}));

router.get("/deliveries", authenticate, asyncHandler(async (req, res) => {
  let filter = {};
  if (req.user.role !== "admin") {
    const requestFilter = req.user.role === "recipient"
      ? { recipient: req.user.id }
      : { donation: { $in: await FoodDonation.find({ donor: req.user.id }).distinct("_id") } };
    const requestIds = await DonationRequest.find(requestFilter).distinct("_id");
    filter.request = { $in: requestIds };
  }
  const deliveries = await Delivery.find(filter)
    .populate({ path: "request", populate: [{ path: "recipient", select: "name organization" }, { path: "donation", select: "foodName category quantityKg pickupLocation" }] })
    .sort({ updatedAt: -1 });
  res.json({ deliveries });
}));

router.patch("/deliveries/:id", authenticate, asyncHandler(async (req, res) => {
  const parsed = z.object({ status: z.enum(["picked_up", "delivered", "issue_reported"]), notes: z.string().trim().max(500).optional() }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Invalid delivery update." });
  const delivery = await Delivery.findById(req.params.id).populate({ path: "request", populate: { path: "donation" } });
  if (!delivery) return res.status(404).json({ message: "Delivery not found." });
  const isDonor = req.user.role === "donor" && String(delivery.request.donation.donor) === req.user.id;
  const isRecipient = req.user.role === "recipient" && String(delivery.request.recipient) === req.user.id;
  if (!isDonor && !isRecipient && req.user.role !== "admin") return res.status(403).json({ message: "You do not have permission to update this delivery." });
  const { status, notes } = parsed.data;
  if (status === "picked_up" && delivery.status !== "scheduled") return res.status(409).json({ message: "Only scheduled deliveries can be marked picked up." });
  if (status === "delivered" && !["picked_up", "scheduled"].includes(delivery.status)) return res.status(409).json({ message: "Delivery cannot be marked delivered from its current status." });
  delivery.status = status;
  delivery.notes = notes;
  delivery.updatedBy = req.user.id;
  if (status === "picked_up") delivery.pickupAt = new Date();
  if (status === "delivered") delivery.deliveredAt = new Date();
  await delivery.save();
  if (status === "delivered") {
    delivery.request.status = "delivered";
    await delivery.request.save();
    const remainingAccepted = await DonationRequest.exists({ donation: delivery.request.donation.id, status: "accepted" });
    if (!remainingAccepted) {
      delivery.request.donation.status = delivery.request.donation.remainingKg > 0 ? "available" : "collected";
      await delivery.request.donation.save();
    }
  } else if (status === "picked_up") {
    delivery.request.status = "collected";
    await delivery.request.save();
  }
  res.json({ delivery });
}));

export default router;
