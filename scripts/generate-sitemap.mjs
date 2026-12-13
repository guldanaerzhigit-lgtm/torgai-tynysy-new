import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const origin = "https://torgaitynysy.kz";
const fixedPaths = ["/", "/news", "/archive", "/about", "/editorial", "/authors", "/gallery", "/videos", "/letters", "/announcements", "/privacy", "/terms", "/contact"];
let articles = [];
try {
  const response = await fetch(origin + "/api/news", { headers: { accept: "application/json" }, signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error("Public news API returned " + response.status);
  const data = await response.json();
  if (!Array.isArray(data)) throw new Error("Public news API did not return an article list");
  articles = data;
  console.log("Sitemap: included " + articles.length + " published articles.");
} catch (error) {
  console.warn("Sitemap: could not fetch live articles; publishing fixed public pages only.", error);
}

const escapeXml = (value) => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");
const urls = new Map();
for (const path of fixedPaths) urls.set(origin + path, null);
for (const article of articles) {
  if (!article?.slug || !article?.published_at) continue;
  const url = origin + "/news/" + encodeURIComponent(article.slug);
  const modified = article.updated_at || article.published_at;
  urls.set(url, modified);
}
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...urls.entries()].map(([url, lastmod]) => `  <url><loc>${escapeXml(url)}</loc>${lastmod && !Number.isNaN(Date.parse(lastmod)) ? `<lastmod>${new Date(lastmod).toISOString()}</lastmod>` : ""}</url>`).join("\n")}
</urlset>
`;
await mkdir("dist", { recursive: true });
await writeFile(join("dist", "sitemap.xml"), xml, "utf8");
console.log("Sitemap generated with " + urls.size + " URLs.");
