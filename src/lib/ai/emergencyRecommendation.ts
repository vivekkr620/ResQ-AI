/**
 * Emergency Recommendation Engine - Generate AI rescue recommendations
 */

export interface EmergencyRecommendation {
  summary: string;
  requiredUnits: string[];
  rescueVehicles: string[];
  medicalUrgency: string;
  evacuationPriority: string;
  responseStrategy: string;
  immediateActions: Action[];
  resourceRequirements: ResourceRequirement[];
  timeline: TimelineEvent[];
}

export interface Action {
  priority: number;
  type: string;
  description: string;
  urgency: "critical" | "high" | "medium" | "low";
}

export interface ResourceRequirement {
  resource: string;
  quantity: number;
  priority: "critical" | "high" | "medium";
  notes?: string;
}

export interface TimelineEvent {
  time: string;
  event: string;
  responsible: string;
}

/**
 * Generate emergency recommendations based on disaster type and severity
 */
export function generateRecommendations(
  disasterType: string,
  severity: string,
  confidence: number,
  location?: LocationInfo,
): EmergencyRecommendation {
  const config = getRecommendationConfig(disasterType, severity);

  const summary = generateSummary(disasterType, severity, confidence);
  const requiredUnits = config.units;
  const rescueVehicles = config.vehicles;
  const medicalUrgency = config.medical;
  const evacuationPriority = config.evacuation;
  const responseStrategy = config.strategy;

  const immediateActions = generateImmediateActions(disasterType, severity);
  const resourceRequirements = generateResourceRequirements(
    disasterType,
    severity,
    confidence,
  );
  const timeline = generateTimeline(disasterType, severity);

  return {
    summary,
    requiredUnits,
    rescueVehicles,
    medicalUrgency,
    evacuationPriority,
    responseStrategy,
    immediateActions,
    resourceRequirements,
    timeline,
  };
}

export interface LocationInfo {
  latitude: number;
  longitude: number;
  address?: string;
  accuracy?: number;
}

/**
 * Get recommendation configuration for disaster type and severity
 */
