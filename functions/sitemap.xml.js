const ORIGIN = "https://torgaitynysy.kz";
const API_ORIGIN = "https://torgai-tynysy-api.guldanaerzhigit.workers.dev";
const latinizeSlug = (value) => String(value || "").toLowerCase()
  .replace(/[әғқңөұүһіжшчцщяюёыйхъьэ]/g, (ch) => ({ә:"a",ғ:"g",қ:"q",ң:"n",ө:"o",ұ:"u",ү:"u",һ:"h",і:"i",ж:"zh",ш:"sh",ч:"ch",ц:"ts",щ:"shch",я:"ya",ю:"yu",ё:"yo",й:"y",ы:"y",х:"kh",ъ:"",ь:"",э:"e",а:"a",б:"b",в:"v",г:"g",д:"d",е:"e",з:"z",и:"i",к:"k",л:"l",м:"m",н:"n",о:"o",п:"p",р:"r",с:"s",т:"t",у:"u",ф:"f"}[ch] || ch))
  .replace(/[^a-z0-9-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
const fixedPaths = ["/", "/news", "/archive", "/about", "/editorial", "/authors", "/gallery", "/videos", "/letters", "/announcements", "/privacy", "/terms", "/contact"];
const xmlEscape = (value) => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");

export async function onRequest(context) {
  const { request, env, next } = context;
  if (request.method !== "GET") return next();
  try {
    const upstream = await env.API.fetch(new Request(new URL("/api/news", API_ORIGIN), { headers: { accept: "application/json" } }));
    if (!upstream.ok) return next();
    const articles = await upstream.json();
    if (!Array.isArray(articles)) return next();

    const urls = new Map(fixedPaths.map((path) => [ORIGIN + path, null]));
    for (const article of articles) {
      if (!article?.slug || !article?.published_at) continue;
      const url = ORIGIN + "/news/" + encodeURIComponent(latinizeSlug(article.slug));
      urls.set(url, article.updated_at || article.published_at || null);
    }
    const entries = [...urls.entries()].map(([url, modified]) =>
      "<url><loc>" + xmlEscape(url) + "</loc>" +
      (modified && !Number.isNaN(Date.parse(modified)) ? "<lastmod>" + new Date(modified).toISOString() + "</lastmod>" : "") +
      "</url>"
    ).join("\n");
    const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + entries + "\n</urlset>";
    return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600" } });
  } catch {
    return next();
  }
}
