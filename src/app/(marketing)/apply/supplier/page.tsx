import type { Metadata } from "next";
import { MarketingShell } from "@/components/marketing/Shell";
import { PageIntro, Section } from "@/components/marketing/Editorial";
import { ApplyForm } from "@/components/marketing/ApplyForm";
import { applySupplier } from "@/app/actions/apply";

export const metadata: Metadata = { title: "Apply as a supplier", description: "Apply to list sapphire and ruby inventory on the platform.", robots: { index: false, follow: true } };

export default function Page() {
  return (
    <MarketingShell>
      <PageIntro title="Apply as a supplier" lede="Tell us about your business. Approval is manual; after it, you connect one inventory sheet and we take it from there." crumbs={[["/for-suppliers", "For suppliers"], ["/apply/supplier", "Apply"]]} />
      <Section className="pt-0 max-w-[900px]">
        <ApplyForm action={applySupplier} submitLabel="Send application" fields={[
          { name: "name", label: "Your name", required: true, autoComplete: "name" },
          { name: "email", label: "Email", type: "email", required: true, autoComplete: "email" },
          { name: "password", label: "Password", type: "password", required: true, hint: "At least 10 characters. Used to sign in to your supplier dashboard.", autoComplete: "new-password" },
          { name: "phone", label: "Phone (with country code)", autoComplete: "tel" },
          { name: "company", label: "Business name", required: true, autoComplete: "organization" },
          { name: "country", label: "Country", required: true, autoComplete: "country-name" },
          { name: "city", label: "City", autoComplete: "address-level2" },
          { name: "website", label: "Website or Instagram", hint: "Optional" },
          { name: "specialties", label: "What you supply", required: true, hint: "e.g. blue sapphire, padparadscha, ruby" },
          { name: "years", label: "Years in business" },
          { name: "inventorySize", label: "Approximate number of stones in stock" },
          { name: "channels", label: "How you sell today", textarea: true },
        ]} />
      </Section>
    </MarketingShell>
  );
}
