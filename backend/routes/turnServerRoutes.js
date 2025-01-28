import express from "express";
import { turnCredentials } from "../controllers/turnServerControllers.js";
import { protect } from "../middleware/authMiddleware.js";
const router = express.Router();

router.get("/credentials", turnCredentials);

export default router;
