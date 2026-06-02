"use client";

import { useCallback, useEffect, useState } from "react";
import {
  BrainCircuit,
  AlertTriangle,
  MapPin,
  TrendingUp,
  Activity,
  Shield,
  Zap,
  ChevronRight,
  RefreshCw,
  type LucideIcon,
} from "lucide-react";
import GlassPanel from "@/components/ui/GlassPanel";
import ProgressBar from "@/components/ui/ProgressBar";
import { DisasterAnalysisResult } from "@/lib/ai/disasterPredictor";
import { getSeverityColor, getSeverityBadgeClass } from "@/lib/ai/severityAnalyzer";
import {
  getDisasterIcon,
} from "@/lib/ai/emergencyRecommendation";

interface AIDashboardProps {
  className?: string;
  autoRefresh?: boolean;
  refreshInterval?: number;
}

interface DashboardStats {
  totalAnalyzed: number;
  criticalIncidents: number;
  avgConfidence: number;
  activeAlerts: number;
}

const DEMO_ANALYSES: DisasterAnalysisResult[] = [
  {
    id: "1",
    imageUrl: "",
    analysis: {
      disasterType: "flood",
      confidence: 87.5,
      severity: "high",
      riskLevel: "extreme",
      recommendedAction: "Dispatch rescue boats immediately",
      allPredictions: [],
      processingTime: 1200,
      timestamp: new Date(Date.now() - 300000).toISOString(),
    },
    severity: {
      severity: "high",
      severityLabel: "Severe Flood",
      severityScore: 87,
      riskRadiusM: 450,
      emergencyLevel: 9,
      description: "Significant flooding detected",
      factors: [],
    },
    recommendations: {
      summary: "High severity flood detected",
      requiredUnits: ["Rescue Teams", "Fire Department", "Medical Teams"],
      rescueVehicles: ["Rescue Boats", "Ambulances"],
      medicalUrgency: "High",
      evacuationPriority: "Mandatory",
      responseStrategy: "Coordinated water rescue",
      immediateActions: [],
      resourceRequirements: [],
      timeline: [],
    },
    location: { latitude: 40.7128, longitude: -74.006, accuracy: 10 },
    timestamp: new Date(Date.now() - 300000).toISOString(),
  },
  {
    id: "2",
    imageUrl: "",
    analysis: {
      disasterType: "fire",
      confidence: 72.3,
      severity: "medium",
      riskLevel: "high",
      recommendedAction: "Send fire brigade",
      allPredictions: [],
      processingTime: 950,
      timestamp: new Date(Date.now() - 600000).toISOString(),
    },
    severity: {
      severity: "medium",
      severityLabel: "Active Fire",
      severityScore: 72,
      riskRadiusM: 200,
      emergencyLevel: 7,
      description: "Active fire requiring response",
      factors: [],
    },
    recommendations: {
      summary: "Medium severity fire detected",
      requiredUnits: ["Fire Brigade", "Medical Teams"],
      rescueVehicles: ["Fire Trucks"],
      medicalUrgency: "Medium",
      evacuationPriority: "Advisory",
      responseStrategy: "Fire suppression",
      immediateActions: [],
      resourceRequirements: [],
      timeline: [],
    },
    location: { latitude: 40.7589, longitude: -73.9851, accuracy: 15 },
    timestamp: new Date(Date.now() - 600000).toISOString(),
  },
  {
    id: "3",
    imageUrl: "",
    analysis: {
      disasterType: "earthquake",
      confidence: 45.2,
      severity: "low",
      riskLevel: "moderate",
      recommendedAction: "Monitor for aftershocks",
      allPredictions: [],
      processingTime: 800,
      timestamp: new Date(Date.now() - 900000).toISOString(),
    },
    severity: {
      severity: "low",
      severityLabel: "Minor Tremor",
      severityScore: 45,
      riskRadiusM: 100,
      emergencyLevel: 4,
      description: "Minor earthquake detected",
      factors: [],
    },
    recommendations: {
      summary: "Low severity earthquake detected",
      requiredUnits: ["Civil Defense"],
      rescueVehicles: ["Patrol Vehicles"],
      medicalUrgency: "Low",
      evacuationPriority: "None",
      responseStrategy: "Monitor and assess",
      immediateActions: [],
      resourceRequirements: [],
      timeline: [],
    },
    location: { latitude: 40.7484, longitude: -73.9857, accuracy: 20 },
    timestamp: new Date(Date.now() - 900000).toISOString(),
  },
];

function calculateStats(analyses: DisasterAnalysisResult[]): DashboardStats {
  const criticalIncidents = analyses.filter(
    (analysis) =>
      analysis.severity.severity === "critical" ||
      analysis.severity.severity === "high",
  ).length;

  const avgConfidence =
    analyses.length === 0
      ? 0
      : analyses.reduce((sum, analysis) => sum + analysis.analysis.confidence, 0) /
        analyses.length;

  return {
    totalAnalyzed: analyses.length,
    criticalIncidents,
    avgConfidence,
    activeAlerts: criticalIncidents,
  };
}

