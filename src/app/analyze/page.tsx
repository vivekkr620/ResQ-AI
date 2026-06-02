"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import {
  BrainCircuit,
  Upload,
  MapPin,
  XCircle,
  RefreshCw,
  ChevronRight,
  Shield,
  Zap,
} from "lucide-react";
import {
  analyzeImage,
  DisasterAnalysisResult,
} from "@/lib/ai/disasterPredictor";
import { estimateImageFeatures } from "@/lib/ai/imageProcessor";
import {
  analyzeSeverity,
  getSeverityBadgeClass,
} from "@/lib/ai/severityAnalyzer";
import {
  generateRecommendations,
  getDisasterIcon,
} from "@/lib/ai/emergencyRecommendation";
import GlassPanel from "@/components/ui/GlassPanel";
import ProgressBar from "@/components/ui/ProgressBar";
import StatusBadge from "@/components/ui/StatusBadge";

type ProcessingStage =
  | "idle"
  | "uploading"
  | "processing"
  | "analyzing"
  | "severity"
  | "recommendations"
  | "complete"
  | "error";

const STAGE_LABELS: Record<ProcessingStage, string> = {
  idle: "Ready",
  uploading: "Uploading media...",
  processing: "Processing media...",
  analyzing: "Running AI models...",
  severity: "Analyzing severity...",
  recommendations: "Generating recommendations...",
  complete: "Analysis complete",
  error: "Error occurred",
};

