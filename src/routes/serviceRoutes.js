import { Router } from "express";
import {
  getCategories,
  getServices,
  getService,
  createService,
} from "../controllers/serviceController.js";

const router = Router();

router.get("/categories", getCategories);
router.get("/", getServices);
router.get("/:id", getService);
router.post("/", createService);

export default router;
