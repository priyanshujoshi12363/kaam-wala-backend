import mongoose from "mongoose";
import { CATEGORY_KEYS } from "../constants/categories.js";
import { encrypt, decrypt } from "../utils/encryption.js";

const orderSchema = new mongoose.Schema(
  {
    customer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    worker: { type: mongoose.Schema.Types.ObjectId, ref: "Worker", default: null, index: true },

    service: { type: mongoose.Schema.Types.ObjectId, ref: "Service", required: true },
    category: { type: String, enum: CATEGORY_KEYS, required: true, index: true },

    durationHours: { type: Number, required: true, min: 0.5 },
    pricePerHour: { type: Number, required: true, min: 0 },
    amount: { type: Number, required: true, min: 0 },

    address: {
      line: { type: String, required: true },
      landmark: String,
      city: String,
      pincode: String,
      location: {
        type: { type: String, enum: ["Point"], default: "Point" },
        coordinates: { type: [Number], required: true },
      },
    },

    notes: String,

    status: {
      type: String,
      enum: ["pending", "accepted", "on_the_way", "arrived", "completed", "cancelled"],
      default: "pending",
      index: true,
    },

    completionOtp: { type: String, select: false, set: encrypt, get: decrypt },

    paymentStatus: {
      type: String,
      enum: ["pending", "paid"],
      default: "pending",
    },
    paymentMode: { type: String, enum: ["cash", "online"], default: "online" },

    payment: {
      qrCodeId: String,
      qrImageUrl: String,
      paymentId: String,
      paidAmount: Number,
      paidAt: Date,
    },

    acceptedAt: Date,
    completedAt: Date,
    cancelledAt: Date,
    cancelReason: String,
  },
  { timestamps: true }
);

orderSchema.index({ "address.location": "2dsphere" });

export default mongoose.model("Order", orderSchema);
