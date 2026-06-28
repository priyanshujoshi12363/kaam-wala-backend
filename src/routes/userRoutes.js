import { Router } from "express";
import {
  getProfile,
  updateProfile,
  addAddress,
  deleteAddress,
} from "../controllers/userController.js";
import { protect, customerOnly } from "../middleware/auth.js";

const router = Router();

router.use(protect, customerOnly);

router.get("/me", getProfile);
router.patch("/me", updateProfile);
router.post("/addresses", addAddress);
router.delete("/addresses/:addressId", deleteAddress);

export default router;
