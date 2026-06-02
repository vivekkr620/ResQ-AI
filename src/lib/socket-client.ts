"use client";

import { io, type Socket } from "socket.io-client";

function getLocalRealtimeBaseUrl() {
  if (typeof window === "undefined") {
    return undefined;
  }

  const { protocol, hostname } = window.location;
  const isLocalHost =
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "::1";

  if (!isLocalHost) {
    return undefined;
  }

  return `${protocol}//${hostname}:5000`;
}

export function resolveRealtimeBaseUrl() {
  return (
    process.env.NEXT_PUBLIC_SOCKET_URL ??
    process.env.NEXT_PUBLIC_API_BASE_URL ??
    getLocalRealtimeBaseUrl()
  );
}

export function createRealtimeSocket(token?: string | null): Socket {
  return io(resolveRealtimeBaseUrl(), {
    path: "/socket.io",
    transports: ["websocket"],
    withCredentials: true,
    auth: token ? { token } : undefined,
  });
}
