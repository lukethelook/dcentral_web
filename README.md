# dcentral. — „Von hier. Weiter."

Portfolio-Site für ein Salzkammergut-EPU: **ein Ansprechpartner, ein Netzwerk
dahinter.** Foto · Film & Aerial · Web · KI.

**Stack:** Astro · Vanilla-CSS + ES-Module · **Three.js** (lokal gebündelt,
`src/scripts/vendor`) · selbst gehostete Fonts (`public/fonts`) · **Keystatic CMS** ·
Produktion auf **Hostinger** (Node) · Vorschau auf **Vercel**.

Designkonzept: **„Von hier. Weiter."** (Sept. 2026). Tannengrün `#102f28`, Papier
`#f1f2e8`, Chartreuse `#d4ff3f`, Schrift `#153e35`. Manrope · Instrument Serif ·
DM Sans. Signature: interaktive Traunstein-Linienlandschaft im Hero (146 Fäden,
Einstieg einmal pro Tab-Sitzung), vier Disziplin-Muster, endlos laufende
Projektgalerie. Globale Bewegungspause + `prefers-reduced-motion`. Marke, Voice,
Motion-Regeln und Bildherkunft: **`docs/brand/`** (zuerst `BRAND-CONCEPT.md`).

## Loslegen

```bash
npm install
npm run dev      # Seite: http://127.0.0.1:4321/  ·  CMS: http://127.0.0.1:4321/keystatic/
npm run build    # statische Seiten + Server für Formular, CMS, Galerie-Editor
npm start        # Hostinger: node ./scripts/serve.mjs
npm test         # Formular-Validierung
```

Öffentliche URLs enden mit `/`. Im Dev-Server antwortet ein Pfad ohne Slash mit 404;
in Produktion leitet der Server mit 301 auf die Variante mit Slash um.

## Formular, Analytics, Domain

Kopiere `.env.example` nach `.env`. Secrets bleiben außerhalb des Repos.

| Variable | Wo | Wann |
| --- | --- | --- |
| `PUBLIC_POSTHOG_KEY` | Vercel Preview **und** Hostinger, zur **Build-Zeit** | öffentlicher Projekt-Key. Leer = PostHog wird nicht geladen |
| `PUBLIC_POSTHOG_HOST` | wie der Key, Build-Zeit | Standard `https://eu.i.posthog.com`. US-Hosts werden ignoriert |
| `SMTP_HOST` | Vercel Preview **und** Hostinger, zur **Laufzeit** | bei Hostinger `smtp.hostinger.com` |
| `SMTP_PORT` | Laufzeit | `465` |
| `SMTP_SECURE` | Laufzeit | `true` bei Port 465 |
| `SMTP_USER` | Laufzeit | volle Postfach-Adresse, z. B. `hallo@dcentral.at` |
| `SMTP_PASS` | Laufzeit | Passwort des Postfachs |
| `MAIL_TO` | Laufzeit | Empfänger, Standard `hallo@dcentral.at` |
| `MAIL_FROM` | Laufzeit | Absender, sonst `SMTP_USER` |

Ohne SMTP antwortet `/api/kontakt/` mit 503 und das Formular öffnet das Mailprogramm.
`MAIL_TRANSPORT=log` schreibt die Mail nur lokal ins Log und wirkt nicht, wenn `NODE_ENV=production`.

PostHog läuft mit `persistence: 'memory'`: keine Cookies, kein localStorage, kein sessionStorage.
Jede Seite ist ein eigener Aufruf. Ereignisse: Seitenaufruf, `form_submitted` (`success`/`error`, ohne Nachrichteninhalt), `tel_clicked`, `mailto_clicked`.
Im PostHog-Projekt (EU) die IP-Speicherung abschalten („Discard client IP data“), Session Replay aus lassen.

`dcentral.at` leitet der Node-Server auf `https://www.dcentral.at` um, sofern beide Hosts denselben Prozess erreichen.
Zusätzlich im Hostinger-Panel prüfen: Domain-Weiterleitung `dcentral.at` → `https://www.dcentral.at`, 301, Pfad beibehalten.
Die Vercel-`vercel.json` enthält dieselbe Host-Weiterleitung für Deployments, die Vercel ausliefert. Produktion bleibt Hostinger; nicht von Vercel aus auf die Live-Domain deployen.