function getRecommendationConfig(
  disasterType: string,
  severity: string,
): {
  units: string[];
  vehicles: string[];
  medical: string;
  evacuation: string;
  strategy: string;
} {
  const configs: Record<string, Record<string, any>> = {
    flood: {
      critical: {
        units: [
          "Rescue Teams",
          "Fire Department",
          "Medical Teams",
          "Coast Guard",
          "Military",
        ],
        vehicles: [
          "Rescue Boats",
          "Helicopters",
          "Ambulances",
          "Emergency Buses",
          "Heavy Trucks",
        ],
        medical: "Immediate - Mass casualty potential",
        evacuation: "Mandatory - All low-lying areas",
        strategy: "Multi-agency water rescue operation with mass evacuation",
      },
      high: {
        units: [
          "Rescue Teams",
          "Fire Department",
          "Medical Teams",
          "Civil Defense",
        ],
        vehicles: ["Rescue Boats", "Ambulances", "Emergency Buses"],
        medical: "High - Multiple injuries expected",
        evacuation: "Mandatory - Affected areas",
        strategy: "Coordinated water rescue and evacuation",
      },
      medium: {
        units: ["Rescue Teams", "Fire Department", "Medical Teams"],
        vehicles: ["Rescue Boats", "Ambulances"],
        medical: "Medium - Some injuries possible",
        evacuation: "Advisory - Flood-prone areas",
        strategy: "Targeted rescue and evacuation",
      },
      low: {
        units: ["Local Rescue", "Civil Defense"],
        vehicles: ["Patrol Vehicles"],
        medical: "Low - Isolated injuries",
        evacuation: "Watch - Monitor conditions",
        strategy: "Monitor and assist vulnerable residents",
      },
    },
    fire: {
      critical: {
        units: ["Fire Brigade", "Medical Teams", "Police", "Search & Rescue"],
        vehicles: [
          "Fire Trucks",
          "Fire Engine",
          "Ambulances",
          "Rescue Vehicles",
        ],
        medical: "Immediate - Multiple casualties",
        evacuation: "Mandatory - 500m radius",
        strategy: "Full fire suppression with evacuation",
      },
      high: {
        units: ["Fire Brigade", "Medical Teams", "Police"],
        vehicles: ["Fire Trucks", "Ambulances"],
        medical: "High - Several injuries possible",
        evacuation: "Advisory - Immediate area",
        strategy: "Active firefighting with area封锁",
      },
      medium: {
        units: ["Fire Brigade", "Medical Teams"],
        vehicles: ["Fire Trucks"],
        medical: "Medium - Minor injuries",
        evacuation: "Precautionary",
        strategy: "Fire suppression and investigation",
      },
      low: {
        units: ["Fire Brigade"],
        vehicles: ["Fire Truck"],
        medical: "Low - No injuries",
        evacuation: "None required",
        strategy: "Fire containment and monitoring",
      },
    },
    wildfire: {
      critical: {
        units: [
          "Wildfire Brigade",
          "Air Support",
          "Medical Teams",
          "Police",
          "Military",
        ],
        vehicles: [
          "Fire Engines",
          "Water Tenders",
          "Bulldozers",
          "Helicopters",
        ],
        medical: "Immediate - Multiple injuries",
        evacuation: "Mandatory - 5km radius",
        strategy: "Aerial and ground fire suppression with mass evacuation",
      },
      high: {
        units: [
          "Wildfire Brigade",
          "Air Support",
          "Medical Teams",
          "Civil Defense",
        ],
        vehicles: ["Fire Engines", "Water Tenders", "Helicopters"],
        medical: "High - Several injuries possible",
        evacuation: "Mandatory - 2km radius",
        strategy: "Aerial fire suppression with controlled evacuation",
      },
      medium: {
        units: ["Wildfire Brigade", "Ground Teams"],
        vehicles: ["Fire Engines", "Water Tenders"],
        medical: "Medium - Some smoke inhalation",
        evacuation: "Advisory - Near the fire",
        strategy: "Ground fire suppression",
      },
      low: {
        units: ["Wildfire Brigade"],
        vehicles: ["Fire Engine"],
        medical: "Low - Monitor for smoke",
        evacuation: "Watch",
        strategy: "Monitor and contain",
      },
    },
    earthquake: {
      critical: {
        units: [
          "Search & Rescue",
          "Medical Teams",
          "Fire Department",
          "Military",
          "Police",
        ],
        vehicles: [
          "Rescue Vehicles",
          "Ambulances",
          "Heavy Equipment",
          "Helicopters",
        ],
        medical: "Immediate - Mass casualties",
        evacuation: "Mandatory - Unsafe buildings",
        strategy: "Full disaster response with search and rescue",
      },
      high: {
        units: ["Search & Rescue", "Medical Teams", "Fire Department"],
        vehicles: ["Rescue Vehicles", "Ambulances", "Heavy Equipment"],
        medical: "High - Multiple injuries",
        evacuation: "Advisory - Damaged structures",
        strategy: "Search and rescue with medical response",
      },
      medium: {
        units: ["Search & Rescue", "Medical Teams"],
        vehicles: ["Rescue Vehicles", "Ambulances"],
        medical: "Medium - Some injuries",
        evacuation: "Check - Buildings",
        strategy: "Damage assessment and rescue",
      },
      low: {
        units: ["Civil Defense", "Medical Teams"],
        vehicles: ["Patrol Vehicles"],
        medical: "Low - Minor injuries",
        evacuation: "None",
        strategy: "Monitor and assess",
      },
    },
    cyclone: {
      critical: {
        units: [
          "Military",
          "Rescue Teams",
          "Medical Teams",
          "Fire Department",
          "Police",
        ],
        vehicles: [
          "Military Vehicles",
          "Rescue Boats",
          "Helicopters",
          "Ambulances",
        ],
        medical: "Immediate - Mass casualties",
        evacuation: "Mandatory - All coastal/low areas",
        strategy: "Full military disaster response",
      },
      high: {
        units: ["Military", "Rescue Teams", "Medical Teams", "Civil Defense"],
        vehicles: ["Rescue Vehicles", "Helicopters", "Ambulances", "Buses"],
        medical: "High - Many injuries expected",
        evacuation: "Mandatory - Evacuation zones",
        strategy: "Mass evacuation and emergency response",
      },
      medium: {
        units: ["Rescue Teams", "Medical Teams", "Civil Defense"],
        vehicles: ["Rescue Vehicles", "Ambulances"],
        medical: "Medium - Some injuries",
        evacuation: "Advisory - Vulnerable areas",
        strategy: "Precautionary evacuation and response",
      },
      low: {
        units: ["Civil Defense", "Medical Teams"],
        vehicles: ["Patrol Vehicles"],
        medical: "Low - Minor injuries",
        evacuation: "Watch",
        strategy: "Monitor and prepare",
      },
    },
    tsunami: {
      critical: {
        units: [
          "Coast Guard",
          "Rescue Teams",
          "Medical Teams",
          "Military",
          "Police",
        ],
        vehicles: [
          "Rescue Boats",
          "Helicopters",
          "Ambulances",
          "Heavy Equipment",
        ],
        medical: "Immediate - Mass casualties",
        evacuation: "Mandatory - All coastal areas",
        strategy: "Mass evacuation and search and rescue",
      },
      high: {
        units: [
          "Coast Guard",
          "Rescue Teams",
          "Medical Teams",
          "Civil Defense",
        ],
        vehicles: ["Rescue Boats", "Helicopters", "Ambulances"],
        medical: "High - Many injuries expected",
        evacuation: "Mandatory - Coastal zones",
        strategy: "Coastal evacuation and rescue",
      },
      medium: {
        units: ["Coast Guard", "Rescue Teams", "Medical Teams"],
        vehicles: ["Rescue Boats", "Ambulances"],
        medical: "Medium - Some injuries",
        evacuation: "Advisory - Beach areas",
        strategy: "Warning and controlled evacuation",
      },
      low: {
        units: ["Coast Guard", "Civil Defense"],
        vehicles: ["Patrol Boats"],
        medical: "Low - Minor injuries",
        evacuation: "Caution - Beach areas",
        strategy: "Monitor and warn",
      },
    },
  };

  const disasterConfig = configs[disasterType.toLowerCase()] || {};
  return (
    disasterConfig[severity] ||
    disasterConfig.low || {
      units: ["Emergency Response"],
      vehicles: ["Emergency Vehicles"],
      medical: "Assess and respond",
      evacuation: "Monitor",
      strategy: "Standard emergency response",
    }
  );
}

