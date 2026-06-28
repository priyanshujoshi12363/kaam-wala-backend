export const CATEGORIES = [
  { key: "plumber", label: "Plumber", icon: "🔧" },
  { key: "electrician", label: "Electrician", icon: "💡" },
  { key: "carpenter", label: "Carpenter", icon: "🔨" },
  { key: "painter", label: "Painter", icon: "🎨" },
  { key: "cleaning", label: "Home Cleaning", icon: "🧹" },
  { key: "maid", label: "Maid / Housekeeping", icon: "🧽" },
  { key: "cook", label: "Cook", icon: "🍳" },
  { key: "labour", label: "Labour / Helper", icon: "👷" },
  { key: "ac_repair", label: "AC & Appliance Repair", icon: "❄️" },
  { key: "pest_control", label: "Pest Control", icon: "🐜" },
  { key: "gardener", label: "Gardener", icon: "🌿" },
  { key: "salon", label: "Salon at Home", icon: "💇" },
];

export const CATEGORY_KEYS = CATEGORIES.map((c) => c.key);

export const MAX_WORKER_CATEGORIES = 5;
