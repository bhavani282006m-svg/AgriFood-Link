import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import User from "../models/User.js";
import { authenticate } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();
const coordinatesSchema = z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]).optional();
const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  password: z.string().min(10).max(128),
  role: z.enum(["donor", "recipient"]),
  organization: z.string().trim().max(120).optional(),
  phone: z.string().trim().max(30).optional(),
  address: z.string().trim().max(250).optional(),
  city: z.string().trim().max(100).optional(),
  coordinates: coordinatesSchema,
  demandCategories: z.array(z.enum(["produce", "bakery", "prepared", "dairy", "pantry", "other"])).max(6).optional(),
  capacityKg: z.number().min(0).optional(),
  weeklyDemandKg: z.number().min(0).optional()
});

function parseOrThrow(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) {
    const error = new Error("Please check the submitted information.");
    error.status = 400;
    error.details = result.error.issues.map((issue) => issue.message);
    throw error;
  }
  return result.data;
}

function issueToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "7d" });
}

router.post("/register", asyncHandler(async (req, res) => {
  const data = parseOrThrow(registerSchema, req.body);
  const passwordHash = await bcrypt.hash(data.password, 12);
  const user = await User.create({
    name: data.name,
    email: data.email,
    passwordHash,
    role: data.role,
    organization: data.organization,
    phone: data.phone,
    address: data.address,
    location: { city: data.city, coordinates: data.coordinates },
    demandCategories: data.demandCategories,
    capacityKg: data.capacityKg,
    weeklyDemandKg: data.weeklyDemandKg
  });
  res.status(201).json({ token: issueToken(user), user });
}));

router.post("/login", asyncHandler(async (req, res) => {
  const { email, password } = parseOrThrow(
    z.object({ email: z.string().trim().email(), password: z.string().min(1).max(128) }),
    req.body
  );
  const user = await User.findOne({ email: email.toLowerCase() }).select("+passwordHash");
  if (!user || !user.isActive || !(await user.verifyPassword(password))) {
    return res.status(401).json({ message: "Email or password is incorrect." });
  }
  res.json({ token: issueToken(user), user });
}));

router.get("/me", authenticate, (req, res) => res.json({ user: req.user }));

router.patch("/me", authenticate, asyncHandler(async (req, res) => {
  const schema = z.object({
    name: z.string().trim().min(2).max(100).optional(),
    organization: z.string().trim().max(120).optional(),
    phone: z.string().trim().max(30).optional(),
    address: z.string().trim().max(250).optional(),
    city: z.string().trim().max(100).optional(),
    coordinates: coordinatesSchema,
    demandCategories: z.array(z.enum(["produce", "bakery", "prepared", "dairy", "pantry", "other"])).max(6).optional(),
    capacityKg: z.number().min(0).optional(),
    weeklyDemandKg: z.number().min(0).optional()
  }).strict();
  const data = parseOrThrow(schema, req.body);
  const { city, coordinates, ...profile } = data;
  Object.assign(req.user, profile);
  if (city !== undefined || coordinates !== undefined) {
    req.user.location = { ...req.user.location?.toObject?.(), ...req.user.location, city: city ?? req.user.location?.city, coordinates: coordinates ?? req.user.location?.coordinates };
  }
  await req.user.save();
  res.json({ user: req.user });
}));

export default router;
