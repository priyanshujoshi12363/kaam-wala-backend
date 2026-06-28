import bcrypt from "bcryptjs";
import User from "../models/User.js";
import Worker from "../models/Worker.js";
import { verifyFirebaseToken } from "../config/firebase.js";
import { signToken } from "../utils/token.js";
import { uploadBuffer } from "../config/cloudinary.js";
import { hashFingerprint } from "../utils/encryption.js";
import { asyncHandler } from "../middleware/error.js";
import { CATEGORY_KEYS, MAX_WORKER_CATEGORIES } from "../constants/categories.js";

const decodeFirebase = async (req) => {
  const idToken = req.body.firebaseToken || req.body.idToken;
  if (!idToken) {
    const err = new Error("firebaseToken is required");
    err.statusCode = 400;
    throw err;
  }

  if (idToken.startsWith("dev:") && process.env.NODE_ENV !== "production") {
    const phone = idToken.slice(4).trim();
    if (!/^\+?\d{10,15}$/.test(phone)) {
      const err = new Error("dev token must be dev:<phone>, e.g. dev:+919876543210");
      err.statusCode = 400;
      throw err;
    }
    return { uid: `dev_${phone.replace(/\D/g, "")}`, phone_number: phone, dev: true };
  }

  return verifyFirebaseToken(idToken);
};

export const registerCustomer = asyncHandler(async (req, res) => {
  const decoded = await decodeFirebase(req);
  const phone = decoded.phone_number;

  const existing = await User.findOne({ firebaseUid: decoded.uid });
  if (existing) {
    return res.status(200).json({
      message: "Already registered",
      token: signToken(existing._id, "customer"),
      user: existing,
    });
  }

  const { name, address } = req.body;
  if (!name) {
    return res.status(400).json({ message: "name is required" });
  }

  const addresses = [];
  if (address?.line && address?.location?.coordinates) {
    addresses.push(address);
  }

  const user = await User.create({
    firebaseUid: decoded.uid,
    phone,
    name,
    email: req.body.email,
    addresses,
  });

  res.status(201).json({
    message: "Customer registered",
    token: signToken(user._id, "customer"),
    user,
  });
});

export const loginCustomer = asyncHandler(async (req, res) => {
  const decoded = await decodeFirebase(req);
  const user = await User.findOne({ firebaseUid: decoded.uid });
  if (!user) {
    return res.status(404).json({ message: "No customer account. Please register.", needsRegister: true });
  }
  res.json({ token: signToken(user._id, "customer"), user });
});

export const registerWorker = asyncHandler(async (req, res) => {
  const decoded = await decodeFirebase(req);
  const phone = decoded.phone_number;

  const existing = await Worker.findOne({ firebaseUid: decoded.uid });
  if (existing) {
    return res.status(200).json({
      message: "Already registered",
      token: signToken(existing._id, "worker"),
      worker: existing.toSafeJSON(),
    });
  }

  const { name, aadhaarNumber } = req.body;
  if (!name || !aadhaarNumber) {
    return res.status(400).json({ message: "name and aadhaarNumber are required" });
  }
  if (!/^\d{12}$/.test(String(aadhaarNumber).replace(/\s/g, ""))) {
    return res.status(400).json({ message: "aadhaarNumber must be 12 digits" });
  }

  let categories = req.body.categories;
  if (typeof categories === "string") {
    try {
      categories = JSON.parse(categories);
    } catch {
      categories = categories.split(",").map((c) => c.trim());
    }
  }
  categories = (categories || []).filter(Boolean);
  if (categories.length < 1 || categories.length > MAX_WORKER_CATEGORIES) {
    return res.status(400).json({ message: `Select between 1 and ${MAX_WORKER_CATEGORIES} categories` });
  }
  const invalid = categories.filter((c) => !CATEGORY_KEYS.includes(c));
  if (invalid.length) {
    return res.status(400).json({ message: `Invalid categories: ${invalid.join(", ")}` });
  }

  const cleanAadhaar = String(aadhaarNumber).replace(/\s/g, "");
  const aadhaarFingerprint = hashFingerprint(cleanAadhaar);
  if (await Worker.findOne({ aadhaarFingerprint })) {
    return res.status(409).json({ message: "This Aadhaar is already registered" });
  }

  const files = req.files || {};
  let profilePhoto, aadhaarPhoto;
  if (files.profilePhoto?.[0]) {
    profilePhoto = await uploadBuffer(files.profilePhoto[0].buffer, "kaamwala/workers/profile");
  }
  if (files.aadhaarPhoto?.[0]) {
    aadhaarPhoto = await uploadBuffer(files.aadhaarPhoto[0].buffer, "kaamwala/workers/aadhaar");
  }

  const parseMaybeJson = (v, fallback) => {
    if (v === undefined || v === null || v === "") return fallback;
    if (Array.isArray(v) || typeof v === "object") return v;
    try {
      return JSON.parse(v);
    } catch {
      return typeof v === "string" ? v.split(",").map((s) => s.trim()).filter(Boolean) : fallback;
    }
  };

  const worker = await Worker.create({
    firebaseUid: decoded.uid,
    phone,
    name,
    aadhaarNumber: cleanAadhaar,
    aadhaarFingerprint,
    categories,
    profilePhoto,
    aadhaarPhoto,
    gender: req.body.gender,
    dateOfBirth: req.body.dateOfBirth || undefined,
    bio: req.body.bio,
    experienceYears: req.body.experienceYears ? Number(req.body.experienceYears) : 0,
    skills: parseMaybeJson(req.body.skills, []),
    languages: parseMaybeJson(req.body.languages, []),
    workHistory: parseMaybeJson(req.body.workHistory, []),
    expectedRatePerHour: req.body.expectedRatePerHour
      ? Number(req.body.expectedRatePerHour)
      : undefined,
    homeAddress: parseMaybeJson(req.body.homeAddress, undefined),
    verification: {
      phoneVerified: true,
      aadhaarSubmitted: true,
      photoSubmitted: !!profilePhoto,
    },
  });

  res.status(201).json({
    message: "Worker registered",
    token: signToken(worker._id, "worker"),
    worker: worker.toSafeJSON(),
  });
});

export const loginWorker = asyncHandler(async (req, res) => {
  const decoded = await decodeFirebase(req);
  const worker = await Worker.findOne({ firebaseUid: decoded.uid });
  if (!worker) {
    return res.status(404).json({ message: "No worker account. Please register.", needsRegister: true });
  }
  res.json({ token: signToken(worker._id, "worker"), worker: worker.toSafeJSON() });
});

export const getMe = asyncHandler(async (req, res) => {
  if (req.user) return res.json({ role: "customer", profile: req.user });
  if (req.worker) return res.json({ role: "worker", profile: req.worker.toSafeJSON() });
  res.status(404).json({ message: "Profile not found" });
});

export const hashOtp = (otp) => bcrypt.hash(String(otp), 10);
export const compareOtp = (otp, hash) => bcrypt.compare(String(otp), hash || "");
