"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { apiClient, ApiError } from "@/lib/api-client";

export default function VerifyEmailForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const initialEmail = searchParams.get("email") ?? "";

  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState("");
  const [resendMessage, setResendMessage] = useState("");

  useEffect(() => {
    setEmail(initialEmail);
  }, [initialEmail]);

  async function handleVerify() {
    if (!token && (!email.trim() || otp.trim().length !== 6)) {
      setStatus("error");
      setMessage("Enter your email and the 6-digit verification OTP.");
      return;
    }

    if (token === "" && email.trim() === "") {
      setStatus("error");
      setMessage("Verification details are missing.");
      return;
    }

    setIsLoading(true);
    setStatus("idle");
    setMessage("");

    try {
      await apiClient<{ success: boolean; message: string }>("/api/auth/verify", {
        method: "POST",
        body: JSON.stringify(
          token
            ? { token }
            : {
                email: email.trim(),
                otp: otp.trim(),
              },
        ),
      });
      setStatus("success");
      setMessage("Your email has been verified successfully.");
    } catch (error) {
      setStatus("error");
      setMessage(
        error instanceof ApiError
          ? error.message
          : "Unable to verify email at the moment.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function handleResend() {
    setResendMessage("");
    try {
      const response = await apiClient<{ success: boolean; message: string }>(
        "/api/auth/resend-verification",
        {
          method: "POST",
          body: JSON.stringify({ email: email.trim() }),
        },
      );
      setResendMessage(response.message);
    } catch (error) {
      setResendMessage(
        error instanceof ApiError ? error.message : "Unable to resend verification.",
      );
    }
  }

  return (
    <div className="space-y-4">
      {!token ? (
        <>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="your-email@resq.app"
            className="w-full rounded-[14px] border border-white/10 bg-slate-950/75 px-4 py-3 text-white placeholder:text-slate-500 outline-none transition focus:border-cyan-300/20"
          />
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={otp}
            onChange={(event) => setOtp(event.target.value.replace(/\D/g, ""))}
            placeholder="6-digit verification OTP"
            className="w-full rounded-[14px] border border-white/10 bg-slate-950/75 px-4 py-3 text-white placeholder:text-slate-500 outline-none transition focus:border-cyan-300/20"
          />
        </>
      ) : null}

      <button
        onClick={handleVerify}
        disabled={isLoading || (!token && (!email.trim() || otp.trim().length !== 6))}
        className="w-full rounded-full bg-cyan-300 px-5 py-3 font-semibold text-slate-950 transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {isLoading ? "Verifying..." : "Verify Email"}
      </button>

      {message ? (
        <p
          className={`rounded-2xl px-4 py-3 text-sm ${
            status === "success"
              ? "border border-emerald-400/30 bg-emerald-500/10 text-emerald-100"
              : "border border-red-400/30 bg-red-500/10 text-red-100"
          }`}
        >
          {message}
        </p>
      ) : null}

      <div className="space-y-3 rounded-2xl border border-white/10 bg-slate-950/40 p-4">
        <p className="text-sm text-slate-300">Need a new verification OTP?</p>
        <button
          onClick={handleResend}
          disabled={!email.trim()}
          className="w-full rounded-full border border-white/10 px-5 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Resend verification OTP
        </button>
        {resendMessage ? <p className="text-xs text-slate-300">{resendMessage}</p> : null}
      </div>
    </div>
  );
}
