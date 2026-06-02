function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}

function scoreToSeverity(score, thresholds) {
  if (score >= thresholds.critical) return "critical";
  if (score >= thresholds.high) return "high";
  if (score >= thresholds.medium) return "medium";
  return "low";
}

function toEmergencyLevel(score) {
  if (score >= 90) return { level: 4, label: "RED" };
  if (score >= 72) return { level: 3, label: "ORANGE" };
  if (score >= 48) return { level: 2, label: "YELLOW" };
  return { level: 1, label: "GREEN" };
}

function pickLabels(disasterType) {
  const labels = {
    flood: {
      low: "Localized Water Accumulation",
      medium: "Flood Advisory",
      high: "Severe Flooding",
      critical: "Catastrophic Flood Emergency",
    },
    fire: {
      low: "Contained Heat Source",
      medium: "Active Fire",
      high: "Escalating Fire Event",
      critical: "Extreme Fire Emergency",
    },
    wildfire: {
      low: "Small Wildfire",
      medium: "Advancing Wildfire",
      high: "Major Wildfire Front",
      critical: "Uncontrolled Wildfire Emergency",
    },
    earthquake: {
      low: "Limited Structural Disturbance",
      medium: "Moderate Damage Pattern",
      high: "Severe Structural Damage",
      critical: "Major Collapse Risk",
    },
    landslide: {
      low: "Slope Instability",
      medium: "Active Landslide Zone",
      high: "Major Landslide Movement",
      critical: "Catastrophic Landslide Event",
    },
  };

  return (
    labels[disasterType] || {
      low: "Low",
      medium: "Medium",
      high: "High",
      critical: "Critical",
    }
  );
}

function summarizeVisualSignals(disasterType, visual) {
  if (!visual) return "Visual evidence unavailable.";

  switch (disasterType) {
    case "fire":
    case "wildfire":
      return `Fire coverage ${Math.round(visual.fireCoverage * 100)}%, smoke signature ${Math.round(
        visual.smokeCoverage * 100,
      )}%, red-channel dominance ${Math.round(visual.redDominance * 100)}%.`;
    case "flood":
      return `Water coverage ${Math.round(visual.waterCoverage * 100)}%, blue-channel dominance ${Math.round(
        visual.blueDominance * 100,
      )}%, reflective highlight coverage ${Math.round(visual.highlightCoverage * 100)}%.`;
    case "earthquake":
    case "landslide":
      return `Debris score ${Math.round(visual.debrisScore * 100)}%, texture disruption ${Math.round(
        visual.texture * 100,
      )}%, low-saturation damage pattern ${Math.round(visual.grayness * 100)}%.`;
    default:
      return `Brightness ${Math.round(visual.brightness * 100)}%, contrast ${Math.round(
        visual.contrast * 100,
      )}%, texture ${Math.round(visual.texture * 100)}%.`;
  }
}

function intensityForDisaster(disasterType, visual) {
  if (!visual) return { intensity: 0.2, spread: 0.15 };

  switch (disasterType) {
    case "fire":
    case "wildfire":
      return {
        intensity: clamp01(
          visual.fireCoverage * 0.42 +
            visual.smokeCoverage * 0.22 +
            visual.redDominance * 0.18 +
            visual.contrast * 0.1 +
            visual.darkness * 0.08,
        ),
        spread: clamp01(visual.fireCoverage * 0.65 + visual.smokeCoverage * 0.35),
      };
    case "flood":
      return {
        intensity: clamp01(
          visual.waterCoverage * 0.48 +
            visual.blueDominance * 0.18 +
            visual.highlightCoverage * 0.15 +
            visual.contrast * 0.09 +
            visual.smokeCoverage * 0.1,
        ),
        spread: clamp01(visual.waterCoverage * 0.75 + visual.highlightCoverage * 0.25),
      };
    case "earthquake":
      return {
        intensity: clamp01(
          visual.debrisScore * 0.38 +
            visual.texture * 0.22 +
            visual.grayness * 0.16 +
            visual.contrast * 0.12 +
            visual.darkness * 0.12,
        ),
        spread: clamp01(visual.debrisScore * 0.6 + visual.texture * 0.4),
      };
    case "landslide":
      return {
        intensity: clamp01(
          visual.debrisScore * 0.34 +
            visual.texture * 0.26 +
            visual.grayness * 0.18 +
            visual.darkness * 0.12 +
            visual.contrast * 0.1,
        ),
        spread: clamp01(
          visual.debrisScore * 0.55 + visual.texture * 0.25 + visual.grayness * 0.2,
        ),
      };
    default:
      return {
        intensity: clamp01(
          visual.texture * 0.3 +
            visual.contrast * 0.25 +
            visual.darkness * 0.15 +
            visual.fireCoverage * 0.15 +
            visual.waterCoverage * 0.15,
        ),
        spread: clamp01(visual.texture * 0.5 + visual.contrast * 0.5),
      };
  }
}

