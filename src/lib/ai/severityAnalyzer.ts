/**
 * Severity Analyzer - Analyze disaster severity based on confidence and image features
 */

export interface SeverityResult {
  severity: string;
  severityLabel: string;
  severityScore: number;
  riskRadiusM: number;
  emergencyLevel: number;
  description: string;
  factors: SeverityFactor[];
  emergencyLevelLabel?: string;
  riskScore?: number;
  manualReviewRequired?: boolean;
}

export interface SeverityFactor {
  name: string;
  impact: number;
  description: string;
}

/**
 * Analyze severity based on disaster type and confidence
 */
export function analyzeSeverity(
  disasterType: string,
  confidence: number,
  imageFeatures?: ImageFeatures,
): SeverityResult {
  const severityConfig = getSeverityConfig(disasterType);
  const normalizedType = disasterType.toLowerCase();
  const baseConfidence = Math.max(0, Math.min(100, confidence));
  const visualBoost = calculateVisualBoost(normalizedType, imageFeatures);
  const severityScore = Math.max(
    0,
    Math.min(100, Math.round(baseConfidence * 0.78 + visualBoost * 22)),
  );

  let severity: string;
  if (baseConfidence < severityConfig.reviewThreshold) {
    severity = "low";
  } else if (severityScore >= severityConfig.thresholds.critical) {
    severity = "critical";
  } else if (severityScore >= severityConfig.thresholds.high) {
    severity = "high";
  } else if (severityScore >= severityConfig.thresholds.medium) {
    severity = "medium";
  } else {
    severity = "low";
  }

  const severityLabel =
    baseConfidence < severityConfig.reviewThreshold
      ? "Low Confidence - Manual Review"
      : severityConfig.labels[severity] || "Unknown";
  const riskRadiusM = calculateRiskRadius(normalizedType, severityScore);
  const emergencyMeta = getEmergencyLevelMeta(severityScore);
  const description =
    baseConfidence < severityConfig.reviewThreshold
      ? "AI confidence is too low for a trusted severity estimate. Manual verification is recommended."
      : generateSeverityDescription(normalizedType, severity);
  const factors = generateSeverityFactors(normalizedType, confidence, imageFeatures);

  return {
    severity,
    severityLabel,
    severityScore,
    riskRadiusM,
    emergencyLevel: emergencyMeta.level,
    emergencyLevelLabel: emergencyMeta.label,
    riskScore: Math.round((severityScore / 10) * 10) / 10,
    manualReviewRequired: baseConfidence < severityConfig.reviewThreshold,
    description,
    factors,
  };
}

export interface ImageFeatures {
  darkness?: number; // 0-1
  smokePresent?: boolean;
  waterLevel?: number; // 0-100
  fireIntensity?: number; // 0-100
  structuralDamage?: number; // 0-100
  debrisPresent?: boolean;
}

/**
 * Get severity configuration for each disaster type
 */
