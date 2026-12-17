import type { Metadata } from "next";
import { AuthCard } from "@/components/app/AuthCard";
import { resetTokenInfo } from "@/lib/invite";
import { ResetForm } from "./ResetForm";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: { token?: string } }) {
  const token = searchParams.token ?? "";
  const { valid, invite } = await resetTokenInfo(token);
  return (
    <AuthCard eyebrow="Account" title={valid ? (invite ? "Set your password" : "Choose a new password") : "This link has expired"}>
      {valid ? (
        <ResetForm token={token} />
      ) : (
        <>
          <p className="mt-4 text-[15px] text-white/65 leading-relaxed">Links work once, and only the newest one works. Request a fresh link below and use the newest email.</p>
          <a href="/forgot-password" className="btn-primary mt-7">Request a new link</a>
        </>
      )}
    </AuthCard>
  );
}
