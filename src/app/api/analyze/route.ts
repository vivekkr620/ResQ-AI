import { NextRequest, NextResponse } from "next/server";
import { readAuthSession } from "@/lib/authSession";
import { analyzeImage } from "@/lib/ai/disasterPredictor";
import { analyzeSeverity } from "@/lib/ai/severityAnalyzer";
import { generateRecommendations } from "@/lib/ai/emergencyRecommendation";

export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const session = readAuthSession();
    if (!session?.token) {
      return NextResponse.json(
        { success: false, message: "Authentication required" },
        { status: 401 },
      );
    }

    // Parse request
    const body = await request.json();
    const { imageUrl, imageData, disasterType, latitude, longitude } = body;

    // Validate input
    if (!imageUrl && !imageData) {
      return NextResponse.json(
        { success: false, message: "Image URL or image data required" },
        { status: 400 },
      );
    }

    // Run AI analysis
    let analysis;
    try {
      if (imageData) {
        // Convert base64 to blob if needed
        const base64Data = imageData.replace(/^data:image\/\w+;base64,/, "");
        const buffer = Buffer.from(base64Data, "base64");
        const blob = new Blob([buffer], { type: "image/jpeg" });
        analysis = await analyzeImage(blob);
      } else {
        analysis = await analyzeImage(imageUrl);
      }
    } catch (aiError) {
      console.error("AI Analysis error:", aiError);
      return NextResponse.json(
        { success: false, message: "AI analysis failed" },
        { status: 500 },
      );
    }

    // Analyze severity
    const severity = analyzeSeverity(
      analysis.disasterType,
      analysis.confidence,
    );

    // Generate recommendations
    const recommendations = generateRecommendations(
      analysis.disasterType,
      severity.severity,
      analysis.confidence,
      latitude && longitude ? { latitude, longitude } : undefined,
    );

    // Build response
    const result = {
      id: `analysis_${Date.now()}`,
      disasterType: analysis.disasterType,
      confidence: analysis.confidence,
      severity: severity,
      recommendations: recommendations,
      location: latitude && longitude ? { latitude, longitude } : null,
      timestamp: new Date().toISOString(),
      processingTime: analysis.processingTime,
    };

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("API Error:", error);
    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    // Check authentication
    const session = readAuthSession();
    if (!session?.token) {
      return NextResponse.json(
        { success: false, message: "Authentication required" },
        { status: 401 },
      );
    }

    // Return available models info
    const models = [
      { id: "flood", name: "Flood", description: "Flood detection model" },
      {
        id: "fire",
        name: "Fire",
        description: "Building fire detection model",
      },
      {
        id: "earthquake",
        name: "Earthquake",
        description: "Earthquake detection model",
      },
      {
        id: "landslide",
        name: "Landslide",
        description: "Landslide detection model",
      },
    ];

    return NextResponse.json({
      success: true,
      data: {
        models,
        version: "1.0.0",
        capabilities: [
          "multi-model-inference",
          "severity-analysis",
          "emergency-recommendations",
          "video-analysis",
          "geolocation-support",
        ],
      },
    });
  } catch (error) {
    console.error("API Error:", error);
    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 },
    );
  }
}