function configForDisaster(disasterType) {
  const common = {
    unknownThreshold: 0.42,
    marginThreshold: 0.1,
  };

  const configs = {
    flood: {
      thresholds: { medium: 40, high: 70, critical: 90 },
      weights: { confidence: 0.42, intensity: 0.4, spread: 0.1, margin: 0.08 },
      baseRadius: { low: 300, medium: 900, high: 1800, critical: 3200 },
      ...common,
    },
    fire: {
      thresholds: { medium: 35, high: 60, critical: 82 },
      weights: { confidence: 0.38, intensity: 0.43, spread: 0.12, margin: 0.07 },
      baseRadius: { low: 180, medium: 500, high: 900, critical: 1500 },
      ...common,
    },
    wildfire: {
      thresholds: { medium: 38, high: 62, critical: 84 },
      weights: { confidence: 0.35, intensity: 0.42, spread: 0.16, margin: 0.07 },
      baseRadius: { low: 400, medium: 1200, high: 2500, critical: 5000 },
      ...common,
    },
    earthquake: {
      thresholds: { medium: 32, high: 58, critical: 78 },
      weights: { confidence: 0.46, intensity: 0.34, spread: 0.1, margin: 0.1 },
      baseRadius: { low: 250, medium: 800, high: 1600, critical: 2600 },
      ...common,
    },
    landslide: {
      thresholds: { medium: 30, high: 55, critical: 80 },
      weights: { confidence: 0.43, intensity: 0.37, spread: 0.11, margin: 0.09 },
      baseRadius: { low: 250, medium: 700, high: 1500, critical: 2400 },
      ...common,
    },
  };

  return (
    configs[disasterType] || {
      thresholds: { medium: 38, high: 63, critical: 85 },
      weights: { confidence: 0.45, intensity: 0.3, spread: 0.1, margin: 0.15 },
      baseRadius: { low: 200, medium: 500, high: 1000, critical: 1800 },
      ...common,
    }
  );
}

function computeRiskRadius(baseRadius, severity, spread) {
  const base = baseRadius[severity] || baseRadius.medium || 500;
  const multiplier =
    severity === "critical" ? 1.2 : severity === "high" ? 1.05 : severity === "low" ? 0.85 : 1;
  return Math.round(base * multiplier * (0.85 + spread * 0.55));
}

/**
 * Dynamic severity analysis driven by model confidence and extracted visual features.
 *
 * @param {string} disasterType
 * @param {number} disasterConfidence
 * @param {import("./types.js").ModelContext & {visualFeatures?: any, disasterMargin?: number, disasterReviewRequired?: boolean}} ctx
 */
export function analyzeDisasterSeverity(disasterType, disasterConfidence, ctx) {
  const type = String(disasterType || "unknown").toLowerCase();
  const confidence01 = clamp01(Number(disasterConfidence) || 0);
  const margin01 = clamp01(Number(ctx?.disasterMargin) || 0);
  const config = configForDisaster(type);
  const visual = ctx?.visualFeatures || null;

  if (
    type === "unknown" ||
    ctx?.disasterReviewRequired ||
    confidence01 < config.unknownThreshold ||
    margin01 < config.marginThreshold
  ) {
    return {
      severity: "low",
      severityLabel: "Low Confidence - Manual Review",
      confidence: Math.min(0.49, Math.max(0.18, confidence01 * 0.9)),
      severityScore: Math.round(confidence01 * 25),
      riskRadiusM: 150,
      emergencyLevel: 1,
      emergencyLevelLabel: "YELLOW",
      riskScore: Math.round((1.5 + confidence01 * 2.5) * 10) / 10,
      manualReviewRequired: true,
      summary:
        "AI confidence is too low for a trusted disaster severity estimate. Manual verification is recommended.",
      visualSummary: summarizeVisualSignals(type, visual),
      factors: {
        confidence: Math.round(confidence01 * 1000) / 1000,
        margin: Math.round(margin01 * 1000) / 1000,
      },
      visualSignals: visual,
    };
  }

  const { intensity, spread } = intensityForDisaster(type, visual);
  const weightedScore =
    confidence01 * config.weights.confidence +
    intensity * config.weights.intensity +
    spread * config.weights.spread +
    margin01 * config.weights.margin;
  const severityScore = Math.round(clamp01(weightedScore) * 100);
  const severity = scoreToSeverity(severityScore, config.thresholds);
  const severityLabel = pickLabels(type)[severity];
  const emergency = toEmergencyLevel(severityScore);
  const riskRadiusM = computeRiskRadius(config.baseRadius, severity, spread);
  const riskScore = Math.round((severityScore / 10) * 10) / 10;
  const severityConfidence = Math.round(
    clamp01(confidence01 * 0.65 + intensity * 0.2 + margin01 * 0.15) * 100,
  ) / 100;

  return {
    severity,
    severityLabel,
    confidence: severityConfidence,
    severityScore,
    riskRadiusM,
    emergencyLevel: emergency.level,
    emergencyLevelLabel: emergency.label,
    riskScore,
    manualReviewRequired: false,
    summary: summarizeVisualSignals(type, visual),
    visualSummary: summarizeVisualSignals(type, visual),
    factors: {
      confidence: Math.round(confidence01 * 1000) / 1000,
      margin: Math.round(margin01 * 1000) / 1000,
      intensity: Math.round(intensity * 1000) / 1000,
      spread: Math.round(spread * 1000) / 1000,
    },
    visualSignals: visual,
  };
}
