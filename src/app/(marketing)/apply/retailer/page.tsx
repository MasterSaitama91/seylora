import type { Metadata } from "next";
import { MarketingShell } from "@/components/marketing/Shell";
import { PageIntro, Section } from "@/components/marketing/Editorial";
import { ApplyForm } from "@/components/marketing/ApplyForm";
import { applyRetailer } from "@/app/actions/apply";

export const metadata: Metadata = { title: "Apply for retail access", description: "Apply for trade access to the catalog, pricing and API.", robots: { index: false, follow: true } };

export default function Page() {
  return (
    <MarketingShell>
      <PageIntro title="Apply for retail access" lede="For jewelers, e-commerce merchants and designers who buy loose stones for resale. We verify that you are a trade buyer before enabling prices and the API." crumbs={[["/for-retailers", "For retailers"], ["/apply/retailer", "Apply"]]} />
      <Section className="pt-0 max-w-[900px]">
        <ApplyForm action={applyRetailer} submitLabel="Send application" fields={[
          { name: "name", label: "Your name", required: true, autoComplete: "name" },
          { name: "email", label: "Work email", type: "email", required: true, autoComplete: "email" },
          { name: "password", label: "Password", type: "password", required: true, hint: "At least 10 characters.", autoComplete: "new-password" },
          { name: "phone", label: "Phone", autoComplete: "tel" },
          { name: "company", label: "Business name", required: true, autoComplete: "organization" },
          { name: "country", label: "Country", required: true, autoComplete: "country-name" },
          { name: "city", label: "City", autoComplete: "address-level2" },
          { name: "website", label: "Website", required: false, hint: "Where you sell; helps us verify you quickly." },
          { name: "businessType", label: "Business type", required: true, options: ["Online jeweler", "Brick-and-mortar jeweler", "Designer / bench jeweler", "Wholesaler", "Other"] },
          { name: "platform", label: "E-commerce platform", options: ["Shopify", "WooCommerce", "Magento", "BigCommerce", "Custom", "None yet"] },
          { name: "taxId", label: "Business registration or tax ID", hint: "Optional now; may be required before first order." },
          { name: "monthlyVolume", label: "Expected monthly sourcing (USD)", options: ["Under 5,000", "5,000 to 25,000", "25,000 to 100,000", "Over 100,000"] },
          { name: "useCase", label: "How you plan to use the catalog or API", textarea: true },
        ]} />
      </Section>
    </MarketingShell>
  );
}
