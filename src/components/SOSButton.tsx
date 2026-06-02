"use client";

import { useCallback, useState } from "react";
import {
  AlertTriangle,
  CheckCircle,
  Loader2,
  MapPin,
  RefreshCw,
  XCircle,
} from "lucide-react";

import { apiClient } from "@/lib/api-client";

interface LocationData {
  latitude: number;
  longitude: number;
  accuracy: number | null;
  timestamp: string;
}

interface SOSButtonProps {
  className?: string;
}

interface EmergencyAlertResponse {
  success: boolean;
  message: string;
  data: {
    id: string;
    latitude: number;
    longitude: number;
    mapsLink: string;
    emailSent: boolean;
    emailError: string | null;
    createdAt: string;
  };
}

type SosStatus =
  | "idle"
  | "requesting"
  | "locating"
  | "sending"
  | "success"
  | "warning"
  | "error"
  | "denied";

export default function SOSButton({ className = "" }: SOSButtonProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [status, setStatus] = useState<SosStatus>("idle");
  const [locationData, setLocationData] = useState<LocationData | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [emergencyId, setEmergencyId] = useState("");

  const handleClose = useCallback(() => {
    setIsModalOpen(false);
    setStatus("idle");
    setLocationData(null);
    setErrorMessage("");
    setEmergencyId("");
  }, []);

  const handleSOSClick = useCallback(async () => {
    setIsModalOpen(true);
    setStatus("requesting");
    setErrorMessage("");

    if (!navigator.geolocation) {
      setStatus("error");
      setErrorMessage("Geolocation is not supported by your browser.");
      return;
    }

    setStatus("locating");

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const location: LocationData = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: new Date(position.timestamp).toISOString(),
        };

        setLocationData(location);
        setStatus("sending");

        try {
          const data = await apiClient<EmergencyAlertResponse>("/api/emergency", {
            method: "POST",
            body: JSON.stringify({
              title: "Emergency SOS Alert",
              message: "User triggered emergency SOS from web application",
              severity: "critical",
              latitude: location.latitude,
              longitude: location.longitude,
              accuracy: location.accuracy,
            }),
          });

          if (!data.success) {
            throw new Error(data.message || "Failed to send emergency alert.");
          }

          setEmergencyId(data.data.id);

          if (data.data.emailSent) {
            setStatus("success");
            return;
          }

          setStatus("warning");
          setErrorMessage(
            data.data.emailError ||
              "Emergency alert was saved, but the email notification could not be delivered.",
          );
        } catch (error) {
          console.error("SOS Error:", error);
          setStatus("error");
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Failed to send emergency alert. Please try again.",
          );
        }
      },
      (error) => {
        console.error("Geolocation error:", error);
        setStatus("denied");

        let message = "Unable to get your location.";

        switch (error.code) {
          case error.PERMISSION_DENIED:
            message =
              "Location permission denied. Please enable location access.";
            break;
          case error.POSITION_UNAVAILABLE:
            message = "Location information is unavailable.";
            break;
          case error.TIMEOUT:
            message = "Location request timed out.";
            break;
          default:
            break;
        }

        setErrorMessage(message);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      },
    );
  }, []);

  const handleRetry = useCallback(() => {
    handleClose();
    void handleSOSClick();
  }, [handleClose, handleSOSClick]);

  const openMapsLink = useCallback(() => {
    if (!locationData) {
      return;
    }

    const mapsUrl = `https://www.google.com/maps?q=${locationData.latitude},${locationData.longitude}`;
    window.open(mapsUrl, "_blank", "noopener,noreferrer");
  }, [locationData]);

  const showCloseButton =
    status !== "sending" && status !== "requesting" && status !== "locating";

  const isSuccessLike = status === "success" || status === "warning";

  return (
    <>
      <button
        onClick={() => {
          void handleSOSClick();
        }}
        className={`
          group relative overflow-hidden rounded-full bg-linear-to-r
          from-red-600 to-red-700 px-8 py-4 text-xl font-bold text-white
          shadow-lg shadow-red-900/50 transition-all duration-300
          hover:scale-105 hover:from-red-500 hover:to-red-600
          hover:shadow-xl hover:shadow-red-900/70
          ${className}
        `}
        aria-label="Emergency SOS"
      >
        <span className="relative z-10 flex items-center gap-3">
          <AlertTriangle className="h-6 w-6 animate-pulse" />
          EMERGENCY SOS
        </span>
        <span className="pointer-events-none absolute inset-0 animate-ping rounded-full bg-red-500/30" />
      </button>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={showCloseButton ? handleClose : undefined}
          />

          <div className="relative w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-gray-900">
            <div
              className={`px-6 py-4 text-white ${
                status === "success"
                  ? "bg-green-600"
                  : status === "warning"
                    ? "bg-amber-500"
                    : status === "error" || status === "denied"
                      ? "bg-red-600"
                      : "bg-red-600"
              }`}
            >
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-xl font-bold">
                  {status === "success" ? (
                    <CheckCircle className="h-6 w-6" />
                  ) : status === "warning" ? (
                    <AlertTriangle className="h-6 w-6" />
                  ) : status === "error" || status === "denied" ? (
                    <XCircle className="h-6 w-6" />
                  ) : (
                    <AlertTriangle className="h-6 w-6 animate-pulse" />
                  )}
                  {status === "success"
                    ? "Alert Sent!"
                    : status === "warning"
                      ? "Alert Saved"
                      : status === "error" || status === "denied"
                        ? "Alert Failed"
                        : "Emergency SOS"}
                </h2>

                {showCloseButton && (
                  <button
                    onClick={handleClose}
                    className="rounded-full p-1 transition-colors hover:bg-white/20"
                  >
                    <XCircle className="h-5 w-5" />
                  </button>
                )}
              </div>
            </div>

            <div className="p-6">
              {status === "requesting" && (
                <div className="py-8 text-center">
                  <Loader2 className="mx-auto mb-4 h-12 w-12 animate-spin text-red-600" />
                  <p className="text-gray-600 dark:text-gray-300">
                    Requesting location access...
                  </p>
                </div>
              )}

              {status === "locating" && (
                <div className="py-8 text-center">
                  <div className="relative mx-auto mb-4 h-20 w-20">
                    <div className="absolute inset-0 rounded-full border-4 border-red-200" />
                    <div className="absolute inset-0 animate-spin rounded-full border-4 border-red-600 border-t-transparent" />
                    <MapPin className="absolute top-1/2 left-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 text-red-600" />
                  </div>
                  <p className="font-medium text-gray-600 dark:text-gray-300">
                    Fetching your emergency location...
                  </p>
                  <p className="mt-2 text-sm text-gray-500">
                    Please allow location access when prompted.
                  </p>
                </div>
              )}

              {status === "sending" && (
                <div className="py-8 text-center">
                  <Loader2 className="mx-auto mb-4 h-12 w-12 animate-spin text-blue-600" />
                  <p className="font-medium text-gray-600 dark:text-gray-300">
                    Sending emergency alert...
                  </p>
                  <p className="mt-2 text-sm text-gray-500">
                    Notifying emergency responders.
                  </p>
                </div>
              )}

              {isSuccessLike && locationData && (
                <div className="py-4 text-center">
                  <div
                    className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full ${
                      status === "success" ? "bg-green-100" : "bg-amber-100"
                    }`}
                  >
                    {status === "success" ? (
                      <CheckCircle className="h-10 w-10 text-green-600" />
                    ) : (
                      <AlertTriangle className="h-10 w-10 text-amber-600" />
                    )}
                  </div>

                  <p className="mb-4 text-gray-600 dark:text-gray-300">
                    {status === "success"
                      ? "Your emergency alert has been sent to emergency responders."
                      : "Your emergency alert was saved, but the Mailtrap email notification did not go through."}
                  </p>

                  {status === "warning" && errorMessage && (
                    <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-4 text-left text-sm text-amber-900">
                      {errorMessage}
                    </div>
                  )}

                  <div className="mb-4 rounded-lg bg-gray-100 p-4 text-left dark:bg-gray-800">
                    <p className="mb-2 text-sm text-gray-500">Your Location:</p>
                    <p className="font-mono text-sm text-gray-800 dark:text-gray-200">
                      {locationData.latitude.toFixed(6)},{" "}
                      {locationData.longitude.toFixed(6)}
                    </p>
                    {locationData.accuracy && (
                      <p className="mt-1 text-xs text-gray-500">
                        Accuracy: +/-{Math.round(locationData.accuracy)}m
                      </p>
                    )}
                    {emergencyId && (
                      <p className="mt-2 text-xs text-gray-500">
                        Alert ID: {emergencyId.substring(0, 8)}...
                      </p>
                    )}
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={openMapsLink}
                      className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 font-medium text-white transition-colors hover:bg-blue-700"
                    >
                      <MapPin className="h-4 w-4" />
                      View on Maps
                    </button>
                    <button
                      onClick={handleClose}
                      className="flex-1 rounded-lg bg-gray-200 px-4 py-2 font-medium text-gray-800 transition-colors hover:bg-gray-300 dark:bg-gray-700 dark:text-white dark:hover:bg-gray-600"
                    >
                      Done
                    </button>
                  </div>
                </div>
              )}

              {(status === "error" || status === "denied") && (
                <div className="py-4 text-center">
                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
                    <XCircle className="h-10 w-10 text-red-600" />
                  </div>
                  <p className="mb-4 text-gray-600 dark:text-gray-300">
                    {errorMessage}
                  </p>

                  {status === "denied" && (
                    <div className="mb-4 rounded-lg border border-yellow-200 bg-yellow-50 p-4 text-sm text-yellow-800 dark:border-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-200">
                      <strong>How to enable location:</strong>
                      <br />
                      1. Click the lock icon in the address bar
                      <br />
                      2. Change &quot;Location&quot; to &quot;Allow&quot;
                      <br />
                      3. Refresh and try again
                    </div>
                  )}

                  <div className="flex gap-3">
                    <button
                      onClick={handleRetry}
                      className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 font-medium text-white transition-colors hover:bg-red-700"
                    >
                      <RefreshCw className="h-4 w-4" />
                      Try Again
                    </button>
                    <button
                      onClick={handleClose}
                      className="flex-1 rounded-lg bg-gray-200 px-4 py-2 font-medium text-gray-800 transition-colors hover:bg-gray-300 dark:bg-gray-700 dark:text-white dark:hover:bg-gray-600"
                    >
                      Close
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
