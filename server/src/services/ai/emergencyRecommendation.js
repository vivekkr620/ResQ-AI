/**
 * Build structured rescue / response recommendation from aggregated intelligence.
 * @param {Object} input
 * @param {string} input.disasterType
 * @param {string} input.severity
 * @param {string} input.riskLevel
 * @param {boolean} input.victimsDetected
 * @param {string} [input.severityLabel]
 * @param {number} [input.emergencyLevel]
 * @param {number} [input.riskRadiusM]
 */
export function buildStructuredRecommendation(input) {
  const {
    disasterType,
    severity,
    riskLevel,
    victimsDetected,
    severityLabel,
    emergencyLevel,
    riskRadiusM,
  } = input;

  const units = [];
  const vehicles = [];
  let medicalUrgency = "routine";
  let evacuationPriority = "observe";
  let strategy = "Monitor situation and verify with field teams.";

  const isCritical = severity === "critical" || riskLevel === "HIGH";

  if (disasterType === "unknown") {
    return {
      summary: "Unknown disaster - Low confidence (manual verification required)",
      requiredUnits: ["Field verification team", "Operations supervisor"],
      rescueVehicles: ["Patrol vehicle"],
      medicalUrgency: "routine",
      evacuationPriority: "observe",
      responseStrategy:
        "Do not trust the AI severity blindly. Request more evidence, verify location, and confirm the incident manually before dispatch escalation.",
    };
  }

  if (disasterType === "flood") {
    units.push("Water rescue teams", "Civil defense", "Medical triage");
    vehicles.push("High-axle trucks", "Inflatable rescue boats");
    if (isCritical || victimsDetected) {
      medicalUrgency = "surge";
      evacuationPriority = "immediate_low_lying";
      strategy =
        "Dispatch rescue boats, evacuate civilians from inundated zones, and alert hospitals for surge capacity.";
    } else {
      medicalUrgency = "elevated";
      evacuationPriority = "planned";
      strategy =
        "Stage pumps and barriers, warn downstream areas, and pre-position medical posts.";
    }
  } else if (disasterType === "fire" || disasterType === "wildfire") {
    units.push("Fire brigade", "Hazmat assessment", "Forest service");
    vehicles.push("Tankers", "ATVs", "Aerial tankers");
    if (disasterType === "wildfire" && isCritical) {
      units.push("Air support coordination");
      vehicles.push("Helicopter bucket teams");
    }
    medicalUrgency = victimsDetected
      ? "surge"
      : isCritical
        ? "elevated"
        : "routine";
    evacuationPriority = isCritical ? "perimeter_and_downwind" : "partial";
    strategy =
      disasterType === "wildfire"
        ? "Send fire brigade, request air support if Extreme, establish evacuation perimeter."
        : "Dispatch fire suppression, ventilate structures, isolate utilities.";
  } else if (disasterType === "earthquake") {
    units.push("USAR", "Structural engineers", "Medical triage");
    vehicles.push("Heavy rescue", "Ambulances");
    medicalUrgency = victimsDetected ? "surge" : "elevated";
    evacuationPriority = "unsafe_structures";
    strategy =
      "Rapid damage assessment, USAR tasking, aftershock monitoring, and hospital surge.";
  } else if (disasterType === "landslide") {
    units.push("Search and rescue", "Engineering assessment", "Medical triage");
    vehicles.push("Tracked excavators", "Ambulances", "Utility support");
    medicalUrgency = isCritical ? "surge" : "elevated";
    evacuationPriority = "slope_zone_immediate";
    strategy =
      "Isolate unstable slopes, evacuate threatened areas, and deploy rescue teams to affected terrain.";
  } else {
    units.push("General response", "Law enforcement liaison");
    vehicles.push("Patrol units");
  }

  const summaryParts = [
    `${disasterType} — ${severityLabel || severity} (${riskLevel} risk)`,
    `Emergency level ${emergencyLevel ?? "n/a"}`,
    riskRadiusM ? `Approx. impact radius ${Math.round(riskRadiusM)}m` : null,
  ].filter(Boolean);

  return {
    summary: summaryParts.join(" · "),
    requiredUnits: units,
    rescueVehicles: vehicles,
    medicalUrgency,
    evacuationPriority,
    responseStrategy: strategy,
  };
}
