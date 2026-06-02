/**
 * IoT/Sensor feed adapter (placeholder).
 * Future: attach to sensor buses (MQTT/HTTP) and normalize readings.
 */
export function createSensorFeedAdapter() {
  return {
    kind: "sensor",
    async connect() {
      return { ok: true, mode: "stub" };
    },
    async getLatestReadings() {
      return [];
    },
  };
}

