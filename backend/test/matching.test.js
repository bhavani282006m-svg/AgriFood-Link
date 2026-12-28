import test from "node:test";
import assert from "node:assert/strict";
import { distanceKm, estimateSurplus, rankBaseline, scoreDonationForRecipient } from "../src/services/matching.js";

const now = new Date("2026-01-01T10:00:00.000Z");
const recipient = {
  demandCategories: ["produce"],
  capacityKg: 20,
  weeklyDemandKg: 15,
  location: { coordinates: [73.876, 18.507] }
};

function donation(overrides = {}) {
  return {
    category: "produce",
    quantityKg: 25,
    remainingKg: 18,
    expiresAt: new Date("2026-01-02T10:00:00.000Z"),
    status: "available",
    pickupLocation: { coordinates: [73.8567, 18.5204] },
    ...overrides
  };
}

test("recommendation ranks a suitable donation and never exceeds available quantity or recipient capacity", () => {
  const match = scoreDonationForRecipient(donation(), recipient, now);
  assert.ok(match);
  assert.equal(match.recommendedQuantityKg, 15);
  assert.ok(match.score >= 0 && match.score <= 100);
  assert.equal(match.factors.categoryFit, 100);
});

test("expired, empty, and category-incompatible donations are excluded", () => {
  assert.equal(scoreDonationForRecipient(donation({ expiresAt: now }), recipient, now), null);
  assert.equal(scoreDonationForRecipient(donation({ remainingKg: 0 }), recipient, now), null);
  assert.equal(scoreDonationForRecipient(donation({ category: "dairy" }), recipient, now), null);
});

test("shorter safe shelf life ranks ahead of a longer one when other inputs match", () => {
  const urgent = scoreDonationForRecipient(donation({ expiresAt: new Date(now.getTime() + 5 * 3600000) }), recipient, now);
  const lessUrgent = scoreDonationForRecipient(donation({ expiresAt: new Date(now.getTime() + 60 * 3600000) }), recipient, now);
  assert.ok(urgent.score > lessUrgent.score);
});

test("surplus estimate uses explicit stated demand and validates inputs", () => {
  assert.deepEqual(estimateSurplus(30, 18), {
    reportedQuantityKg: 30,
    estimatedRecipientDemandKg: 18,
    estimatedMatchableKg: 18,
    estimatedUnmatchedKg: 12,
    method: "Rule-based estimate using the reported quantity and stated recipient demand; not a trained machine-learning prediction."
  });
  assert.throws(() => estimateSurplus(-1, 4), RangeError);
});

test("distance uses coordinate pairs in longitude-latitude order", () => {
  assert.ok(distanceKm([73.8567, 18.5204], [73.876, 18.507]) < 5);
  assert.equal(distanceKm(undefined, [0, 0]), null);
});

test("expiry-first baseline remains within safe eligibility and quantity bounds", () => {
  const later = donation({ foodName: "Later expiry", expiresAt: new Date("2026-01-03T10:00:00.000Z") });
  const earlier = donation({ foodName: "Earlier expiry", expiresAt: new Date("2026-01-01T20:00:00.000Z") });
  const expired = donation({ foodName: "Expired", expiresAt: new Date("2026-01-01T09:00:00.000Z") });
  const results = rankBaseline([later, expired, earlier], recipient, now);
  assert.deepEqual(results.map((item) => item.donation.foodName), ["Earlier expiry", "Later expiry"]);
  assert.ok(results.every((item) => item.match.recommendedQuantityKg <= item.donation.remainingKg));
});
