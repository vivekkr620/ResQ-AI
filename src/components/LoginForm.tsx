"use client";

import type { FormEvent } from "react";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";

import { apiClient, ApiError } from "@/lib/api-client";
import { getAvatarInitials, writeAuthSession } from "@/lib/authSession";

type LoginStepResponse = {
  success: boolean;
  message: string;
  data: {
    email: string;
    nextStep: "login_otp" | "verify_email";
  };
};

type LoginVerifyResponse = {
  success: boolean;
  data: {
    token: string;
    user: {
      id: string;
      name: string;
      email: string;
      role: string;
      isVerified: boolean;
    };
  };
};

function formatRole(role: string) {
  return role.charAt(0).toUpperCase() + role.slice(1).toLowerCase();
}

export default function LoginForm() {
  const [role, setRole] = useState("Citizen");
  const [stage, setStage] = useState<"credentials" | "otp">("credentials");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "/";

  async function handleCredentialSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setIsSubmitting(true);

    try {
      const response = await apiClient<LoginStepResponse>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      if (response.data.nextStep === "verify_email") {
        startTransition(() => {
          router.push(`/verify?email=${encodeURIComponent(response.data.email)}`);
        });
        return;
      }

      setStage("otp");
      setMessage(response.message);
    } catch (submissionError) {
      setError(
        submissionError instanceof ApiError
          ? submissionError.message
          : "Unable to sign in right now",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleOtpSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const response = await apiClient<LoginVerifyResponse>(
        "/api/auth/login/verify-otp",
        {
          method: "POST",
          body: JSON.stringify({
            email: email.trim(),
            otp: otp.trim(),
          }),
        },
      );

      const user = response.data.user;
      writeAuthSession({
        userId: user.id,
        token: response.data.token,
        displayName: user.name || "ResQ User",
        email: user.email,
        role: formatRole(user.role),
        avatar: getAvatarInitials(user.name || "ResQ User"),
        teamId: null,
      });

      startTransition(() => {
        router.push(nextUrl);
      });
    } catch (submissionError) {
      setError(
        submissionError instanceof ApiError
          ? submissionError.message
          : "Unable to verify your login OTP right now",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function resendLoginOtp() {
    setError("");
    setMessage("");
    setIsSubmitting(true);

    try {
      const response = await apiClient<LoginStepResponse>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });
      setMessage(response.message);
      setOtp("");
    } catch (submissionError) {
      setError(
        submissionError instanceof ApiError
          ? submissionError.message
          : "Unable to resend the login OTP right now",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (stage === "otp") {
    return (
      <form className="space-y-6" onSubmit={handleOtpSubmit}>
        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-200">
            Login OTP
          </label>
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={otp}
            onChange={(event) => setOtp(event.target.value.replace(/\D/g, ""))}
            placeholder="Enter the 6-digit OTP"
            className="w-full rounded-[20px] border border-white/10 bg-slate-950/75 px-4 py-3 text-white placeholder:text-slate-500 outline-none transition focus:border-cyan-300/20"
          />
          <p className="mt-2 text-xs text-slate-500">
            We sent the OTP to `{email.trim()}` using Brevo.
          </p>
        </div>

        {message ? (
          <p className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">
            {message}
          </p>
        ) : null}

        {error ? (
          <p className="rounded-2xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-100">
            {error}
          </p>
        ) : null}

        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => {
              setStage("credentials");
              setOtp("");
              setMessage("");
              setError("");
            }}
            className="w-full rounded-full border border-white/10 px-5 py-3 font-semibold text-slate-200 transition hover:bg-white/10"
          >
            Back
          </button>
          <button
            type="submit"
            disabled={isPending || isSubmitting || otp.trim().length !== 6}
            className="w-full rounded-full bg-cyan-300 px-5 py-3 font-semibold text-slate-950 transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isPending || isSubmitting ? "Verifying..." : "Verify OTP"}
          </button>
        </div>

        <button
          type="button"
          onClick={resendLoginOtp}
          disabled={isSubmitting}
          className="w-full rounded-full border border-white/10 px-5 py-3 text-sm font-semibold text-slate-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Resend login OTP
        </button>
      </form>
    );
  }

  return (
    <form className="space-y-6" onSubmit={handleCredentialSubmit}>
      <div>
        <label className="mb-2 block text-sm font-semibold text-slate-200">
          Email
        </label>
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="operator@resq.app"
          className="w-full rounded-[20px] border border-white/10 bg-slate-950/75 px-4 py-3 text-white placeholder:text-slate-500 outline-none transition focus:border-cyan-300/20"
        />
      </div>

      <div className="text-right">
        <Link
          href="/forgot-password"
          className="text-xs text-cyan-200 transition hover:text-cyan-100"
        >
          Forgot password?
        </Link>
      </div>

      <div>
        <label className="mb-2 block text-sm font-semibold text-slate-200">
          Password
        </label>
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Enter your secure passphrase"
          className="w-full rounded-[20px] border border-white/10 bg-slate-950/75 px-4 py-3 text-white placeholder:text-slate-500 outline-none transition focus:border-cyan-300/20"
        />
      </div>

      <div>
        <p className="mb-3 text-sm font-semibold text-slate-200">Role</p>
        <div className="flex flex-wrap gap-2">
          {["Citizen", "Volunteer", "Authority"].map((entry) => {
            const selected = role === entry;

            return (
              <button
                key={entry}
                type="button"
                onClick={() => setRole(entry)}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                  selected
                    ? "bg-cyan-300 text-slate-950"
                    : "border border-white/10 bg-white/6 text-slate-300"
                }`}
              >
                {entry}
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-slate-500">
          After password validation, we&apos;ll send a Brevo OTP to finish login securely.
        </p>
      </div>

      {message ? (
        <p className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">
          {message}
        </p>
      ) : null}

      {error ? (
        <p className="rounded-2xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-100">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isPending || isSubmitting || !email.trim() || !password.trim()}
        className="w-full rounded-full bg-cyan-300 px-5 py-3 font-semibold text-slate-950 transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {isPending || isSubmitting ? "Sending OTP..." : "Send Login OTP"}
      </button>
    </form>
  );
}
