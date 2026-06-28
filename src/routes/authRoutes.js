import { Router } from "express";
import {
  registerCustomer,
  loginCustomer,
  registerWorker,
  loginWorker,
  getMe,
} from "../controllers/authController.js";
import { protect } from "../middleware/auth.js";
import { upload } from "../middleware/upload.js";

const router = Router();

router.post("/customer/register", registerCustomer);
router.post("/customer/login", loginCustomer);

router.post(
  "/worker/register",
  upload.fields([
    { name: "profilePhoto", maxCount: 1 },
    { name: "aadhaarPhoto", maxCount: 1 },
  ]),
  registerWorker
);
router.post("/worker/login", loginWorker);

router.get("/me", protect, getMe);

export default router;
