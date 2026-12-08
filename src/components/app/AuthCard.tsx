import { Logo } from "@/components/ui/Logo";

/** Centered glass card on the sapphire facets art, used by password reset screens. */
export function AuthCard({ eyebrow, title, children }: { eyebrow: string; title: string; children: React.ReactNode }) {
  return (
    <main className="relative isolate min-h-screen flex items-center justify-center p-6">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/hero/facets.webp" alt="" className="absolute inset-0 -z-20 h-full w-full object-cover opacity-40" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(800px_500px_at_50%_40%,rgba(6,10,19,0.55),rgba(6,10,19,0.95))]" />
      <div className="w-full max-w-[460px] glass p-8 lg:p-10">
        <Logo />
        <p className="eyebrow mt-10">{eyebrow}</p>
        <h1 className="mt-4 font-display font-medium text-[36px] leading-[1.05] text-white">{title}</h1>
        {children}
      </div>
    </main>
  );
}
