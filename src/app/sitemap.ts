import type { MetadataRoute } from "next";
import { POSTS } from "@/content/blog";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const pages = ["", "/blog", "/privacy", "/terms", "/community-guidelines"].map((p) => ({ url: `${base}${p}` }));
  const posts = POSTS.map((p) => ({ url: `${base}/blog/${p.slug}`, lastModified: p.date }));
  return [...pages, ...posts];
}
