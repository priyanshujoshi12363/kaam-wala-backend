import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import Worker from "../models/Worker.js";
import { hashFingerprint } from "../utils/encryption.js";

const base = [72.905, 19.117];
const near = (i) => [base[0] + (i % 3) * 0.004 - 0.004, base[1] + (i % 4) * 0.003 - 0.003];

const DEMO = [
  { name: "Ramesh Kumar", categories: ["plumber"], rate: 199, exp: 8, rating: 4.8, photo: "men/32" },
  { name: "Savita Devi", categories: ["maid", "cleaning"], rate: 149, exp: 12, rating: 4.9, photo: "women/44" },
  { name: "Anita Verma", categories: ["cook"], rate: 179, exp: 6, rating: 4.7, photo: "women/68" },
  { name: "Imran Shaikh", categories: ["electrician"], rate: 220, exp: 9, rating: 4.6, photo: "men/45" },
  { name: "Suresh Yadav", categories: ["carpenter"], rate: 250, exp: 11, rating: 4.5, photo: "men/56" },
  { name: "Pooja Nair", categories: ["cleaning", "maid"], rate: 160, exp: 5, rating: 4.8, photo: "women/24" },
];

const run = async () => {
  await connectDB();

  await Worker.deleteMany({ firebaseUid: /^demo_/ });

  const docs = DEMO.map((d, i) => {
    const aadhaar = String(990000000000 + i);
    return {
      firebaseUid: `demo_${i}`,
      phone: `+9190000000${10 + i}`,
      name: d.name,
      aadhaarNumber: aadhaar,
      aadhaarFingerprint: hashFingerprint(aadhaar),
      categories: d.categories,
      experienceYears: d.exp,
      rating: d.rating,
      ratingCount: 20 + i * 7,
      expectedRatePerHour: d.rate,
      totalJobs: 40 + i * 5,
      isVerified: true,
      isAvailable: true,
      profilePhoto: { url: `https://randomuser.me/api/portraits/${d.photo}.jpg`, publicId: "" },
      currentLocation: { type: "Point", coordinates: near(i) },
      verification: { phoneVerified: true, aadhaarSubmitted: true, photoSubmitted: true },
    };
  });

  for (const doc of docs) await Worker.create(doc);
  console.log(`✅ Seeded ${docs.length} verified demo workers`);
  await mongoose.disconnect();
  process.exit(0);
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
