"use client";

import type { FormEvent } from "react";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { apiClient, ApiError } from "@/lib/api-client";

type RegisterResponse = {
  success: boolean;
  message: string;
  data: {
    email: string;
    nextStep: "verify_email";
  };
};

export default function RegisterForm() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setInfo("");
    setIsSubmitting(true);

    try {
      const response = await apiClient<RegisterResponse>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name: fullName.trim() || "ResQ User",
          email: email.trim(),
          password,
          role: "citizen",
        }),
      });

      setInfo(response.message);
      startTransition(() => {
        router.push(`/verify?email=${encodeURIComponent(response.data.email)}`);
      });
    } catch (submissionError) {
      setError(
        submissionError instanceof ApiError
          ? submissionError.message
          : "Unable to create the account right now",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="space-y-6" onSubmit={handleSubmit}>
      <div>
        <label className="mb-2 block text-sm font-semibold text-slate-200">
          Full name
        </label>
        <input
          type="text"
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          placeholder="Your name"
          className="w-full rounded-[20px] border border-white/10 bg-slate-950/75 px-4 py-3 text-white placeholder:text-slate-500 outline-none transition focus:border-cyan-300/20"
        />
      </div>

      <div>
        <label className="mb-2 block text-sm font-semibold text-slate-200">
          Email
        </label>
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="volunteer@resq.app"
          className="w-full rounded-[20px] border border-white/10 bg-slate-950/75 px-4 py-3 text-white placeholder:text-slate-500 outline-none transition focus:border-cyan-300/20"
        />
      </div>

      <div>
        <label className="mb-2 block text-sm font-semibold text-slate-200">
          Password
        </label>
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Create a secure passphrase"
          className="w-full rounded-[20px] border border-white/10 bg-slate-950/75 px-4 py-3 text-white placeholder:text-slate-500 outline-none transition focus:border-cyan-300/20"
        />
      </div>

      {error ? (
        <p className="rounded-2xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-100">
          {error}
        </p>
      ) : null}

      {info ? (
        <p className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">
          {info}
        </p>
      ) : null}

      <p className="text-xs text-slate-400">
        We&apos;ll send a Brevo-powered verification OTP after signup so you can activate the account.
      </p>

      <button
        type="submit"
        disabled={
          isPending ||
          isSubmitting ||
          !fullName.trim() ||
          !email.trim() ||
          !password.trim()
        }
        className="w-full rounded-full bg-cyan-300 px-5 py-3 font-semibold text-slate-950 transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {isPending || isSubmitting ? "Creating profile..." : "Create Access Profile"}
      </button>
    </form>
  );
}
