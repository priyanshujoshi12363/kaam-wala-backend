import { Router } from "express";
import {
  createOrder,
  getMyOrders,
  getOrder,
  getCompletionOtp,
  cancelOrder,
  getAvailableJobs,
  getWorkerOrders,
  acceptOrder,
  updateJobStatus,
  completeOrder,
} from "../controllers/orderController.js";
import { protect, customerOnly, workerOnly } from "../middleware/auth.js";

const router = Router();

router.use(protect);

router.get("/available", workerOnly, getAvailableJobs);
router.get("/worker/my", workerOnly, getWorkerOrders);
router.patch("/:id/accept", workerOnly, acceptOrder);
router.patch("/:id/status", workerOnly, updateJobStatus);
router.patch("/:id/complete", workerOnly, completeOrder);

router.post("/", customerOnly, createOrder);
router.get("/my", customerOnly, getMyOrders);
router.get("/:id/otp", customerOnly, getCompletionOtp);
router.patch("/:id/cancel", customerOnly, cancelOrder);

router.get("/:id", getOrder);

export default router;
