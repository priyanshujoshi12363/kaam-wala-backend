import mongoose from "mongoose";
import { CATEGORY_KEYS } from "../constants/categories.js";

const serviceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: { type: String, enum: CATEGORY_KEYS, required: true, index: true },
    description: String,
    image: String,
    pricePerHour: { type: Number, required: true, min: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model("Service", serviceSchema);
