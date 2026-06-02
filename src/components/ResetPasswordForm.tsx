"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { apiClient, ApiError } from "@/lib/api-client";

export default function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const initialEmail = searchParams.get("email") ?? "";

  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setEmail(initialEmail);
  }, [initialEmail]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!token && !email.trim()) {
      setError("Email is required.");
      return;
    }
    if (!token && otp.trim().length !== 6) {
      setError("Enter the 6-digit reset OTP from your email.");
      return;
    }
    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await apiClient<{ success: boolean; message: string }>(
        "/api/auth/reset-password",
        {
          method: "POST",
          body: JSON.stringify(
            token
              ? { token, newPassword }
              : { email: email.trim(), otp: otp.trim(), newPassword },
          ),
        },
      );
      setMessage(response.message);
      setOtp("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (submissionError) {
      setError(
        submissionError instanceof ApiError
          ? submissionError.message
          : "Unable to reset password right now.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      {!token ? (
        <>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="operator@resq.app"
            className="w-full rounded-[20px] border border-white/10 bg-slate-950/75 px-4 py-3 text-white placeholder:text-slate-500 outline-none transition focus:border-cyan-300/20"
          />
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={otp}
            onChange={(event) => setOtp(event.target.value.replace(/\D/g, ""))}
            placeholder="6-digit reset OTP"
            className="w-full rounded-[20px] border border-white/10 bg-slate-950/75 px-4 py-3 text-white placeholder:text-slate-500 outline-none transition focus:border-cyan-300/20"
          />
        </>
      ) : null}

      <input
        type="password"
        value={newPassword}
        onChange={(event) => setNewPassword(event.target.value)}
        placeholder="New secure password"
        className="w-full rounded-[20px] border border-white/10 bg-slate-950/75 px-4 py-3 text-white placeholder:text-slate-500 outline-none transition focus:border-cyan-300/20"
      />
      <input
        type="password"
        value={confirmPassword}
        onChange={(event) => setConfirmPassword(event.target.value)}
        placeholder="Confirm new password"
        className="w-full rounded-[20px] border border-white/10 bg-slate-950/75 px-4 py-3 text-white placeholder:text-slate-500 outline-none transition focus:border-cyan-300/20"
      />
      {error ? (
        <p className="rounded-2xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-100">
          {error}
        </p>
      ) : null}
      {message ? (
        <p className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">
          {message}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={
          isSubmitting ||
          !newPassword ||
          !confirmPassword ||
          (!token && (!email.trim() || !otp.trim()))
        }
        className="w-full rounded-full bg-cyan-300 px-5 py-3 font-semibold text-slate-950 transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {isSubmitting ? "Resetting..." : "Reset password"}
      </button>
    </form>
  );
}
