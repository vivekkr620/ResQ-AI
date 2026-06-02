import { Router } from "express";
import {
  login,
  verifyLoginOtp,
  profile,
  register,
  verifyEmail,
  forgotPassword,
  resetPassword,
  resendVerification,
  logout,
} from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";
import { validateBody } from "../middleware/validationMiddleware.js";

const router = Router();

router.post("/register", validateBody(["email", "password"]), register);
router.post("/login", validateBody(["email", "password"]), login);
router.post("/login/verify-otp", validateBody(["email", "otp"]), verifyLoginOtp);
router.get("/profile", protect, profile);
router.post("/verify", verifyEmail);
router.post("/resend-verification", resendVerification);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.post("/logout", logout);

export default router;