/**
 * Generate summary text
 */
function generateSummary(
  disasterType: string,
  severity: string,
  confidence: number,
): string {
  const severityText = severity.charAt(0).toUpperCase() + severity.slice(1);
  const disasterName =
    disasterType.charAt(0).toUpperCase() + disasterType.slice(1);

  return (
    `${severityText} ${disasterName} detected with ${confidence.toFixed(1)}% confidence. ` +
    `Immediate ${severityText.toLowerCase()} emergency response required. ` +
    `AI recommends dispatching emergency units and initiating evacuation protocols.`
  );
}

/**
 * Generate immediate actions
 */
function generateImmediateActions(
  disasterType: string,
  severity: string,
): Action[] {
  const actions: Action[] = [];

  // Common critical actions
  if (severity === "critical") {
    actions.push(
      {
        priority: 1,
        type: "ALERT",
        description: "Activate emergency alert system",
        urgency: "critical",
      },
      {
        priority: 2,
        type: "DISPATCH",
        description: "Dispatch all emergency units",
        urgency: "critical",
      },
      {
        priority: 3,
        type: "EVACUATE",
        description: "Initiate mass evacuation",
        urgency: "critical",
      },
    );
  } else if (severity === "high") {
    actions.push(
      {
        priority: 1,
        type: "ALERT",
        description: "Issue emergency alert",
        urgency: "high",
      },
      {
        priority: 2,
        type: "DISPATCH",
        description: "Dispatch emergency response teams",
        urgency: "high",
      },
      {
        priority: 3,
        type: "EVACUATE",
        description: "Prepare evacuation routes",
        urgency: "high",
      },
    );
  } else {
    actions.push(
      {
        priority: 1,
        type: "ALERT",
        description: "Monitor situation",
        urgency: "medium",
      },
      {
        priority: 2,
        type: "DISPATCH",
        description: "Standby emergency teams",
        urgency: "medium",
      },
    );
  }

  // Disaster-specific actions
  switch (disasterType.toLowerCase()) {
    case "flood":
      actions.push({
        priority: 4,
        type: "RESCUE",
        description: "Deploy water rescue teams",
        urgency: severity === "critical" ? "critical" : "high",
      });
      break;
    case "fire":
    case "wildfire":
      actions.push({
        priority: 4,
        type: "SUPPRESS",
        description: "Initiate fire suppression",
        urgency: severity === "critical" ? "critical" : "high",
      });
      break;
    case "earthquake":
      actions.push({
        priority: 4,
        type: "SEARCH",
        description: "Deploy search and rescue",
        urgency: severity === "critical" ? "critical" : "high",
      });
      break;
    case "cyclone":
    case "tsunami":
      actions.push({
        priority: 4,
        type: "EVACUATE",
        description: "Evacuate coastal areas",
        urgency: severity === "critical" ? "critical" : "high",
      });
      break;
  }

  return actions.sort((a, b) => a.priority - b.priority);
}

/**
 * Generate resource requirements
 */
