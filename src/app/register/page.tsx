import AuthLayout from "@/components/AuthLayout";
import AuthTabs from "@/components/AuthTabs";
import RegisterForm from "@/components/RegisterForm";

export default function RegisterPage() {
  return (
    <AuthLayout>
      <h2 className="mb-2 text-center text-2xl font-extrabold text-white sm:text-3xl">
        Create ResQ Account
      </h2>
      <p className="mb-6 text-center text-sm text-slate-400 sm:mb-8">
        Join the network and confirm the account with a Brevo verification OTP.
      </p>

      <AuthTabs />

      <RegisterForm />
    </AuthLayout>
  );
}