## Inhalte bearbeiten (Keystatic CMS)

**Lokal:** `npm run dev` → `http://127.0.0.1:4321/keystatic`. Schreibt direkt in
die Dateien. **Live (nach Deploy):** `https://DEINE-DOMAIN/keystatic` → Login mit
GitHub → Änderungen werden committet → Vercel veröffentlicht automatisch neu.

Editierbar im UI:
- **Arbeiten / Projekte** — Cases anlegen/ändern, inkl. Titelbild und zwei
  Galerie-Vorschaubildern (Hover). Häkchen „Vorschau ist Dummymotiv" entfernen,
  sobald echte Projektbilder drin sind.
- **Seiteninhalte** — Hero, Manifest, Leistungen, Arbeiten (Sektion), Studio,
  Impact, Region, Prozess, FAQ, Kontakt (Texte, Listen, Kennzahlen, Bilder).

Konvention in Textfeldern: `*Wort*` = Serif-Akzent (Instrument Serif kursiv),
Zeilenumbruch = neue Zeile.

**Wo liegen die Inhalte?**
- Projekte: `src/content/cases/*.json` · Bilder: `public/images/cases/`
- Sektionen: `src/content/site/*.json`
- Design: `src/styles/redesign.css` (Basis) + `concept.css` (Konzept-Ebene) +
  `pages.css` (Unterseiten) · Interaktion: `src/scripts/*.js`
- Recht: `src/pages/impressum.astro`, `datenschutz.astro`, `bildnachweis.astro`

## Deploy & „von überall editieren" — Einrichtungs-Checkliste

Einmalig nötig (Konten: GitHub + Vercel, beide gratis):

1. **GitHub-Repo:** Repo anlegen, dann pushen:
   ```bash
   git remote add origin https://github.com/DEIN-USER/dcentral.git
   git push -u origin main
   ```
2. **Vercel:** vercel.com → „Add New Project" → Repo importieren (Astro wird
   erkannt). Deploy. → Seite ist live, baut bei jedem Push automatisch neu.
3. **`keystatic.config.ts`:** `const repo = 'OWNER/REPO'` auf dein GitHub-Repo
   setzen (z.B. `'DEIN-USER/dcentral'`), committen/pushen.
4. **Keystatic-GitHub-Login** (für Editieren von überall): auf der deployten Seite
   `…/keystatic` öffnen → dem Setup-Flow folgen (legt eine GitHub-App an) →
   die erzeugten Werte als **Environment Variables** in Vercel eintragen:
   `KEYSTATIC_GITHUB_CLIENT_ID`, `KEYSTATIC_GITHUB_CLIENT_SECRET`,
   `KEYSTATIC_SECRET` → in Vercel neu deployen.
   (Docs: keystatic.com/docs/github-mode)
5. **Domain:** Produktion läuft auf Hostinger. Vercel nur für Preview-Deploys.
   Env-Variablen: Abschnitt „Formular, Analytics, Domain“.

Danach: `domain/keystatic` → mit GitHub einloggen → editieren → speichern → live.

## Struktur

```
src/
  styles/global.css      Tokens (Mono+Signal), Type-Scale, Cursor, Curtain, .hl
  lib/ motion.ts         Lenis↔GSAP, magnetic(), whenVisible()
       gl.ts             OGL: flowmapText() (Hero + Studio-Logo), floatingPreview()
       transitions.ts    Curtain-Wipe zwischen Seiten
       text.ts           hl(): `*…*`→Signal, \n→<br>
  content.config.ts      Schema der cases-Collection (JSON)
  content/cases/*.json   Projekte  ·  content/site/*.json  Sektionstexte
  components/            Hero, Manifest, Leistungen, Work, Studio, Region,
                         Prozess, Faq, Footer, Nav  (lesen aus content/*)
  pages/                 index, arbeiten/[...id], impressum, datenschutz
keystatic.config.ts      CMS-Schema (Collections + Singletons)
astro.config.mjs         react + keystatic + vercel-Adapter
```

## Offene Punkte
- Echte Fotos/Logos eintauschen (Cases → Titelbild im CMS hochladen).
- Impressum/Datenschutz mit echten Daten füllen.
- Signal-Lime tauschbar in `global.css` (`--color-signal`, alt: `--color-signal-dim`).
