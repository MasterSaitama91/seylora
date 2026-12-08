import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import { ChatWidget } from "./ChatWidget";
import { chatEnabled } from "@/lib/chatbot";

// The header is fixed glass; heroes pull themselves up under it with -mt-[76px].
// The chat assistant appears only when an OpenAI key is saved and the chat switch is on (Admin > Settings).
export async function MarketingShell({ children }: { children: React.ReactNode }) {
  const chat = await chatEnabled().catch(() => false);
  return (
    <>
      <SiteHeader />
      <main id="main" className="pt-[76px]">{children}</main>
      <SiteFooter />
      {chat && <ChatWidget />}
    </>
  );
}
