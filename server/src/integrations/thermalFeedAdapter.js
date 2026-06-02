/**
 * Thermal feed adapter (placeholder).
 * Future: connect to thermal camera streams and expose a normalized frame iterator.
 */
export function createThermalFeedAdapter() {
  return {
    kind: "thermal",
    async connect() {
      return { ok: true, mode: "stub" };
    },
    async getLatestFrame() {
      return null;
    },
  };
}

