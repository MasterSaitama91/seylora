import type { Metadata } from "next";
import { AuthCard } from "@/components/app/AuthCard";
import { ForgotForm } from "./ForgotForm";

export const metadata: Metadata = { title: "Reset password", robots: { index: false } };

export default function Page() {
  return (
    <AuthCard eyebrow="Account" title="Reset your password">
      <p className="mt-4 text-[15px] text-white/65 leading-relaxed">Enter the email you sign in with and we will send you a secure link to choose a new password.</p>
      <ForgotForm />
    </AuthCard>
  );
}
