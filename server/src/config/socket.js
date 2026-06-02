import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import { prisma } from "../models/prismaClient.js";
import { logger } from "../utils/logger.js";

function getTokenFromCookieHeader(cookieHeader) {
  if (!cookieHeader) return null;

  const cookies = cookieHeader.split(";").map((entry) => entry.trim());
  const accessCookie = cookies.find((entry) =>
    entry.startsWith("resq_access_token="),
  );

  if (!accessCookie) return null;
  return decodeURIComponent(accessCookie.slice("resq_access_token=".length));
}

export function initSocket(httpServer, { corsOrigin }) {
  const io = new Server(httpServer, {
    cors: {
      origin: corsOrigin,
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization?.split(" ")[1] ||
        getTokenFromCookieHeader(socket.handshake.headers?.cookie);
      if (!token) return next(new Error("Not authorized"));

      const secret = process.env.JWT_SECRET;
      if (!secret) return next(new Error("JWT_SECRET is not set"));

      const decoded = jwt.verify(token, secret);
      const user = await prisma.user.findUnique({
        where: { id: decoded.id },
        select: { id: true, role: true, email: true, name: true },
      });
      if (!user) return next(new Error("Not authorized"));

      socket.user = user;
      next();
    } catch (err) {
      next(err);
    }
  });

  io.on("connection", (socket) => {
    logger.info("Socket connected", socket.id, socket.user?.id);

    socket.on("rescuer:location", async (payload) => {
      try {
        if (!socket.user) return;
        if (socket.user.role !== "rescuer" && socket.user.role !== "admin") return;

        const latitude = Number(payload?.latitude);
        const longitude = Number(payload?.longitude);
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;

        await prisma.rescuerLocation.create({
          data: {
            userId: socket.user.id,
            latitude,
            longitude,
            heading: payload?.heading != null ? Number(payload.heading) : null,
            speed: payload?.speed != null ? Number(payload.speed) : null,
            accuracy: payload?.accuracy != null ? Number(payload.accuracy) : null,
          },
        });

        io.emit("rescuer:location:update", {
          userId: socket.user.id,
          latitude,
          longitude,
          recordedAt: new Date().toISOString(),
        });
      } catch (err) {
        logger.error(err);
      }
    });

    socket.on("disconnect", () => {
      logger.info("Socket disconnected", socket.id);
    });
  });

  return io;
}
