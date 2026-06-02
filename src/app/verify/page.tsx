import { Suspense } from "react";

import AuthLayout from "@/components/AuthLayout";
import VerifyEmailForm from "@/components/VerifyEmailForm";

export default function VerifyPage() {
  return (
    <AuthLayout>
      <h2 className="mb-2 text-center text-2xl font-extrabold text-white sm:text-3xl">
        Verify Your Email
      </h2>
      <p className="mb-6 text-center text-sm text-slate-400 sm:mb-8">
        Enter the verification OTP from Brevo to unlock full ResQ AI access.
      </p>
      <Suspense fallback={<p className="text-center text-sm text-slate-400">Loading verification...</p>}>
        <VerifyEmailForm />
      </Suspense>
    </AuthLayout>
  );
}
