export async function onRequest({ request, env }) {
  const incoming = new URL(request.url);
  const upstream = new URL(incoming.pathname + incoming.search, "https://torgai-tynysy-api.guldanaerzhigit.workers.dev");
  return env.API.fetch(new Request(upstream, request));
}