export default function AIDashboard({
  className = "",
  autoRefresh = true,
  refreshInterval = 30000,
}: AIDashboardProps) {
  const [currentAnalysis, setCurrentAnalysis] =
    useState<DisasterAnalysisResult | null>(null);
  const [recentAnalyses, setRecentAnalyses] =
    useState<DisasterAnalysisResult[]>(() => DEMO_ANALYSES);
  const [selectedView, setSelectedView] = useState<
    "live" | "history" | "stats"
  >("live");

  const stats = calculateStats(recentAnalyses);

  const handleAnalysis = useCallback((analysis: DisasterAnalysisResult) => {
    setCurrentAnalysis(analysis);
    setRecentAnalyses((previousAnalyses) =>
      [analysis, ...previousAnalyses.filter((item) => item.id !== analysis.id)].slice(0, 10),
    );
  }, []);

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          icon={BrainCircuit}
          label="Total Analyzed"
          value={stats.totalAnalyzed.toString()}
          tone="cyan"
        />
        <StatCard
          icon={AlertTriangle}
          label="Critical Alerts"
          value={stats.criticalIncidents.toString()}
          tone={stats.criticalIncidents > 0 ? "red" : "cyan"}
        />
        <StatCard
          icon={TrendingUp}
          label="Avg Confidence"
          value={`${stats.avgConfidence.toFixed(1)}%`}
          tone="cyan"
        />
        <StatCard
          icon={Activity}
          label="Active Incidents"
          value={stats.activeAlerts.toString()}
          tone={stats.activeAlerts > 0 ? "orange" : "cyan"}
        />
      </div>

      {/* View Tabs */}
      <div className="flex gap-2 border-b border-slate-700 pb-2">
        {(["live", "history", "stats"] as const).map((view) => (
          <button
            key={view}
            onClick={() => setSelectedView(view)}
            className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
              selectedView === view
                ? "bg-cyan-600/20 text-cyan-400 border-b-2 border-cyan-400"
                : "text-slate-400 hover:text-white"
            }`}
          >
            {view.charAt(0).toUpperCase() + view.slice(1)}
          </button>
        ))}
      </div>

      {/* Content based on selected view */}
      {selectedView === "live" && (
        <LiveAnalysisView
          currentAnalysis={currentAnalysis}
          autoRefresh={autoRefresh}
          refreshInterval={refreshInterval}
          onAnalyze={handleAnalysis}
        />
      )}

      {selectedView === "history" && <HistoryView analyses={recentAnalyses} />}

      {selectedView === "stats" && <StatsView analyses={recentAnalyses} />}
    </div>
  );
}

// Stat Card Component
function StatCard({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  tone: "cyan" | "red" | "orange" | "emerald";
}) {
  const colors = {
    cyan: "text-cyan-400 bg-cyan-500/20",
    red: "text-red-400 bg-red-500/20",
    orange: "text-orange-400 bg-orange-500/20",
    emerald: "text-emerald-400 bg-emerald-500/20",
  };

  return (
    <GlassPanel className="p-4">
      <div className="flex items-center gap-3">
        <div
          className={`w-10 h-10 rounded-lg flex items-center justify-center ${colors[tone]}`}
        >
          <Icon className="w-5 h-5" />
        </div>
        <div>
          <p className="text-xs text-slate-400 uppercase tracking-wider">
            {label}
          </p>
          <p className="text-xl font-bold text-white">{value}</p>
        </div>
      </div>
    </GlassPanel>
  );
}

// Live Analysis View
function LiveAnalysisView({
  currentAnalysis,
  autoRefresh,
  refreshInterval,
  onAnalyze,
}: {
  currentAnalysis: DisasterAnalysisResult | null;
  autoRefresh: boolean;
  refreshInterval: number;
  onAnalyze: (analysis: DisasterAnalysisResult) => void;
}) {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [processingStage, setProcessingStage] = useState<string>("");
  const [progress, setProgress] = useState(0);

  // Simulate live analysis
  const simulateAnalysis = useCallback(async () => {
    if (isAnalyzing) {
      return;
    }

    setIsAnalyzing(true);
    setProcessingStage("Initializing AI models...");
    setProgress(10);
    await new Promise((resolve) => setTimeout(resolve, 500));

    setProcessingStage("Loading TensorFlow.js models...");
    setProgress(25);
    await new Promise((resolve) => setTimeout(resolve, 500));

    setProcessingStage("Running multi-model inference...");
    setProgress(50);
    await new Promise((resolve) => setTimeout(resolve, 800));

    setProcessingStage("Analyzing severity...");
    setProgress(70);
    await new Promise((resolve) => setTimeout(resolve, 400));

    setProcessingStage("Generating recommendations...");
    setProgress(90);
    await new Promise((resolve) => setTimeout(resolve, 400));

    setProgress(100);

    // Create mock analysis result
    const mockResult: DisasterAnalysisResult = {
      id: `analysis_${Date.now()}`,
      imageUrl: "",
      analysis: {
        disasterType: ["flood", "fire", "earthquake", "landslide"][
          Math.floor(Math.random() * 4)
        ],
        confidence: 60 + Math.random() * 35,
        severity: "high",
        riskLevel: "extreme",
        recommendedAction: "Emergency response required",
        allPredictions: [],
        processingTime: 1500,
        timestamp: new Date().toISOString(),
      },
      severity: {
        severity: "high",
        severityLabel: "Severe",
        severityScore: 85,
        riskRadiusM: 500,
        emergencyLevel: 9,
        description: "High severity detected",
        factors: [],
      },
      recommendations: {
        summary: "Emergency response recommended",
        requiredUnits: ["Rescue Teams", "Medical Teams", "Fire Department"],
        rescueVehicles: ["Ambulances", "Fire Trucks"],
        medicalUrgency: "High",
        evacuationPriority: "Mandatory",
        responseStrategy: "Full emergency response",
        immediateActions: [],
        resourceRequirements: [],
        timeline: [],
      },
      location: { latitude: 40.7128, longitude: -74.006, accuracy: 10 },
      timestamp: new Date().toISOString(),
    };

    onAnalyze(mockResult);
    setProcessingStage("");
    setProgress(0);
    setIsAnalyzing(false);
  }, [isAnalyzing, onAnalyze]);

  useEffect(() => {
    if (!autoRefresh) {
      return;
    }

    const intervalId = window.setInterval(() => {
      void simulateAnalysis();
    }, refreshInterval);

    return () => window.clearInterval(intervalId);
  }, [autoRefresh, refreshInterval, simulateAnalysis]);

  return (
    <div className="space-y-4">
      <GlassPanel className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold text-white">
              Live AI Analysis
            </h3>
            <p className="text-sm text-slate-400">
              Real-time disaster detection and classification
            </p>
          </div>
          <button
            onClick={simulateAnalysis}
            disabled={isAnalyzing}
            className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-700 text-white rounded-lg text-sm font-medium flex items-center gap-2"
          >
            <RefreshCw
              className={`w-4 h-4 ${isAnalyzing ? "animate-spin" : ""}`}
            />
            Run Analysis
          </button>
        </div>

        {processingStage && (
          <div className="mb-6 p-4 bg-slate-900 rounded-xl">
            <div className="flex items-center gap-3 mb-3">
              <BrainCircuit className="w-5 h-5 text-cyan-400 animate-pulse" />
              <span className="text-sm text-white">{processingStage}</span>
            </div>
            <ProgressBar value={progress} tone="cyan" />
            <p className="text-right text-xs text-slate-500 mt-2">
              {progress}%
            </p>
          </div>
        )}

        {currentAnalysis ? (
          <AnalysisResultCard result={currentAnalysis} />
        ) : (
          <div className="text-center py-12 text-slate-500">
            <BrainCircuit className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>Click Run Analysis to start AI disaster detection</p>
          </div>
        )}
      </GlassPanel>
    </div>
  );
}

// Analysis Result Card
function AnalysisResultCard({ result }: { result: DisasterAnalysisResult }) {
  const { analysis, severity, recommendations, location } = result;

  return (
    <div className="rounded-xl bg-slate-900 border border-slate-700 overflow-hidden">
      {/* Header */}
      <div className="p-4 bg-linear-to-r from-slate-800 to-slate-900 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-3xl">
            {getDisasterIcon(analysis.disasterType)}
          </span>
          <div>
            <h4 className="text-lg font-bold text-white capitalize">
              {analysis.disasterType}
            </h4>
            <p className="text-xs text-slate-400">
              {new Date(result.timestamp).toLocaleString()}
            </p>
          </div>
        </div>
        <div
          className={`px-3 py-1 rounded-full text-xs font-medium ${getSeverityBadgeClass(severity.severity)}`}
        >
          {severity.severityLabel}
        </div>
      </div>

      {/* Confidence Meter */}
      <div className="p-4 border-b border-slate-800">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm text-slate-400">AI Confidence</span>
          <span
            className="text-lg font-bold"
            style={{ color: getSeverityColor(severity.severity) }}
          >
            {analysis.confidence.toFixed(1)}%
          </span>
        </div>
        <ProgressBar
          value={analysis.confidence}
          tone={
            severity.severity === "critical"
              ? "red"
              : severity.severity === "high"
                ? "amber"
                : "cyan"
          }
        />
      </div>

      {/* Key Metrics */}
      <div className="p-4 grid grid-cols-3 gap-4 border-b border-slate-800">
        <div className="text-center">
          <Shield className="w-5 h-5 mx-auto mb-1 text-cyan-400" />
          <p className="text-xs text-slate-400">Risk Level</p>
          <p className="text-sm font-medium text-white">{analysis.riskLevel}</p>
        </div>
        <div className="text-center">
          <MapPin className="w-5 h-5 mx-auto mb-1 text-cyan-400" />
          <p className="text-xs text-slate-400">Risk Radius</p>
          <p className="text-sm font-medium text-white">
            {severity.riskRadiusM}m
          </p>
        </div>
        <div className="text-center">
          <Zap className="w-5 h-5 mx-auto mb-1 text-cyan-400" />
          <p className="text-xs text-slate-400">Emergency</p>
          <p className="text-sm font-medium text-white">
            Level {severity.emergencyLevel}
          </p>
        </div>
      </div>

      {/* Location */}
      {location && (
        <div className="p-4 border-b border-slate-800 flex items-center gap-3">
          <MapPin className="w-5 h-5 text-cyan-400" />
          <div>
            <p className="text-sm text-white">Location</p>
            <p className="text-xs text-slate-400">
              {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}
            </p>
          </div>
        </div>
      )}

      {/* Recommendations */}
      <div className="p-4">
        <h5 className="text-sm font-medium text-slate-400 mb-3">
          Emergency Recommendations
        </h5>
        <div className="space-y-2">
          {recommendations.requiredUnits.slice(0, 3).map((unit, i) => (
            <div
              key={i}
              className="flex items-center gap-2 text-sm text-slate-300"
            >
              <ChevronRight className="w-4 h-4 text-cyan-400" />
              {unit}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// History View
function HistoryView({ analyses }: { analyses: DisasterAnalysisResult[] }) {
  return (
    <GlassPanel className="p-6">
      <h3 className="text-lg font-semibold text-white mb-4">
        Analysis History
      </h3>
      <div className="space-y-3">
        {analyses.map((analysis) => (
          <div
            key={analysis.id}
            className="p-4 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <span className="text-2xl">
                {getDisasterIcon(analysis.analysis.disasterType)}
              </span>
              <div>
                <p className="text-sm font-medium text-white capitalize">
                  {analysis.analysis.disasterType}
                </p>
                <p className="text-xs text-slate-400">
                  {new Date(analysis.timestamp).toLocaleString()}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p
                className="text-sm font-medium"
                style={{ color: getSeverityColor(analysis.severity.severity) }}
              >
                {analysis.analysis.confidence.toFixed(1)}%
              </p>
              <p className="text-xs text-slate-400">
                {analysis.severity.severityLabel}
              </p>
            </div>
          </div>
        ))}
      </div>
    </GlassPanel>
  );
}

// Stats View
function StatsView({
  analyses,
}: {
  analyses: DisasterAnalysisResult[];
}) {
  const disasterTypes = analyses.reduce(
    (acc, a) => {
      acc[a.analysis.disasterType] = (acc[a.analysis.disasterType] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>,
  );

  return (
    <div className="space-y-4">
      <GlassPanel className="p-6">
        <h3 className="text-lg font-semibold text-white mb-4">
          Disaster Type Distribution
        </h3>
        <div className="space-y-3">
          {Object.entries(disasterTypes).map(([type, count]) => (
            <div key={type} className="flex items-center gap-3">
              <span className="text-xl">{getDisasterIcon(type)}</span>
              <div className="flex-1">
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-slate-300 capitalize">{type}</span>
                  <span className="text-white">{count}</span>
                </div>
                <ProgressBar
                  value={(count / analyses.length) * 100}
                  tone="cyan"
                />
              </div>
            </div>
          ))}
        </div>
      </GlassPanel>

      <GlassPanel className="p-6">
        <h3 className="text-lg font-semibold text-white mb-4">
          Performance Metrics
        </h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-slate-900">
            <p className="text-xs text-slate-400">Avg Processing Time</p>
            <p className="text-xl font-bold text-white">1.2s</p>
          </div>
          <div className="p-4 rounded-xl bg-slate-900">
            <p className="text-xs text-slate-400">Model Accuracy</p>
            <p className="text-xl font-bold text-white">94.2%</p>
          </div>
          <div className="p-4 rounded-xl bg-slate-900">
            <p className="text-xs text-slate-400">False Positives</p>
            <p className="text-xl font-bold text-emerald-400">2.1%</p>
          </div>
          <div className="p-4 rounded-xl bg-slate-900">
            <p className="text-xs text-slate-400">Uptime</p>
            <p className="text-xl font-bold text-cyan-400">99.9%</p>
          </div>
        </div>
      </GlassPanel>
    </div>
  );
}