function getSeverityConfig(disasterType: string): {
  labels: Record<string, string>;
  baseRadius: number;
  reviewThreshold: number;
  thresholds: {
    medium: number;
    high: number;
    critical: number;
  };
} {
  const configs: Record<
    string,
    {
      labels: Record<string, string>;
      baseRadius: number;
      reviewThreshold: number;
      thresholds: { medium: number; high: number; critical: number };
    }
  > = {
    flood: {
      labels: {
        low: "Minor Flooding",
        medium: "Moderate Flood",
        high: "Severe Flood",
        critical: "Catastrophic Flood",
      },
      baseRadius: 500,
      reviewThreshold: 38,
      thresholds: { medium: 40, high: 70, critical: 90 },
    },
    fire: {
      labels: {
        low: "Minor Fire",
        medium: "Active Fire",
        high: "Major Fire",
        critical: "Structure Fire - Life Threatening",
      },
      baseRadius: 300,
      reviewThreshold: 35,
      thresholds: { medium: 35, high: 60, critical: 82 },
    },
    wildfire: {
      labels: {
        low: "Small Fire",
        medium: "Active Wildfire",
        high: "Large Wildfire",
        critical: "Uncontrolled Wildfire",
      },
      baseRadius: 2000,
      reviewThreshold: 36,
      thresholds: { medium: 38, high: 62, critical: 84 },
    },
    earthquake: {
      labels: {
        low: "Minor Tremor",
        medium: "Moderate Quake",
        high: "Strong Earthquake",
        critical: "Major Earthquake",
      },
      baseRadius: 1000,
      reviewThreshold: 34,
      thresholds: { medium: 32, high: 58, critical: 78 },
    },
    landslide: {
      labels: {
        low: "Small Landslide",
        medium: "Active Landslide",
        high: "Major Landslide",
        critical: "Catastrophic Landslide",
      },
      baseRadius: 1200,
      reviewThreshold: 34,
      thresholds: { medium: 30, high: 55, critical: 80 },
    },
    cyclone: {
      labels: {
        low: "Tropical Depression",
        medium: "Tropical Storm",
        high: "Severe Storm",
        critical: "Super Cyclone",
      },
      baseRadius: 5000,
      reviewThreshold: 34,
      thresholds: { medium: 34, high: 58, critical: 82 },
    },
    tsunami: {
      labels: {
        low: "Minor Wave",
        medium: "Tsunami Warning",
        high: "Dangerous Wave",
        critical: "Major Tsunami",
      },
      baseRadius: 2000,
      reviewThreshold: 36,
      thresholds: { medium: 36, high: 64, critical: 88 },
    },
  };

  return (
    configs[disasterType.toLowerCase()] || {
      labels: {
        low: "Low",
        medium: "Medium",
        high: "High",
        critical: "Critical",
      },
      baseRadius: 500,
      reviewThreshold: 35,
      thresholds: { medium: 38, high: 63, critical: 85 },
    }
  );
}

function calculateVisualBoost(
  disasterType: string,
  imageFeatures?: ImageFeatures,
): number {
  if (!imageFeatures) return 0;

  const darkness = imageFeatures.darkness ?? 0;
  const smoke = imageFeatures.smokePresent ? 1 : 0;
  const water = (imageFeatures.waterLevel ?? 0) / 100;
  const fire = (imageFeatures.fireIntensity ?? 0) / 100;
  const damage = (imageFeatures.structuralDamage ?? 0) / 100;
  const debris = imageFeatures.debrisPresent ? 1 : 0;

  switch (disasterType) {
    case "fire":
    case "wildfire":
      return fire * 0.55 + smoke * 0.25 + darkness * 0.2;
    case "flood":
    case "tsunami":
      return water * 0.65 + darkness * 0.1 + debris * 0.25;
    case "earthquake":
    case "landslide":
      return damage * 0.55 + debris * 0.25 + darkness * 0.2;
    default:
      return Math.max(water, fire, damage) * 0.7 + darkness * 0.3;
  }
}

function getEmergencyLevelMeta(severityScore: number): {
  level: number;
  label: string;
} {
  if (severityScore >= 90) return { level: 4, label: "RED" };
  if (severityScore >= 72) return { level: 3, label: "ORANGE" };
  if (severityScore >= 48) return { level: 2, label: "YELLOW" };
  return { level: 1, label: "GREEN" };
}

/**
 * Calculate risk radius based on disaster type and severity
 */
function calculateRiskRadius(
  disasterType: string,
  severityScore: number,
): number {
  const config = getSeverityConfig(disasterType);
  const multiplier = severityScore / 100;
  return Math.round(config.baseRadius * multiplier);
}

/**
 * Generate severity description
 */