export default function AnalyzePage() {
  const [preview, setPreview] = useState<string | null>(null);
  const [stage, setStage] = useState<ProcessingStage>("idle");
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<DisasterAnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [location, setLocation] = useState<{
    latitude: number;
    longitude: number;
    accuracy: number;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Get location on mount
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
          });
        },
        (err) => console.warn("Geolocation error:", err),
        { enableHighAccuracy: true, timeout: 10000 },
      );
    }
  }, []);

  // Handle file selection
  async function processFile(selectedFile: File) {
    try {
      // Stage 1: Uploading
      setStage("uploading");
      setProgress(10);
      await simulateDelay(500);

      // Stage 2: Processing
      setStage("processing");
      setProgress(25);
      await simulateDelay(500);

      // Stage 3: Analyzing
      setStage("analyzing");
      setProgress(50);

      const analysis = await analyzeImage(selectedFile);
      const imageFeatures = selectedFile.type.startsWith("image/")
        ? await estimateImageFeatures(selectedFile)
        : undefined;

      await simulateDelay(500);
      setProgress(70);

      // Stage 4: Severity
      setStage("severity");
      const severity = analyzeSeverity(
        analysis.disasterType,
        analysis.confidence,
        imageFeatures,
      );
      await simulateDelay(300);
      setProgress(85);

      // Stage 5: Recommendations
      setStage("recommendations");
      const recommendations = generateRecommendations(
        analysis.disasterType,
        severity.severity,
        analysis.confidence,
        location || undefined,
      );
      await simulateDelay(300);
      setProgress(100);

      // Complete
      setStage("complete");

      const disasterResult: DisasterAnalysisResult = {
        id: generateId(),
        imageUrl: preview || "",
        analysis,
        severity,
        recommendations,
        location: location || undefined,
        timestamp: new Date().toISOString(),
      };

      setResult(disasterResult);
    } catch (err) {
      console.error("Analysis error:", err);
      setStage("error");
      setError(
        err instanceof Error
          ? err.message
          : "Analysis failed. Please try again.",
      );
    }
  }

  async function handleFile(selectedFile: File) {
    setError(null);
    setResult(null);

    // Validate file
    const isImage = selectedFile.type.startsWith("image/");
    const isVideo = selectedFile.type.startsWith("video/");

    if (!isImage && !isVideo) {
      setError("Please select an image or video file");
      return;
    }

    if (selectedFile.size > 50 * 1024 * 1024) {
      setError("File too large. Maximum size is 50MB");
      return;
    }

    // Create preview
    if (isImage) {
      const reader = new FileReader();
      reader.onload = (e) => setPreview(e.target?.result as string);
      reader.readAsDataURL(selectedFile);
    } else {
      setPreview(null);
    }

    // Start processing
    await processFile(selectedFile);
  }

  // Drag and drop handlers
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) void handleFile(droppedFile);
  }

  // File input handler
  function handleFileInput(e: React.ChangeEvent<HTMLInputElement>) {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) void handleFile(selectedFile);
  }

  // Reset
  const reset = () => {
    setPreview(null);
    setStage("idle");
    setProgress(0);
    setResult(null);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-slate-950 p-6 lg:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-3">
              <BrainCircuit className="w-8 h-8 text-cyan-400" />
              AI Disaster Analysis
            </h1>
            <p className="text-slate-400 mt-1">
              Upload images or videos for AI-powered disaster detection and
              classification
            </p>
          </div>
          <StatusBadge
            label={stage === "complete" ? "Ready" : "Analyzing"}
            tone={stage === "complete" ? "active" : "active"}
          />
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Upload Panel */}
          <div className="space-y-4">
            {!result && stage === "idle" && (
              <GlassPanel className="p-6">
                <div
                  className={`border-2 border-dashed rounded-xl p-8 transition-all ${
                    isDragging
                      ? "border-cyan-500 bg-cyan-500/10"
                      : "border-slate-600 hover:border-slate-500"
                  }`}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,video/*"
                    onChange={handleFileInput}
                    className="hidden"
                  />

                  <div className="flex flex-col items-center justify-center gap-4 text-center">
                    <div className="w-20 h-20 rounded-full bg-cyan-500/20 flex items-center justify-center">
                      <Upload className="w-10 h-10 text-cyan-400" />
                    </div>

                    <div>
                      <p className="text-lg font-medium text-white">
                        Drop image or video here
                      </p>
                      <p className="text-sm text-slate-400 mt-1">
                        or click to browse files
                      </p>
                    </div>

                    <div className="flex gap-3 mt-2">
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-sm font-medium transition-colors"
                      >
                        Select File
                      </button>
                    </div>

                    <p className="text-xs text-slate-500">
                      Supports: JPG, PNG, WebP, MP4, WebM (max 50MB)
                    </p>
                  </div>
                </div>
              </GlassPanel>
            )}

            {/* Processing State */}
            {stage !== "idle" && stage !== "complete" && stage !== "error" && (
              <GlassPanel className="p-6">
                <div className="flex items-center gap-4 mb-4">
                  <RefreshCw className="w-8 h-8 text-cyan-400 animate-spin" />
                  <div>
                    <p className="text-white font-medium">
                      {STAGE_LABELS[stage]}
                    </p>
                    <p className="text-sm text-slate-400">
                      {stage === "uploading" && "Uploading your media..."}
                      {stage === "processing" && "Preparing for AI analysis..."}
                      {stage === "analyzing" &&
                        "Running multi-model disaster detection..."}
                      {stage === "severity" &&
                        "Calculating severity and risk..."}
                      {stage === "recommendations" &&
                        "Generating emergency recommendations..."}
                    </p>
                  </div>
                </div>

                <ProgressBar value={progress} tone="cyan" />
                <p className="text-right text-sm text-slate-400 mt-2">
                  {progress}%
                </p>

                {preview && (
                  <div className="mt-4 rounded-lg overflow-hidden">
                    <img
                      src={preview}
                      alt="Preview"
                      className="w-full h-48 object-cover"
                    />
                  </div>
                )}
              </GlassPanel>
            )}

            {/* Error State */}
            {stage === "error" && (
              <GlassPanel className="p-6">
                <div className="flex items-center gap-3 text-red-400">
                  <XCircle className="w-6 h-6" />
                  <div>
                    <p className="font-medium">Analysis Failed</p>
                    <p className="text-sm text-red-300/70">{error}</p>
                  </div>
                </div>
                <button
                  onClick={reset}
                  className="mt-4 px-4 py-2 bg-red-600/20 hover:bg-red-600/30 text-red-400 rounded-lg text-sm"
                >
                  Try Again
                </button>
              </GlassPanel>
            )}

            {/* Results */}
            {result && (
              <GlassPanel className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-white">
                    Analysis Result
                  </h3>
                  <button
                    onClick={reset}
                    className="text-sm text-cyan-400 hover:text-cyan-300"
                  >
                    Analyze Another
                  </button>
                </div>

                <AnalysisResultDisplay result={result} />
              </GlassPanel>
            )}
          </div>

          {/* Info Panel */}
          <div className="space-y-4">
            <GlassPanel className="p-6">
              <h3 className="text-lg font-semibold text-white mb-4">
                Available AI Models
              </h3>
              <div className="grid grid-cols-2 gap-3">
                {["Flood", "Fire", "Earthquake", "Landslide"].map((model) => (
                  <div
                    key={model}
                    className="p-3 rounded-lg bg-slate-900 flex items-center gap-2"
                  >
                    <span className="text-lg">
                      {getDisasterIcon(model.toLowerCase())}
                    </span>
                    <span className="text-sm text-slate-300">{model}</span>
                  </div>
                ))}
              </div>
            </GlassPanel>

            <GlassPanel className="p-6">
              <h3 className="text-lg font-semibold text-white mb-4">
                How It Works
              </h3>
              <div className="space-y-3">
                {[
                  {
                    step: 1,
                    title: "Upload Media",
                    desc: "Drag & drop or select image/video",
                  },
                  {
                    step: 2,
                    title: "AI Processing",
                    desc: "Multi-model disaster detection",
                  },
                  {
                    step: 3,
                    title: "Severity Analysis",
                    desc: "Calculate risk and emergency level",
                  },
                  {
                    step: 4,
                    title: "Get Recommendations",
                    desc: "Receive emergency response plan",
                  },
                ].map((item) => (
                  <div key={item.step} className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-cyan-500/20 flex items-center justify-center text-cyan-400 text-sm font-bold">
                      {item.step}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-white">
                        {item.title}
                      </p>
                      <p className="text-xs text-slate-400">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </GlassPanel>
          </div>
        </div>
      </div>
    </div>
  );
}

// Analysis Result Display Component
function AnalysisResultDisplay({ result }: { result: DisasterAnalysisResult }) {
  const { analysis, severity, recommendations, location } = result;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-4xl">
            {getDisasterIcon(analysis.disasterType)}
          </span>
          <div>
            <h4 className="text-xl font-bold text-white capitalize">
              {analysis.disasterType}
            </h4>
            <p className="text-sm text-slate-400">
              AI Confidence: {analysis.confidence.toFixed(1)}%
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
      <div className="p-4 rounded-xl bg-slate-900">
        <div className="flex justify-between text-sm mb-2">
          <span className="text-slate-400">AI Confidence</span>
          <span className="text-white font-medium">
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
      <div className="grid grid-cols-3 gap-3">
        <div className="p-3 rounded-xl bg-slate-900 text-center">
          <Shield className="w-5 h-5 mx-auto mb-1 text-cyan-400" />
          <p className="text-xs text-slate-400">Risk Level</p>
          <p className="text-sm font-medium text-white">{analysis.riskLevel}</p>
        </div>
        <div className="p-3 rounded-xl bg-slate-900 text-center">
          <MapPin className="w-5 h-5 mx-auto mb-1 text-cyan-400" />
          <p className="text-xs text-slate-400">Risk Radius</p>
          <p className="text-sm font-medium text-white">
            {severity.riskRadiusM}m
          </p>
        </div>
        <div className="p-3 rounded-xl bg-slate-900 text-center">
          <Zap className="w-5 h-5 mx-auto mb-1 text-cyan-400" />
          <p className="text-xs text-slate-400">Emergency</p>
          <p className="text-sm font-medium text-white">
            Level {severity.emergencyLevel}
          </p>
        </div>
      </div>

      {/* Location */}
      {location && (
        <div className="p-3 rounded-xl bg-slate-900 flex items-center gap-3">
          <MapPin className="w-5 h-5 text-cyan-400" />
          <div>
            <p className="text-sm text-white">Location Detected</p>
            <p className="text-xs text-slate-400">
              {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}
            </p>
          </div>
        </div>
      )}

      {/* Recommendations */}
      <div className="p-4 rounded-xl bg-slate-900">
        <h5 className="text-sm font-medium text-slate-400 mb-3">
          Emergency Recommendations
        </h5>
        <div className="space-y-2">
          {recommendations.immediateActions.slice(0, 4).map((action, i) => (
            <div key={i} className="flex items-start gap-2">
              <ChevronRight className="w-4 h-4 text-cyan-400 mt-0.5" />
              <span className="text-sm text-slate-300">
                {action.description}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Required Resources */}
      <div className="p-4 rounded-xl bg-slate-900">
        <h5 className="text-sm font-medium text-slate-400 mb-3">
          Required Resources
        </h5>
        <div className="flex flex-wrap gap-2">
          {recommendations.requiredUnits.map((unit, i) => (
            <span
              key={i}
              className="px-3 py-1 bg-slate-800 rounded-full text-xs text-slate-300"
            >
              {unit}
            </span>
          ))}
        </div>
      </div>

      {/* Timestamp */}
      <div className="text-center text-xs text-slate-500">
        Analyzed at {new Date(result.timestamp).toLocaleString()}
      </div>
    </div>
  );
}

// Helper functions
function simulateDelay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function generateId(): string {
  return `disaster_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}
