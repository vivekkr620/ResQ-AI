import bcrypt from "bcryptjs";
import crypto from "crypto";
import { prisma } from "../models/prismaClient.js";
import { generateToken } from "../utils/generateToken.js";
import { sendEmail } from "../services/notificationService.js";
import { logger } from "../utils/logger.js";

const OTP_LENGTH = Number(process.env.AUTH_OTP_LENGTH || 6);
const VERIFY_OTP_EXPIRY_MINUTES = Number(
  process.env.EMAIL_VERIFICATION_OTP_EXPIRY_MINUTES || 10,
);
const LOGIN_OTP_EXPIRY_MINUTES = Number(
  process.env.LOGIN_OTP_EXPIRY_MINUTES || 10,
);
const RESET_OTP_EXPIRY_MINUTES = Number(
  process.env.PASSWORD_RESET_OTP_EXPIRY_MINUTES || 15,
);

function getAppUrl() {
  return (
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.CORS_ORIGIN ||
    "http://localhost:3000"
  );
}

function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

function sanitizeName(name) {
  return String(name || "").trim() || "ResQ User";
}

function resolveUserRole(email, requestedRole) {
  const adminEmail = normalizeEmail(process.env.ADMIN_EMAIL);
  if (adminEmail && normalizeEmail(email) === adminEmail) {
    return "admin";
  }

  return requestedRole || "citizen";
}

function serializeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isVerified: user.isVerified,
  };
}

function setAuthCookie(res, token) {
  const maxAgeMs = Number(
    process.env.JWT_COOKIE_MAX_AGE_MS || 7 * 24 * 60 * 60 * 1000,
  );
  res.cookie("resq_access_token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: maxAgeMs,
    path: "/",
  });
}

