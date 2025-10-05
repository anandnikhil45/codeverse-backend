import { Router } from "express";
import { getPlatformStats, refreshPlatformStats } from "../controllers/stats.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

// 🔹 TEMP public route to test CORS
router.get("/test", (req, res) => {
  res.json({ success: true, message: "CORS works fine!" });
});

router.route("/refresh/:platform").get(verifyJWT, refreshPlatformStats);
router.route("/:platform/:username").get(verifyJWT, getPlatformStats);
// router.route("/:username").get(verifyJWT, getAllStats);


export default router;
