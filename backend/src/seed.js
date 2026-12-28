import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDatabase } from "./config/database.js";
import User from "./models/User.js";
import FoodDonation from "./models/FoodDonation.js";

if (process.env.NODE_ENV === "production") throw new Error("The sample seed is disabled in production.");
if (!process.env.SEED_PASSWORD || process.env.SEED_PASSWORD.length < 16 || /change-this|replace-with|<username>|<password>/i.test(process.env.SEED_PASSWORD)) {
  throw new Error("Set a non-placeholder SEED_PASSWORD of at least 16 characters before seeding development accounts.");
}
if ((process.env.ADMIN_EMAIL || process.env.ADMIN_PASSWORD) &&
  (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD.length < 16 || /change-this|replace-with/i.test(process.env.ADMIN_PASSWORD))) {
  throw new Error("Set both ADMIN_EMAIL and a non-placeholder ADMIN_PASSWORD of at least 16 characters.");
}

await connectDatabase();
try {
  const passwordHash = await bcrypt.hash(process.env.SEED_PASSWORD, 12);
  const demoUsers = [
    { email: "donor.demo@agrifoodlink.org", name: "Meera Shah", role: "donor", organization: "Green Basket Market", location: { city: "Pune", coordinates: [73.8567, 18.5204] } },
    { email: "recipient.demo@agrifoodlink.org", name: "Anand Community Kitchen", role: "recipient", organization: "Anand Community Kitchen", location: { city: "Pune", coordinates: [73.876, 18.507] }, demandCategories: ["produce", "bakery", "prepared"], capacityKg: 80, weeklyDemandKg: 65 }
  ];
  const users = [];
  for (const data of demoUsers) {
    users.push(await User.findOneAndUpdate(
      { email: data.email },
      { $set: { ...data, passwordHash, isActive: true } },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    ));
  }
  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    const adminHash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);
    await User.findOneAndUpdate(
      { email: process.env.ADMIN_EMAIL.toLowerCase() },
      { $set: { name: "Platform Administrator", role: "admin", passwordHash: adminHash, isActive: true } },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );
  }

  const samples = [
    { foodName: "Seasonal mixed vegetables", category: "produce", quantityKg: 28, expiresInHours: 34, description: "Washed seasonal vegetables, kept chilled.", allergens: [] },
    { foodName: "Fresh whole-grain loaves", category: "bakery", quantityKg: 16, expiresInHours: 17, description: "Baked this morning; individually wrapped.", allergens: ["wheat", "gluten"] },
    { foodName: "Prepared lentil meal portions", category: "prepared", quantityKg: 22, expiresInHours: 9, description: "Prepared today and held at safe serving temperature.", allergens: ["may contain sesame"] }
  ];
  for (const sample of samples) {
    const { expiresInHours, ...data } = sample;
    await FoodDonation.findOneAndUpdate(
      { donor: users[0].id, foodName: data.foodName },
      {
        $set: {
          ...data, donor: users[0].id, remainingKg: data.quantityKg, safetyConfirmed: true, status: "available",
          preparedAt: new Date(Date.now() - 3 * 60 * 60 * 1000),
          expiresAt: new Date(Date.now() + expiresInHours * 60 * 60 * 1000),
          pickupLocation: { address: "12 Market Lane", city: "Pune", coordinates: [73.8567, 18.5204] }
        }
      },
      { upsert: true, new: true, runValidators: true }
    );
  }
  console.log("Development sample data is ready. Seeded demo accounts use SEED_PASSWORD.");
} finally {
  await mongoose.disconnect();
}
