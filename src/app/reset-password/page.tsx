import { Suspense } from "react";

import AuthLayout from "@/components/AuthLayout";
import ResetPasswordForm from "@/components/ResetPasswordForm";

export default function ResetPasswordPage() {
  return (
    <AuthLayout>
      <h2 className="mb-2 text-center text-2xl font-extrabold text-white sm:text-3xl">
        Reset Password
      </h2>
      <p className="mb-6 text-center text-sm text-slate-400 sm:mb-8">
        Enter the reset OTP from your email and choose a new password.
      </p>
      <Suspense fallback={<p className="text-center text-sm text-slate-400">Loading reset form...</p>}>
        <ResetPasswordForm />
      </Suspense>
    </AuthLayout>
  );
}
