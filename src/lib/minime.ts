import { config } from "../config";
import { Post } from "../types";

/** Turns one Minime API item into a site Post. Returns null if the item is malformed. */
export function minimeToPost(item: any, sectionId: string): Post | null {
  if (!item || typeof item.slug !== "string" || typeof item.title !== "string" || !item.slug || !item.title) return null;
  if (!/^[\w-]+$/.test(item.slug)) return null; // slug ends up in URLs
  const body = typeof item.bodyMd === "string" ? item.bodyMd : "";
  const excerpt = typeof item.excerpt === "string" ? item.excerpt : "";
  const date = typeof item.publishedAt === "string" && !isNaN(Date.parse(item.publishedAt)) ? item.publishedAt : null;
  return {
    id: `minime-${item.slug}`,
    sectionId,
    folderId: null,
    title: item.title,
    slug: item.slug,
    content: body || excerpt,
    excerpt,
    tags: Array.isArray(item.tags) ? item.tags.filter((t: unknown) => typeof t === "string") : [],
    status: "published",
    scheduledAt: null,
    publishedAt: date,
    coverImage: null,
    links: [],
    createdAt: date,
    updatedAt: date,
    source: "minime",
  };
}

/** Fetches all Minime articles with their full bodies. Never throws: on any failure the site just shows its own posts. */
export async function fetchMinimePosts(sectionId: string): Promise<Post[]> {
  const { enabled, proxyPath } = config.minime;
  if (!enabled) return [];
  try {
    const res = await fetch(proxyPath);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const list = await res.json();
    if (!Array.isArray(list)) throw new Error("expected an array");

    // shortcut: one request per article for the body; fine for tens of posts, add a bulk endpoint on Minime if it grows.
    const full = await Promise.all(
      list.map(async (item: any) => {
        if (typeof item?.slug !== "string") return item;
        try {
          const r = await fetch(`${proxyPath}/${encodeURIComponent(item.slug)}`);
          return r.ok ? { ...item, ...(await r.json()) } : item;
        } catch {
          return item; // fall back to the excerpt
        }
      })
    );
    return full.map((i) => minimeToPost(i, sectionId)).filter((p): p is Post => p !== null);
  } catch (err) {
    console.warn("Could not load Minime articles:", err);
    return [];
  }
}
