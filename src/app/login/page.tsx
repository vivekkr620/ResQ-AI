import AuthLayout from "@/components/AuthLayout";
import AuthTabs from "@/components/AuthTabs";
import LoginForm from "@/components/LoginForm";

export default function LoginPage() {
  return (
    <AuthLayout>
      <h2 className="mb-2 text-center text-2xl font-extrabold text-white sm:text-3xl">
        Login to ResQ
      </h2>
      <p className="mb-6 text-center text-sm text-slate-400 sm:mb-8">
        Welcome back. Authenticate with your password and Brevo OTP to open the live response network.
      </p>

      <AuthTabs />

      <LoginForm />
    </AuthLayout>
  );
}
