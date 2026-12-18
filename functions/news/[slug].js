const ORIGIN = "https://torgaitynysy.kz";
const API_ORIGIN = "https://torgai-tynysy-api.guldanaerzhigit.workers.dev";
const latinizeSlug = (value) => String(value || "").toLowerCase()
  .replace(/[әғқңөұүһіжшчцщяюёыйхъьэ]/g, (ch) => ({ә:"a",ғ:"g",қ:"q",ң:"n",ө:"o",ұ:"u",ү:"u",һ:"h",і:"i",ж:"zh",ш:"sh",ч:"ch",ц:"ts",щ:"shch",я:"ya",ю:"yu",ё:"yo",й:"y",ы:"y",х:"kh",ъ:"",ь:"",э:"e",а:"a",б:"b",в:"v",г:"g",д:"d",е:"e",з:"z",и:"i",к:"k",л:"l",м:"m",н:"n",о:"o",п:"p",р:"r",с:"s",т:"t",у:"u",ф:"f"}[ch] || ch))
  .replace(/[^a-z0-9-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");

const escapeHtml = (value) => String(value ?? "")
  .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;").replaceAll("'", "&#39;");

const toParagraphs = (html) => String(html ?? "")
  .replace(/<!--[\s\S]*?-->/g, " ")
  .replace(/<(script|style|iframe|object|svg)[^>]*>[\s\S]*?<\/\1>/gi, " ")
  .replace(/<\/(p|div|h[1-6]|li|tr|blockquote|section|article)>/gi, "\n")
  .replace(/<br\s*\/?\s*>/gi, "\n")
  .replace(/<[^>]*>/g, " ")
  .replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&")
  .replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&quot;/gi, '"')
  .replace(/&#39;|&apos;/gi, "'")
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
  .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .split(/\n+/).map((line) => line.replace(/\s+/g, " ").trim()).filter(Boolean);

const setMeta = (html, selector, tag) => {
  const pattern = new RegExp("<meta\\s+" + selector + "[^>]*>", "i");
  return pattern.test(html) ? html.replace(pattern, tag) : html.replace("</head>", tag + "\n</head>");
};

export async function onRequest(context) {
  const { request, env, params, next } = context;
  if (request.method !== "GET") return next();

  const slug = String(params.slug || "");
  if (!slug || slug === "." || slug === ".." || slug.includes("/")) return next();

  // Normalize old Cyrillic/URL-encoded slugs before looking up the article.
  // This lets legacy links resolve, then redirect to the canonical Latin URL.
  const normalizedSlug = latinizeSlug(slug);
  if (!normalizedSlug) return next();

  let response;
  try {
    const upstreamUrl = new URL("/api/article/" + encodeURIComponent(normalizedSlug), API_ORIGIN);
    response = await env.API.fetch(new Request(upstreamUrl, { headers: { accept: "application/json" } }));
  } catch {
    return next();
  }
  if (!response.ok) return next();

  let article;
  try { article = await response.json(); } catch { return next(); }
  if (!article || typeof article !== "object" || !article.title || !article.slug) return next();

  const readableSlug = latinizeSlug(article.slug);
  if (slug !== readableSlug) return Response.redirect(ORIGIN + "/news/" + encodeURIComponent(readableSlug), 301);

  const shell = await next();
  if (!shell.ok) return shell;
  let html = await shell.text();

  const canonical = ORIGIN + "/news/" + encodeURIComponent(readableSlug);
  const title = String(article.seo_title || article.title) + " | Торғай тынысы";
  const description = String(article.seo_description || article.excerpt || article.title)
    .replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 300);
  const image = article.cover_url ? new URL(article.cover_url, ORIGIN).href : "";
  const date = String(article.published_at || "");
  const paragraphs = toParagraphs(article.body || article.excerpt || article.title);
  const body = paragraphs.map((line) => "<p>" + escapeHtml(line) + "</p>").join("\n");

  const schema = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: String(article.title),
    description,
    datePublished: date || undefined,
    dateModified: article.updated_at || date || undefined,
    image: image ? [image] : undefined,
    author: { "@type": "Organization", name: "Торғай тынысы" },
    publisher: { "@type": "Organization", name: "Торғай тынысы", url: ORIGIN + "/" },
    mainEntityOfPage: { "@type": "WebPage", "@id": canonical },
    inLanguage: "kk"
  };
  const jsonLd = JSON.stringify(schema).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");

  html = html.replace(/<title>[\s\S]*?<\/title>/i, "<title>" + escapeHtml(title) + "</title>");
  html = setMeta(html, 'name="description"', '<meta name="description" content="' + escapeHtml(description) + '">');
  html = setMeta(html, 'property="og:type"', '<meta property="og:type" content="article">');
  html = setMeta(html, 'property="og:title"', '<meta property="og:title" content="' + escapeHtml(title) + '">');
  html = setMeta(html, 'property="og:description"', '<meta property="og:description" content="' + escapeHtml(description) + '">');
  html = setMeta(html, 'property="og:url"', '<meta property="og:url" content="' + escapeHtml(canonical) + '">');
  if (image) html = setMeta(html, 'property="og:image"', '<meta property="og:image" content="' + escapeHtml(image) + '">');
  html = setMeta(html, 'name="twitter:card"', '<meta name="twitter:card" content="summary_large_image">');
  html = setMeta(html, 'name="twitter:title"', '<meta name="twitter:title" content="' + escapeHtml(title) + '">');
  html = setMeta(html, 'name="twitter:description"', '<meta name="twitter:description" content="' + escapeHtml(description) + '">');
  if (image) html = setMeta(html, 'name="twitter:image"', '<meta name="twitter:image" content="' + escapeHtml(image) + '">');

  html = html.replace(/<link\s+rel="canonical"[^>]*\/?>/i, "");
  html = html.replace(/<script\s+id="article-jsonld"[^>]*>[\s\S]*?<\/script>/i, "");
  html = html.replace("</head>", '<link rel="canonical" href="' + escapeHtml(canonical) + '">\n<script id="article-jsonld" type="application/ld+json">' + jsonLd + "</script>\n</head>");
  html = html.replace(/<main\s+id="seo-prerender"[\s\S]*?<\/main>/i, "");

  const prerender = '<main id="seo-prerender" lang="kk" style="max-width:1120px;margin:32px auto;padding:0 20px;font-family:Arial,sans-serif;line-height:1.7;color:#172b3a"><article><p>' +
    escapeHtml(article.category || "ЖАҢАЛЫҚ") + (date ? " · " + escapeHtml(date) : "") + '</p><h1 style="font-size:2rem;line-height:1.25">' +
    escapeHtml(article.title) + '</h1>' +
    (image ? '<img src="' + escapeHtml(image) + '" alt="' + escapeHtml(article.title) + '" style="max-width:100%;height:auto;border-radius:12px">' : "") +
    '<div>' + body + '</div><p><a href="/news">Жаңалықтарға оралу</a></p></article></main>';
  html = html.replace('<div id="root"></div>', prerender + '\n<div id="root"></div>');

  const headers = new Headers(shell.headers);
  headers.set("content-type", "text/html; charset=utf-8");
  headers.set("cache-control", "public, max-age=60, s-maxage=300, stale-while-revalidate=600");
  return new Response(html, { status: 200, headers });
}
