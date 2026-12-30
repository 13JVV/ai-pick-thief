// 사이트맵: 모임, 카테고리, 질문, 카테고리별 상위 10 브랜드. 주간 데이터가 바뀌면 따라 바뀐다.
import type { MetadataRoute } from "next";
import { GATHERINGS } from "@/lib/bag";
import { KIND } from "@/lib/keep";
import { TOP_N } from "@/lib/server/lookup";
import { loadAnswers, loadSnapshot } from "@/lib/server/snapshot-service";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [snap, now] = await Promise.all([loadSnapshot().then((x) => x.snap).catch(() => null), loadAnswers().then((x) => x.now).catch(() => null)]);
  const at = now?.syncedAt ?? snap?.syncedAt;
  const url = (path: string, priority: number): MetadataRoute.Sitemap[number] => ({ url: siteUrl + path, changeFrequency: "weekly", priority, ...(at ? { lastModified: at } : {}) });
  const brands = new Set((snap?.categories ?? []).flatMap((c) => c.brands.filter((b) => b.rank <= TOP_N).map((b) => b.slug)));
  return [
    url("/", 1),
    ...(now?.gifts ?? []).filter((g) => KIND[g.slug]).map((g) => url(`/gift/${g.slug}`, 0.9)),
    url("/hole", 0.8),
    ...GATHERINGS.map((g) => url(`/gather/${g.id}`, 0.9)),
    url("/facts", 0.9),
    url("/tycoon", 0.7),
    url("/about", 0.4),
    ...(snap?.categories ?? []).map((c) => url(`/c/${c.key}`, 0.7)),
    ...(now?.questions ?? []).map((q) => url(`/q/${q.slug}`, 0.6)),
    ...[...brands].map((s) => url(`/b/${encodeURIComponent(s)}`, 0.4)),
  ];
}
