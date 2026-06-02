import { prisma } from "../models/prismaClient.js";
import { haversineDistanceKm } from "../services/geoService.js";
import { sendEmail } from "../services/notificationService.js";
import { incidentDetailInclude, serializeIncident } from "../utils/incidentView.js";

export async function assignMission(req, res, next) {
  try {
    const { incidentId, teamId, assigneeId, notes } = req.body;

    const incident = await prisma.incident.findUnique({
      where: { id: incidentId },
    });
    if (!incident) {
      res.status(404);
      throw new Error("Incident not found");
    }

    const mission = await prisma.rescueMission.create({
      data: {
        incidentId,
        teamId: teamId || null,
        assigneeId: assigneeId || null,
        notes: notes || null,
      },
      include: {
        incident: true,
        team: true,
        assignee: { select: { id: true, name: true, email: true, role: true } },
      },
    });

    await prisma.incident.update({
      where: { id: incidentId },
      data: {
        status: "in_progress",
      },
    });

    const updatedIncident = await prisma.incident.findUnique({
      where: { id: incidentId },
      include: incidentDetailInclude,
    });

    req.io?.emit("mission:assigned", mission);
    req.io?.emit("incident:updated", serializeIncident(updatedIncident));

    // Send mission assignment notification to rescuer
    if (mission.assignee?.email) {
      setImmediate(() => {
        sendEmail({
          to: mission.assignee.email,
          subject: `URGENT: Mission Assignment - ${mission.incident.title}`,
          html: `
            <h2 style="color: #dc2626;">MISSION ASSIGNED</h2>
            <p>A new rescue mission has been assigned to you.</p>
            <p><strong>Incident:</strong> ${mission.incident.title}</p>
            <p><strong>Location:</strong> ${mission.incident.address || `Lat: ${mission.incident.latitude}, Lng: ${mission.incident.longitude}`}</p>
            <p><strong>Description:</strong> ${mission.incident.description || "No description provided"}</p>
            ${mission.notes ? `<p><strong>Mission Notes:</strong> ${mission.notes}</p>` : ""}
            ${mission.team ? `<p><strong>Team:</strong> ${mission.team.name}</p>` : ""}
            <p><strong>Status:</strong> ${mission.status || "active"}</p>
            <p>Please respond immediately. Lives depend on rapid action.</p>
            <p>Best regards,<br>ResQ-AI Command Center</p>
          `,
        }).catch((err) =>
          console.error("Mission assignment email failed:", err.message),
        );
      });
    }

    res.status(201).json({ success: true, data: mission });
  } catch (err) {
    next(err);
  }
}

export async function updateMissionStatus(req, res, next) {
  try {
    const { missionId, status, notes } = req.body;
    if (!missionId || !status) {
      res.status(400);
      throw new Error("missionId and status are required");
    }

    const mission = await prisma.rescueMission.update({
      where: { id: missionId },
      data: {
        status,
        ...(notes != null ? { notes: notes || null } : {}),
      },
      include: {
        incident: true,
        team: true,
        assignee: { select: { id: true, name: true, email: true, role: true } },
      },
    });

    req.io?.emit("mission:updated", mission);

    if (mission.incidentId) {
      const updatedIncident = await prisma.incident.findUnique({
        where: { id: mission.incidentId },
        include: incidentDetailInclude,
      });
      req.io?.emit("incident:updated", serializeIncident(updatedIncident));
    }

    // Send status update email to assignee
    if (mission.assignee?.email) {
      setImmediate(() => {
        sendEmail({
          to: mission.assignee.email,
          subject: `Mission Status Update - ${mission.incident.title}`,
          html: `
            <h2>Mission Status Updated</h2>
            <p>Your rescue mission status has been updated.</p>
            <p><strong>Incident:</strong> ${mission.incident.title}</p>
            <p><strong>New Status:</strong> <strong style="color: #2563eb;">${status}</strong></p>
            ${mission.notes ? `<p><strong>Notes:</strong> ${mission.notes}</p>` : ""}
            <p>Please review the latest information in your command center.</p>
            <p>Best regards,<br>ResQ-AI Command Center</p>
          `,
        }).catch((err) =>
          console.error("Status update email failed:", err.message),
        );
      });
    }

    res.json({ success: true, data: mission });
  } catch (err) {
    next(err);
  }
}

export async function getTeams(req, res, next) {
  try {
    const teams = await prisma.rescueTeam.findMany({
      where: { active: true },
      include: {
        members: {
          include: { user: { select: { id: true, name: true, role: true } } },
        },
      },
      orderBy: { name: "asc" },
      take: 200,
    });

    res.json({ success: true, data: teams });
  } catch (err) {
    next(err);
  }
}

export async function nearbyRescuers(req, res, next) {
  try {
    const latitude = Number(req.query.latitude);
    const longitude = Number(req.query.longitude);
    const radiusKm = Number(req.query.radiusKm || 10);

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      res.status(400);
      throw new Error("latitude and longitude are required");
    }

    const sinceMinutes = Number(req.query.sinceMinutes || 30);
    const since = new Date(Date.now() - sinceMinutes * 60 * 1000);

    const recent = await prisma.rescuerLocation.findMany({
      where: {
        recordedAt: { gte: since },
        user: { role: "rescuer" },
      },
      include: { user: { select: { id: true, name: true, role: true } } },
      orderBy: { recordedAt: "desc" },
      take: 500,
    });

    const origin = { latitude, longitude };
    const filtered = recent
      .map((r) => ({
        ...r,
        distanceKm: haversineDistanceKm(origin, {
          latitude: r.latitude,
          longitude: r.longitude,
        }),
      }))
      .filter((r) => r.distanceKm <= radiusKm)
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 100);

    res.json({ success: true, data: filtered });
  } catch (err) {
    next(err);
  }
}
