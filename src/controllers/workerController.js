import Worker from "../models/Worker.js";
import { asyncHandler } from "../middleware/error.js";
import { CATEGORY_KEYS, MAX_WORKER_CATEGORIES } from "../constants/categories.js";

export const getPublicWorkers = asyncHandler(async (req, res) => {
  const { category, lng, lat } = req.query;
  const PUBLIC_FIELDS =
    "name categories rating ratingCount experienceYears profilePhoto expectedRatePerHour totalJobs isVerified currentLocation";

  const match = { isVerified: true, isAvailable: true };
  if (category) match.categories = category;

  if (lng != null && lat != null) {
    const workers = await Worker.aggregate([
      {
        $geoNear: {
          near: { type: "Point", coordinates: [Number(lng), Number(lat)] },
          distanceField: "distanceMeters",
          spherical: true,
          query: match,
        },
      },
      { $limit: 20 },
      {
        $project: {
          name: 1, categories: 1, rating: 1, ratingCount: 1, experienceYears: 1,
          profilePhoto: 1, expectedRatePerHour: 1, totalJobs: 1, isVerified: 1, distanceMeters: 1,
        },
      },
    ]);
    return res.json({ count: workers.length, workers });
  }

  const workers = await Worker.find(match).select(PUBLIC_FIELDS).sort({ rating: -1 }).limit(20);
  res.json({ count: workers.length, workers });
});

export const getProfile = asyncHandler(async (req, res) => {
  res.json({ worker: req.worker.toSafeJSON() });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const editable = [
    "name",
    "bio",
    "gender",
    "dateOfBirth",
    "experienceYears",
    "skills",
    "languages",
    "workHistory",
    "expectedRatePerHour",
    "homeAddress",
  ];
  for (const key of editable) {
    if (req.body[key] !== undefined) req.worker[key] = req.body[key];
  }
  await req.worker.save();
  res.json({ message: "Profile updated", worker: req.worker.toSafeJSON() });
});

export const getStats = asyncHandler(async (req, res) => {
  res.json({
    totalJobs: req.worker.totalJobs,
    totalEarnings: req.worker.totalEarnings,
    rating: req.worker.rating,
    ratingCount: req.worker.ratingCount,
    isAvailable: req.worker.isAvailable,
    isVerified: req.worker.isVerified,
    verification: req.worker.verification,
  });
});

export const updateLocation = asyncHandler(async (req, res) => {
  const { lng, lat } = req.body;
  if (typeof lng !== "number" || typeof lat !== "number") {
    return res.status(400).json({ message: "lng and lat (numbers) are required" });
  }
  req.worker.currentLocation = { type: "Point", coordinates: [lng, lat] };
  await req.worker.save();
  res.json({ message: "Location updated" });
});

export const setAvailability = asyncHandler(async (req, res) => {
  req.worker.isAvailable = !!req.body.isAvailable;
  await req.worker.save();
  res.json({ message: "Availability updated", isAvailable: req.worker.isAvailable });
});

export const updateCategories = asyncHandler(async (req, res) => {
  let { categories } = req.body;
  if (!Array.isArray(categories)) {
    return res.status(400).json({ message: "categories must be an array" });
  }
  categories = categories.filter(Boolean);
  if (categories.length < 1 || categories.length > MAX_WORKER_CATEGORIES) {
    return res.status(400).json({ message: `Select between 1 and ${MAX_WORKER_CATEGORIES} categories` });
  }
  const invalid = categories.filter((c) => !CATEGORY_KEYS.includes(c));
  if (invalid.length) {
    return res.status(400).json({ message: `Invalid categories: ${invalid.join(", ")}` });
  }
  req.worker.categories = categories;
  await req.worker.save();
  res.json({ message: "Categories updated", categories: req.worker.categories });
});
