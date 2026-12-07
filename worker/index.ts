export interface Env { DB: D1Database; MEDIA: R2Bucket; SITE_NAME: string; }
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","access-control-allow-origin":"*","access-control-allow-methods":"GET,POST,PUT,DELETE,OPTIONS","access-control-allow-headers":"Content-Type,Authorization"}});
export default {
 async fetch(request:Request,env:Env):Promise<Response>{
  const url=new URL(request.url);
  if(request.method==="OPTIONS") return new Response(null,{headers:{"access-control-allow-origin":"*","access-control-allow-methods":"GET,POST,PUT,DELETE,OPTIONS","access-control-allow-headers":"Content-Type,Authorization"}});
  if(url.pathname==="/api/health") return json({ok:true,service:env.SITE_NAME||"Торғай тынысы API"});
  if(url.pathname==="/api/news" && request.method==="GET"){
   try { const {results}=await env.DB.prepare("SELECT id,title,slug,excerpt,category,cover_url,published_at,views FROM articles WHERE status='published' ORDER BY published_at DESC LIMIT 50").all(); return json(results); }
   catch { return json({error:"Database is not initialized. Apply migrations first."},503); }
  }
  if(url.pathname==="/api/issues" && request.method==="GET"){
   try { const {results}=await env.DB.prepare("SELECT id,title,issue_number,issue_date,cover_url,file_key FROM issues ORDER BY issue_date DESC LIMIT 100").all(); return json(results); }
   catch { return json({error:"Database is not initialized. Apply migrations first."},503); }
  }
  return json({error:"Not found"},404);
 }
};