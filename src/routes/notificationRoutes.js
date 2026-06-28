import { Router } from "express";
import { registerPushToken, removePushToken } from "../controllers/notificationController.js";
import { protect } from "../middleware/auth.js";

const router = Router();

router.use(protect);
router.post("/token", registerPushToken);
router.delete("/token", removePushToken);

export default router;