function generateSeverityDescription(
  disasterType: string,
  severity: string,
): string {
  const descriptions: Record<string, Record<string, string>> = {
    flood: {
      low: "Minor water accumulation detected. Low risk to property and life.",
      medium: "Moderate flooding observed. Some areas may be affected.",
      high: "Significant flooding detected. Evacuation may be required.",
      critical: "Severe flooding emergency. Immediate evacuation recommended.",
    },
    fire: {
      low: "Small fire detected. Containment likely with basic response.",
      medium: "Active fire requiring fire department response.",
      high: "Major fire with potential for spread. Multiple units needed.",
      critical:
        "Life-threatening fire emergency. Immediate evacuation required.",
    },
    wildfire: {
      low: "Small wildfire spot. Controllable with initial response.",
      medium: "Active wildfire spreading. Additional resources needed.",
      high: "Large wildfire threatening multiple areas. Mass evacuation may be needed.",
      critical: "Uncontrolled wildfire. Multiple agency response required.",
    },
    earthquake: {
      low: "Minor earthquake detected. Minimal damage expected.",
      medium: "Moderate earthquake. Some structural damage possible.",
      high: "Strong earthquake. Significant damage and injuries expected.",
      critical: "Major earthquake emergency. Full disaster response activated.",
    },
    cyclone: {
      low: "Tropical depression. Monitor conditions.",
      medium: "Tropical storm. Prepare for potential escalation.",
      high: "Severe storm approaching. Evacuation recommended in vulnerable areas.",
      critical:
        "Super cyclone landfall. Mass evacuation and emergency response.",
    },
    landslide: {
      low: "Minor slope movement detected. Stay alert.",
      medium: "Active landslide conditions. Avoid unstable slopes.",
      high: "Major landslide activity. Evacuate affected areas immediately.",
      critical: "Catastrophic landslide. Full search and rescue mobilization.",
    },
  };

  return (
    descriptions[disasterType.toLowerCase()]?.[severity] ||
    `${severity.charAt(0).toUpperCase() + severity.slice(1)} severity detected for ${disasterType}.`
  );
}

/**
 * Generate severity factors
 */
function generateSeverityFactors(
  disasterType: string,
  confidence: number,
  imageFeatures?: ImageFeatures,
): SeverityFactor[] {
  const factors: SeverityFactor[] = [
    {
      name: "AI Confidence",
      impact: confidence / 100,
      description: `Model confidence: ${confidence.toFixed(1)}%`,
    },
  ];

  if (imageFeatures) {
    if (imageFeatures.darkness !== undefined) {
      factors.push({
        name: "Image Conditions",
        impact: imageFeatures.darkness,
        description:
          imageFeatures.darkness > 0.5
            ? "Low visibility conditions"
            : "Clear visibility",
      });
    }
    if (imageFeatures.smokePresent) {
      factors.push({
        name: "Smoke Presence",
        impact: 0.8,
        description: "Smoke detected in image - indicates active fire",
      });
    }
    if (imageFeatures.waterLevel) {
      factors.push({
        name: "Water Level",
        impact: imageFeatures.waterLevel / 100,
        description: `Estimated water coverage: ${imageFeatures.waterLevel}%`,
      });
    }
    if (imageFeatures.fireIntensity) {
      factors.push({
        name: "Fire Intensity",
        impact: imageFeatures.fireIntensity / 100,
        description: `Estimated fire spread: ${imageFeatures.fireIntensity}%`,
      });
    }
    if (imageFeatures.structuralDamage) {
      factors.push({
        name: "Structural Damage",
        impact: imageFeatures.structuralDamage / 100,
        description: `Estimated damage: ${imageFeatures.structuralDamage}%`,
      });
    }
  }

  return factors;
}

/**
 * Get severity color for UI
 */
export function getSeverityColor(severity: string): string {
  const colors: Record<string, string> = {
    low: "#22c55e", // green
    medium: "#f59e0b", // amber
    high: "#f97316", // orange
    critical: "#ef4444", // red
  };
  return colors[severity] || "#6b7280";
}

/**
 * Get severity badge class for UI
 */
export function getSeverityBadgeClass(severity: string): string {
  const classes: Record<string, string> = {
    low: "bg-green-500/20 text-green-400 border-green-500/30",
    medium: "bg-amber-500/20 text-amber-400 border-amber-500/30",
    high: "bg-orange-500/20 text-orange-400 border-orange-500/30",
    critical: "bg-red-500/20 text-red-400 border-red-500/30",
  };
  return classes[severity] || "bg-gray-500/20 text-gray-400 border-gray-500/30";
}
