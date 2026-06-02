import AuthLayout from "@/components/AuthLayout";
import ForgotPasswordForm from "@/components/ForgotPasswordForm";

export default function ForgotPasswordPage() {
  return (
    <AuthLayout>
      <h2 className="mb-2 text-center text-2xl font-extrabold text-white sm:text-3xl">
        Forgot Password
      </h2>
      <p className="mb-6 text-center text-sm text-slate-400 sm:mb-8">
        Enter your account email to receive a secure reset OTP.
      </p>
      <ForgotPasswordForm />
    </AuthLayout>
  );
}
