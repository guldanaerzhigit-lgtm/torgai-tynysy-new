export interface Env {
 DB:D1Database; MEDIA:R2Bucket; SITE_NAME:string; SESSION_SECRET:string; BOOTSTRAP_SECRET:string; ALLOWED_ORIGIN?:string;
}
type Role="admin"|"editor"|"archivist"|"moderator"; type User={id:string,email:string,role:Role};
const enc=new TextEncoder();
const json=(data:unknown,status=200,headers:Record<string,string>={})=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store",...headers}});
const b64=(bytes:Uint8Array)=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const unb64=(s:string)=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")+"===".slice((s.length+3)%4)),c=>c.charCodeAt(0));
const random=(n=16)=>{const a=new Uint8Array(n);crypto.getRandomValues(a);return a;};
async function passwordHash(password:string,salt=b64(random())){const key=await crypto.subtle.importKey("raw",enc.encode(password),"PBKDF2",false,["deriveBits"]);const bits=await crypto.subtle.deriveBits({name:"PBKDF2",salt:enc.encode(salt),iterations:210000,hash:"SHA-256"},key,256);return salt+"."+b64(new Uint8Array(bits));}
async function verifyPassword(password:string,stored:string){const [salt,hash]=stored.split(".");return !!salt&&!!hash&&(await passwordHash(password,salt)).split(".")[1]===hash;}
async function sign(value:string,secret:string){const key=await crypto.subtle.importKey("raw",enc.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);return b64(new Uint8Array(await crypto.subtle.sign("HMAC",key,enc.encode(value))));}
async function makeSession(user:User,secret:string){const payload=b64(enc.encode(JSON.stringify({...user,exp:Date.now()+8*60*60*1000})));return payload+"."+await sign(payload,secret);}
async function getUser(req:Request,env:Env):Promise<User|null>{const token=(req.headers.get("cookie")||"").split(";").map(x=>x.trim()).find(x=>x.startsWith("tt_session="))?.slice(11);if(!token||!env.SESSION_SECRET)return null;const [p,s]=token.split(".");if(!p||!s||!(await sign(p,env.SESSION_SECRET)===s))return null;try{const v=JSON.parse(new TextDecoder().decode(unb64(p)));if(v.exp<Date.now())return null;return await env.DB.prepare("SELECT id,email,role FROM users WHERE id=?").bind(v.id).first<User>()||null;}catch{return null;}}
const cookie=(value:string,maxAge=28800)=>`tt_session=${value}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${maxAge}`;
const slugify=(s:string)=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9а-яәіңғүұқөһ]+/gi,"-").replace(/^-|-$/g,"");
const can=(u:User,roles:Role[])=>roles.includes(u.role);
async function body(req:Request){try{return await req.json() as Record<string,any>}catch{return null}}
export default {async fetch(req:Request,env:Env):Promise<Response>{
 const url=new URL(req.url),path=url.pathname,method=req.method;
 if(method==="OPTIONS")return new Response(null,{status:204,headers:{"access-control-allow-origin":env.ALLOWED_ORIGIN||url.origin,"access-control-allow-methods":"GET,POST,PUT,DELETE,OPTIONS","access-control-allow-headers":"Content-Type","access-control-allow-credentials":"true","vary":"Origin"}});
 if(path==="/api/health")return json({ok:true,service:env.SITE_NAME||"Торғай тынысы API"});
 if(path==="/api/auth/bootstrap"&&method==="POST"){
  const count=await env.DB.prepare("SELECT COUNT(*) AS n FROM users").first<{n:number}>();if((count?.n||0)>0)return json({error:"Алғашқы әкімші тіркеліп қойған"},409);
  const v=await body(req);if(!v||v.secret!==env.BOOTSTRAP_SECRET||typeof v.email!=="string"||typeof v.password!=="string"||v.password.length<12)return json({error:"Құпия кілт, email және кемінде 12 таңбалы құпиясөз қажет"},400);
  const id=crypto.randomUUID();await env.DB.prepare("INSERT INTO users(id,email,password_hash,role) VALUES(?,?,?,'admin')").bind(id,v.email.toLowerCase(),await passwordHash(v.password)).run();return json({ok:true,message:"Әкімші жасалды. Енді жүйеге кіріңіз."},201);
 }
 if(path==="/api/auth/login"&&method==="POST"){
  const v=await body(req);if(!v||typeof v.email!=="string"||typeof v.password!=="string")return json({error:"Email және құпиясөз қажет"},400);
  const row=await env.DB.prepare("SELECT id,email,password_hash,role FROM users WHERE email=?").bind(v.email.toLowerCase()).first<any>();
  if(!row||!(await verifyPassword(v.password,row.password_hash)))return json({error:"Email немесе құпиясөз қате"},401);
  const token=await makeSession({id:row.id,email:row.email,role:row.role},env.SESSION_SECRET);return json({user:{id:row.id,email:row.email,role:row.role}},200,{"set-cookie":cookie(token),"access-control-allow-credentials":"true"});
 }
 if(path==="/api/auth/logout"&&method==="POST")return json({ok:true},200,{"set-cookie":cookie("",0),"access-control-allow-credentials":"true"});
 if(path==="/api/auth/me"&&method==="GET"){const u=await getUser(req,env);return u?json({user:u}):json({user:null},401);}
 if(path.startsWith("/media/")&&method==="GET"){const key=decodeURIComponent(path.slice(7));if(!key||key.includes(".."))return json({error:"Not found"},404);const obj=await env.MEDIA.get(key);if(!obj)return json({error:"Not found"},404);return new Response(obj.body,{headers:{"content-type":obj.httpMetadata?.contentType||"application/octet-stream","content-length":String(obj.size),"cache-control":"public, max-age=3600","etag":obj.httpEtag,"content-disposition":"inline"}});}
 if(path==="/api/news"&&method==="GET"){try{const {results}=await env.DB.prepare("SELECT id,title,slug,excerpt,category,cover_url,published_at,views FROM articles WHERE status='published' AND (published_at IS NULL OR published_at<=CURRENT_TIMESTAMP) ORDER BY published_at DESC LIMIT 50").all();return json(results);}catch{return json({error:"Database not initialized"},503);}}
 if(path==="/api/issues"&&method==="GET"){try{const {results}=await env.DB.prepare("SELECT id,title,issue_number,issue_date,cover_url,file_key FROM issues ORDER BY issue_date DESC LIMIT 100").all();return json(results);}catch{return json({error:"Database not initialized"},503);}}
 if(path.startsWith("/api/")){
  const user=await getUser(req,env);if(!user)return json({error:"Авторизация қажет"},401);
  if(path==="/api/upload"&&method==="POST"){
   if(!can(user,["admin","editor","archivist"]))return json({error:"Рұқсат жоқ"},403);
   const form=await req.formData(),file=form.get("file");if(!(file instanceof File))return json({error:"Файл таңдалмаған"},400);
   const pdf=file.type==="application/pdf"&&file.size<=20*1024*1024,image=["image/jpeg","image/png","image/webp"].includes(file.type)&&file.size<=8*1024*1024;if(!pdf&&!image)return json({error:"PDF (20 МБ дейін), JPG/PNG/WEBP (8 МБ дейін) файлдары ғана қабылданады"},400);
   const key=(pdf?"issues/":"images/")+crypto.randomUUID()+(pdf?".pdf":file.type==="image/png"?".png":file.type==="image/webp"?".webp":".jpg");await env.MEDIA.put(key,file.stream(),{httpMetadata:{contentType:file.type}});return json({key,url:"/media/"+key,type:file.type,size:file.size},201);
  }
  if(path==="/api/articles"&&method==="POST"){if(!can(user,["admin","editor"]))return json({error:"Рұқсат жоқ"},403);const v=await body(req);if(!v||typeof v.title!=="string"||typeof v.body!=="string"||!v.title.trim()||!v.body.trim())return json({error:"Тақырып пен мәтін міндетті"},400);const slug=slugify(v.slug||v.title)+"-"+Date.now(),status=["draft","published","scheduled"].includes(v.status)?v.status:"draft";await env.DB.prepare("INSERT INTO articles(title,slug,excerpt,body,category,author_id,cover_url,status,published_at,seo_title,seo_description) VALUES(?,?,?,?,?,?,?,?,?,?,?)").bind(v.title,slug,v.excerpt||"",v.body,v.category||"Қоғам",user.id,v.cover_url||null,status,v.published_at||null,v.seo_title||v.title,v.seo_description||"").run();return json({ok:true,slug},201);}
  const article=path.match(/^\/api\/articles\/(\d+)$/);if(article){const id=Number(article[1]);if(method==="PUT"){if(!can(user,["admin","editor"]))return json({error:"Рұқсат жоқ"},403);const v=await body(req);if(!v||typeof v.title!=="string"||typeof v.body!=="string")return json({error:"Деректер толық емес"},400);await env.DB.prepare("UPDATE articles SET title=?,excerpt=?,body=?,category=?,cover_url=?,status=?,published_at=?,seo_title=?,seo_description=?,updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(v.title,v.excerpt||"",v.body,v.category||"Қоғам",v.cover_url||null,["draft","published","scheduled"].includes(v.status)?v.status:"draft",v.published_at||null,v.seo_title||v.title,v.seo_description||"",id).run();return json({ok:true});}if(method==="DELETE"){if(!can(user,["admin","editor"]))return json({error:"Рұқсат жоқ"},403);await env.DB.prepare("DELETE FROM articles WHERE id=?").bind(id).run();return json({ok:true});}}
  if(path==="/api/issues"&&method==="POST"){if(!can(user,["admin","archivist"]))return json({error:"Рұқсат жоқ"},403);const v=await body(req);if(!v||!v.title||!v.issue_number||!v.issue_date||!v.file_key)return json({error:"Шығарылым деректері толық емес"},400);await env.DB.prepare("INSERT INTO issues(title,issue_number,issue_date,cover_url,file_key) VALUES(?,?,?,?,?)").bind(v.title,v.issue_number,v.issue_date,v.cover_url||null,v.file_key).run();return json({ok:true},201);}
  if(path.startsWith("/api/issues/")&&(method==="DELETE"||method==="PUT")){if(!can(user,["admin","archivist"]))return json({error:"Рұқсат жоқ"},403);const id=Number(path.split("/").pop());if(method==="DELETE"){const issue=await env.DB.prepare("SELECT file_key FROM issues WHERE id=?").bind(id).first<{file_key:string}>();if(issue?.file_key)await env.MEDIA.delete(issue.file_key);await env.DB.prepare("DELETE FROM issues WHERE id=?").bind(id).run();return json({ok:true});}const v=await body(req);await env.DB.prepare("UPDATE issues SET title=?,issue_number=?,issue_date=?,cover_url=? WHERE id=?").bind(v.title,v.issue_number,v.issue_date,v.cover_url||null,id).run();return json({ok:true});}
  if(path==="/api/users"&&method==="GET"){if(user.role!=="admin")return json({error:"Тек әкімшіге рұқсат"},403);const {results}=await env.DB.prepare("SELECT id,email,role,created_at FROM users ORDER BY created_at DESC").all();return json(results);}
  if(path==="/api/users"&&method==="POST"){if(user.role!=="admin")return json({error:"Тек әкімшіге рұқсат"},403);const v=await body(req);if(!v||typeof v.email!=="string"||typeof v.password!=="string"||v.password.length<12||!["admin","editor","archivist","moderator"].includes(v.role))return json({error:"Email, 12 таңбалы құпиясөз және дұрыс рөл енгізіңіз"},400);await env.DB.prepare("INSERT INTO users(id,email,password_hash,role) VALUES(?,?,?,?)").bind(crypto.randomUUID(),v.email.toLowerCase(),await passwordHash(v.password),v.role).run();return json({ok:true},201);}
  return json({error:"API endpoint not found"},404);
 }
 return json({error:"Not found"},404);
}};