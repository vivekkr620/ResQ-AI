"use client";

import React, { useEffect, useRef, useState } from "react";
import * as tmImage from "@teachablemachine/image";
import "@tensorflow/tfjs-backend-webgl";

type Prediction = {
  className: string;
  probability: number;
};

const DroneDashboard: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [model, setModel] = useState<tmImage.CustomMobileNet | null>(null);
  const [prediction, setPrediction] = useState<Prediction[]>([]);
  const [isDetecting, setIsDetecting] = useState(false);

  // Load AI Model
  useEffect(() => {
    const loadModel = async () => {
      try {
        const URL = "/model/";
        const modelURL = URL + "model.json";
        const metadataURL = URL + "metadata.json";

        const loadedModel = await tmImage.load(modelURL, metadataURL);
        setModel(loadedModel);

        console.log("✅ Model Loaded");
      } catch (err) {
        console.error("❌ Model Load Error:", err);
      }
    };

    loadModel();
  }, []);

  // Start Webcam (Testing)
  const startDroneFeed = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      setIsDetecting(true);
    } catch (err) {
      console.error("Camera error:", err);
    }
  };

  // AI Detection Loop
  useEffect(() => {
    let rafId: number;

    const detect = async () => {
      if (model && videoRef.current && isDetecting) {
        const predictions = await model.predict(videoRef.current);

        const filtered = predictions.filter((p) => p.probability > 0.7);
        setPrediction(filtered);
      }

      rafId = requestAnimationFrame(detect);
    };

    if (isDetecting) detect();

    return () => cancelAnimationFrame(rafId);
  }, [model, isDetecting]);

  return (
    <div className="p-4 text-center">
      <h2>🚁 Drone AI Dashboard</h2>

      <button
        onClick={startDroneFeed}
        className="px-4 py-2 bg-blue-600 text-white rounded"
      >
        Start Drone Feed
      </button>

      <div className="mt-4">
        <video ref={videoRef} autoPlay muted width={500} className="border" />
      </div>

      <div className="mt-4 font-semibold">
        {prediction.map((p, i) => (
          <p key={i}>
            {p.className} → {(p.probability * 100).toFixed(1)}%
          </p>
        ))}
      </div>
    </div>
  );
};

export default DroneDashboard;
