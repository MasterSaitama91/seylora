import { InboxView } from "@/components/app/InboxView";

export const dynamic = "force-dynamic";

export default function Page({ searchParams }: { searchParams: { folder?: string; q?: string } }) {
  return <InboxView folder={searchParams.folder ?? "inbox"} q={(searchParams.q ?? "").trim().slice(0, 100)} />;
}
