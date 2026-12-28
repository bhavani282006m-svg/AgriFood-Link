const EARTH_RADIUS_KM = 6371;

function radians(degrees) {
  return (degrees * Math.PI) / 180;
}

export function distanceKm(from, to) {
  if (!from || !to || from.length !== 2 || to.length !== 2) return null;
  const [lon1, lat1] = from;
  const [lon2, lat2] = to;
  const deltaLat = radians(lat2 - lat1);
  const deltaLon = radians(lon2 - lon1);
  const value =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(radians(lat1)) * Math.cos(radians(lat2)) * Math.sin(deltaLon / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
}

function shelfLifeScore(hoursLeft) {
  if (hoursLeft <= 6) return 100;
  if (hoursLeft <= 24) return 90;
  if (hoursLeft <= 48) return 75;
  if (hoursLeft <= 72) return 60;
  return 35;
}

export function scoreDonationForRecipient(donation, recipient, now = new Date()) {
  const hoursLeft = (new Date(donation.expiresAt).getTime() - now.getTime()) / 3_600_000;
  const availableKg = Number(donation.remainingKg ?? donation.quantityKg);
  if (hoursLeft <= 0 || availableKg <= 0 || donation.status === "expired" || donation.status === "cancelled") return null;

  const categories = recipient.demandCategories || [];
  const categoryFit = categories.length === 0 || categories.includes(donation.category) ? 100 : 0;
  if (categoryFit === 0) return null;

  const desiredKg = Number(recipient.weeklyDemandKg ?? recipient.capacityKg ?? availableKg);
  const capacityKg = Number(recipient.capacityKg ?? desiredKg);
  const requestableKg = Math.min(availableKg, desiredKg, capacityKg);
  if (requestableKg <= 0) return null;
  const quantityFit = Math.min(100, (requestableKg / Math.max(desiredKg, 0.1)) * 100);
  const distance = distanceKm(
    donation.pickupLocation?.coordinates,
    recipient.location?.coordinates
  );
  const distanceFit = distance == null ? 50 : Math.max(0, 100 - (distance / 50) * 100);
  const expiryFit = shelfLifeScore(hoursLeft);
  const demandFit = recipient.weeklyDemandKg
    ? Math.min(100, (requestableKg / recipient.weeklyDemandKg) * 100)
    : 50;
  const score = Math.round(
    categoryFit * 0.25 +
      quantityFit * 0.25 +
      expiryFit * 0.2 +
      distanceFit * 0.2 +
      demandFit * 0.1
  );

  return {
    score,
    recommendedQuantityKg: Math.round(requestableKg * 10) / 10,
    distanceKm: distance == null ? null : Math.round(distance * 10) / 10,
    hoursUntilExpiry: Math.round(hoursLeft * 10) / 10,
    factors: {
      categoryFit: Math.round(categoryFit),
      quantityFit: Math.round(quantityFit),
      shelfLifeUrgency: expiryFit,
      geographicFit: Math.round(distanceFit),
      demandFit: Math.round(demandFit)
    },
    explanation: "Score weights: category 25%, quantity 25%, shelf-life urgency 20%, distance 20%, demand 10%. Missing coordinates receive a neutral geographic score; expired and category-incompatible food is excluded."
  };
}

export function estimateSurplus(quantityKg, recipientDemandKg) {
  if (!Number.isFinite(quantityKg) || quantityKg <= 0) throw new RangeError("Quantity must be greater than zero.");
  if (!Number.isFinite(recipientDemandKg) || recipientDemandKg < 0) throw new RangeError("Recipient demand cannot be negative.");
  const estimatedMatchedKg = Math.min(quantityKg, recipientDemandKg);
  return {
    reportedQuantityKg: quantityKg,
    estimatedRecipientDemandKg: recipientDemandKg,
    estimatedMatchableKg: estimatedMatchedKg,
    estimatedUnmatchedKg: Math.max(0, quantityKg - estimatedMatchedKg),
    method: "Rule-based estimate using the reported quantity and stated recipient demand; not a trained machine-learning prediction."
  };
}

export function rankBaseline(donations, recipient, now = new Date(), limit = 5) {
  return donations
    .map((donation) => ({ donation, match: scoreDonationForRecipient(donation, recipient, now) }))
    .filter((entry) => entry.match)
    .sort((a, b) => new Date(a.donation.expiresAt) - new Date(b.donation.expiresAt))
    .slice(0, limit);
}
