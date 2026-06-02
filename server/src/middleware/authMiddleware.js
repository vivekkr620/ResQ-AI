import jwt from "jsonwebtoken";
import { prisma } from "../models/prismaClient.js";

function getTokenFromCookie(req) {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return null;
  const cookies = cookieHeader.split(";").map((entry) => entry.trim());
  const target = cookies.find((entry) => entry.startsWith("resq_access_token="));
  if (!target) return null;
  return decodeURIComponent(target.slice("resq_access_token=".length));
}

export async function protect(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const [scheme, token] = header.split(" ");
    const bearerToken = scheme === "Bearer" ? token : null;
    const cookieToken = getTokenFromCookie(req);
    const accessToken = bearerToken || cookieToken;

    if (!accessToken) {
      res.status(401);
      throw new Error("Not authorized");
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      res.status(500);
      throw new Error("JWT_SECRET is not set");
    }

    const decoded = jwt.verify(accessToken, secret);
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, email: true, name: true, role: true },
    });

    if (!user) {
      res.status(401);
      throw new Error("Not authorized");
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

export function authorize(...roles) {
  return (req, res, next) => {
    const role = req.user?.role;
    if (!role || !roles.includes(role)) {
      res.status(403);
      return next(new Error("Forbidden"));
    }
    next();
  };
}

