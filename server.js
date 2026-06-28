import "dotenv/config";
import app from "./src/app.js";
import { connectDB } from "./src/config/db.js";
import { initFirebase } from "./src/config/firebase.js";

const PORT = process.env.PORT || 5000;

const start = async () => {
  await connectDB();
  initFirebase();

  app.listen(PORT, () => {
    console.log(`🚀 Kaam Wala API running on http://localhost:${PORT}`);
  });
};

start();

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled Rejection:", reason);
});
