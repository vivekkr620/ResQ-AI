"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import {
  Upload,
  Camera,
  X,
  Loader2,
  AlertTriangle,
  MapPin,
  Clock,
} from "lucide-react";
import { analyzeImage, SingleImageAnalysis } from "@/lib/ai/disasterPredictor";
import { estimateImageFeatures } from "@/lib/ai/imageProcessor";
import {
  analyzeSeverity,
  SeverityResult,
  getSeverityColor,
  getSeverityBadgeClass,
} from "@/lib/ai/severityAnalyzer";
import {
  generateRecommendations,
  EmergencyRecommendation,
  getDisasterIcon,
} from "@/lib/ai/emergencyRecommendation";

interface AIUploadProps {
  onAnalysisComplete?: (result: DisasterAnalysisResult) => void;
  onLocationUpdate?: (location: LocationData) => void;
}

export interface DisasterAnalysisResult {
  id: string;
  imageUrl: string;
  analysis: SingleImageAnalysis;
  severity: SeverityResult;
  recommendations: EmergencyRecommendation;
  location?: LocationData;
  timestamp: string;
}

export interface LocationData {
  latitude: number;
  longitude: number;
  accuracy: number;
  address?: string;
}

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

export default function AIUpload({
  onAnalysisComplete,
  onLocationUpdate,
}: AIUploadProps) {
  const [preview, setPreview] = useState<string | null>(null);
  const [stage, setStage] = useState<ProcessingStage>("idle");
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<DisasterAnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [location, setLocation] = useState<LocationData | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Get location on mount
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const loc = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
          };
          setLocation(loc);
          onLocationUpdate?.(loc);
        },
        (err) => console.warn("Geolocation error:", err),
        { enableHighAccuracy: true, timeout: 10000 },
      );
    }
  }, [onLocationUpdate]);

  // Handle file selection
  async function processFile(selectedFile: File) {
    const isVideo = selectedFile.type.startsWith("video/");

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

      let analysis: SingleImageAnalysis;
      let imageFeatures = undefined;

      if (isVideo) {
        // For video, analyze first frame as preview
        analysis = await analyzeImage(selectedFile);
      } else {
        analysis = await analyzeImage(selectedFile);
        imageFeatures = await estimateImageFeatures(selectedFile);
      }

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
      onAnalysisComplete?.(disasterResult);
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

  function stopCamera() {
    if (videoRef.current?.srcObject) {
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
      tracks.forEach((track) => track.stop());
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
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

  // Camera capture
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setCameraActive(true);
      }
    } catch {
      setError("Could not access camera");
    }
  };

  function capturePhoto() {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL("image/jpeg");
    setPreview(dataUrl);

    // Convert to file
    canvas.toBlob(
      async (blob) => {
        if (blob) {
          const file = new File([blob], "capture.jpg", { type: "image/jpeg" });
          setCameraActive(false);
          stopCamera();
          await processFile(file);
        }
      },
      "image/jpeg",
      0.9,
    );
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
    <div className="space-y-4">
      {/* Upload Area */}
      {!result && stage === "idle" && (
        <div
          className={`relative border-2 border-dashed rounded-xl p-8 transition-all ${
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
            <div className="w-16 h-16 rounded-full bg-cyan-500/20 flex items-center justify-center">
              <Upload className="w-8 h-8 text-cyan-400" />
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
              <button
                onClick={startCamera}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
              >
                <Camera className="w-4 h-4" />
                Camera
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Supports: JPG, PNG, WebP, MP4, WebM (max 50MB)
            </p>
          </div>
        </div>
      )}

      {/* Camera View */}
      {cameraActive && (
        <div className="relative rounded-xl overflow-hidden bg-black">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            className="w-full aspect-video object-cover"
          />
          <canvas ref={canvasRef} className="hidden" />

          <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-4">
            <button
              onClick={capturePhoto}
              className="px-6 py-3 bg-cyan-600 hover:bg-cyan-500 text-white rounded-full font-medium flex items-center gap-2"
            >
              <Camera className="w-5 h-5" />
              Capture
            </button>
            <button
              onClick={stopCamera}
              className="px-4 py-3 bg-slate-800 text-white rounded-full"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Processing State */}
      {stage !== "idle" && stage !== "complete" && stage !== "error" && (
        <div className="rounded-xl bg-slate-900 border border-slate-700 p-6">
          <div className="flex items-center gap-4 mb-4">
            <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
            <div>
              <p className="text-white font-medium">{STAGE_LABELS[stage]}</p>
              <p className="text-sm text-slate-400">
                {stage === "uploading" && "Uploading your media..."}
                {stage === "processing" && "Preparing for AI analysis..."}
                {stage === "analyzing" &&
                  "Running multi-model disaster detection..."}
                {stage === "severity" && "Calculating severity and risk..."}
                {stage === "recommendations" &&
                  "Generating emergency recommendations..."}
              </p>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-linear-to-r from-cyan-500 to-blue-500 transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>

          <p className="text-right text-sm text-slate-400 mt-2">{progress}%</p>

          {/* Preview if available */}
          {preview && (
            <div className="mt-4 rounded-lg overflow-hidden">
              <img
                src={preview}
                alt="Preview"
                className="w-full h-48 object-cover"
              />
            </div>
          )}
        </div>
      )}

      {/* Error State */}
      {stage === "error" && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 p-6">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-6 h-6 text-red-400" />
            <div>
              <p className="text-red-400 font-medium">Analysis Failed</p>
              <p className="text-sm text-red-300/70">{error}</p>
            </div>
          </div>
          <button
            onClick={reset}
            className="mt-4 px-4 py-2 bg-red-600/20 hover:bg-red-600/30 text-red-400 rounded-lg text-sm"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Results */}
      {result && stage === "complete" && (
        <DisasterAnalysisDisplay result={result} onReset={reset} />
      )}
    </div>
  );
}

// Analysis Result Display Component
function DisasterAnalysisDisplay({
  result,
  onReset,
}: {
  result: DisasterAnalysisResult;
  onReset: () => void;
}) {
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
            <h3 className="text-xl font-bold text-white">
              {analysis.disasterType.charAt(0).toUpperCase() +
                analysis.disasterType.slice(1)}
            </h3>
            <p className="text-sm text-slate-400">
              AI Confidence: {analysis.confidence.toFixed(1)}%
            </p>
          </div>
        </div>
        <button onClick={onReset} className="p-2 hover:bg-slate-800 rounded-lg">
          <X className="w-5 h-5 text-slate-400" />
        </button>
      </div>

      {/* Severity Badge */}
      <div
        className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border ${getSeverityBadgeClass(severity.severity)}`}
      >
        <span
          className="w-2 h-2 rounded-full"
          style={{ backgroundColor: getSeverityColor(severity.severity) }}
        />
        <span className="font-medium">{severity.severityLabel}</span>
        <span className="text-xs opacity-70">
          • Risk Radius: {severity.riskRadiusM}m
        </span>
      </div>

      {/* Confidence Meter */}
      <div className="rounded-xl bg-slate-900 border border-slate-700 p-4">
        <div className="flex justify-between text-sm mb-2">
          <span className="text-slate-400">AI Confidence</span>
          <span className="text-white font-medium">
            {analysis.confidence.toFixed(1)}%
          </span>
        </div>
        <div className="h-3 bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full transition-all duration-1000"
            style={{
              width: `${analysis.confidence}%`,
              backgroundColor: getSeverityColor(severity.severity),
            }}
          />
        </div>
      </div>

      {/* All Predictions */}
      <div className="rounded-xl bg-slate-900 border border-slate-700 p-4">
        <h4 className="text-sm font-medium text-slate-400 mb-3">
          All Model Predictions
        </h4>
        <div className="space-y-2">
          {analysis.allPredictions.slice(0, 6).map((pred, i) => (
            <div key={i} className="flex items-center justify-between">
              <span className="text-sm text-slate-300">{pred.displayName}</span>
              <div className="flex items-center gap-2">
                <div className="w-24 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-cyan-500"
                    style={{ width: `${pred.confidence}%` }}
                  />
                </div>
                <span className="text-xs text-slate-500 w-10 text-right">
                  {pred.confidence.toFixed(0)}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Location */}
      {location && (
        <div className="rounded-xl bg-slate-900 border border-slate-700 p-4 flex items-center gap-3">
          <MapPin className="w-5 h-5 text-cyan-400" />
          <div>
            <p className="text-sm text-white">Location Detected</p>
            <p className="text-xs text-slate-400">
              {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)} •
              Accuracy: {location.accuracy.toFixed(0)}m
            </p>
          </div>
        </div>
      )}

      {/* Recommendations */}
      <div className="rounded-xl bg-slate-900 border border-slate-700 p-4">
        <h4 className="text-sm font-medium text-slate-400 mb-3">
          Emergency Recommendations
        </h4>

        <div className="space-y-3">
          {recommendations.immediateActions.slice(0, 4).map((action, i) => (
            <div key={i} className="flex items-start gap-3">
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                  action.urgency === "critical"
                    ? "bg-red-500/20 text-red-400"
                    : action.urgency === "high"
                      ? "bg-orange-500/20 text-orange-400"
                      : "bg-amber-500/20 text-amber-400"
                }`}
              >
                {action.priority}
              </span>
              <div>
                <p className="text-sm text-white">{action.description}</p>
                <p className="text-xs text-slate-500">{action.type}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Required Resources */}
      <div className="rounded-xl bg-slate-900 border border-slate-700 p-4">
        <h4 className="text-sm font-medium text-slate-400 mb-3">
          Required Resources
        </h4>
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

      {/* Timeline */}
      <div className="rounded-xl bg-slate-900 border border-slate-700 p-4">
        <h4 className="text-sm font-medium text-slate-400 mb-3">
          Response Timeline
        </h4>
        <div className="space-y-2">
          {recommendations.timeline.slice(0, 4).map((event, i) => (
            <div key={i} className="flex items-center gap-3">
              <Clock className="w-4 h-4 text-slate-500" />
              <span className="text-xs text-cyan-400 w-20">{event.time}</span>
              <span className="text-sm text-slate-300">{event.event}</span>
            </div>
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
