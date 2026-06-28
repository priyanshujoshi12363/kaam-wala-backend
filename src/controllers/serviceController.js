import Service from "../models/Service.js";
import { CATEGORIES } from "../constants/categories.js";
import { asyncHandler } from "../middleware/error.js";

export const getCategories = asyncHandler(async (req, res) => {
  res.json({ categories: CATEGORIES });
});

export const getServices = asyncHandler(async (req, res) => {
  const { category, search } = req.query;
  const filter = { isActive: true };
  if (category) filter.category = category;
  if (search) filter.name = { $regex: search, $options: "i" };

  const services = await Service.find(filter).sort({ category: 1, name: 1 });
  res.json({ count: services.length, services });
});

export const getService = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) return res.status(404).json({ message: "Service not found" });
  res.json({ service });
});

export const createService = asyncHandler(async (req, res) => {
  const service = await Service.create(req.body);
  res.status(201).json({ service });
});
