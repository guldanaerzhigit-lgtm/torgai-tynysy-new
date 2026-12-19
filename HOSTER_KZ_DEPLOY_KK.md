# Hoster.kz-ке орналастыру (React/Vite статикалық нұсқа)

Бұл нұсқа Hoster.kz виртуалды хостингіне арналған. Хостинг тек дайын статикалық файлдарды береді; API, дерекқор және медиа Cloudflare-де қалады.

## Архитектура
- Hoster.kz: React/Vite сайттың дайын `dist/` файлдары.
- Cloudflare Worker: API және авторизация.
- Cloudflare D1: мақалалар, пайдаланушылар, сайт мәтіндері.
- Cloudflare R2: PDF және суреттер.
- API домені: `https://api.torgaitynysy.kz` (Worker-ге Cloudflare Custom Domain ретінде қосылуы керек).
- Сайт домені: `https://torgaitynysy.kz`.

## Маңызды: хостингке жүктемей тұрып Cloudflare баптауы
1. Cloudflare Workers бөлімінде `torgai-tynysy-api` Worker-ін ашыңыз.
2. Settings → Domains & Routes → Add → Custom Domain арқылы `api.torgaitynysy.kz` қосыңыз.
3. Worker environment variables ішінде `ALLOWED_ORIGINS` мәніне мыналарды енгізіңіз:
   `https://torgaitynysy.kz,https://www.torgaitynysy.kz,https://torgai-tynysy-new.pages.dev`
   Егер Workers UI-де `ALLOWED_ORIGINS` орнына `ALLOWED_ORIGIN` қолданылса, `ALLOWED_ORIGINS` қосып, ескісін алып тастаңыз немесе wrangler.toml-дағы соңғы мәнмен қайта deploy жасаңыз.
4. `https://api.torgaitynysy.kz/api/health` адресін ашыңыз. JSON ішінде `ok:true` болуы керек.
5. Cloudflare Turnstile басқару панелінде қолданылатын сайт кілтінің allowed hostnames тізіміне `torgaitynysy.kz` және `www.torgaitynysy.kz` қосыңыз. Сайт кілті жария (public) болғанымен, secret key ешқашан frontend-ке салынбайды.

## Frontend-ті құрастыру
Құрастыруды өз компьютеріңізде немесе Node.js бар кез келген ортада орындаңыз. Hoster.kz серверінде Node.js қажет емес.

Node.js 22 LTS орнатыңыз. Жоба түбірінде:
```bash
npm ci
npm run typecheck
npm run build:hoster
```
Нәтижесі `dist/` ішінде болады. Репозиторийдегі `.env.production` API-ді `https://api.torgaitynysy.kz` адресіне бағыттайды.

## Hoster.kz-ке жүктеу
1. Hoster.kz панелінен доменнің document root бумасын ашыңыз (әдетте `public_html`, бірақ панельдегі нақты жолды қолданыңыз).
2. `dist/` ішіндегі барлық файлдар мен бумаларды сол түбірге жүктеңіз. `dist` бумасының өзін ішіне қосымша деңгей ретінде салмаңыз.
3. Репозиторий түбіріндегі `.htaccess` файлын да document root-қа жүктеңіз. Ол React Router ішкі адрестерін `index.html` бетіне бағыттайды.
4. Домен үшін SSL сертификатын қосып, HTTPS жұмысын тексеріңіз.
5. DNS-та доменді Hoster.kz берген IP-ге бағыттаңыз. Cloudflare DNS қолданылса, A жазбасын Hoster IP-іне қойыңыз. API субдомені `api.torgaitynysy.kz` Worker-ге бағытталуы керек; оны Hoster IP-іне бағыттамаңыз.

## Көшіруден кейін міндетті сынақ
- Басты бет, /news, /about, /archive тікелей ашылады.
- Жаңалықтың жеке URL-ін браузерге тікелей енгізгенде 404 болмайды.
- Жаңалықтар API-ден жүктеледі.
- Админге кіру, шығу және бетті жаңарту кезінде сессия сақталады.
- Мақала қосу/өңдеу/жариялау жұмыс істейді.
- PDF архиві және суреттер ашылады.
- «Сайт мәтіндері» өзгертіліп, қайта ашқанда сақталған күйде қалады.
- Телефоннан және компьютерден HTTPS арқылы тексеріледі.

## Cookie және API қауіпсіздігі
Frontend пен API бір негізгі доменнің HTTPS субдомендері болғандықтан (`torgaitynysy.kz` және `api.torgaitynysy.kz`), Worker сессия cookie-і SameSite=Lax күйінде жұмыс істей алады. Frontend API сұраныстарында `credentials: include` бар. API домені басқа доменге ауыстырылса, cookie/CORS саясатын қайта жобалау қажет болады.

## Қайта жинау және жаңарту
Frontend коды өзгерген сайын:
```bash
npm ci
npm run build:hoster
```
Жаңа `dist/` мазмұнын Hoster.kz document root-қа қайта жүктеңіз. Cloudflare Worker-ді тек backend коды немесе Worker конфигурациясы өзгергенде ғана deploy ету керек.

## Ескерту: SEO
Қазіргі жобада Cloudflare Pages Functions арқылы динамикалық sitemap және жаңалық беттеріне серверлік SEO метадеректері беріледі. Тек статикалық Hoster.kz-ке ауысқанда Pages Functions автоматты түрде орындалмайды. Құрастыру скрипті build кезінде қолжетімді жарияланған жаңалықтарға HTML беттер мен sitemap жасайды, бірақ сайт жаңалықтары өзгерген сайын frontend-ті қайта build/upload ету қажет. Толық динамикалық SEO үшін кейін бөлек prerender автоматтандыруын қосуға болады.

## Қауіпсіздік
- `.env`, Cloudflare API token, D1 export, R2 secret key және Worker secret-терді хостингке немесе GitHub-қа жүктемеңіз.
- Hoster.kz-ке тек `dist/` ішіндегі дайын статикалық файлдар мен `.htaccess` жүктеледі.
- D1/R2 деректерін бөлек backup жасаңыз.
