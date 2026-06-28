import mongoose from "mongoose";
import { CATEGORY_KEYS, MAX_WORKER_CATEGORIES } from "../constants/categories.js";
import { encrypt, decrypt } from "../utils/encryption.js";

const cloudImageSchema = new mongoose.Schema(
  {
    url: String,
    publicId: String,
  },
  { _id: false }
);

const workHistorySchema = new mongoose.Schema(
  {
    role: { type: String, required: true },
    place: String,
    fromYear: Number,
    toYear: Number,
    description: String,
  },
  { _id: true }
);

const workerSchema = new mongoose.Schema(
  {
    firebaseUid: { type: String, required: true, unique: true, index: true },
    phone: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },

    aadhaarNumber: {
      type: String,
      required: true,
      set: encrypt,
      get: decrypt,
    },

    aadhaarFingerprint: { type: String, required: true, unique: true, index: true },

    profilePhoto: cloudImageSchema,
    aadhaarPhoto: cloudImageSchema,

    categories: {
      type: [String],
      enum: CATEGORY_KEYS,
      validate: {
        validator: (arr) => arr.length >= 1 && arr.length <= MAX_WORKER_CATEGORIES,
        message: `A worker must select between 1 and ${MAX_WORKER_CATEGORIES} categories`,
      },
      required: true,
    },

    gender: { type: String, enum: ["male", "female", "other"], default: undefined },
    dateOfBirth: Date,
    bio: { type: String, maxlength: 600 },
    experienceYears: { type: Number, min: 0, max: 60, default: 0 },
    skills: { type: [String], default: [] },
    languages: { type: [String], default: [] },
    workHistory: { type: [workHistorySchema], default: [] },

    expectedRatePerHour: { type: Number, min: 0 },

    homeAddress: {
      line: String,
      city: String,
      pincode: String,
    },

    currentLocation: {
      type: { type: String, enum: ["Point"], default: "Point" },
      coordinates: { type: [Number], default: [0, 0] },
    },

    expoPushToken: { type: String, default: null },
    isAvailable: { type: Boolean, default: true },
    isVerified: { type: Boolean, default: false },

    verification: {
      phoneVerified: { type: Boolean, default: false },
      aadhaarSubmitted: { type: Boolean, default: false },
      photoSubmitted: { type: Boolean, default: false },
    },
    rating: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    totalJobs: { type: Number, default: 0 },
    totalEarnings: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    toJSON: { getters: true },
    toObject: { getters: true },
  }
);

workerSchema.index({ currentLocation: "2dsphere" });

workerSchema.methods.toSafeJSON = function () {
  const obj = this.toObject();
  delete obj.aadhaarNumber;
  delete obj.aadhaarFingerprint;
  return obj;
};

export default mongoose.model("Worker", workerSchema);
