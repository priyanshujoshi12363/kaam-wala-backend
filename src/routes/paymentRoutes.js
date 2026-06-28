import { Router } from "express";
import { getPaymentStatus } from "../controllers/paymentController.js";
import { protect } from "../middleware/auth.js";

const router = Router();

router.get("/:orderId/status", protect, getPaymentStatus);

export default router;
