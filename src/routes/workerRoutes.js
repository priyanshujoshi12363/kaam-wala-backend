import { Router } from "express";
import {
  getPublicWorkers,
  getProfile,
  updateProfile,
  getStats,
  updateLocation,
  setAvailability,
  updateCategories,
} from "../controllers/workerController.js";
import { protect, workerOnly } from "../middleware/auth.js";

const router = Router();

router.get("/public", protect, getPublicWorkers);

router.use(protect, workerOnly);

router.get("/me", getProfile);
router.patch("/me", updateProfile);
router.get("/stats", getStats);
router.patch("/location", updateLocation);
router.patch("/availability", setAvailability);
router.patch("/categories", updateCategories);

export default router;
