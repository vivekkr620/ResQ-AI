import { prisma } from "../models/prismaClient.js";
import { normalizeUploadedFile } from "../middleware/uploadMiddleware.js";
import { sendEmail } from "../services/notificationService.js";
import { logger } from "../utils/logger.js";
import {
  incidentDetailInclude,
  incidentListInclude,
  serializeIncident,
} from "../utils/incidentView.js";

// Send admin notification for new incident
async function sendAdminIncidentNotification(incident, reporter) {
  const adminEmail = process.env.ADMIN_EMAIL || process.env.ALERT_EMAIL_TO;
  if (!adminEmail) return;

  const mapsLink = `https://www.google.com/maps?q=${incident.latitude},${incident.longitude}`;
  const reporterInfo = reporter ? `${reporter.name} (${reporter.email})` : "Unknown";

  const html = `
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
              <tr>
                <td style="background: linear-gradient(135deg, #f97316 0%, #ea580c 100%); padding: 30px; text-align: center;">
                  <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: bold;">🚨 New Incident Reported</h1>
                  <p style="margin: 10px 0 0 0; color: #fed7aa; font-size: 14px;">ResQ AI Disaster Management System</p>
                </td>
              </tr>
              <tr>
                <td style="padding: 30px;">
                  <h2 style="margin: 0 0 20px 0; color: #f97316; font-size: 22px;">${incident.title}</h2>
                  
                  <table width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                      <td style="padding: 12px 0; border-bottom: 1px solid #e0e0e0;">
                        <strong style="color: #666;">Incident ID:</strong>
                        <span style="color: #333; margin-left: 10px;">${incident.id}</span>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding: 12px 0; border-bottom: 1px solid #e0e0e0;">
                        <strong style="color: #666;">Severity:</strong>
                        <span style="color: #f97316; margin-left: 10px; font-weight: bold;">${incident.severity || "MEDIUM"}</span>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding: 12px 0; border-bottom: 1px solid #e0e0e0;">
                        <strong style="color: #666;">Status:</strong>
                        <span style="color: #333; margin-left: 10px;">${incident.status || "REPORTED"}</span>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding: 12px 0; border-bottom: 1px solid #e0e0e0;">
                        <strong style="color: #666;">Description:</strong>
                        <span style="color: #333; margin-left: 10px;">${incident.description || "N/A"}</span>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding: 12px 0; border-bottom: 1px solid #e0e0e0;">
                        <strong style="color: #666;">Address:</strong>
                        <span style="color: #333; margin-left: 10px;">${incident.address || "N/A"}</span>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding: 12px 0; border-bottom: 1px solid #e0e0e0;">
                        <strong style="color: #666;">Reported By:</strong>
                        <span style="color: #333; margin-left: 10px;">${reporterInfo}</span>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding: 12px 0; border-bottom: 1px solid #e0e0e0;">
                        <strong style="color: #666;">Timestamp:</strong>
                        <span style="color: #333; margin-left: 10px;">${new Date(incident.createdAt).toLocaleString()}</span>
                      </td>
                    </tr>
                  </table>
                  
                  <h3 style="margin: 25px 0 15px 0; color: #333; font-size: 18px;">📍 Location</h3>
                  <table width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                      <td style="padding: 10px 0; border-bottom: 1px solid #e0e0e0;">
                        <strong style="color: #666;">Latitude:</strong>
                        <span style="color: #333; margin-left: 10px; font-family: monospace;">${incident.latitude}</span>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding: 10px 0; border-bottom: 1px solid #e0e0e0;">
                        <strong style="color: #666;">Longitude:</strong>
                        <span style="color: #333; margin-left: 10px; font-family: monospace;">${incident.longitude}</span>
                      </td>
                    </tr>
                  </table>
                  
                  <div style="text-align: center; margin-top: 30px;">
                    <a href="${mapsLink}" style="display: inline-block; background-color: #0ea5e9; color: #ffffff; padding: 15px 30px; text-decoration: none; border-radius: 6px; font-size: 16px; font-weight: bold;">🗺️ View on Google Maps</a>
                  </div>
                </td>
              </tr>
              <tr>
                <td style="background-color: #f5f5f5; padding: 20px; text-align: center;">
                  <p style="margin: 0; color: #999; font-size: 12px;">© ${new Date().getFullYear()} ResQ AI Disaster Management System</p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

  try {
    await sendEmail({
      to: adminEmail,
      subject: `🚨 New Incident: ${incident.title} [${incident.severity || "MEDIUM"}]`,
      text: `New incident reported: ${incident.title}\nSeverity: ${incident.severity}\nLocation: ${incident.latitude}, ${incident.longitude}\nMaps: ${mapsLink}`,
      html,
    });
    logger.info(`Admin notification sent for incident ${incident.id}`);
  } catch (error) {
    logger.error(`Failed to send admin notification: ${error.message}`);
  }
}

// Send user confirmation email
async function sendUserConfirmationEmail(incident, userEmail) {
  const html = `
    <h2>Incident Report Confirmed</h2>
    <p>Your incident report has been submitted successfully.</p>
    <p><strong>Report ID:</strong> ${incident.id}</p>
    <p><strong>Title:</strong> ${incident.title}</p>
    <p><strong>Status:</strong> ${incident.status || "REPORTED"}</p>
    <p>Our team will review your report and take necessary action.</p>
    <p>Thank you for helping keep your community safe.</p>
    <p>Best regards,<br>ResQ AI Team</p>
  `;

  try {
    await sendEmail({
      to: userEmail,
      subject: `✅ Incident Report Confirmed - ${incident.id}`,
      text: `Your incident report "${incident.title}" has been submitted. Report ID: ${incident.id}`,
      html,
    });
  } catch (error) {
    logger.error(`Failed to send user confirmation: ${error.message}`);
  }
}

async function sendStatusUpdateEmail(incident, reporterEmail) {
  if (!reporterEmail) return;

  try {
    await sendEmail({
      to: reporterEmail,
      subject: `Incident ${incident.statusLabel}: ${incident.title}`,
      html: `
        <h2>Incident Status Updated</h2>
        <p>Your incident report has a new status.</p>
        <p><strong>Incident ID:</strong> ${incident.id}</p>
        <p><strong>Title:</strong> ${incident.title}</p>
        <p><strong>New Status:</strong> ${incident.statusLabel}</p>
        <p><strong>Severity:</strong> ${incident.severityLabel}</p>
        <p><strong>Location:</strong> ${incident.address || `${incident.latitude}, ${incident.longitude}`}</p>
        <p>Please check the dashboard for the latest timeline and rescue updates.</p>
      `,
      text: `Incident ${incident.id} is now ${incident.statusLabel}.`,
    });
  } catch (error) {
    logger.error(`Failed to send status update email: ${error.message}`);
  }
}

export async function createIncident(req, res, next) {
  try {
    const {
      title,
      description,
      severity,
      status,
      latitude,
      longitude,
      address,
      clientRef,
      lastClientAt,
    } = req.body;

    const incident = await prisma.incident.create({
      data: {
        title,
        description: description || null,
        severity: severity || undefined,
        status: status || undefined,
        latitude,
        longitude,
        address: address || null,
        reporterId: req.user.id,
        clientRef: clientRef || null,
        lastClientAt: lastClientAt ? new Date(lastClientAt) : null,
      },
    });

    const fileMeta = normalizeUploadedFile(req.file);
    if (fileMeta?.url) {
      await prisma.incidentImage.create({
        data: {
          incidentId: incident.id,
          url: fileMeta.url,
          publicId: fileMeta.publicId || null,
          mimeType: fileMeta.mimeType || null,
        },
      });
    }

    const full = await prisma.incident.findUnique({
      where: { id: incident.id },
      include: incidentListInclude,
    });
    const serializedIncident = serializeIncident(full);

    req.io?.emit("incident:created", serializedIncident);

    // Send admin notification
    sendAdminIncidentNotification(full, full.reporter).catch((err) =>
      logger.error("Failed to send admin notification:", err.message)
    );

    // Send user confirmation
    if (full.reporter?.email) {
      sendUserConfirmationEmail(full, full.reporter.email).catch((err) =>
        logger.error("Failed to send user confirmation:", err.message)
      );
    }

    res.status(201).json({ success: true, data: serializedIncident });
  } catch (err) {
    next(err);
  }
}

export async function getIncidents(req, res, next) {
  try {
    const { status, severity, q } = req.query;

    const where = {
      ...(status ? { status } : {}),
      ...(severity ? { severity } : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: String(q), mode: "insensitive" } },
              { description: { contains: String(q), mode: "insensitive" } },
              { address: { contains: String(q), mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const incidents = await prisma.incident.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: incidentListInclude,
      take: 200,
    });

    res.json({
      success: true,
      data: incidents.map((incident) => serializeIncident(incident)),
    });
  } catch (err) {
    next(err);
  }
}

export async function getMyIncidents(req, res, next) {
  try {
    const incidents = await prisma.incident.findMany({
      where: { reporterId: req.user.id },
      orderBy: { createdAt: "desc" },
      include: incidentDetailInclude,
      take: 100,
    });

    res.json({
      success: true,
      data: incidents.map((incident) => serializeIncident(incident)),
    });
  } catch (err) {
    next(err);
  }
}

export async function getIncidentById(req, res, next) {
  try {
    const incident = await prisma.incident.findUnique({
      where: { id: req.params.id },
      include: incidentDetailInclude,
    });

    if (!incident) {
      res.status(404);
      throw new Error("Incident not found");
    }

    res.json({ success: true, data: serializeIncident(incident) });
  } catch (err) {
    next(err);
  }
}

export async function updateIncident(req, res, next) {
  try {
    const {
      title,
      description,
      severity,
      status,
      latitude,
      longitude,
      address,
      lastClientAt,
    } = req.body;

    const existing = await prisma.incident.findUnique({
      where: { id: req.params.id },
    });
    if (!existing) {
      res.status(404);
      throw new Error("Incident not found");
    }

    await prisma.incident.update({
      where: { id: req.params.id },
      data: {
        ...(title != null ? { title } : {}),
        ...(description != null ? { description: description || null } : {}),
        ...(severity != null ? { severity } : {}),
        ...(status != null ? { status } : {}),
        ...(latitude != null ? { latitude: Number(latitude) } : {}),
        ...(longitude != null ? { longitude: Number(longitude) } : {}),
        ...(address != null ? { address: address || null } : {}),
        ...(lastClientAt ? { lastClientAt: new Date(lastClientAt) } : {}),
      },
    });

    const hydratedIncident = await prisma.incident.findUnique({
      where: { id: req.params.id },
      include: incidentDetailInclude,
    });
    const serializedIncident = serializeIncident(hydratedIncident);

    req.io?.emit("incident:updated", serializedIncident);

    if (status != null && status !== existing.status && hydratedIncident?.reporter?.email) {
      void sendStatusUpdateEmail(serializedIncident, hydratedIncident.reporter.email);
    }

    res.json({ success: true, data: serializedIncident });
  } catch (err) {
    next(err);
  }
}

export async function deleteIncident(req, res, next) {
  try {
    const existing = await prisma.incident.findUnique({
      where: { id: req.params.id },
    });
    if (!existing) {
      res.status(404);
      throw new Error("Incident not found");
    }

    await prisma.incident.delete({ where: { id: req.params.id } });
    req.io?.emit("incident:deleted", { id: req.params.id });
    res.json({ success: true, message: "Incident deleted" });
  } catch (err) {
    next(err);
  }
}
