function pickRecommendedAction({ disasterType, severity, victimsDetected, riskLevel }) {
  if (disasterType === "unknown") {
    return "AI confidence is low. Request additional evidence and send a field verifier before escalating response.";
  }

  if (severity === "critical" || riskLevel === "HIGH") {
    if (disasterType === "flood") return "Deploy water rescue units immediately and initiate evacuation in low-lying areas.";
    if (disasterType === "fire" || disasterType === "smoke") return "Dispatch fire suppression teams, establish exclusion zone, and evacuate downwind sectors.";
    if (disasterType === "collapse") return "Deploy urban search and rescue (USAR), stabilize structures, and set triage perimeter.";
    if (disasterType === "earthquake") return "Initiate rapid damage assessment and dispatch USAR with medical triage units.";
    return "Escalate to emergency operations center, dispatch nearest units, and issue public safety alerts.";
  }

  if (victimsDetected) {
    return "Dispatch medical + rescue teams; prioritize victim extraction and coordinate safe access routes.";
  }

  if (severity === "high") {
    return "Dispatch responders for on-site verification, secure perimeter, and monitor escalation risks.";
  }

  return "Log and monitor incident, request additional evidence, and keep responders on standby.";
}

/**
 * @param {import("./types.js").AggregatedIntelligence} intelligence
 * @returns {import("./types.js").AggregatedIntelligence}
 */
export function attachRescueRecommendation(intelligence) {
  return {
    ...intelligence,
    recommendedAction: pickRecommendedAction(intelligence),
  };
}
