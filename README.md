# Торғай тынысы

Қазақ тіліндегі аудандық газетке арналған жаңалықтар порталы.

## Құрамы
- React + TypeScript + Vite — Cloudflare Pages интерфейсі
- Cloudflare Worker — API, авторизация, CMS операциялары
- Cloudflare D1 — пайдаланушылар, мақалалар, шығарылымдар
- Cloudflare R2 — PDF және суреттер

## Жергілікті іске қосу
```bash
npm install
cp .env.example .env
npm run dev
```
Production нұсқасында API және R2 файлдары Pages Functions арқылы same-origin service binding-пен проксиленеді. Жергілікті dev режимінде API URL-ін қажет болса `.env` ішіндегі `VITE_API_BASE` мәніне енгізіп, Worker `ALLOWED_ORIGIN` тізіміне localhost origin қосыңыз.

## Cloudflare ресурстарын дайындау
1. D1 дерекқорын жасаңыз: `npx wrangler d1 create torgai-tynysy-db`.
2. Шыққан `database_id` мәнін `wrangler.toml` файлына қойыңыз.
3. R2 қоймасын жасаңыз: `npx wrangler r2 bucket create torgai-tynysy-media`.
4. `wrangler.toml` ішіндегі `ALLOWED_ORIGIN` мәнін нақты Pages доменімен ауыстырыңыз. Бұл мән браузерден API-ге cookie арқылы қауіпсіз қосылу үшін міндетті.
5. D1 кестелерін құрыңыз: `npx wrangler d1 migrations apply torgai-tynysy-db --remote`.
6. Worker құпияларын орнатыңыз:
   - `npx wrangler secret put SESSION_SECRET` — кемінде 32 таңбалы кездейсоқ құпия мән.
   - `npx wrangler secret put BOOTSTRAP_SECRET` — алғашқы әкімшіні бір рет тіркеуге арналған бөлек құпия мән.
7. API жариялау: `npx wrangler deploy`.

## Cloudflare Pages
- Git repository: `guldanaerzhigit-lgtm/torgai-tynysy-new`
- Build command: `npm run build`
- Build output directory: `dist`
- Environment variable: `VITE_API_BASE` бос мән (same-origin Pages Functions proxy)
- Pages Functions service binding: `API` → `torgai-tynysy-api`
- Node.js build environment: қазіргі LTS нұсқасы.

## Алғашқы әкімшіні тіркеу
Worker жарияланғаннан кейін бір рет қана:
```bash
curl -X POST https://<worker-domain>/api/auth/bootstrap \
  -H "Content-Type: application/json" \
  -d '{"secret":"<BOOTSTRAP_SECRET>","email":"admin@example.kz","password":"<12+ character strong password>"}'
```
Алғашқы әкімші жасалған соң bootstrap endpoint автоматты түрде 409 қайтарады. Құпия мәндерді GitHub-қа немесе frontend env-ке қоспаңыз.

## Pages Functions proxy
`functions/api/[[path]].js` және `functions/media/[[path]].js` Pages-тен Worker-ге service binding арқылы сұрауларды өткізеді. Бұл авторизация cookie-ін сол Pages доменінде сақтауға мүмкіндік береді.

## CMS
- `/admin` — редакция кабинеті.
- Рөлдер: admin, editor, archivist, moderator.
- Редактор: мақала құру, черновик/жариялау.
- Архивариус: PDF жүктеу және шығарылым жариялау.
- Әкімші: қызметкерлерді басқару.
- PDF: 20 МБ дейін; JPG/PNG/WEBP: 8 МБ дейін.
- Авторизация cookie: HttpOnly, Secure, SameSite=None; API-де нақты Origin тексеріледі.
- Cloudflare Turnstile: login, алғашқы әкімші тіркеу және оқырман хабарламалары қорғалған; site key Pages env, secret Worker secret ретінде сақталады.

## Қазіргі функционал
- Басты бет және жаңалықтар тізімі (әзірге демонстрациялық карточкалар).
- Жеке мақала беті жарияланған мақалаларды API-ден оқиды.
- Газет мұрағаты D1-ден шығарылымдарды алады, PDF-ті iframe ішінде көрсетеді және жүктеуге мүмкіндік береді.
- CMS кіру, алғашқы әкімшіні тіркеу, мақала қосу, PDF/image upload, архив жазбаларын қосу/жою және қызметкерлерді қосу.
- Worker health endpoint: `/api/health`.

## Іске қосар алдында тексеру
- [ ] D1 database_id дұрыс.
- [ ] R2 bucket атауы дұрыс.
- [ ] ALLOWED_ORIGIN нақты Pages доменіне тең.
- [ ] SESSION_SECRET және BOOTSTRAP_SECRET орнатылған.
- [ ] D1 migration remote ортаға қолданылған.
- [ ] Pages-та VITE_API_BASE орнатылған.
- [ ] Bootstrap арқылы алғашқы admin жасалған.
- [ ] PDF upload және preview тексерілген.

**Ескерту:** Worker мен Pages — екі бөлек Cloudflare deployment. Бұл репозиторийден код дайындалғанымен, Cloudflare аккаунтындағы D1/R2 ресурстарын және deployment secrets-ті аккаунт иесі баптауы керек. Қауіпсіздік үшін жариялау алдында нақты доменмен CORS, cookie және файл жүктеу сценарийлерін тексеріңіз.
