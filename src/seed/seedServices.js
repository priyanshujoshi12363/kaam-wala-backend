import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import Service from "../models/Service.js";

const SERVICES = [
  { name: "Tap & Pipe Repair", category: "plumber", pricePerHour: 200, description: "Leaking taps, pipes, fittings" },
  { name: "Bathroom Fitting", category: "plumber", pricePerHour: 250, description: "Install/repair bathroom fixtures" },
  { name: "Switch & Socket Repair", category: "electrician", pricePerHour: 200, description: "Switches, sockets, wiring" },
  { name: "Fan / Light Installation", category: "electrician", pricePerHour: 220, description: "Ceiling fans, lights, fixtures" },
  { name: "Furniture Repair", category: "carpenter", pricePerHour: 250, description: "Doors, drawers, furniture fixes" },
  { name: "Wall Painting", category: "painter", pricePerHour: 180, description: "Interior wall painting per hour" },
  { name: "Full Home Deep Cleaning", category: "cleaning", pricePerHour: 150, description: "Deep clean of home" },
  { name: "Bathroom Cleaning", category: "cleaning", pricePerHour: 150, description: "Scrub & sanitise bathrooms" },
  { name: "Daily Housekeeping", category: "maid", pricePerHour: 120, description: "Sweeping, mopping, dusting" },
  { name: "Utensil & Dish Washing", category: "maid", pricePerHour: 100, description: "Kitchen cleanup" },
  { name: "Home Cook (Veg/Non-Veg)", category: "cook", pricePerHour: 180, description: "Cook daily meals" },
  { name: "General Labour / Helper", category: "labour", pricePerHour: 130, description: "Lifting, shifting, odd jobs" },
  { name: "AC Service & Repair", category: "ac_repair", pricePerHour: 350, description: "AC cleaning, gas, repair" },
  { name: "General Pest Control", category: "pest_control", pricePerHour: 300, description: "Cockroach, ant treatment" },
  { name: "Garden Maintenance", category: "gardener", pricePerHour: 160, description: "Trimming, watering, cleanup" },
  { name: "Haircut & Grooming at Home", category: "salon", pricePerHour: 250, description: "Salon services at home" },
];

const run = async () => {
  await connectDB();
  await Service.deleteMany({});
  const created = await Service.insertMany(SERVICES);
  console.log(`✅ Seeded ${created.length} services`);
  await mongoose.disconnect();
  process.exit(0);
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