function clearAuthCookie(res) {
  res.clearCookie("resq_access_token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
}

function generateOtpCode() {
  const max = 10 ** OTP_LENGTH;
  return crypto.randomInt(0, max).toString().padStart(OTP_LENGTH, "0");
}

function hashOtpCode(code) {
  return crypto.createHash("sha256").update(code).digest("hex");
}

function getOtpConfig(purpose) {
  const appUrl = getAppUrl();

  switch (purpose) {
    case "verify_email":
      return {
        expiryMinutes: VERIFY_OTP_EXPIRY_MINUTES,
        subject: "ResQ AI verification OTP",
        heading: "Verify your email",
        intro:
          "Use this one-time password to activate your ResQ AI account.",
        footer: `Open ${appUrl}/verify to complete verification.`,
      };
    case "login":
      return {
        expiryMinutes: LOGIN_OTP_EXPIRY_MINUTES,
        subject: "ResQ AI login OTP",
        heading: "Confirm your login",
        intro:
          "Use this one-time password to complete your secure sign-in.",
        footer: "If this login was not initiated by you, change your password immediately.",
      };
    case "password_reset":
      return {
        expiryMinutes: RESET_OTP_EXPIRY_MINUTES,
        subject: "ResQ AI password reset OTP",
        heading: "Reset your password",
        intro:
          "Use this one-time password to set a new password for your account.",
        footer: `Open ${appUrl}/reset-password to continue.`,
      };
    default:
      throw new Error(`Unsupported OTP purpose: ${purpose}`);
  }
}

async function deliverOtpEmail(user, purpose, code) {
  const config = getOtpConfig(purpose);
  const displayName = sanitizeName(user.name);

  await sendEmail({
    to: user.email,
    subject: config.subject,
    text: [
      `Hello ${displayName},`,
      "",
      config.intro,
      "",
      `Your OTP is: ${code}`,
      `This code expires in ${config.expiryMinutes} minutes.`,
      "",
      config.footer,
    ].join("\n"),
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 620px; margin: 0 auto; padding: 24px; color: #0f172a;">
        <div style="border-radius: 18px; overflow: hidden; border: 1px solid #dbeafe;">
          <div style="background: linear-gradient(135deg, #0ea5e9, #0369a1); padding: 28px 24px; color: white;">
            <h1 style="margin: 0; font-size: 28px;">ResQ AI</h1>
            <p style="margin: 10px 0 0; color: #dbeafe;">Secure account notification</p>
          </div>
          <div style="padding: 28px 24px; background: #ffffff;">
            <h2 style="margin: 0 0 14px; color: #0f172a;">${config.heading}</h2>
            <p style="margin: 0 0 16px; line-height: 1.7;">Hello ${displayName},</p>
            <p style="margin: 0 0 20px; line-height: 1.7;">${config.intro}</p>
            <div style="margin: 24px 0; padding: 20px; background: #ecfeff; border: 1px solid #a5f3fc; border-radius: 16px; text-align: center;">
              <div style="font-size: 13px; letter-spacing: 0.24em; text-transform: uppercase; color: #155e75; margin-bottom: 10px;">One-Time Password</div>
              <div style="font-size: 36px; letter-spacing: 0.32em; font-weight: 700; color: #0f172a;">${code}</div>
            </div>
            <p style="margin: 0 0 10px; line-height: 1.7;">This code expires in <strong>${config.expiryMinutes} minutes</strong>.</p>
            <p style="margin: 0; line-height: 1.7; color: #475569;">${config.footer}</p>
          </div>
        </div>
      </div>
    `,
  });
}

async function sendWelcomeEmail(user) {
  await sendEmail({
    to: user.email,
    subject: "Welcome to ResQ AI",
    text: [
      `Hello ${sanitizeName(user.name)},`,
      "",
      "Your email has been verified successfully.",
      "You can now log in and access the ResQ AI response network.",
    ].join("\n"),
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 620px; margin: 0 auto; padding: 24px;">
        <div style="border: 1px solid #dbeafe; border-radius: 18px; overflow: hidden;">
          <div style="background: linear-gradient(135deg, #22c55e, #0f766e); padding: 28px 24px; color: white;">
            <h1 style="margin: 0; font-size: 28px;">Welcome to ResQ AI</h1>
          </div>
          <div style="padding: 28px 24px; background: white; color: #0f172a;">
            <p style="margin: 0 0 16px; line-height: 1.7;">Hello ${sanitizeName(user.name)},</p>
            <p style="margin: 0 0 16px; line-height: 1.7;">Your email has been verified successfully.</p>
            <p style="margin: 0; line-height: 1.7;">You can now log in and access the ResQ AI response network.</p>
          </div>
        </div>
      </div>
    `,
  });
}

async function sendPasswordResetSuccessEmail(user) {
  await sendEmail({
    to: user.email,
    subject: "ResQ AI password updated",
    text: [
      `Hello ${sanitizeName(user.name)},`,
      "",
      "Your password was changed successfully.",
      "If you did not perform this action, secure your account immediately.",
    ].join("\n"),
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 620px; margin: 0 auto; padding: 24px;">
        <div style="border: 1px solid #fee2e2; border-radius: 18px; overflow: hidden;">
          <div style="background: linear-gradient(135deg, #ef4444, #b91c1c); padding: 28px 24px; color: white;">
            <h1 style="margin: 0; font-size: 28px;">Password Updated</h1>
          </div>
          <div style="padding: 28px 24px; background: white; color: #0f172a;">
            <p style="margin: 0 0 16px; line-height: 1.7;">Hello ${sanitizeName(user.name)},</p>
            <p style="margin: 0 0 16px; line-height: 1.7;">Your password was changed successfully.</p>
            <p style="margin: 0; line-height: 1.7;">If you did not perform this action, secure your account immediately.</p>
          </div>
        </div>
      </div>
    `,
  });
}

async function issueOtpForUser(user, purpose) {
  const config = getOtpConfig(purpose);
  const code = generateOtpCode();
  const codeHash = hashOtpCode(code);
  const expiresAt = new Date(Date.now() + config.expiryMinutes * 60 * 1000);

  await prisma.emailOtp.deleteMany({
    where: {
      userId: user.id,
      purpose,
    },
  });

  await prisma.emailOtp.create({
    data: {
      email: user.email,
      codeHash,
      purpose,
      expiresAt,
      userId: user.id,
    },
  });

  await deliverOtpEmail(user, purpose, code);
}

async function consumeOtp({ email, otp, purpose }) {
  const normalizedEmail = normalizeEmail(email);
  const candidate = await prisma.emailOtp.findFirst({
    where: {
      email: normalizedEmail,
      purpose,
      consumedAt: null,
      expiresAt: {
        gt: new Date(),
      },
    },
    include: {
      user: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  if (!candidate) {
    return null;
  }

  const incomingHash = hashOtpCode(String(otp || "").trim());
  if (candidate.codeHash !== incomingHash) {
    return null;
  }

  await prisma.emailOtp.update({
    where: { id: candidate.id },
    data: { consumedAt: new Date() },
  });

  return candidate.user;
}

async function verifyLegacyEmailToken(token) {
  const verificationToken = await prisma.verificationToken.findUnique({
    where: { token },
    include: { user: true },
  });

  if (!verificationToken) {
    return null;
  }

  if (new Date() > verificationToken.expiresAt) {
    throw new Error("Verification token has expired");
  }

  await prisma.user.update({
    where: { id: verificationToken.userId },
    data: { isVerified: true },
  });

  await prisma.verificationToken.delete({
    where: { id: verificationToken.id },
  });

  await prisma.emailOtp.deleteMany({
    where: {
      userId: verificationToken.userId,
      purpose: "verify_email",
    },
  });

  return verificationToken.user;
}

async function resetPasswordWithLegacyToken(token, newPassword) {
  const resetToken = await prisma.passwordResetToken.findUnique({
    where: { token },
    include: { user: true },
  });

  if (!resetToken) {
    throw new Error("Invalid reset token");
  }

  if (new Date() > resetToken.expiresAt) {
    throw new Error("Reset token has expired");
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);

  await prisma.user.update({
    where: { id: resetToken.userId },
    data: { passwordHash },
  });

  await prisma.passwordResetToken.delete({
    where: { id: resetToken.id },
  });

  await prisma.emailOtp.deleteMany({
    where: {
      userId: resetToken.userId,
      purpose: "password_reset",
    },
  });

  return resetToken.user;
}

export async function register(req, res, next) {
  try {
    const email = normalizeEmail(req.body?.email);
    const password = String(req.body?.password || "");
    const name = sanitizeName(req.body?.name);
    const role = resolveUserRole(email, req.body?.role);

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters long",
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const existing = await prisma.user.findUnique({ where: { email } });

    let user;

    if (existing?.isVerified) {
      return res.status(409).json({
        success: false,
        message: "Email already in use",
      });
    }

    if (existing) {
      user = await prisma.user.update({
        where: { id: existing.id },
        data: {
          name,
          passwordHash,
          role,
        },
      });
    } else {
      user = await prisma.user.create({
        data: {
          name,
          email,
          passwordHash,
          role,
          isVerified: false,
        },
      });
    }

    await issueOtpForUser(user, "verify_email");

    return res.status(existing ? 200 : 201).json({
      success: true,
      message: "Verification OTP sent to your email address",
      data: {
        email: user.email,
        nextStep: "verify_email",
      },
    });
  } catch (err) {
    logger.error("Registration error:", err);
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const email = normalizeEmail(req.body?.email);
    const password = String(req.body?.password || "");

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    let user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    const effectiveRole = resolveUserRole(user.email, user.role);

    if (effectiveRole !== user.role) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: { role: effectiveRole },
      });
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    if (!user.isVerified) {
      await issueOtpForUser(user, "verify_email");
      return res.json({
        success: true,
        message: "Your account is not verified yet. A verification OTP has been sent.",
        data: {
          email: user.email,
          nextStep: "verify_email",
        },
      });
    }

    await issueOtpForUser(user, "login");

    return res.json({
      success: true,
      message: "Login OTP sent to your email",
      data: {
        email: user.email,
        nextStep: "login_otp",
      },
    });
  } catch (err) {
    logger.error("Login error:", err);
    next(err);
  }
}

export async function verifyLoginOtp(req, res, next) {
  try {
    const email = normalizeEmail(req.body?.email);
    const otp = String(req.body?.otp || "").trim();

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: "Email and OTP are required",
      });
    }

    const user = await consumeOtp({
      email,
      otp,
      purpose: "login",
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired login OTP",
      });
    }

    const token = generateToken({ id: user.id, role: user.role });
    setAuthCookie(res, token);

    await prisma.emailOtp.deleteMany({
      where: {
        userId: user.id,
        purpose: "login",
      },
    });

    return res.json({
      success: true,
      data: {
        user: serializeUser(user),
        token,
      },
    });
  } catch (err) {
    logger.error("Login OTP verification error:", err);
    next(err);
  }
}

export async function profile(req, res, next) {
  try {
    res.json({ success: true, data: { user: req.user } });
  } catch (err) {
    next(err);
  }
}

export async function verifyEmail(req, res, next) {
  try {
    const token = req.body?.token ? String(req.body.token).trim() : "";
    const email = normalizeEmail(req.body?.email);
    const otp = String(req.body?.otp || "").trim();

    let user = null;

    if (token) {
      user = await verifyLegacyEmailToken(token);
      if (!user) {
        return res.status(400).json({
          success: false,
          message: "Invalid verification token",
        });
      }
    } else {
      if (!email || !otp) {
        return res.status(400).json({
          success: false,
          message: "Email and OTP are required",
        });
      }

      user = await consumeOtp({
        email,
        otp,
        purpose: "verify_email",
      });

      if (!user) {
        return res.status(400).json({
          success: false,
          message: "Invalid or expired verification OTP",
        });
      }

      await prisma.user.update({
        where: { id: user.id },
        data: { isVerified: true },
      });

      await prisma.emailOtp.deleteMany({
        where: {
          userId: user.id,
          purpose: "verify_email",
        },
      });

      await prisma.verificationToken.deleteMany({
        where: { userId: user.id },
      });
    }

    sendWelcomeEmail(user).catch((error) =>
      logger.error("Welcome email failed:", error.message),
    );

    return res.json({
      success: true,
      message: "Email verified successfully",
    });
  } catch (err) {
    logger.error("Verification error:", err);
    next(err);
  }
}

export async function forgotPassword(req, res, next) {
  try {
    const email = normalizeEmail(req.body?.email);

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email is required",
      });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (user) {
      await issueOtpForUser(user, "password_reset");
    }

    return res.json({
      success: true,
      message: "If the email exists, a password reset OTP has been sent",
      data: {
        email,
        nextStep: "password_reset",
      },
    });
  } catch (err) {
    logger.error("Forgot password error:", err);
    next(err);
  }
}

export async function resendVerification(req, res, next) {
  try {
    const email = normalizeEmail(req.body?.email);

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email is required",
      });
    }

    const user = await prisma.user.findUnique({ where: { email } });

    if (user && !user.isVerified) {
      await issueOtpForUser(user, "verify_email");
    }

    return res.json({
      success: true,
      message: "If the account exists, a verification OTP has been sent",
    });
  } catch (err) {
    logger.error("Resend verification error:", err);
    next(err);
  }
}

export async function logout(req, res, next) {
  try {
    clearAuthCookie(res);
    res.json({ success: true, message: "Logged out successfully" });
  } catch (err) {
    next(err);
  }
}

export async function resetPassword(req, res, next) {
  try {
    const token = req.body?.token ? String(req.body.token).trim() : "";
    const email = normalizeEmail(req.body?.email);
    const otp = String(req.body?.otp || "").trim();
    const newPassword = String(req.body?.newPassword || "");

    if (!newPassword) {
      return res.status(400).json({
        success: false,
        message: "A new password is required",
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters long",
      });
    }

    let user = null;

    if (token) {
      user = await resetPasswordWithLegacyToken(token, newPassword);
    } else {
      if (!email || !otp) {
        return res.status(400).json({
          success: false,
          message: "Email, OTP, and new password are required",
        });
      }

      user = await consumeOtp({
        email,
        otp,
        purpose: "password_reset",
      });

      if (!user) {
        return res.status(400).json({
          success: false,
          message: "Invalid or expired password reset OTP",
        });
      }

      const passwordHash = await bcrypt.hash(newPassword, 12);
      await prisma.user.update({
        where: { id: user.id },
        data: { passwordHash },
      });

      await prisma.emailOtp.deleteMany({
        where: {
          userId: user.id,
          purpose: "password_reset",
        },
      });

      await prisma.passwordResetToken.deleteMany({
        where: { userId: user.id },
      });
    }

    sendPasswordResetSuccessEmail(user).catch((error) =>
      logger.error("Password reset success email failed:", error.message),
    );

    return res.json({
      success: true,
      message: "Password reset successfully",
    });
  } catch (err) {
    logger.error("Reset password error:", err);
    next(err);
  }
}
