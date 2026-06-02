/**
 * Drone feed adapter (placeholder).
 * Future: subscribe to drone RTSP/WebRTC feeds and emit frames + telemetry.
 */
export function createDroneFeedAdapter() {
  return {
    kind: "drone",
    async connect() {
      return { ok: true, mode: "stub" };
    },
    async getLatestFrame() {
      return null;
    },
    async getTelemetry() {
      return null;
    },
  };
}

