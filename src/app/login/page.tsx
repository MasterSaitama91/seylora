import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Logo } from "@/components/ui/Logo";
import { LoginForm } from "./LoginForm";
import { getSessionUser, homeFor } from "@/lib/auth";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: { denied?: string; reset?: string } }) {
  const u = await getSessionUser();
  if (u && !searchParams.denied) redirect(homeFor(u));
  return (
    <main className="min-h-screen grid lg:grid-cols-[1.1fr_1fr]">
      <div className="hidden lg:flex relative isolate overflow-hidden p-12 flex-col justify-between">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/hero/facets.webp" alt="" className="absolute inset-0 -z-20 h-full w-full object-cover animate-kb" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,rgba(6,10,19,0.92)_8%,rgba(6,10,19,0.35)_55%,rgba(6,10,19,0.6)_100%)]" />
        <Logo size={44} withTagline />
        <div>
          <p className="eyebrow">Trade desk</p>
          <p className="mt-5 font-display text-[44px] leading-[1.05] text-white max-w-[16ch]">One sheet per supplier. One price per retailer. <span className="hl">One record per stone.</span></p>
          <p className="mt-6 text-[13px] text-white/60">Supplier, retailer and administrator accounts sign in here.</p>
        </div>
      </div>
      <div className="flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-[440px] glass p-8 lg:p-10">
          <div className="lg:hidden mb-8"><Logo /></div>
          <p className="eyebrow">Welcome back</p>
          <h1 className="mt-4 font-display font-medium text-[38px] leading-none text-white">Sign in</h1>
          {searchParams.denied && <p className="mt-4 status-danger">Your account cannot open that area.</p>}
          {searchParams.reset && <p className="mt-4 status-ok">Password updated. Sign in with your new password.</p>}
          <LoginForm />
          <p className="mt-8 text-[14px] text-white/60">No account? <a href="/apply/retailer" className="text-goldl underline underline-offset-4">Apply as a retailer</a> or <a href="/apply/supplier" className="text-goldl underline underline-offset-4">as a supplier</a>.</p>
        </div>
      </div>
    </main>
  );
}
