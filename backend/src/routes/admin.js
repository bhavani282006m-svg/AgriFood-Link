import { Router } from "express";
import User from "../models/User.js";
import FoodDonation from "../models/FoodDonation.js";
import DonationRequest from "../models/DonationRequest.js";
import Delivery from "../models/Delivery.js";
import { rankBaseline, scoreDonationForRecipient } from "../services/matching.js";
import { authenticate, allowRoles } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();
router.use(authenticate, allowRoles("admin"));

router.get("/overview", asyncHandler(async (req, res) => {
  const now = new Date();
  const [donors, recipients, donations, requests, delivered, expired] = await Promise.all([
    User.countDocuments({ role: "donor", isActive: true }),
    User.countDocuments({ role: "recipient", isActive: true }),
    FoodDonation.countDocuments(),
    DonationRequest.countDocuments(),
    Delivery.countDocuments({ status: "delivered" }),
    FoodDonation.countDocuments({ expiresAt: { $lte: now }, status: { $nin: ["cancelled", "collected"] } })
  ]);
  const completedKg = await DonationRequest.aggregate([
    { $match: { status: "delivered" } },
    { $group: { _id: null, quantityKg: { $sum: "$quantityKg" } } }
  ]);
  res.json({
    overview: {
      donors, recipients, donations, requests, successfulRedistributions: delivered, expiredFood: expired,
      redistributedKg: completedKg[0]?.quantityKg || 0,
      definitions: {
        successfulRedistributions: "Delivery records marked delivered.",
        redistributedKg: "Sum of request quantities with delivered status.",
        expiredFood: "Donation records past expiry that are not cancelled or fully collected; not an estimate of prevented waste."
      }
    }
  });
}));

router.get("/users", asyncHandler(async (req, res) => {
  const filter = {};
  if (["donor", "recipient"].includes(req.query.role)) filter.role = req.query.role;
  if (req.query.search) filter.$or = [
    { name: new RegExp(String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") },
    { email: new RegExp(String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") },
    { organization: new RegExp(String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") }
  ];
  const users = await User.find(filter).sort({ createdAt: -1 }).limit(200);
  res.json({ users });
}));

router.patch("/users/:id/status", asyncHandler(async (req, res) => {
  if (String(req.user.id) === req.params.id) return res.status(400).json({ message: "Administrators cannot deactivate their own account." });
  if (typeof req.body.isActive !== "boolean") return res.status(400).json({ message: "isActive must be a boolean." });
  const user = await User.findByIdAndUpdate(req.params.id, { isActive: req.body.isActive }, { new: true, runValidators: true });
  if (!user) return res.status(404).json({ message: "User not found." });
  res.json({ user });
}));

router.get("/donations", asyncHandler(async (req, res) => {
  const donations = await FoodDonation.find(req.query.status ? { status: req.query.status } : {})
    .populate("donor", "name organization email").sort({ createdAt: -1 }).limit(300);
  res.json({ donations });
}));

router.get("/requests", asyncHandler(async (req, res) => {
  const requests = await DonationRequest.find(req.query.status ? { status: req.query.status } : {})
    .populate("donation", "foodName category quantityKg")
    .populate("recipient", "name organization email")
    .sort({ createdAt: -1 }).limit(300);
  res.json({ requests });
}));

router.patch("/requests/:id/status", asyncHandler(async (req, res) => {
  if (!["cancelled", "rejected"].includes(req.body.status)) {
    return res.status(400).json({ message: "Administrators can cancel or reject pending requests." });
  }
  const request = await DonationRequest.findOneAndUpdate(
    { _id: req.params.id, status: "pending" },
    { $set: { status: req.body.status, decisionAt: new Date() } },
    { new: true, runValidators: true }
  );
  if (!request) return res.status(404).json({ message: "Pending request not found." });
  res.json({ request });
}));

router.get("/analytics", asyncHandler(async (req, res) => {
  const [donationsByCategory, requestsByStatus, deliveryStats, expiredFood, counts] = await Promise.all([
    FoodDonation.aggregate([{ $group: { _id: "$category", count: { $sum: 1 }, quantityKg: { $sum: "$quantityKg" } } }, { $sort: { count: -1 } }]),
    DonationRequest.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    Delivery.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    FoodDonation.countDocuments({ expiresAt: { $lte: new Date() }, status: { $ne: "cancelled" } }),
    Promise.all([DonationRequest.countDocuments(), Delivery.countDocuments({ status: "delivered" })])
  ]);
  const requestsTotal = counts[0];
  res.json({
    analytics: {
      donationsByCategory, requestsByStatus, deliveriesByStatus: deliveryStats,
      expiredFoodRecords: expiredFood,
      successfulRedistributionRate: requestsTotal ? Number(((counts[1] / requestsTotal) * 100).toFixed(1)) : 0,
      definitions: {
        successfulRedistributionRate: "Delivered delivery records divided by all requests; a live database metric, not a causal impact measure.",
        recommendationRelevance: "No ground-truth labels are collected, so relevance is assessed only using transparent rule-score proxies."
      }
    }
  });
}));

router.get("/evaluation", asyncHandler(async (req, res) => {
  const started = performance.now();
  const [donations, recipients] = await Promise.all([
    FoodDonation.find({ status: { $in: ["available", "partially_reserved"] }, expiresAt: { $gt: new Date() }, remainingKg: { $gt: 0 } }).limit(500),
    User.find({ role: "recipient", isActive: true }).select("demandCategories capacityKg weeklyDemandKg location").limit(200)
  ]);
  const now = new Date();
  const k = 5;
  const ruleStarted = performance.now();
  const ruleResults = recipients.map((recipient) =>
    donations.map((donation) => ({ donation, match: scoreDonationForRecipient(donation, recipient, now) }))
      .filter((entry) => entry.match)
      .sort((a, b) => b.match.score - a.match.score || a.match.hoursUntilExpiry - b.match.hoursUntilExpiry)
      .slice(0, k)
  );
  const ruleResponseMs = Number((performance.now() - ruleStarted).toFixed(2));
  const baselineStarted = performance.now();
  const baselineResults = recipients.map((recipient) => rankBaseline(donations, recipient, now, k));
  const baselineResponseMs = Number((performance.now() - baselineStarted).toFixed(2));
  const summarize = (resultSets, responseMs) => {
    const flattened = resultSets.flat();
    return {
      recommendationCount: flattened.length,
      topKPerRecipient: k,
      meanTransparentScoreProxy: flattened.length
        ? Number((flattened.reduce((sum, item) => sum + item.match.score, 0) / flattened.length).toFixed(1))
        : null,
      expiredRecommendations: flattened.filter((item) => new Date(item.donation.expiresAt) <= now).length,
      responseMs
    };
  };
  res.json({
    evaluation: {
      dataset: { activeRecipients: recipients.length, eligibleDonationRecords: donations.length },
      ruleBased: summarize(ruleResults, ruleResponseMs),
      baselineExpiryFirst: summarize(baselineResults, baselineResponseMs),
      totalResponseMs: Number((performance.now() - started).toFixed(2)),
      method: "Live database comparison. Baseline filters the same safe, category-compatible candidates and sorts by earliest expiry; all suggested quantities remain capped. Mean transparent score is a heuristic proxy, not ground-truth recommendation relevance. Latencies are one request's measurements, not a benchmark distribution.",
      measuredOutcomes: "Delivery success and redistributed kilograms are reported separately by /api/admin/analytics. No field pilot or verified waste reduction is claimed."
    }
  });
}));

export default router;