function generateResourceRequirements(
  disasterType: string,
  severity: string,
  confidence: number,
): ResourceRequirement[] {
  const requirements: ResourceRequirement[] = [];

  const baseQuantity =
    severity === "critical"
      ? 10
      : severity === "high"
        ? 5
        : severity === "medium"
          ? 3
          : 1;
  const priority: "critical" | "high" | "medium" =
    severity === "critical"
      ? "critical"
      : severity === "high"
        ? "high"
        : "medium";

  // Common resources
  requirements.push({
    resource: "Emergency Response Team",
    quantity: baseQuantity,
    priority,
  });
  requirements.push({
    resource: "Ambulance",
    quantity: Math.max(1, Math.floor(baseQuantity / 2)),
    priority: priority === "critical" ? "critical" : "high",
  });

  // Disaster-specific resources
  switch (disasterType.toLowerCase()) {
    case "flood":
      requirements.push({
        resource: "Rescue Boat",
        quantity: Math.max(2, baseQuantity),
        priority: "critical",
      });
      requirements.push({
        resource: "Helicopter",
        quantity: Math.max(1, Math.floor(baseQuantity / 3)),
        priority: "critical",
      });
      break;
    case "fire":
    case "wildfire":
      requirements.push({
        resource: "Fire Truck",
        quantity: Math.max(3, baseQuantity * 2),
        priority: "critical",
      });
      requirements.push({
        resource: "Firefighter",
        quantity: baseQuantity * 5,
        priority: "critical",
      });
      if (severity === "critical") {
        requirements.push({
          resource: "Helicopter",
          quantity: 2,
          priority: "critical",
        });
      }
      break;
    case "earthquake":
      requirements.push({
        resource: "Search & Rescue Team",
        quantity: baseQuantity * 2,
        priority: "critical",
      });
      requirements.push({
        resource: "Heavy Equipment",
        quantity: Math.max(2, baseQuantity),
        priority: "high",
      });
      break;
    case "cyclone":
    case "tsunami":
      requirements.push({
        resource: "Rescue Boat",
        quantity: baseQuantity * 2,
        priority: "critical",
      });
      requirements.push({
        resource: "Military Vehicle",
        quantity: baseQuantity,
        priority: "critical",
      });
      requirements.push({
        resource: "Helicopter",
        quantity: Math.max(2, baseQuantity),
        priority: "critical",
      });
      break;
  }

  return requirements;
}

/**
 * Generate timeline events
 */
function generateTimeline(
  disasterType: string,
  severity: string,
): TimelineEvent[] {
  const timeline: TimelineEvent[] = [];

  if (severity === "critical") {
    timeline.push(
      {
        time: "0-15 min",
        event: "Initial alert and dispatch",
        responsible: "Emergency Dispatch",
      },
      {
        time: "15-30 min",
        event: "First responders on scene",
        responsible: "Response Teams",
      },
      {
        time: "30-60 min",
        event: "Evacuation and rescue operations",
        responsible: "Rescue Teams",
      },
      {
        time: "1-2 hours",
        event: "Medical triage and treatment",
        responsible: "Medical Teams",
      },
      {
        time: "2-4 hours",
        event: "Search and rescue continuation",
        responsible: "Search Teams",
      },
      {
        time: "4+ hours",
        event: "Recovery and assessment",
        responsible: "All Agencies",
      },
    );
  } else if (severity === "high") {
    timeline.push(
      {
        time: "0-30 min",
        event: "Alert and dispatch",
        responsible: "Emergency Dispatch",
      },
      {
        time: "30-60 min",
        event: "Response teams en route",
        responsible: "Response Teams",
      },
      {
        time: "1-2 hours",
        event: "Assessment and response",
        responsible: "Response Teams",
      },
      {
        time: "2+ hours",
        event: "Continued operations",
        responsible: "All Agencies",
      },
    );
  } else {
    timeline.push(
      {
        time: "0-1 hour",
        event: "Monitor and assess",
        responsible: "Emergency Dispatch",
      },
      {
        time: "1+ hours",
        event: "Response as needed",
        responsible: "Response Teams",
      },
    );
  }

  return timeline;
}

/**
 * Get icon for disaster type
 */
export function getDisasterIcon(disasterType: string): string {
  const icons: Record<string, string> = {
    flood: "🌊",
    fire: "🔥",
    wildfire: "🌲🔥",
    earthquake: "🌍",
    cyclone: "🌀",
    tsunami: "🌊",
  };
  return icons[disasterType.toLowerCase()] || "⚠️";
}

/**
 * Get color for disaster type
 */
export function getDisasterColor(disasterType: string): string {
  const colors: Record<string, string> = {
    flood: "#3b82f6",
    fire: "#ef4444",
    wildfire: "#f97316",
    earthquake: "#a855f7",
    cyclone: "#06b6d4",
    tsunami: "#0ea5e9",
  };
  return colors[disasterType.toLowerCase()] || "#6b7280";
}
