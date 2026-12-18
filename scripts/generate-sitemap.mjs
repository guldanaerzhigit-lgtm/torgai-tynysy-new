import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
const origin = "https://torgaitynysy.kz";
const latinizeSlug = (value) => String(value || "").toLowerCase()
  .replace(/[әғқңөұүһіжшчцщяюёыйхъьэ]/g, (ch) => ({ә:"a",ғ:"g",қ:"q",ң:"n",ө:"o",ұ:"u",ү:"u",һ:"h",і:"i",ж:"zh",ш:"sh",ч:"ch",ц:"ts",щ:"shch",я:"ya",ю:"yu",ё:"yo",й:"y",ы:"y",х:"kh",ъ:"",ь:"",э:"e",а:"a",б:"b",в:"v",г:"g",д:"d",е:"e",з:"z",и:"i",к:"k",л:"l",м:"m",н:"n",о:"o",п:"p",р:"r",с:"s",т:"t",у:"u",ф:"f"}[ch] || ch))
  .replace(/[^a-z0-9-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
const fixedPaths = ["/", "/news", "/archive", "/about", "/editorial", "/authors", "/gallery", "/videos", "/letters", "/announcements", "/privacy", "/terms", "/contact"];
const escapeHtml = (v) => String(v ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
const plainText = (html) => String(html ?? "")
  .replace(/<!--[\s\S]*?-->/g, " ")
  .replace(/<(script|style|iframe|object|svg)[^>]*>[\s\S]*?<\/\1>/gi, " ")
  .replace(/<\/(p|div|h[1-6]|li|tr|blockquote|section|article)>/gi, "\n")
  .replace(/<br\s*\/?\s*>/gi, "\n")
  .replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&")
  .replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&quot;/gi, '"')
  .replace(/&#39;|&apos;/gi, "'")
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
  .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .split(/\n+/).map((s) => s.replace(/\s+/g, " ").trim()).filter(Boolean);
const safeJson = (v) => JSON.stringify(v).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
async function getJson(url) {
  const r = await fetch(url, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(url + " returned " + r.status);
  return r.json();
}
const template = await readFile(join("dist", "index.html"), "utf8");
let articles = [];
try {
  const rows = await getJson(origin + "/api/news");
  if (!Array.isArray(rows)) throw new Error("News API response is not an array");
  articles = rows.filter((a) => a?.slug && a?.published_at);
  console.log("SEO: " + articles.length + " published articles found.");
} catch (error) {
  console.warn("SEO: live article list unavailable; only fixed URLs will be added.", error);
}
const urls = new Map(fixedPaths.map((p) => [origin + p, null]));
let generated = 0;
for (let i = 0; i < articles.length; i += 8) {
  await Promise.all(articles.slice(i, i + 8).map(async (summary) => {
    const slug = String(summary.slug);
    let article = summary;
    try {
      const detail = await getJson(origin + "/api/article/" + encodeURIComponent(slug));
      if (detail && typeof detail === "object") article = { ...summary, ...detail };
    } catch (error) {
      console.warn("SEO: detail fetch failed for " + slug + "; using listing data.", error);
    }
    const readableSlug = latinizeSlug(slug);
    const canonical = origin + "/news/" + encodeURIComponent(readableSlug);
    const articleTitle = String(article.seo_title || article.title || "Жаңалық");
    const title = articleTitle + " | Торғай тынысы";
    const description = String(article.seo_description || article.excerpt || article.title || "Торғай тынысы жаңалығы").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 300);
    const imageUrl = article.cover_url ? new URL(article.cover_url, origin).href : "";
    const paragraphs = plainText(article.body || article.excerpt || article.title);
    const bodyHtml = paragraphs.map((p) => "<p>" + escapeHtml(p) + "</p>").join("\n");
    const date = String(article.published_at || "");
    const schema = {
      "@context": "https://schema.org", "@type": "NewsArticle",
      headline: String(article.title || articleTitle), description,
      datePublished: date || undefined, dateModified: article.updated_at || date || undefined,
      image: imageUrl ? [imageUrl] : undefined,
      author: { "@type": "Organization", name: "Торғай тынысы" },
      publisher: { "@type": "Organization", name: "Торғай тынысы", url: origin + "/" },
      mainEntityOfPage: { "@type": "WebPage", "@id": canonical }, inLanguage: "kk"
    };
    let html = template;
    html = html.replace(/<title>[\s\S]*?<\/title>/i, "<title>" + escapeHtml(title) + "</title>");
    html = html.replace(/<meta\s+name="description"[^>]*>/i, '<meta name="description" content="' + escapeHtml(description) + '">');
    html = html.replace(/<meta\s+property="og:type"[^>]*>/i, '<meta property="og:type" content="article">');
    html = html.replace(/<meta\s+property="og:title"[^>]*>/i, '<meta property="og:title" content="' + escapeHtml(title) + '">');
    html = html.replace(/<meta\s+property="og:description"[^>]*>/i, '<meta property="og:description" content="' + escapeHtml(description) + '">');
    html = html.replace(/<meta\s+property="og:url"[^>]*>/i, '<meta property="og:url" content="' + escapeHtml(canonical) + '">');
    if (imageUrl) html = html.replace(/<meta\s+property="og:image"[^>]*>/i, '<meta property="og:image" content="' + escapeHtml(imageUrl) + '">');
    html = html.replace("</head>", '<link rel="canonical" href="' + escapeHtml(canonical) + '">\n<script id="article-jsonld" type="application/ld+json">' + safeJson(schema) + "</script>\n</head>");
    const prerender = '<main id="seo-prerender" lang="kk" style="max-width:1120px;margin:32px auto;padding:0 20px;font-family:Arial,sans-serif;line-height:1.7;color:#172b3a"><article><p>' +
      escapeHtml(article.category || "ЖАҢАЛЫҚ") + (date ? " · " + escapeHtml(date) : "") + '</p><h1 style="font-size:2rem;line-height:1.25">' +
      escapeHtml(article.title || articleTitle) + '</h1>' +
      (imageUrl ? '<img src="' + escapeHtml(imageUrl) + '" alt="' + escapeHtml(article.title || "") + '" style="max-width:100%;height:auto;border-radius:12px">' : "") +
      '<div>' + bodyHtml + '</div><p><a href="/news">Жаңалықтарға оралу</a></p></article></main>';
    html = html.replace('<div id="root"></div>', prerender + '\n    <div id="root"></div>');
    const dir = join("dist", "news", readableSlug);
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, "index.html"), html, "utf8");
    urls.set(canonical, article.updated_at || date || null);
    generated++;
  }));
}
const urlRows = [...urls.entries()].map(([url, lastmod]) => "  <url><loc>" + escapeHtml(url) + "</loc>" + (lastmod && !Number.isNaN(Date.parse(lastmod)) ? "<lastmod>" + new Date(lastmod).toISOString() + "</lastmod>" : "") + "</url>").join("\n");
const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urlRows + "\n</urlset>\n";
await writeFile(join("dist", "sitemap.xml"), xml, "utf8");
console.log("SEO: generated " + generated + " prerendered articles; sitemap contains " + urls.size + " URLs.");
