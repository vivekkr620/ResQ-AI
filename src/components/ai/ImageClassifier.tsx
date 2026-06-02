"use client";

import { useState } from "react";

export default function ImageClassifier() {
  const [result, setResult] = useState<string>("");

  function classify() {
    const labels = ["Fire", "Flood", "Accident"];
    const random = labels[Math.floor(Math.random() * labels.length)];
    setResult(random);
  }

  return (
    <div className="space-y-4">
      <input type="file" />

      <button
        onClick={classify}
        className="bg-blue-600 text-white px-4 py-2 rounded"
      >
        Analyze Image
      </button>

      {result && (
        <p className="font-semibold">Detected Incident Type: {result}</p>
      )}
    </div>
  );
}
