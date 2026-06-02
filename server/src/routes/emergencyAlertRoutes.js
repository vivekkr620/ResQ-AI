import { Router } from "express";
import rateLimit from "express-rate-limit";
import { prisma } from "../models/prismaClient.js";
import { sendEmail } from "../services/emailService.js";
import { logger } from "../utils/logger.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = Router();
const validIncidentSeverities = new Set(["low", "medium", "high", "critical"]);

// Rate limiter for emergency alerts - strict limits to prevent abuse
const emergencyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 requests per window
  message: {
    success: false,
    message: "Too many emergency alerts. Please try again later.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Get client IP from request
const getClientIP = (req) => {
  return (
    req.headers["x-forwarded-for"]?.split(",")[0]?.trim() ||
    req.headers["x-real-ip"] ||
    req.connection?.remoteAddress ||
    req.socket?.remoteAddress ||
    "unknown"
  );
};

// Get device info from user agent
const getDeviceInfo = (req) => {
  const ua = req.headers["user-agent"] || "unknown";
  return ua;
};

// Generate Google Maps link
const generateMapsLink = (latitude, longitude) => {
  return `https://www.google.com/maps?q=${latitude},${longitude}`;
};

const formatSeverityLabel = (severity) =>
  String(severity || "critical").toUpperCase();

const getClientSafeEmailError = (error) => {
  if (!error) {
    return null;
  }

  if (error.code === "EAUTH" || error.responseCode === 535) {
    return "Emergency alert was saved, but email delivery is not configured correctly (SMTP authentication failed).";
  }

  return "Emergency alert was saved, but email delivery failed.";
};

// Send emergency email to admin
const sendEmergencyEmail = async (alert, deviceInfo, ipAddress) => {
  const mapsLink = generateMapsLink(alert.latitude, alert.longitude);
  const adminEmail =
    process.env.ADMIN_EMAIL ||
    process.env.ALERT_EMAIL_TO ||
    process.env.MAILTRAP_SMTP_USER ||
    process.env.MAILTRAP_SMTP_LOGIN ||
    process.env.SMTP_USER;

  if (!adminEmail) {
    logger.warn("No ADMIN_EMAIL configured, skipping email notification");
    return null;
  }

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f5f5f5;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f5f5; padding: 20px;">
        <tr>
          <td align="center">
            <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
              <!-- Header -->
              <tr>
                <td style="background: linear-gradient(135deg, #d32f2f 0%, #b71c1c 100%); padding: 30px; text-align: center;">
                  <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: bold;">🚨 EMERGENCY SOS</h1>
                  <p style="margin: 10px 0 0 0; color: #ffcdd2; font-size: 14px;">ResQ AI Disaster Management System</p>
                </td>
              </tr>
              
              <!-- Alert Details -->
              <tr>
                <td style="padding: 30px;">
                  <h2 style="margin: 0 0 20px 0; color: #d32f2f; font-size: 22px;">Emergency Alert Details</h2>
                  
                  <table width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                      <td style="padding: 12px 0; border-bottom: 1px solid #e0e0e0;">
                        <strong style="color: #666;">Emergency ID:</strong>
                        <span style="color: #333; margin-left: 10px;">${alert.id}</span>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding: 12px 0; border-bottom: 1px solid #e0e0e0;">
                        <strong style="color: #666;">Title:</strong>
                        <span style="color: #333; margin-left: 10px;">${alert.title}</span>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding: 12px 0; border-bottom: 1px solid #e0e0e0;">
                        <strong style="color: #666;">Message:</strong>
                        <span style="color: #333; margin-left: 10px;">${alert.message}</span>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding: 12px 0; border-bottom: 1px solid #e0e0e0;">
                        <strong style="color: #666;">Severity:</strong>
                        <span style="color: #d32f2f; margin-left: 10px; font-weight: bold;">${formatSeverityLabel(alert.severity)}</span>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding: 12px 0; border-bottom: 1px solid #e0e0e0;">
                        <strong style="color: #666;">Timestamp:</strong>
                        <span style="color: #333; margin-left: 10px;">${new Date(alert.createdAt).toLocaleString()}</span>
                      </td>
                    </tr>
                  </table>
                  
                  <h3 style="margin: 25px 0 15px 0; color: #333; font-size: 18px;">📍 Location Details</h3>
                  <table width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                      <td style="padding: 10px 0; border-bottom: 1px solid #e0e0e0;">
                        <strong style="color: #666;">Latitude:</strong>
                        <span style="color: #333; margin-left: 10px; font-family: monospace;">${alert.latitude}</span>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding: 10px 0; border-bottom: 1px solid #e0e0e0;">
                        <strong style="color: #666;">Longitude:</strong>
                        <span style="color: #333; margin-left: 10px; font-family: monospace;">${alert.longitude}</span>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding: 10px 0; border-bottom: 1px solid #e0e0e0;">
                        <strong style="color: #666;">Accuracy:</strong>
                        <span style="color: #333; margin-left: 10px;">${alert.accuracy ? `±${Math.round(alert.accuracy)} meters` : "N/A"}</span>
                      </td>
                    </tr>
                  </table>
                  
                  <h3 style="margin: 25px 0 15px 0; color: #333; font-size: 18px;">📱 Device Information</h3>
                  <table width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                      <td style="padding: 10px 0; border-bottom: 1px solid #e0e0e0;">
                        <strong style="color: #666;">IP Address:</strong>
                        <span style="color: #333; margin-left: 10px; font-family: monospace;">${ipAddress}</span>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding: 10px 0; border-bottom: 1px solid #e0e0e0;">
                        <strong style="color: #666;">Device:</strong>
                        <span style="color: #333; margin-left: 10px;">${deviceInfo.substring(0, 100)}${deviceInfo.length > 100 ? "..." : ""}</span>
                      </td>
                    </tr>
                  </table>
                  
                  <!-- Action Button -->
                  <div style="text-align: center; margin-top: 30px;">
                    <a href="${mapsLink}" style="display: inline-block; background-color: #1976d2; color: #ffffff; padding: 15px 30px; text-decoration: none; border-radius: 6px; font-size: 16px; font-weight: bold;">🗺️ Open in Google Maps</a>
                  </div>
                  
                  <p style="text-align: center; margin-top: 15px; color: #999; font-size: 12px;">
                    <a href="${mapsLink}" style="color: #1976d2;">${mapsLink}</a>
                  </p>
                </td>
              </tr>
              
              <!-- Footer -->
              <tr>
                <td style="background-color: #f5f5f5; padding: 20px; text-align: center;">
                  <p style="margin: 0; color: #999; font-size: 12px;">This is an automated emergency alert from ResQ AI DMS</p>
                  <p style="margin: 5px 0 0 0; color: #999; font-size: 11px;">© ${new Date().getFullYear()} ResQ AI Disaster Management System</p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

  const textContent = `
🚨 EMERGENCY SOS - ResQ AI

Emergency ID: ${alert.id}
Title: ${alert.title}
Message: ${alert.message}
Severity: ${formatSeverityLabel(alert.severity)}
Timestamp: ${new Date(alert.createdAt).toLocaleString()}

📍 LOCATION:
Latitude: ${alert.latitude}
Longitude: ${alert.longitude}
Accuracy: ${alert.accuracy ? `±${Math.round(alert.accuracy)} meters` : "N/A"}

📱 DEVICE INFO:
IP Address: ${ipAddress}
Device: ${deviceInfo.substring(0, 100)}

🗺️ Google Maps: ${mapsLink}
  `.trim();

  try {
    const result = await sendEmail({
      to: adminEmail,
      subject: `🚨 EMERGENCY SOS: ${alert.title}`,
      text: textContent,
      html: htmlContent,
    });

    logger.info("Emergency email sent:", result.messageId);
    return result;
  } catch (error) {
    logger.error("Failed to send emergency email:", error);
    throw error;
  }
};

// Create emergency alert
router.post("/", emergencyLimiter, async (req, res, next) => {
  try {
    const {
      title,
      message,
      severity = "critical",
      latitude,
      longitude,
      accuracy,
    } = req.body;

    // Validate required fields
    if (!title || !message) {
      return res.status(400).json({
        success: false,
        message: "Title and message are required",
      });
    }

    if (latitude === undefined || longitude === undefined) {
      return res.status(400).json({
        success: false,
        message: "Latitude and longitude are required",
      });
    }

    // Validate coordinates are within valid ranges
    if (latitude < -90 || latitude > 90) {
      return res.status(400).json({
        success: false,
        message: "Invalid latitude value",
      });
    }

    if (longitude < -180 || longitude > 180) {
      return res.status(400).json({
        success: false,
        message: "Invalid longitude value",
      });
    }

    const normalizedSeverity = String(severity).trim().toLowerCase();
    if (!validIncidentSeverities.has(normalizedSeverity)) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid severity value. Expected one of: low, medium, high, critical.",
      });
    }

    const deviceInfo = getDeviceInfo(req);
    const ipAddress = getClientIP(req);
    const mapsLink = generateMapsLink(latitude, longitude);

    // Create emergency alert in database
    const emergencyAlert = await prisma.emergencyAlert.create({
      data: {
        title: title.trim(),
        message: message.trim(),
        severity: normalizedSeverity,
        latitude,
        longitude,
        accuracy:
          accuracy !== undefined && accuracy !== null
            ? parseFloat(accuracy)
            : null,
        deviceInfo,
        ipAddress,
        mapsLink,
        emailStatus: "pending",
      },
    });

    logger.info(`Emergency SOS created: ${emergencyAlert.id}`);

    // Send email notification (non-blocking)
    let emailSent = false;
    let emailError = null;

    try {
      await sendEmergencyEmail(emergencyAlert, deviceInfo, ipAddress);
      emailSent = true;

      // Update email status
      await prisma.emergencyAlert.update({
        where: { id: emergencyAlert.id },
        data: {
          emailStatus: "sent",
          sentAt: new Date(),
        },
      });
    } catch (emailErr) {
      emailError = getClientSafeEmailError(emailErr);
      logger.error("Emergency email failed:", emailErr);

      // Update email status to failed
      await prisma.emergencyAlert.update({
        where: { id: emergencyAlert.id },
        data: {
          emailStatus: "failed",
        },
      });
    }

    // Return success response
    res.status(201).json({
      success: true,
      message: "Emergency alert sent successfully",
      data: {
        id: emergencyAlert.id,
        latitude: emergencyAlert.latitude,
        longitude: emergencyAlert.longitude,
        mapsLink: emergencyAlert.mapsLink,
        emailSent,
        emailError,
        createdAt: emergencyAlert.createdAt,
      },
    });
  } catch (error) {
    logger.error("Emergency alert error:", error);
    next(error);
  }
});

// Get all emergency alerts (admin only)
router.get("/", protect, authorize("admin"), async (req, res, next) => {
  try {
    const { status, limit = 50, offset = 0 } = req.query;

    const where = {};
    if (status) {
      where.emailStatus = status;
    }

    const alerts = await prisma.emergencyAlert.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: parseInt(limit),
      skip: parseInt(offset),
    });

    const total = await prisma.emergencyAlert.count({ where });

    res.json({
      success: true,
      data: alerts,
      pagination: {
        total,
        limit: parseInt(limit),
        offset: parseInt(offset),
      },
    });
  } catch (error) {
    next(error);
  }
});

// Get single emergency alert by ID
router.get("/:id", protect, authorize("admin"), async (req, res, next) => {
  try {
    const { id } = req.params;

    const alert = await prisma.emergencyAlert.findUnique({
      where: { id },
    });

    if (!alert) {
      return res.status(404).json({
        success: false,
        message: "Emergency alert not found",
      });
    }

    res.json({
      success: true,
      data: alert,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
