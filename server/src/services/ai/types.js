/** Primary Teachable Machine disaster classes (public/models/{id}). */
export const DISASTER_TYPES = [
  "flood",
  "fire",
  "earthquake",
  "landslide",
  "unknown",
];

export const SEVERITY_LEVELS = ["low", "medium", "high", "critical"];

/**
 * @typedef {Object} ModelContext
 * @property {string} incidentId
 * @property {string} mediaUrl
 * @property {"image"|"video"|"frame"} mediaType
 * @property {number|null} [frameTimestampMs]
 * @property {number|null} [frameIndex]
 * @property {number|null} [latitude]
 * @property {number|null} [longitude]
 * @property {string} [disasterType]
 * @property {number} [disasterConfidence]
 * @property {string} [disasterSource]
 * @property {boolean} [disasterReviewRequired]
 * @property {number} [disasterMargin]
 * @property {Array<{disasterType:string, confidence:number, calibratedScore?:number, margin?:number, visualAlignment?:number, label?:string, positiveLabel?:string, source?:string}>} [disasterRankedTopK]
 */

/**
 * @typedef {Object} DisasterDetectionResult
 * @property {string} disasterType
 * @property {number} confidence
 * @property {Array<{disasterType:string, confidence:number, calibratedScore?:number, margin?:number, visualAlignment?:number, label?:string, positiveLabel?:string, source?:string}>} [rankedTopK]
 * @property {string} [modelVersion]
 * @property {string} [source]
 * @property {boolean} [reviewRequired]
 */

/**
 * @typedef {Object} DisasterMultiPrediction
 * @property {string} disasterType
 * @property {number} confidence
 * @property {Array<{disasterType:string, confidence:number, calibratedScore?:number, margin?:number, visualAlignment?:number, label?:string, positiveLabel?:string, source?:string}>} rankedTopK
 * @property {string} modelVersion
 * @property {string} source
 * @property {boolean} [reviewRequired]
 */

/**
 * @typedef {Object} SeverityAnalysisResult
 * @property {"low"|"medium"|"high"|"critical"} severity
 * @property {number} confidence
 * @property {number} severityScore
 * @property {string} [severityLabel]
 * @property {number} [riskRadiusM]
 * @property {number} [emergencyLevel]
 * @property {string} [emergencyLevelLabel]
 * @property {number} [riskScore]
 * @property {boolean} [manualReviewRequired]
 * @property {string} [summary]
 * @property {string} [visualSummary]
 * @property {Object} [factors]
 * @property {Object} [visualSignals]
 */

/**
 * @typedef {Object} VictimDetectionResult
 * @property {boolean} victimsDetected
 * @property {number} confidence
 * @property {number|null} victimCount
 * @property {number|null} injuredCount
 * @property {number|null} trappedCount
 * @property {boolean|null} crowdDetected
 * @property {Array<{x:number,y:number,w:number,h:number,score:number,label:string}>} boxes
 */

/**
 * @typedef {Object} InfrastructureDamageResult
 * @property {Array<string>} signals
 * @property {number} confidence
 */

/**
 * @typedef {Object} RiskAssessmentResult
 * @property {"LOW"|"MEDIUM"|"HIGH"} riskLevel
 * @property {number} confidence
 * @property {Array<string>} hazards
 */

/**
 * @typedef {Object} AggregatedIntelligence
 * @property {string} disasterType
 * @property {"low"|"medium"|"high"|"critical"} severity
 * @property {number} confidence
 * @property {boolean} victimsDetected
 * @property {"LOW"|"MEDIUM"|"HIGH"} riskLevel
 * @property {string} recommendedAction
 * @property {number} priorityScore
 * @property {Object} breakdown
 * @property {number} [priorityScoreNormalized]
 */
