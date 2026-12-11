import { config, fields, collection, singleton } from '@keystatic/core';

// ── Storage ────────────────────────────────────────────────────────────────
// Lokal (npm run dev) schreibt direkt auf die Festplatte. In Produktion (Vercel)
// committet Keystatic via GitHub — dann `repo` auf dein GitHub-Repo setzen und
// die Env-Vars KEYSTATIC_GITHUB_CLIENT_ID / _SECRET / KEYSTATIC_SECRET hinterlegen.
const repo = 'lukethelook/dcentral_web';

const TEXT = (label: string, opts: { multiline?: boolean; description?: string } = {}) =>
  fields.text({ label, multiline: opts.multiline, description: opts.description });

const RICH = '„*Wort*" = Serif-Akzent (kursiv), Zeilenumbruch = neue Zeile';

export default config({
  storage:
    process.env.NODE_ENV === 'production'
      ? { kind: 'github', repo }
      : { kind: 'local' },
  ui: {
    brand: { name: 'dcentral' },
    navigation: {
      Arbeiten: ['cases'],
      Film: ['films', 'film'],
      Fotografie: ['photos', 'fotografie'],
      Seiteninhalte: ['hero', 'manifest', 'leistungen', 'work', 'studio', 'haltung', 'accelerator', 'region', 'prozess', 'faq', 'contact'],
      Rechtliches: ['impressum', 'datenschutz'],
      'SEO & Firma': ['seo'],
    },
  },

  collections: {
    cases: collection({
      label: 'Arbeiten / Projekte',
      slugField: 'title',
      path: 'src/content/cases/*',
      format: { data: 'json' },
      schema: {
        title: fields.slug({ name: { label: 'Titel' } }),
        client: TEXT('Kunde'),
        discipline: fields.select({
          label: 'Disziplin',
          options: [
            { label: 'Foto', value: 'Foto' },
            { label: 'Film & Aerial', value: 'Film & Aerial' },
            { label: 'Web', value: 'Web' },
            { label: 'KI', value: 'KI' },
          ],
          defaultValue: 'Foto',
        }),
        also: fields.multiselect({
          label: 'Weitere Disziplinen',
          description: 'Projekt erscheint zusätzlich unter diesen Galerie-Filtern (z.B. Web + KI).',
          options: [
            { label: 'Foto', value: 'Foto' },
            { label: 'Film & Aerial', value: 'Film & Aerial' },
            { label: 'Web', value: 'Web' },
            { label: 'KI', value: 'KI' },
          ],
        }),
        year: fields.integer({ label: 'Jahr', defaultValue: 2025 }),
        url: TEXT('Live-Link (optional, z.B. https://…)'),
        summary: TEXT('Kurzbeschreibung (Listen-/Teaser-Text)', { multiline: true }),
        seoDescription: TEXT('Meta-Beschreibung', { multiline: true, description: 'Google-Snippet, etwa 140–160 Zeichen. Leer lassen = die Kurzbeschreibung wird gekürzt.' }),
        body: TEXT('Beschreibung (Detailseite)', { multiline: true }),
        tags: fields.array(fields.text({ label: 'Tag' }), {
          label: 'Themen', itemLabel: (p) => p.value,
        }),
        hue: fields.integer({ label: 'Farbton 0–360 (Platzhalter-Visual)', defaultValue: 200 }),
        format: fields.select({
          label: 'Kachel-Format',
          options: [
            { label: 'Hochformat', value: 'portrait' },
            { label: 'Querformat', value: 'landscape' },
            { label: 'Quadrat', value: 'square' },
          ],
          defaultValue: 'portrait',
        }),
        cover: fields.image({
          label: 'Titelbild (ersetzt den Platzhalter)',
          directory: 'public/images/cases',
          publicPath: '/images/cases/',
        }),
        previews: fields.array(
          fields.image({
            label: 'Vorschaubild',
            directory: 'public/images/cases',
            publicPath: '/images/cases/',
          }),
          { label: 'Galerie-Vorschau (Hover, 2 Bilder)', itemLabel: (p) => p.value?.filename ?? 'Bild' },
        ),
        previewAlts: fields.array(fields.text({ label: 'Alt-Text' }), {
          label: 'Alt-Texte der Galerie-Vorschau',
          description: 'Kurze deutsche Beschreibung, gleiche Reihenfolge wie die Vorschaubilder. Erscheint auf der Startseite.',
          itemLabel: (p) => p.value,
        }),
        hidden: fields.checkbox({
          label: 'Ausblenden',
          description: 'Projekt erscheint nicht in den Listen (Startseite, Themenseiten, „Nächstes Projekt“). Die Seite selbst bleibt erreichbar.',
          defaultValue: false,
        }),
        previewDummy: fields.checkbox({
          label: 'Vorschau ist Dummymotiv',
          description: 'Solange aktiv, steht „Dummymotiv" auf der Vorschau. Deaktivieren, sobald echte Projektbilder drin sind.',
          defaultValue: true,
        }),
        showcase: fields.object({
          desktop: fields.image({ label: 'Desktop-Screenshot (ganze Seite, scrollt im Browser-Mockup)', directory: 'public/images/cases', publicPath: '/images/cases/' }),
          mobile: fields.image({ label: 'Mobil-Screenshot (ganze Seite, scrollt im Handy-Mockup)', directory: 'public/images/cases', publicPath: '/images/cases/' }),
          label: TEXT('Adresszeile im Browser (z.B. maplove.cc)'),
          phones: fields.array(
            fields.image({ label: 'App-Screen', directory: 'public/images/cases', publicPath: '/images/cases/' }),
            { label: 'App-Projekt: 3 Handy-Screens (statt Browser)', itemLabel: (p) => p.value?.filename ?? 'Screen' },
          ),
          video: fields.file({ label: 'Video im Browser-Mockup (MP4, statt Desktop-Screenshot)', directory: 'public/images/cases', publicPath: '/images/cases/' }),
          vimeo: TEXT('Vimeo-ID (Kino-Bühne mit Film auf Klick)'),
          youtube: TEXT('YouTube-ID (Kino-Bühne, lädt youtube-nocookie auf Klick)'),
          film: fields.file({ label: 'Film mit Ton (MP4, selbst gehostet – Kino-Bühne spielt ihn auf Klick)', directory: 'public/images/cases', publicPath: '/images/cases/' }),
          loop: fields.file({ label: 'Hintergrundfilm der Kino-Bühne (MP4, stumm)', directory: 'public/images/cases', publicPath: '/images/cases/' }),
          vimeoLabel: TEXT('Beschriftung Film-Button (z.B. „Film ansehen · 3:07")'),
          slides: fields.array(
            fields.image({ label: 'Bild', directory: 'public/images/cases', publicPath: '/images/cases/' }),
            { label: 'Kino-Bühne: Bilder im Überblendlauf', itemLabel: (p) => p.value?.filename ?? 'Bild' },
          ),
          poster: fields.image({ label: 'Standbild zum Video', directory: 'public/images/cases', publicPath: '/images/cases/' }),
        }, { label: 'Animiertes Geräte-Mockup (ersetzt das Titelbild auf der Projektseite)' }),
        status: fields.select({
          label: 'Status',
          options: [{ label: '—', value: '' }, { label: 'Live (Link mit Signalpunkt)', value: 'live' }, { label: 'Studie / nicht öffentlich (ausgegraut)', value: 'study' }],
          defaultValue: '',
        }),
        clientLabel: TEXT('Kunden-Zeile auf der Projektseite (optional, z.B. „Auftrag: Quantiflux")'),
        scope: fields.array(fields.text({ label: 'Leistung' }), { label: 'Umfang (alle Leistungen im Projekt)', itemLabel: (p) => p.value }),
        shown: fields.array(
          fields.object({ place: TEXT('Ort / Anlass'), year: TEXT('Jahr') }),
          { label: 'Ausgestellt / Stationen', itemLabel: (p) => `${p.fields.place.value} ${p.fields.year.value}` },
        ),
        credits: fields.array(
          fields.object({ name: TEXT('Name'), role: TEXT('Rolle / Firma (z.B. Moderation, Auftraggeber)') }),
          { label: 'Credits (Auftraggeber, Mitwirkende)', itemLabel: (p) => `${p.fields.name.value} · ${p.fields.role.value}` },
        ),
        panoramaTitle: TEXT('360°-Rundgang: Überschrift'),
        panoramas: fields.array(
          fields.object({
            image: fields.image({ label: 'Kugelpanorama (equirectangular, 2:1)', directory: 'public/images/cases', publicPath: '/images/cases/' }),
            title: TEXT('Szenenname'),
          }),
          { label: '360°-Rundgang (Szenen)', itemLabel: (p) => p.fields.title.value },
        ),
        stackTitle: TEXT('Überschrift Technik (Standard: Techstack)'),
        statusLabel: TEXT('Status-Text (bei Studie, z.B. „Web-Studie · Demo-Inhalte")'),
        coverTone: fields.select({
          label: 'Titelbild-Helligkeit',
          description: 'Dunkles Titelbild → helle Schrift auf der Galerie-Karte.',
          options: [{ label: 'Automatisch', value: '' }, { label: 'Hell', value: 'light' }, { label: 'Dunkel', value: 'dark' }],
          defaultValue: '',
        }),
        outlookTitle: TEXT('Ausblick: Überschrift (z.B. „Was darauf aufbauen kann")'),
        outlookIntro: TEXT('Ausblick: Einleitung', { multiline: true }),
        outlook: fields.array(
          fields.object({ t: TEXT('Idee'), d: TEXT('Text', { multiline: true }) }),
          { label: 'Ausblick / Ausbaustufen', itemLabel: (p) => p.fields.t.value },
        ),
        galleryTitle: TEXT('Galerie: Überschrift (optional, Standard „Galerie")'),
        galleryPhotos: fields.array(
          fields.relationship({ label: 'Foto aus der Bibliothek', collection: 'photos' }),
          { label: 'Galerie: Fotos aus der Bibliothek auswählen', description: 'Komfortabler mit Vorschaubildern, Drag & Drop und Upload: /cms/galerien (lokal und online)', itemLabel: (p) => p.value ?? 'Foto wählen' },
        ),
        gallery: fields.array(
          fields.object({
            image: fields.image({ label: 'Bild', directory: 'public/images/cases', publicPath: '/images/cases/' }),
            title: TEXT('Titel'),
            alt: TEXT('Bildbeschreibung (Alt-Text)'),
          }),
          { label: 'Galerie: eigene Bilder hochladen', itemLabel: (p) => p.fields.title.value || 'Bild' },
        ),
        demo: fields.select({
          label: 'Interaktive Demo',
          options: [{ label: 'Keine', value: '' }, { label: 'Neural Soundscape Player', value: 'soundscape' }, { label: 'Netzwerk-Finder (Physionetzwerk)', value: 'network' }, { label: 'Atom (Quantiflux, WebGL)', value: 'atom' }],
          defaultValue: '',
        }),
        signal: TEXT('Signal im Titel (optional)', { description: 'Wortgruppe aus dem Titel, die mit dem Signal-Marker hervorgehoben wird, z.B. „selbst verbessert".' }),
        highlightsTitle: TEXT('Überschrift Leistungen (z.B. „Was gebaut wurde")'),
        highlights: fields.array(
          fields.object({ t: TEXT('Titel'), d: TEXT('Text', { multiline: true }) }),
          { label: 'Leistungen / Highlights', itemLabel: (p) => p.fields.t.value },
        ),
        screens: fields.array(
          fields.object({
            image: fields.image({ label: 'Screenshot', directory: 'public/images/cases', publicPath: '/images/cases/' }),
            device: fields.select({ label: 'Gerät', options: [{ label: 'Desktop (Browser)', value: 'desktop' }, { label: 'Mobil (Handy)', value: 'mobile' }, { label: 'Bild', value: 'image' }, { label: 'Bild, volle Breite', value: 'wide' }, { label: 'Plakat / Hochformat (ungeschnitten)', value: 'poster' }], defaultValue: 'desktop' }),
            caption: TEXT('Bildunterschrift'),
          }),
          { label: 'Screens', itemLabel: (p) => p.fields.caption.value || p.fields.device.value },
        ),
        loopTitle: TEXT('Überschrift Ablauf (optional)'),
        loop: fields.array(
          fields.object({ t: TEXT('Schritt'), d: TEXT('Text', { multiline: true }) }),
          { label: 'Ablauf / Wie es funktioniert', itemLabel: (p) => p.fields.t.value },
        ),
        stack: fields.array(fields.text({ label: 'Technologie' }), { label: 'Techstack', itemLabel: (p) => p.value }),
        featured: fields.checkbox({ label: 'Hervorgehoben', defaultValue: false }),
        order: fields.integer({ label: 'Reihenfolge', defaultValue: 0 }),
      },
    }),

    films: collection({
      label: 'Filme (Startseite)',
      slugField: 'title',
      path: 'src/content/films/*',
      format: { data: 'json' },
      columns: ['client'],
      schema: {
        title: fields.slug({ name: { label: 'Titel' } }),
        client: TEXT('Kunde / Projekt'),
        category: TEXT('Art (z.B. Imagefilm, Eventfilm, Social-Reel, Aerial)'),
        year: fields.integer({ label: 'Jahr', defaultValue: 2026 }),
        duration: TEXT('Länge (z.B. 0:30)'),
        published: TEXT('Veröffentlicht am', { description: 'ISO-Datum, z.B. 2024-06-01. Leer lassen, solange das Datum nicht feststeht. Erst dann entsteht ein VideoObject.' }),
        loop: fields.file({ label: 'Vorschau-Loop (MP4, stumm, ca. 10 s, 1280 px breit)', directory: 'public/videos', publicPath: '/videos/' }),
        film: fields.file({ label: 'Film mit Ton (MP4, selbst gehostet)', directory: 'public/videos', publicPath: '/videos/' }),
        vimeo: TEXT('… oder Vimeo-ID (statt MP4)'),
        youtube: TEXT('… oder YouTube-ID (statt MP4)'),
        poster: fields.image({ label: 'Standbild', directory: 'public/videos', publicPath: '/videos/' }),
        case: fields.relationship({ label: 'Projekt (optional, „Zum Projekt")', collection: 'cases' }),
        hidden: fields.checkbox({ label: 'Ausblenden', defaultValue: false }),
        order: fields.integer({ label: 'Reihenfolge (0 = vorne)', defaultValue: 0 }),
      },
    }),

    photos: collection({
      label: 'Fotos',
      slugField: 'alt',
      path: 'src/content/photos/*',
      format: { data: 'json' },
      columns: ['series'],
      schema: {
        alt: fields.slug({ name: { label: 'Bildbeschreibung (Alt-Text)' } }),
        title: TEXT('Kurzer Titel (für Galerien, z.B. „Werk am Fluss")'),
        image: fields.image({ label: 'Foto', directory: 'public/images/photos', publicPath: '/images/photos/' }),
        thumb: fields.image({ label: 'Vorschau (optional, sonst Foto)', directory: 'public/images/photos', publicPath: '/images/photos/' }),
        series: TEXT('Serie (Filter auf /fotografie, z.B. „Porträt")'),
        project: TEXT('Projekt-ID (optional, verlinkt aufs Projekt, z.B. grafinger)'),
        width: fields.integer({ label: 'Breite in px (optional)' }),
        height: fields.integer({ label: 'Höhe in px (optional)' }),
        featured: fields.checkbox({ label: 'Auf der Startseite zeigen (max. 7)', defaultValue: false }),
        order: fields.integer({ label: 'Reihenfolge', defaultValue: 0 }),
      },
    }),
  },

  singletons: {
    hero: singleton({
      label: 'Hero', path: 'src/content/site/hero', format: { data: 'json' },
      schema: {
        location: TEXT('Standort'),
        intro: TEXT('Einleitung über der Headline'),
        keyword: TEXT('Suchzeile in der H1', { description: 'Sichtbar unter der großen Zeile, z.B. „Fotografie, Film, Web und KI im Salzkammergut".' }),
        headline: TEXT('Headline', { multiline: true, description: RICH }),
        network: TEXT('Netzwerk-Satz', { multiline: true }),
        ctaPrimary: TEXT('Button'),
        ticker: fields.array(fields.text({ label: 'Wort' }), { label: 'Disziplinen (Leiste unten)', itemLabel: (p) => p.value }),
      },
    }),

    manifest: singleton({
      label: 'Manifest', path: 'src/content/site/manifest', format: { data: 'json' },
      schema: {
        eyebrow: TEXT('Label'),
        headline: TEXT('Aussage (liest sich beim Scrollen ein)', { multiline: true, description: RICH }),
        foot: TEXT('Fließtext', { multiline: true }),
      },
    }),

    leistungen: singleton({
      label: 'Leistungen', path: 'src/content/site/leistungen', format: { data: 'json' },
      schema: {
        eyebrow: TEXT('Label'),
        title: TEXT('Überschrift', { multiline: true, description: RICH }),
        services: fields.array(
          fields.object({
            no: TEXT('Nummer'),
            title: TEXT('Titel'),
            slug: TEXT('Adresse der Unterseite (z.B. fotografie)'),
            key: fields.select({ label: 'Projekt-Kategorie', options: [{ label: 'Foto', value: 'Foto' }, { label: 'Film & Aerial', value: 'Film & Aerial' }, { label: 'Web', value: 'Web' }, { label: 'KI', value: 'KI' }], defaultValue: 'Foto' }),
            short: TEXT('Kurzname (Tab)', { description: 'Optional, z.B. „Web" statt „Web & Entwicklung"' }),
            tag: TEXT('Schlagzeile'),
            body: TEXT('Beschreibung', { multiline: true }),
            entry: TEXT('Einstieg-Zeile'),
            items: fields.array(fields.text({ label: 'Stichwort' }), { label: 'Stichworte', itemLabel: (p) => p.value }),
            scope: fields.array(
              fields.object({
                group: TEXT('Gruppe (z.B. Entwicklung)'),
                lead: TEXT('Unterzeile'),
                modules: fields.array(
                  fields.object({ t: TEXT('Leistung'), d: TEXT('Kurzbeschreibung', { multiline: true }) }),
                  { label: 'Leistungen', itemLabel: (p) => p.fields.t.value },
                ),
              }),
              { label: 'Leistungsumfang (Unterseite, Block „Was dazugehört“)', itemLabel: (p) => p.fields.group.value },
            ),
            keyword: TEXT('Suchbegriff-Zeile über dem Titel (Unterseite, Teil der H1)', { description: 'z.B. „Webdesign im Salzkammergut“ – so, wie Leute bei Google suchen' }),
            seoTitle: TEXT('SEO-Titel (Browser-Tab & Google)', { description: 'max. ca. 60 Zeichen, „· dcentral“ wird automatisch angehängt' }),
            seoDescription: TEXT('SEO-Beschreibung (Google-Snippet)', { multiline: true, description: 'ca. 140–155 Zeichen' }),
            region: fields.object({
              title: TEXT('Überschrift', { description: RICH }),
              text: TEXT('Text', { multiline: true }),
            }, { label: 'Region / Für wen (Unterseite)' }),
            faq: fields.array(
              fields.object({ q: TEXT('Frage'), a: TEXT('Antwort', { multiline: true }) }),
              { label: 'Häufige Fragen (Unterseite, erscheint auch bei Google)', itemLabel: (p) => p.fields.q.value },
            ),
          }),
          { label: 'Disziplinen', itemLabel: (p) => p.fields.title.value },
        ),
      },
    }),

    haltung: singleton({
      label: 'Haltung (Echt & Hybrid)', path: 'src/content/site/haltung', format: { data: 'json' },
      schema: {
        eyebrow: TEXT('Label'),
        title: TEXT('Überschrift', { multiline: true, description: RICH }),
        lead: TEXT('Fließtext', { multiline: true }),
        stages: fields.array(
          fields.object({ t: TEXT('Stufe'), tag: TEXT('Zusatz (kursiv)'), d: TEXT('Beschreibung', { multiline: true }), link: TEXT('Link (optional, z.B. /fotografie)') }),
          { label: 'Skala Echt → Generiert', itemLabel: (p) => p.fields.t.value },
        ),
        principle: TEXT('Grundsatz', { multiline: true }),
      },
    }),

    fotografie: singleton({
      label: 'Fotografie-Seite (Archiv)', path: 'src/content/site/fotografie', format: { data: 'json' },
      schema: {
        photos: fields.array(
          fields.relationship({ label: 'Foto', collection: 'photos' }),
          { label: 'Fotos im Archiv (Reihenfolge)', description: 'Leer = alle Fotos der Bibliothek. Komfortabler mit Vorschaubildern: /cms/galerien → Fotografie-Seite', itemLabel: (p) => p.value ?? 'Foto wählen' },
        ),
      },
    }),
    studio: singleton({
      label: 'Studio', path: 'src/content/site/studio', format: { data: 'json' },
      schema: {
        eyebrow: TEXT('Label'),
        title: TEXT('Überschrift', { multiline: true, description: RICH }),
        subtitle: TEXT('Unterzeile', { multiline: true }),
        lead: TEXT('Fließtext', { multiline: true }),
        points: fields.array(fields.text({ label: 'Punkt' }), { label: 'Punkte', itemLabel: (p) => p.value }),
        cta: TEXT('Link-Text'),
        image: fields.image({ label: 'Bild', directory: 'public/images/studio', publicPath: '/images/studio/' }),
        imageAlt: TEXT('Bild-Beschreibung (Alt-Text)'),
        caption: TEXT('Bildunterschrift'),
      },
    }),

    region: singleton({
      label: 'Region & Vertrauen', path: 'src/content/site/region', format: { data: 'json' },
      schema: {
        eyebrow: TEXT('Label'),
        title: TEXT('Überschrift', { multiline: true, description: RICH }),
        clients: fields.array(fields.text({ label: 'Kunde' }), { label: 'Kundenliste', itemLabel: (p) => p.value }),
        stats: fields.array(
          fields.object({ n: TEXT('Zahl'), l: TEXT('Bezeichnung') }),
          { label: 'Kennzahlen', itemLabel: (p) => `${p.fields.n.value} ${p.fields.l.value}` },
        ),
      },
    }),

    prozess: singleton({
      label: 'Prozess', path: 'src/content/site/prozess', format: { data: 'json' },
      schema: {
        eyebrow: TEXT('Label'),
        title: TEXT('Überschrift', { multiline: true, description: RICH }),
        steps: fields.array(
          fields.object({ no: TEXT('Nummer'), t: TEXT('Titel'), d: TEXT('Text', { multiline: true }) }),
          { label: 'Schritte', itemLabel: (p) => p.fields.t.value },
        ),
      },
    }),

    film: singleton({
      label: 'Film (Sektion Startseite)', path: 'src/content/site/film', format: { data: 'json' },
      schema: {
        railLeft: TEXT('Leiste links'),
        railRight: TEXT('Leiste rechts'),
        title: TEXT('Überschrift', { multiline: true, description: RICH }),
        lead: TEXT('Einleitung', { multiline: true }),
      },
    }),

    work: singleton({
      label: 'Arbeiten (Sektion)', path: 'src/content/site/work', format: { data: 'json' },
      schema: {
        railLeft: TEXT('Leiste links'),
        railRight: TEXT('Leiste rechts'),
        title: TEXT('Überschrift', { multiline: true, description: RICH }),
        note: TEXT('Hinweis unter der Galerie', { description: 'z.B. Kennzeichnung der Dummymotive. Leer lassen, wenn alle Bilder echt sind.' }),
      },
    }),

    faq: singleton({
      label: 'FAQ', path: 'src/content/site/faq', format: { data: 'json' },
      schema: {
        eyebrow: TEXT('Label'),
        title: TEXT('Überschrift', { multiline: true, description: RICH }),
        cta: TEXT('Link-Text'),
        items: fields.array(
          fields.object({ q: TEXT('Frage'), a: TEXT('Antwort', { multiline: true }) }),
          { label: 'Fragen', itemLabel: (p) => p.fields.q.value },
        ),
      },
    }),

    contact: singleton({
      label: 'Kontakt / Footer', path: 'src/content/site/contact', format: { data: 'json' },
      schema: {
        eyebrow: TEXT('Label'),
        headline: TEXT('Überschrift', { multiline: true, description: RICH }),
        email: TEXT('E-Mail'),
        phone: TEXT('Telefon (Anzeige)'),
        phoneHref: TEXT('Telefon (Wählnummer, z.B. +43650…)'),
        location: fields.array(fields.text({ label: 'Zeile' }), { label: 'Vor Ort', itemLabel: (p) => p.value }),
        response: fields.array(fields.text({ label: 'Zeile' }), { label: 'Antwortzeit', itemLabel: (p) => p.value }),
        name: TEXT('Name (Copyright)'),
      },
    }),

    accelerator: singleton({
      label: 'Accelerator (Impact)', path: 'src/content/site/accelerator', format: { data: 'json' },
      schema: {
        eyebrow: TEXT('Label'),
        title: TEXT('Überschrift', { multiline: true, description: RICH }),
        lead: TEXT('Einleitung', { multiline: true }),
        offerTitle: TEXT('Überschrift „Was ich einbringe"'),
        offer: fields.array(
          fields.object({ t: TEXT('Titel'), d: TEXT('Untertitel') }),
          { label: 'Was ich einbringe', itemLabel: (p) => p.fields.t.value },
        ),
        causes: fields.array(fields.text({ label: 'Themenfeld' }), { label: 'Themenfelder', itemLabel: (p) => p.value }),
        steps: fields.array(
          fields.object({ no: TEXT('Nr.'), t: TEXT('Titel'), d: TEXT('Text', { multiline: true }) }),
          { label: 'Ablauf', itemLabel: (p) => p.fields.t.value },
        ),
        ctaLabel: TEXT('Button-Text'),
        ctaHref: TEXT('Button-Link (z.B. mailto:…)'),
      },
    }),

    impressum: singleton({
      label: 'Impressum', path: 'src/content/site/impressum', format: { data: 'json' },
      schema: {
        title: TEXT('Überschrift'),
        note: TEXT('Hinweis (optional, oben)', { multiline: true }),
        blocks: fields.array(
          fields.object({ heading: TEXT('Abschnitt'), body: TEXT('Text', { multiline: true }) }),
          { label: 'Abschnitte', itemLabel: (p) => p.fields.heading.value },
        ),
      },
    }),

    datenschutz: singleton({
      label: 'Datenschutz', path: 'src/content/site/datenschutz', format: { data: 'json' },
      schema: {
        title: TEXT('Überschrift'),
        note: TEXT('Hinweis (optional, oben)', { multiline: true }),
        blocks: fields.array(
          fields.object({ heading: TEXT('Abschnitt'), body: TEXT('Text', { multiline: true }) }),
          { label: 'Abschnitte', itemLabel: (p) => p.fields.heading.value },
        ),
      },
    }),

    seo: singleton({
      label: 'SEO & Firma', path: 'src/content/site/seo', format: { data: 'json' },
      schema: {
        siteName: TEXT('Seitenname'),
        defaultTitle: TEXT('Standard-Titel (Startseite / Fallback)', { description: 'Erscheint im Browser-Tab & bei Google. ~55–60 Zeichen, Keyword + Region.' }),
        titleTemplate: TEXT('Titel-Vorlage für Unterseiten', { description: 'Platzhalter %s = Seitentitel, z.B. „%s · dcentral".' }),
        defaultDescription: TEXT('Standard-Beschreibung', { multiline: true, description: 'Google-Snippet, ~150–160 Zeichen.' }),
        keywords: fields.array(fields.text({ label: 'Keyword' }), { label: 'Keywords', itemLabel: (p) => p.value }),
        business: fields.object({
          name: TEXT('Anzeigename'),
          legalName: TEXT('Rechtlicher Name'),
          street: TEXT('Straße'),
          postalCode: TEXT('PLZ'),
          city: TEXT('Ort'),
          region: TEXT('Bundesland'),
          country: TEXT('Land (Code, z.B. AT)'),
          lat: TEXT('Breitengrad (lat)'),
          lng: TEXT('Längengrad (lng)'),
          email: TEXT('E-Mail'),
          phone: TEXT('Telefon (international, z.B. +43…)'),
          priceRange: TEXT('Preisniveau (z.B. €€)'),
          areaServed: fields.array(fields.text({ label: 'Gebiet' }), { label: 'Einzugsgebiet', itemLabel: (p) => p.value }),
          profiles: fields.array(
            fields.object({
              label: TEXT('Name (z. B. Instagram)'),
              href: TEXT('Profil-URL (https://…)'),
            }),
            {
              label: 'Profile (Footer und sameAs)',
              description: 'Nur echte Profile eintragen. Ohne URL wird nichts angezeigt und nichts ins JSON-LD geschrieben.',
              itemLabel: (p) => p.fields.label.value || p.fields.href.value || 'Profil',
            },
          ),
        }, { label: 'Firmendaten (für Google-Local-Schema)' }),
      },
    }),
  },
});
