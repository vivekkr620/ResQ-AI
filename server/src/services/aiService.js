import axios from "axios";

export async function analyzeDisasterImage({ imageUrl, incident }) {
  const endpoint = process.env.AI_ANALYZE_ENDPOINT;
  if (!endpoint) {
    return {
      provider: "stub",
      confidence: 0.5,
      output: {
        severity: incident?.severity || "medium",
        damageClass: "unknown",
        recommendations: [
          "Verify incident location",
          "Dispatch nearest available rescue team",
          "Broadcast alert to responders",
        ],
      },
    };
  }

  const { data } = await axios.post(endpoint, {
    imageUrl,
    incident,
  });

  return {
    provider: "custom-endpoint",
    confidence: data?.confidence ?? null,
    output: data,
  };
}

export async function generateRescuePlan({ incident, resources }) {
  const endpoint = process.env.AI_PLAN_ENDPOINT;
  if (!endpoint) {
    return {
      provider: "stub",
      confidence: 0.55,
      output: {
        objective: "Stabilize and evacuate affected civilians safely.",
        phases: [
          { name: "Assessment", steps: ["Confirm hazards", "Map access routes", "Identify victims"] },
          { name: "Response", steps: ["Dispatch responders", "Establish triage", "Secure perimeter"] },
          { name: "Recovery", steps: ["Coordinate evacuation", "Provide supplies", "Close incident"] },
        ],
        requiredResources: resources || [],
      },
    };
  }

  const { data } = await axios.post(endpoint, { incident, resources });
  return {
    provider: "custom-endpoint",
    confidence: data?.confidence ?? null,
    output: data,
  };
}

