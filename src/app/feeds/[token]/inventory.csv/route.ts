import { serveFeed, FeedError } from "@/lib/csv-feed";

export const dynamic = "force-dynamic";

/** Live CSV inventory feed for one approved retailer. See src/lib/csv-feed.ts. */
export async function GET(_req: Request, { params }: { params: { token: string } }) {
  try {
    const f = await serveFeed(params.token);
    return new Response(f.csv, {
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": `inline; filename="seylora-inventory-${f.orgSlug}.csv"`,
        "cache-control": "no-store",
        "last-modified": f.generatedAt.toUTCString(),
        "x-feed-rows": String(f.rows),
        "x-robots-tag": "noindex, nofollow",
      },
    });
  } catch (e) {
    const status = e instanceof FeedError ? e.status : 500;
    if (!(e instanceof FeedError)) console.error("[csv-feed]", e);
    return new Response((e instanceof FeedError ? e.message : "Feed temporarily unavailable") + "\n", { status, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex, nofollow", ...(status === 429 ? { "retry-after": "60" } : {}) } });
  }
}
