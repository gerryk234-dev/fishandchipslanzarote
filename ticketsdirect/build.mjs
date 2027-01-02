// Static site generator for Tickets Direct Excursions Lanzarote.
// Zero runtime dependencies: `node build.mjs` writes the full EN/ES site + installable app to ./dist.
// Tour content comes from src/data/catalog.json (refresh it with `npm run import`).
import { includesDestination } from "./src/lib/geography.mjs";
import { archives } from "./src/lib/archives.mjs";
import { searchIndex } from "./src/lib/search-index.mjs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { popularCopy } from "./src/content/popular.mjs";
import { areaCopy, areaTrips, otherAreas, resortPins } from "./src/content/pickup-areas.mjs";
import { featuredReels, reelLabels } from "./src/content/featured-reels.mjs";
import { tripVideos, videoSection } from "./src/lib/trip-videos.mjs";
import { aquaparkId, pending as aquaparkPending, pendingParkCopy } from "./src/lib/aquapark.mjs";
import { applyPages, applySchedule, galleryPhotos } from "./src/lib/management.mjs";
import {frameStyles} from './src/lib/hero-framing.mjs';
import {heroCatalogue} from './src/lib/hero-editor.mjs';
import { experiences } from "./src/content/experiences.mjs";
import { guides, UPDATED } from "./src/content/guides.mjs";
import { loadCatalog, bookingForLanguage, UNIT, formatPrice as price, formatDuration } from "./src/lib/catalog.mjs";
import { buildRedirectRows, toHtaccess } from "./src/lib/redirects.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
import {finderTree} from './src/lib/finder-tree.mjs';
const C = loadCatalog(path.join(here, "src/data"));
const searchTree=finderTree(C);
const { site, tours, enquiryTours, tourBy, categories, catBy, resorts, places, offices, destinations } = C;
const filters = archives(C.raw);
for(const a of filters.filter(a=>a.field==="pickups")){
  a.path.de="/de"+a.path.en;
  a.name.de="Ausflüge ab "+C.locTerm[a.id].name.de;
}
const zones = C.areas.filter(a => a.wp !== 324);
const zoneUrl = (lang, id) => {
  const resort = resorts.find(r => r.wp === id);
  const a = filters.find(f => f.field === "pickups" && f.id === id);
  return resort ? url(lang, "resort", resort.slug) : a.path[lang] || a.path.en;
};
// WPML serves this Spanish term with a language-neutral alias in the Yoast sitemap.
const buggy = catBy["buggy-lanzarote"];
buggy.path.es = "/es/trip-types/excursiones-en-buggy-por-lanzarote/";
buggy.h1 = { en: "Buggy Tours in Lanzarote", es: "Excursiones en buggy por Lanzarote" };
for (const lang of ['en','es','de']) if(C.panel.categories?.[buggy.slug]?.['h1.'+lang]) buggy.h1[lang]=C.panel.categories[buggy.slug]['h1.'+lang];
const allTrips = [...tours, ...enquiryTours];
const bookableIn = (lang, list = allTrips) => list.map((t) => bookingForLanguage(t, lang)).filter((t) => t.price != null && (lang !== "es" || t.hasEs));
const reviews = JSON.parse(fs.readFileSync(path.join(here, "src/data/reviews.json"), "utf8"));
const reels = JSON.parse(fs.readFileSync(path.join(here, "src/data/reels.json"), "utf8")).items;
const posts = fs.existsSync(path.join(here, "src/data/posts.json")) ? JSON.parse(fs.readFileSync(path.join(here, "src/data/posts.json"), "utf8")).posts : [];
const promo = JSON.parse(fs.readFileSync(path.join(here, "src/data/promo.json"), "utf8"));
const departures = JSON.parse(fs.readFileSync(path.join(here, "src/data/departures.json"), "utf8"));
const scheduleLinks = JSON.parse(fs.readFileSync(path.join(here, "src/data/wordpress-schedule-links.json"), "utf8"));
const legalPages = fs.existsSync(path.join(here, "src/data/legal.json")) ? JSON.parse(fs.readFileSync(path.join(here, "src/data/legal.json"), "utf8")).pages : [];
applyPages(C.panel, { experiences, reviews, promo, posts, reels, legalPages, guides });
applySchedule(C, departures, scheduleLinks);
const legalBy = Object.fromEntries(legalPages.map((pg) => [pg.slug.en, pg]));
// Guides and posts are written in en/es; de/it/fr fall back to English until translated.
for (const g of guides) for (const l of ["de", "it", "fr"]) if (!g[l]) g[l] = g.en;
for (const pst of posts) for (const f of ["blocks", "title", "seoTitle", "description"]) for (const l of ["de", "it", "fr"]) if (pst[f] && !pst[f][l]) pst[f][l] = pst[f].en;
function legalUrl(lang, enSlug) {
  const pg = legalBy[enSlug];
  if (!pg) return `${BOOK}/${enSlug}/`;
  return lang === "es" && pg.slug.es ? `/es/${pg.slug.es}/` : `/${pg.slug.en}/`;
}
const promoLive = () => promo.active && promo.code && (!promo.expires || promo.expires >= new Date().toISOString().slice(0, 10));
// Old trip URLs that the live site already redirected, so blog links to them still find their tour.
const oldTripTo = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(here, "src/data/migration/old-urls.json"), "utf8")).paths.filter((x) => x.liveTo).map((x) => [x.path, x.liveTo]));

const preview = process.env.DEPLOY_PREVIEW === "1";
const verification = JSON.parse(fs.readFileSync(path.join(here, "src/data/migration/google-verification.json"), "utf8"));
const SITE = (process.env.CANONICAL_ORIGIN || site.url).replace(/\/$/, "");
const BOOK = (process.env.BOOKING_ORIGIN || site.bookingOrigin).replace(/\/$/, "");
const OUT = path.join(here, preview && process.env.TD_STAGE === "1" ? "local/datos/stage" : "dist");
const previewRoot=preview&&process.env.TD_STAGE==="1"&&process.env.TD_ONLINE_ROOT;
const INDEX_LANGS = ["en", "es"];
const LANGS = ["en", "es", "de"];
const htmlMap = { en: "/excursions-tickets-direct-sitemap/", es: "/es/excursiones-tickets-direct-mapa-del-sitio/" };
const ORG_ID = `${SITE}/#organization`;
const BUILD_ID = Date.now().toString(36);
const mainCats = categories.filter((c) => !c.secondary && tours.some((t) => t.cats.includes(c.slug)));
// Related guides shown on each category page, to funnel money pages into the SEO content (and back).
const guideBy = Object.fromEntries(guides.map((g) => [g.slug, g]));
const CAT_GUIDES = {
  "boat-trips": ["best-catamaran-trips-lanzarote", "best-beaches-lanzarote", "things-to-do-lanzarote"],
  "bus-tours": ["lanzarote-volcano-tours", "lanzarote-without-a-car", "things-to-do-lanzarote"],
  "buggy-tours": ["things-to-do-lanzarote", "lanzarote-7-day-itinerary"],
  "buggy-lanzarote": ["things-to-do-lanzarote", "lanzarote-7-day-itinerary"],
  "water-sports": ["best-beaches-lanzarote", "things-to-do-lanzarote"],
  "underwater": ["lanzarote-excursions-with-kids", "things-to-do-lanzarote"],
  "parks": ["lanzarote-excursions-with-kids", "things-to-do-lanzarote"],
  "ferries-islands": ["best-catamaran-trips-lanzarote", "things-to-do-lanzarote"],
  "nightlife": ["things-to-do-lanzarote", "best-excursions-in-lanzarote"],
  "private": ["best-excursions-in-lanzarote", "things-to-do-lanzarote"],
  "special-packs": ["best-excursions-in-lanzarote", "lanzarote-7-day-itinerary"],
};
// Hero photo for each guide (uses an existing, optimised tour photo so text pages aren't bare).
const GUIDE_HERO = {
  "best-excursions-in-lanzarote": "lanzarotes-highlights-tour",
  "things-to-do-lanzarote": "lanzarote-grand-tour",
  "lanzarote-volcano-tours": "full-day-volcanoes",
  "best-catamaran-trips-lanzarote": "la-graciosa-all-inclusive-catamaran-cruise",
  "best-beaches-lanzarote": "papagayo-all-inclusive-catamaran-cruise",
  "lanzarote-7-day-itinerary": "lanzarotes-highlights-tour",
  "lanzarote-3-day-itinerary": "lanzarote-grand-tour",
  "lanzarote-without-a-car": "half-day-volcanoes-tour-2",
  "is-lanzarote-worth-visiting": "lanzarotes-highlights-tour",
  "lanzarote-in-november": "sunset-catamaran-dolphins",
  "arrecife-cruise-port": "caves-express",
  "lanzarote-excursion-prices": "lanzarote-grand-tour",
  "lanzarote-shore-excursions-cruise-port": "lanzarotes-highlights-tour",
  "windy-day-lanzarote-boat-cancelled": "caves-express",
  "lanzarote-excursions-with-kids": "aquapark-costa-teguise",
  "book-lanzarote-excursions-direct": "lanzarotes-highlights-tour",
  "lanzarote-excursions-in-winter": "sunset-catamaran-dolphins",
};
const guideHero = (slug, lang) => {
  const t = tourBy[GUIDE_HERO[slug]];
  const img = t?.images?.[0];
  return img ? { src: img.src, alt: img.alt || t.name[lang] } : null;
};
const masterSlots = new Map(tours.flatMap(t => (departures.trips[t.id] || []).map(p => [p.id, p.dates])));
// Keep the underlying rates and availability feeds intact for calendar updates.
// An unconfirmed park season cannot set the starting price for a group of tours.
const seasonPending = t => tourBy[t.slug]?.id === aquaparkId &&
  !availabilityFor(t).packages.some(pkg => pkg.dates.length);
const priced = t => t.price != null && !seasonPending(t);
const listedTrip = t => seasonPending(t) ? { ...t, price: null, child: null } : t;
const startingPrice = list => Math.min(...list.filter(priced).map(t => t.price));
const minPrice = startingPrice(tours);
const BESTSELLERS = new Set([...tours].sort((a, b) => b.popularity - a.popularity).slice(0, 10).map((t) => t.slug));
// Average of the walk-in offices' Google ratings (shown as such; review counts aren't public here, so no schema).
const ratedOffices = offices.filter((o) => Number(o.gbp?.rating));
const avgRating = ratedOffices.length ? (ratedOffices.reduce((n, o) => n + Number(o.gbp.rating), 0) / ratedOffices.length).toFixed(1) : null;
// Spanish URL segment for activity-by-resort pages.
const CAT_ES = { "boat-trips": "excursiones-en-barco", "buggy-tours": "buggies", "bus-tours": "excursiones-en-autobus", "water-sports": "deportes-acuaticos", underwater: "buceo-y-submarino", "ferries-islands": "ferris-y-otras-islas", "special-packs": "packs", parks: "parques", nightlife: "noche-y-espectaculos", private: "tours-privados" };
const comboSlug = (lang, c) => (lang === "es" ? CAT_ES[c.slug] || c.slug : c.slug);
const combos = resorts.flatMap((r) => mainCats.map((c) => ({ r, c, list: tours.filter((t) => t.resorts.includes(r.slug) && t.cats.includes(c.slug)) }))).filter((x) => x.list.length >= 3);
const comboUrl = (lang, r, c) => `${prefix(lang)}/${SEG[lang].resort}/${r.slug}/${comboSlug(lang, c)}/`;

// ---------- i18n ----------
const T = {
  en: {
    locale: "en_GB", htmlLang: "en",
    nav: { tours: "All excursions", excursions: "Excursions", activities: "Activities", explore: "Explore Lanzarote", resorts: "Where you stay", islands: "Destinations", thingsToDo: "Things to Do", travelGuide: "Travel Guide", cruise: "Cruise Visitors", guides: "Guides", offices: "Our offices", about: "About us" },
    from: "From", book: "Book now", ask: "Ask on WhatsApp", child: "Child", adult: "Adult",
    freeCancel: "Free cancellation up to 24h", duration: "Duration",
    onRequest: "Price on request", onRequestLead: "Prices for this trip depend on the date and group. Ask us on WhatsApp or by phone for today's price and availability.",
    home: "Home", faqTitle: "Frequently asked questions", related: "You may also like", popular: "Most popular excursions",
    overview: "Overview", itinerary: "Itinerary", includes: "What's included", excludes: "Not included", pickupsTitle: "Pickup available from", placesTitle: "Places you'll visit", video: "Watch the video", options: "Prices & options", goodToKnow: "Good to know",
    seeAll: "See all", allTours: "All excursions",
    deposit: (p) => (p ? `Pay ${p}% deposit online, the rest on the day` : "Small deposit online, the rest on the day"),
    gtk: ["Pickup point and time are confirmed when you book (e-ticket sent straight away).", "Free cancellation up to 24 hours before the activity.", "Questions? Real local people answer 24h on WhatsApp."],
    wildlife: "Dolphins and other wildlife live in the wild: sightings are likely but never guaranteed.",
    updated: "Updated", by: "By the Tickets Direct team, Lanzarote", blog: "From our blog", published: "Published",
    stay: "Where are you staying?",
    distances: "Approximate travel times", officeHere: "Our offices here", ourOffices: "Our offices in Lanzarote",
    finderTitle: "Find your excursion", resortAny: "Any resort", catAny: "Any activity", find: "Show excursions",
    filters: { all: "All", family: "Family", couples: "Couples", adventure: "Adventure", "half-day": "Half day", "full-day": "Full day", "island-hop": "Other islands", wildlife: "Wildlife", "rainy-day": "Windy / rainy day", nightlife: "Nightlife", pack: "Packs" },
    maxPrice: "Max price", results: "excursions", noResults: "No excursions match these filters.",
    contact: "Contact", call: "Call", email: "Email", followUs: "Follow us",
    reviewsTitle: "What our guests say", readReviews: "Read our reviews on Tripadvisor", googleReviews: (r, n) => `Rated ${r}★ on average across our ${n} offices on Google. Read the reviews for the office nearest you:`,
    heroTitle: "Lanzarote excursions, booked direct with the locals",
    tagline: "Lanzarote's One Stop Shop",
    heroLead: (n) => `${n} boat trips, volcano tours, buggies, water sports and island trips, sold by a Lanzarote agency since ${site.foundingYear}, with ${site.officeCount} offices in Costa Teguise, Puerto del Carmen and Playa Blanca.`,
    whyTitle: "Why book with Tickets Direct?",
    whyLead: "We are the only excursion company that sells online and has walk-in offices in all three main resorts of Lanzarote. Book on the web, then talk to us face to face.",
    heritageTitle: "A Lanzarote company since 2000",
    heritage: "Tickets Direct grew out of Lineas Marítimas Romero, one of the island's best-known boat companies. We only work in Lanzarote, and every recommendation comes from people who live here.",
    islandsTitle: "Destinations & must-see places", guidesTitle: "Plan your trip: local guides",
    chat: { open: "Need help choosing?", title: "Tickets Direct assistant", hello: "Hi! I can help you find the right excursion. Where are you staying, and what do you feel like doing?", placeholder: "e.g. boat trip with kids under €60", send: "Send", human: "Talk to a person on WhatsApp", chips: ["Boat trips", "With kids", "Under €70", "Windy day plan", "Cruise passenger"] },
    notFound: "Page not found", notFoundLead: "This page doesn't exist, but our excursions do.",
    legal: "Legal notice", privacy: "Privacy", cookies: "Cookies", terms: "Terms", cancellation: "Cancellation policy",
    officesLead: `Book online or visit us in person. We have ${site.officeCount} offices across Lanzarote's main resorts.`,
    addressTbc: "Ask us on WhatsApp for directions to this office.", directions: "Directions",
    aboutTitle: "About Tickets Direct Excursions Lanzarote",
    priceTable: ["Excursion", "Type", "Duration", "From"],
    contactTitle: "Contact Tickets Direct", contactLead: "Real local people, 24 hours a day, in English and Spanish.",
    destTitle: "Lanzarote destinations", destLead: "Every place our excursions visit, with the tours that take you there.",
    quickFacts: "Quick facts", toursTo: (n) => `Excursions to ${n}`, aboutPlace: (n) => `About ${n}`,
    langs: "Languages", minAge: (n) => `Minimum age ${n}`, installApp: "Install app",
    bk: { option: "Option", date: "Date", checking: "Checking availability…", pickDate: "Choose a date", noDates: "No online dates right now: ask us on WhatsApp", total: "Total", depositToday: "Deposit today", onDay: "rest on the day", travellers: "Travellers", waBook: "Book on WhatsApp", add: "Add to booking", pickFirst: "Choose a date and at least one traveller", soldOut: "Not enough seats left on this date — ask us on WhatsApp", added: "Added to your booking", viewCart: "View booking" },
    cart: { nav: "My bookings", title: "Your booking", empty: "Your booking is empty.", browse: "Browse excursions", remove: "Remove", when: "When", travellers: "Travellers", item: "Excursion", each: "each", summary: "Summary", total: "Total", depositNow: "Deposit to pay now", balance: "Balance on the day", continue: "Continue to your details", details: "Your details", lead: "Lead traveller", name: "Full name", email: "Email", phone: "Phone (with country code)", hotel: "Hotel & room number", hotelPh: "e.g. Hotel Las Olas, room 214", pickup: "Pickup point (if known)", notes: "Anything we should know?", notesPh: "Children's ages, dietary needs, flight times, access needs…", place: "Pay and book", payNote: "Your booking is confirmed automatically once the payment is verified.", required: "Please fill in your name, email and phone.", okTitle: "Booking confirmed", ref: "Your reference", okLead: "Your payment has been verified.", download: "Save a copy", newBooking: "Make another booking", step1: "Booking", step2: "Details", step3: "Confirmation", backToCart: "Back to booking" },
    badges: { best: "Bestseller", family: "Family favourite" },
    bestFor: { couples: "Great for couples", adventure: "Great for adventure", family: "Great for families", wildlife: "Great for wildlife" },
    reelsTitle: "Watch before you book", reelsLead: "Real clips from the excursions we sell.", reelsNav: "Reels", watchOn: "Watch on", bookThis: "Book this tour", subscribe: "Subscribe on YouTube", tourShorts: "Watch this tour",
    counters: { tours: "excursions", since: "selling since", offices: "walk-in offices", rating: "avg. Google rating of our offices" },
    byActivity: "By activity", fromResort: "From your resort",
    comboH1: (c, r, n) => `${c} from ${r}: ${n} tours with pickup`,
    comboLead: (c, r, n, min, d) => `${n} ${c.toLowerCase()} collect guests from ${r}, from ${min}. Durations range from ${d}. Book online with a deposit, or walk into one of our ${r} offices.`,
    pickupPointsTitle: "Pickup & meeting points", kind: { pickup: "Pickup", meeting: "Meeting point" }, time: "Time", timeOnTicket: "on your e-ticket", collectionIn: (n) => `Collection points in ${n}`,
    app: {
      title: "Get the Tickets Direct app", install: "Install the app", nav: "Get the app",
      lead: "Install Tickets Direct on your phone, tablet or computer: one tap to all Lanzarote excursions, prices and our assistant, even with a weak connection.",
      steps: [
        ["Android phone or tablet", ["Open this site in Chrome.", "Tap “Install the app”, or open the ⋮ menu and choose “Install app”.", "Find Tickets Direct on your home screen."]],
        ["iPhone or iPad", ["Open this site in Safari.", "Tap the Share button (square with an arrow).", "Choose “Add to Home Screen” and tap Add."]],
        ["Windows, Mac or Chromebook", ["Open this site in Chrome or Edge.", "Click the install icon in the address bar, or “Install the app” on this page.", "Tickets Direct opens in its own window and appears in your apps."]],
      ],
      whyTitle: "Why install it?",
      why: ["Opens instantly from your home screen, like any app", "Pages you've visited still work with a weak or no connection", "Assistant, WhatsApp and booking always one tap away", "No app store and no account needed"],
    },
  },
  es: {
    locale: "es_ES", htmlLang: "es",
    nav: { tours: "Todas las excursiones", excursions: "Excursiones", activities: "Actividades", explore: "Descubre Lanzarote", resorts: "Dónde te alojas", islands: "Destinos", thingsToDo: "Qué hacer", travelGuide: "Guía de viaje", cruise: "Cruceristas", guides: "Guías", offices: "Oficinas", about: "Quiénes somos" },
    from: "Desde", book: "Reservar", ask: "Preguntar por WhatsApp", child: "Niño", adult: "Adulto",
    freeCancel: "Cancelación gratuita hasta 24 h", duration: "Duración",
    onRequest: "Precio a consultar", onRequestLead: "El precio de esta excursión depende de la fecha y del grupo. Pregúntanos por WhatsApp o por teléfono el precio y la disponibilidad de hoy.",
    home: "Inicio", faqTitle: "Preguntas frecuentes", related: "También te puede gustar", popular: "Excursiones más populares",
    overview: "Descripción", itinerary: "Itinerario", includes: "Qué incluye", excludes: "No incluye", pickupsTitle: "Recogida disponible en", placesTitle: "Lugares que visitarás", video: "Ver el vídeo", options: "Precios y opciones", goodToKnow: "Información útil",
    seeAll: "Ver todas", allTours: "Todas las excursiones",
    deposit: (p) => (p ? `Paga un ${p}% de depósito online y el resto el día de la excursión` : "Pequeño depósito online y el resto el día de la excursión"),
    gtk: ["El punto y la hora de recogida se confirman al reservar (recibes el e-ticket al momento).", "Cancelación gratuita hasta 24 horas antes de la actividad.", "¿Dudas? Personas reales te responden 24 h por WhatsApp."],
    wildlife: "Los delfines y demás fauna viven en libertad: es probable verlos, pero nunca está garantizado.",
    updated: "Actualizado", by: "Por el equipo de Tickets Direct, Lanzarote", blog: "Del blog", published: "Publicado",
    stay: "¿Dónde te alojas?",
    distances: "Tiempos de viaje aproximados", officeHere: "Nuestras oficinas aquí", ourOffices: "Nuestras oficinas en Lanzarote",
    finderTitle: "Encuentra tu excursión", resortAny: "Cualquier zona", catAny: "Cualquier actividad", find: "Ver excursiones",
    filters: { all: "Todas", family: "Familias", couples: "Parejas", adventure: "Aventura", "half-day": "Medio día", "full-day": "Día completo", "island-hop": "Otras islas", wildlife: "Fauna", "rainy-day": "Día de viento / lluvia", nightlife: "Noche", pack: "Packs" },
    maxPrice: "Precio máx.", results: "excursiones", noResults: "Ninguna excursión coincide con estos filtros.",
    contact: "Contacto", call: "Llamar", email: "Email", followUs: "Síguenos",
    reviewsTitle: "Lo que dicen nuestros clientes", readReviews: "Lee nuestras opiniones en Tripadvisor", googleReviews: (r, n) => `Valoración media de ${r}★ en Google entre nuestras ${n} oficinas. Lee las opiniones de la oficina más cercana:`,
    heroTitle: "Excursiones en Lanzarote, reservadas directo con los de aquí",
    tagline: "Tu tienda de excursiones en Lanzarote",
    heroLead: (n) => `${n} excursiones en barco, volcanes, buggies, deportes acuáticos y otras islas, de la mano de una agencia de Lanzarote desde ${site.foundingYear}, con ${site.officeCount} oficinas en Costa Teguise, Puerto del Carmen y Playa Blanca.`,
    whyTitle: "¿Por qué reservar con Tickets Direct?",
    whyLead: "Somos la única empresa de excursiones que vende online y tiene oficinas en los tres grandes centros turísticos de Lanzarote. Reserva en la web y habla con nosotros en persona.",
    heritageTitle: "Una empresa de Lanzarote desde 2000",
    heritage: "Tickets Direct nació de Líneas Marítimas Romero, una de las navieras más conocidas de la isla. Solo trabajamos en Lanzarote, y cada recomendación viene de gente que vive aquí.",
    islandsTitle: "Destinos y lugares imprescindibles", guidesTitle: "Planifica tu viaje: guías locales",
    chat: { open: "¿Te ayudamos a elegir?", title: "Asistente de Tickets Direct", hello: "¡Hola! Te ayudo a encontrar la excursión ideal. ¿Dónde te alojas y qué te apetece hacer?", placeholder: "p. ej. barco con niños por menos de 60 €", send: "Enviar", human: "Hablar con una persona por WhatsApp", chips: ["Barcos", "Con niños", "Menos de 70 €", "Plan para día de viento", "Vengo en crucero"] },
    notFound: "Página no encontrada", notFoundLead: "Esta página no existe, pero nuestras excursiones sí.",
    legal: "Aviso legal", privacy: "Privacidad", cookies: "Cookies", terms: "Condiciones", cancellation: "Política de cancelación",
    officesLead: `Reserva online o visítanos en persona. Tenemos ${site.officeCount} oficinas en los principales centros turísticos de Lanzarote.`,
    addressTbc: "Escríbenos por WhatsApp y te indicamos cómo llegar a esta oficina.", directions: "Cómo llegar",
    aboutTitle: "Sobre Tickets Direct Excursions Lanzarote",
    priceTable: ["Excursión", "Tipo", "Duración", "Desde"],
    contactTitle: "Contacta con Tickets Direct", contactLead: "Personas reales de aquí, 24 horas al día, en español e inglés.",
    destTitle: "Destinos en Lanzarote", destLead: "Todos los lugares que visitan nuestras excursiones, con las excursiones que te llevan.",
    quickFacts: "Datos rápidos", toursTo: (n) => `Excursiones a ${n}`, aboutPlace: (n) => `Sobre ${n}`,
    langs: "Idiomas", minAge: (n) => `Edad mínima ${n}`, installApp: "Instalar app",
    bk: { option: "Opción", date: "Fecha", checking: "Consultando disponibilidad…", pickDate: "Elige una fecha", noDates: "Ahora no hay fechas online: pregúntanos por WhatsApp", total: "Total", depositToday: "Depósito hoy", onDay: "resto el día de la excursión", travellers: "Viajeros", waBook: "Reservar por WhatsApp", add: "Añadir a la reserva", pickFirst: "Elige una fecha y al menos un viajero", soldOut: "No quedan plazas suficientes ese día: escríbenos por WhatsApp", added: "Añadido a tu reserva", viewCart: "Ver reserva" },
    cart: { nav: "Mis reservas", title: "Tu reserva", empty: "Tu reserva está vacía.", browse: "Ver excursiones", remove: "Quitar", when: "Cuándo", travellers: "Viajeros", item: "Excursión", each: "c/u", summary: "Resumen", total: "Total", depositNow: "Depósito a pagar ahora", balance: "Resto el día de la excursión", continue: "Continuar con tus datos", details: "Tus datos", lead: "Viajero principal", name: "Nombre completo", email: "Correo electrónico", phone: "Teléfono (con prefijo del país)", hotel: "Hotel y número de habitación", hotelPh: "p. ej. Hotel Las Olas, habitación 214", pickup: "Punto de recogida (si lo sabes)", notes: "¿Algo que debamos saber?", notesPh: "Edades de los niños, dieta, horarios de vuelo, necesidades de acceso…", place: "Pagar y reservar", payNote: "La reserva se confirma automáticamente al verificar el pago.", required: "Indica tu nombre, correo y teléfono.", okTitle: "Reserva confirmada", ref: "Tu referencia", okLead: "El pago se ha verificado.", download: "Guardar una copia", newBooking: "Hacer otra reserva", step1: "Reserva", step2: "Datos", step3: "Confirmación", backToCart: "Volver a la reserva" },
    badges: { best: "Más vendida", family: "Favorita en familia" },
    bestFor: { couples: "Ideal para parejas", adventure: "Ideal para aventura", family: "Ideal para familias", wildlife: "Ideal para fauna" },
    reelsTitle: "Míralo antes de reservar", reelsLead: "Vídeos reales de las excursiones que vendemos.", reelsNav: "Vídeos", watchOn: "Ver en", bookThis: "Reservar esta excursión", subscribe: "Suscríbete en YouTube", tourShorts: "Mira esta excursión",
    counters: { tours: "excursiones", since: "vendiendo desde", offices: "oficinas", rating: "valoración media en Google de nuestras oficinas" },
    byActivity: "Por actividad", fromResort: "Desde tu zona",
    comboH1: (c, r, n) => `${c} desde ${r}: ${n} excursiones con recogida`,
    comboLead: (c, r, n, min, d) => `${n} excursiones de ${c.toLowerCase()} recogen en ${r}, desde ${min}. Duración de ${d}. Reserva online con depósito o ven a una de nuestras oficinas de ${r}.`,
    pickupPointsTitle: "Puntos de recogida y encuentro", kind: { pickup: "Recogida", meeting: "Punto de encuentro" }, time: "Hora", timeOnTicket: "en tu e-ticket", collectionIn: (n) => `Puntos de recogida en ${n}`,
    app: {
      title: "Descarga la app de Tickets Direct", install: "Instalar la app", nav: "Descarga la app",
      lead: "Instala Tickets Direct en tu móvil, tablet u ordenador: todas las excursiones de Lanzarote, precios y nuestro asistente a un toque, incluso con mala conexión.",
      steps: [
        ["Móvil o tablet Android", ["Abre esta web en Chrome.", "Pulsa “Instalar la app” o abre el menú ⋮ y elige “Instalar aplicación”.", "Encontrarás Tickets Direct en tu pantalla de inicio."]],
        ["iPhone o iPad", ["Abre esta web en Safari.", "Pulsa el botón Compartir (cuadrado con flecha).", "Elige “Añadir a pantalla de inicio” y pulsa Añadir."]],
        ["Windows, Mac o Chromebook", ["Abre esta web en Chrome o Edge.", "Haz clic en el icono de instalar de la barra de direcciones o en “Instalar la app” en esta página.", "Tickets Direct se abre en su propia ventana y aparece entre tus aplicaciones."]],
      ],
      whyTitle: "¿Por qué instalarla?",
      why: ["Se abre al instante desde tu pantalla de inicio, como cualquier app", "Las páginas que ya visitaste funcionan con poca o sin conexión", "Asistente, WhatsApp y reservas siempre a un toque", "Sin tienda de apps ni registro"],
    },
  },
};

// German/Italian/French start from English and get translated over time (see 06-language-research).
const cloneT = (o) => Array.isArray(o) ? o.map(cloneT) : (o && typeof o === "object" ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, cloneT(v)])) : o);
for (const L2 of ["de", "it", "fr"]) { T[L2] = cloneT(T.en); T[L2].htmlLang = L2; }
T.de.locale = "de_DE"; T.it.locale = "it_IT"; T.fr.locale = "fr_FR";

Object.assign(T.de, {
  nav: { tours: "Alle Ausflüge", excursions: "Ausflüge", activities: "Aktivitäten", explore: "Lanzarote entdecken", resorts: "Dein Urlaubsort", islands: "Reiseziele", thingsToDo: "Aktivitäten & Tipps", travelGuide: "Reiseführer", cruise: "Kreuzfahrtgäste", guides: "Reiseführer", offices: "Unsere Büros", about: "Über uns" },
  from: "Ab", book: "Jetzt buchen", ask: "Auf WhatsApp fragen", child: "Kind", adult: "Erwachsener",
  freeCancel: "Kostenlose Stornierung bis 24 Std.", duration: "Dauer",
  onRequest: "Preis auf Anfrage", onRequestLead: "Die Preise für diesen Ausflug hängen vom Datum und der Gruppe ab. Frag uns per WhatsApp oder telefonisch nach dem heutigen Preis und der Verfügbarkeit.",
  home: "Startseite", faqTitle: "Häufig gestellte Fragen", related: "Das könnte dir auch gefallen", popular: "Beliebteste Ausflüge",
  overview: "Überblick", itinerary: "Ablauf", includes: "Inklusive", excludes: "Nicht inklusive", pickupsTitle: "Abholung möglich ab", placesTitle: "Diese Orte besuchst du", video: "Video ansehen", options: "Preise & Optionen", goodToKnow: "Gut zu wissen",
  seeAll: "Alle ansehen", allTours: "Alle Ausflüge",
  deposit: (p) => (p ? `${p}% Anzahlung online, den Rest am Tag` : "Kleine Anzahlung online, den Rest am Tag"),
  gtk: ["Abholort und -zeit werden bei der Buchung bestätigt (E-Ticket sofort per E-Mail).", "Kostenlose Stornierung bis 24 Stunden vor der Aktivität.", "Fragen? Echte Einheimische antworten rund um die Uhr auf WhatsApp."],
  wildlife: "Delfine und andere Wildtiere leben in freier Natur: Sichtungen sind wahrscheinlich, aber nie garantiert.",
  updated: "Aktualisiert", by: "Vom Tickets-Direct-Team, Lanzarote", blog: "Aus unserem Blog", published: "Veröffentlicht",
  stay: "Wo wohnst du?",
  distances: "Ungefähre Fahrzeiten", officeHere: "Unsere Büros hier", ourOffices: "Unsere Büros auf Lanzarote",
  finderTitle: "Finde deinen Ausflug", resortAny: "Beliebiger Ort", catAny: "Beliebige Aktivität", find: "Ausflüge anzeigen",
  filters: { all: "Alle", family: "Familie", couples: "Paare", adventure: "Abenteuer", "half-day": "Halbtags", "full-day": "Ganztags", "island-hop": "Andere Inseln", wildlife: "Tierwelt", "rainy-day": "Windiger / Regentag", nightlife: "Nachtleben", pack: "Pakete" },
  maxPrice: "Höchstpreis", results: "Ausflüge", noResults: "Keine Ausflüge passen zu diesen Filtern.",
  contact: "Kontakt", call: "Anrufen", email: "E-Mail", followUs: "Folge uns",
  reviewsTitle: "Das sagen unsere Gäste", readReviews: "Lies unsere Bewertungen auf Tripadvisor", googleReviews: (r, n) => `Durchschnittlich mit ${r}★ bewertet in unseren ${n} Büros auf Google. Lies die Bewertungen des Büros in deiner Nähe:`,
  heroTitle: "Lanzarote-Ausflüge, direkt bei den Einheimischen gebucht",
  tagline: "Lanzarotes zentrale Anlaufstelle",
  heroLead: (n) => `${n} Bootstouren, Vulkanausflüge, Buggys, Wassersport und Inseltrips, verkauft von einer Agentur auf Lanzarote seit ${site.foundingYear}, mit ${site.officeCount} Büros in Costa Teguise, Puerto del Carmen und Playa Blanca.`,
  whyTitle: "Warum bei Tickets Direct buchen?",
  whyLead: "Wir sind die einzige Ausflugsagentur, die online verkauft und zugleich Büros zum Hereinkommen in allen drei großen Urlaubsorten Lanzarotes hat. Buche im Netz und sprich dann persönlich mit uns.",
  heritageTitle: "Ein Unternehmen aus Lanzarote seit 2000",
  heritage: "Tickets Direct ist aus Líneas Marítimas Romero hervorgegangen, einer der bekanntesten Reedereien der Insel. Wir arbeiten nur auf Lanzarote, und jede Empfehlung kommt von Menschen, die hier leben.",
  islandsTitle: "Reiseziele & Sehenswürdigkeiten", guidesTitle: "Plane deine Reise: lokale Reiseführer",
  chat: { open: "Hilfe bei der Auswahl?", title: "Tickets-Direct-Assistent", hello: "Hallo! Ich helfe dir, den richtigen Ausflug zu finden. Wo wohnst du, und worauf hast du Lust?", placeholder: "z. B. Bootstour mit Kindern unter 60 €", send: "Senden", human: "Mit einer Person auf WhatsApp sprechen", chips: ["Bootstouren", "Mit Kindern", "Unter 70 €", "Plan für windige Tage", "Kreuzfahrtgast"] },
  notFound: "Seite nicht gefunden", notFoundLead: "Diese Seite gibt es nicht, unsere Ausflüge schon.",
  legal: "Impressum", privacy: "Datenschutz", cookies: "Cookies", terms: "AGB", cancellation: "Stornobedingungen",
  officesLead: `Buche online oder besuche uns persönlich. Wir haben ${site.officeCount} Büros in den wichtigsten Urlaubsorten Lanzarotes.`,
  addressTbc: "Frag uns per WhatsApp nach dem Weg zu diesem Büro.", directions: "Route",
  aboutTitle: "Über Tickets Direct Excursions Lanzarote",
  priceTable: ["Ausflug", "Art", "Dauer", "Ab"],
  contactTitle: "Tickets Direct kontaktieren", contactLead: "Echte Einheimische, rund um die Uhr, auf Englisch und Spanisch.",
  destTitle: "Reiseziele auf Lanzarote", destLead: "Jeder Ort, den unsere Ausflüge besuchen, mit den Touren, die dich hinbringen.",
  quickFacts: "Auf einen Blick", toursTo: (n) => `Ausflüge nach ${n}`, aboutPlace: (n) => `Über ${n}`,
  langs: "Sprachen", minAge: (n) => `Mindestalter ${n}`, installApp: "App installieren",
  bk: { option: "Option", date: "Datum", checking: "Verfügbarkeit wird geprüft…", pickDate: "Datum wählen", noDates: "Gerade keine Online-Termine: frag uns auf WhatsApp", total: "Gesamt", depositToday: "Anzahlung heute", onDay: "Rest am Tag", travellers: "Reisende", waBook: "Auf WhatsApp buchen", add: "Zur Buchung hinzufügen", pickFirst: "Wähle ein Datum und mindestens einen Reisenden", soldOut: "An diesem Tag nicht genug Plätze frei — frag uns auf WhatsApp", added: "Zur Buchung hinzugefügt", viewCart: "Buchung ansehen" },
  cart: { nav: "Meine Buchungen", title: "Deine Buchung", empty: "Deine Buchung ist leer.", browse: "Ausflüge ansehen", remove: "Entfernen", when: "Wann", travellers: "Reisende", item: "Ausflug", each: "pro Person", summary: "Übersicht", total: "Gesamt", depositNow: "Jetzt fällige Anzahlung", balance: "Restbetrag am Tag", continue: "Weiter zu deinen Daten", details: "Deine Daten", lead: "Hauptreisender", name: "Vollständiger Name", email: "E-Mail", phone: "Telefon (mit Ländervorwahl)", hotel: "Hotel & Zimmernummer", hotelPh: "z. B. Hotel Las Olas, Zimmer 214", pickup: "Abholpunkt (falls bekannt)", notes: "Sollten wir etwas wissen?", notesPh: "Alter der Kinder, Ernährung, Flugzeiten, Barrierefreiheit…", place: "Zahlen und buchen", payNote: "Nach der Zahlungsprüfung wird deine Buchung automatisch bestätigt.", required: "Bitte Name, E-Mail und Telefon angeben.", okTitle: "Buchung bestätigt", ref: "Deine Referenz", okLead: "Deine Zahlung wurde geprüft.", download: "Kopie speichern", newBooking: "Weitere Buchung", step1: "Buchung", step2: "Daten", step3: "Bestätigung", backToCart: "Zurück zur Buchung" },
  badges: { best: "Bestseller", family: "Familienliebling" },
  bestFor: { couples: "Ideal für Paare", adventure: "Ideal für Abenteuer", family: "Ideal für Familien", wildlife: "Ideal für Tierbeobachtung" },
  reelsTitle: "Ansehen vor dem Buchen", reelsLead: "Echte Clips von den Ausflügen, die wir verkaufen.", reelsNav: "Reels", watchOn: "Ansehen auf", bookThis: "Diesen Ausflug buchen", subscribe: "Auf YouTube abonnieren", tourShorts: "Diesen Ausflug ansehen",
  counters: { tours: "Ausflüge", since: "verkaufen seit", offices: "Büros vor Ort", rating: "⌀ Google-Bewertung unserer Büros" },
  byActivity: "Nach Aktivität", fromResort: "Ab deinem Urlaubsort",
  comboH1: (c, r, n) => `${c} ab ${r}: ${n} Touren mit Abholung`,
  comboLead: (c, r, n, min, d) => `${n} ${c} holen Gäste in ${r} ab, ab ${min}. Die Dauer reicht von ${d}. Buche online mit Anzahlung oder komm in eines unserer Büros in ${r}.`,
  pickupPointsTitle: "Abhol- & Treffpunkte", kind: { pickup: "Abholung", meeting: "Treffpunkt" }, time: "Uhrzeit", timeOnTicket: "auf deinem E-Ticket", collectionIn: (n) => `Abholpunkte in ${n}`,
  app: {
    title: "Hol dir die Tickets-Direct-App", install: "App installieren", nav: "App holen",
    lead: "Installiere Tickets Direct auf Handy, Tablet oder Computer: mit einem Tipp zu allen Lanzarote-Ausflügen, Preisen und unserem Assistenten, auch bei schwacher Verbindung.",
    steps: [
      ["Android-Handy oder -Tablet", ["Öffne diese Seite in Chrome.", "Tippe auf „App installieren“ oder öffne das ⋮-Menü und wähle „App installieren“.", "Finde Tickets Direct auf deinem Startbildschirm."]],
      ["iPhone oder iPad", ["Öffne diese Seite in Safari.", "Tippe auf Teilen (Quadrat mit Pfeil).", "Wähle „Zum Home-Bildschirm“ und tippe auf Hinzufügen."]],
      ["Windows, Mac oder Chromebook", ["Öffne diese Seite in Chrome oder Edge.", "Klicke auf das Installationssymbol in der Adressleiste oder auf „App installieren“.", "Tickets Direct öffnet sich in einem eigenen Fenster und erscheint in deinen Apps."]],
    ],
    whyTitle: "Warum installieren?",
    why: ["Öffnet sofort vom Startbildschirm, wie jede App", "Besuchte Seiten funktionieren auch bei schwacher oder ohne Verbindung", "Assistent, WhatsApp und Buchung immer einen Tipp entfernt", "Kein App-Store und kein Konto nötig"],
  },
});

// ---------- routes ----------
// Tours, categories and destinations keep the exact URLs of the WordPress site (from catalog.json),
// so existing Google rankings and backlinks carry over. Our own pages use the segments below.
const SEG = {
  en: { reels: "reels", tours: "trip", resort: "excursions-from", destinations: "destinations", guide: "guides", offices: "offices", about: "about", faq: "faq", contact: "contact", app: "app", book: "book" },
  es: { reels: "reels", tours: "trip", resort: "excursiones-desde", destinations: "destinations", guide: "guias", offices: "oficinas", about: "sobre-nosotros", faq: "preguntas-frecuentes", contact: "contacto", app: "app", book: "reservar" },
};
SEG.de = { ...SEG.en, book: "buchen" };
const prefix = (lang) => (lang === "en" ? "" : `/${lang}`);
function url(lang, kind, slug) {
  if (kind === "home") return `${prefix(lang)}/`;
  if (kind === "tour") return tourBy[slug].path[lang] || prefix(lang) + tourBy[slug].path.en;
  if (kind === "cat") return catBy[slug].path[lang] || prefix(lang) + catBy[slug].path.en;
  if (kind === "resort" && lang !== "de") return filters.find(a => a.field === "pickups" && a.id === resorts.find(r => r.slug === slug).wp).path[lang];
  if (kind === "contact" && lang !== "de") return lang === "es" ? "/es/pongase-en-contacto-con/" : "/contact-us/";
  if (kind === "about" && lang === "es") return "/es/quienes-somos/";
  const seg = SEG[lang][kind];
  return slug ? `${prefix(lang)}/${seg}/${slug}/` : `${prefix(lang)}/${seg}/`;
}
const destUrl = (lang, d) => d.path[lang] || prefix(lang) + d.path.en;
const abs = (p) => SITE + p;
const altOf = (kind, slug) => Object.fromEntries(LANGS.map((l) => [l, url(l, kind, slug)]));

// ---------- helpers ----------
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const plain = (html) => String(html ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const clip = (s, n) => (s.length <= n ? s : s.slice(0, s.lastIndexOf(" ", n)).replace(/[,.;:]$/, "") + "…");
const dur = (lang, t) => formatDuration(lang, t);
const unitLabel = (lang, t) => (t.unit && t.unit !== "per-person" ? UNIT[lang][t.unit] : "");
const summary = (lang, t) => {
  const route = t.path[lang];
  // Keep the introduction, cards and structured data consistent with the reviewed copy.
  const reviewed = route && editorial.get(route);
  if (reviewed && !manualCopy.get(route)?.description) return reviewed.description;
  return clip(t.seo[lang]?.description || plain(t.overview[lang]), 150);
};
// Cart/checkout lives on-site now (replaces the external WordPress booking origin).
const bookingUrl = (lang) => url(lang, "book");

// Published departures are the dated slots provided by WordPress for each package.
function availabilityFor(t) {
  const packages = (departures.trips?.[t.id] || []).map((p) => {
    const pkg = t.packages.find(x => x.id === p.id);
    if (!pkg) throw Error("Unknown package " + p.id);
    let dates = p.dates;
    if (scheduleLinks.packagesOnRequest.includes(p.id)) dates = [];
    else if (p.schedulePackage) {
      const master = masterSlots.get(p.schedulePackage);
      if (!master || scheduleLinks.packages[p.id] !== p.schedulePackage) throw Error("Unverified calendar " + p.id);
      dates = master.map(day => ({ ...day, prices: day.prices.map(fare => {
        const id = scheduleLinks.categories[fare.id] || fare.id;
        if (!pkg.categories.some(c => c.id === id)) throw Error("Unknown category " + id);
        return { ...fare, id };
      }) }));
    }
    const master=scheduleLinks.packages[pkg.id];
    const stockCategories=Object.fromEntries(pkg.categories.map(c=>[c.id,master ? (Object.entries(scheduleLinks.categories).find(([,es])=>es===c.id)?.[0]||c.id) : c.id]));
    return { ...pkg, dates, stockId:master||pkg.id, stockCategories };
  });
  return {
    name: t.name, payment: t.payment, cutoff: t.bookingRules?.cutoff,
    id: t.id, slug: t.slug, currency: "EUR", timezone: departures.timezone || "Atlantic/Canary",
    importedAt: departures.importedByTrip?.[t.id] || departures.importedAt || null, packages,
  };
}
const waLink = (text) => `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}`;
const waTour = (lang, t) => waLink(lang !== "es" ? `Hi! I'd like to ask about "${t.name.en}".` : `¡Hola! Quiero información sobre "${t.name.es}".`);
const catName = (lang, c) => c.name[lang] || c.name.en || c.term?.name?.[lang] || c.slug;
const byPopularity = (a, b) => b.popularity - a.popularity || a.price - b.price;
const toursIn = (pred) => tours.filter(pred).sort(byPopularity);

const ICONS = {
  locate: '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3"/>',
  film: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M3 9h18M8 3l3 6m3-6 3 6"/><path d="M10 12v6l5-3z" fill="currentColor" stroke="none"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 10-13h-8Z"/>',
  family: '<circle cx="9" cy="8" r="4"/><path d="M2 21v-2a7 6 0 0 1 14 0v2m1-17a4 4 0 0 1 0 8m1 2q4 1 4 7"/>',
  mountain: '<path d="M2 19 9 6l4 7 3-5 6 11H2Zm5-9 2 2 2-2"/>',
  camera: '<rect x="3" y="6" width="18" height="14" rx="3"/><path d="m8 6 1-3h6l1 3"/><circle cx="12" cy="13" r="3.5"/>',
  left: '<path d="M20 12H4m7-7-7 7 7 7"/>',
  right: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  search: '<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
  sliders: '<path d="M3 7h3m5 0h10M3 17h10m5 0h3"/><circle cx="8.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>',
  boat: '<path d="M3 17l2 3h14l2-3H3zm2-2h14L12 4 5 15zm7-8v8"/>',
  buggy: '<circle cx="6.5" cy="17" r="2.5"/><circle cx="17.5" cy="17" r="2.5"/><path d="M4 14l2-5h8l4 5h2v3M9 17h6M8 9V6h5"/>',
  bus: '<rect x="4" y="4" width="16" height="13" rx="2"/><path d="M4 11h16M8 20v-3m8 3v-3"/>',
  wave: '<path d="M2 15c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 19c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M12 11V4l5 3-5 2"/>',
  sub: '<path d="M3 13a7 4 0 0 0 14 0 7 4 0 0 0-14 0zM17 13h4M10 9V6h3"/><circle cx="8" cy="13" r="1"/><circle cx="12" cy="13" r="1"/>',
  ferry: '<path d="M2 18c2 1 4 1 6 0s4-1 6 0 4 1 6 0M4 15l1-5h14l1 5M8 10V6h8v4"/>',
  pack: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18"/>',
  pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z"/><path d="M9 12l2 2 4-4"/>',
  chat: '<path d="M4 5h16v11H8l-4 4V5z"/>',
  wa: '<path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3z"/><path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.5-2-1-1 1c-1-.5-2-1.5-2.5-2.5l1-1-1-2L9 8.5z"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  mail: '<path d="M3 5h18v14H3z"/><path d="M3 7l9 6 9-6"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  download: '<path d="M12 4v11m0 0l-4-4m4 4l4-4M5 20h14"/>',
  play: '<path d="M8 5v14l11-7z"/>',
  ticket: '<path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 0 0 6v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-6V7z"/><path d="M14 5v14" stroke-dasharray="2 2"/>',
};
const icon = (name, cls = "i") => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ""}</svg>`;

// ---------- components ----------
function tourCard(lang, t) {
  t = listedTrip(bookingForLanguage(t, lang));
  const c = catBy[t.cat];
  const L = T[lang];
  const img = t.images[0];
  const media = img
    ? `<img src="${img.thumb}" alt="${esc(img.alt || t.name[lang])}" loading="lazy" decoding="async" width="560" height="350">`
    : `<div class="card-art art-${c.color}">${icon(c.icon, "art-icon")}</div>`;
  const flag = BESTSELLERS.has(t.slug) ? L.badges.best : t.tags.includes("family") && t.child ? L.badges.family : "";
  const forKey = ["couples", "adventure", "family", "wildlife"].find((k) => t.tags.includes(k));
  const bestFor = forKey ? L.bestFor[forKey] : "";
  return `<article class="card rv" data-cat="${t.cats.join(" ")}" data-tags="${t.tags.join(" ")}" data-price="${t.price ?? ""}" data-resorts="${t.resorts.join(" ")}" data-slug="${t.slug}">
  <a class="card-link" href="${url(lang, "tour", t.slug)}">
    <div class="card-media">${media}<span class="badge">${esc(catName(lang, c))}</span>${flag ? `<span class="flag">${icon("star")}${esc(flag)}</span>` : ""}</div>
    <div class="card-body">
      <h3>${esc(t.name[lang])}</h3>
      <p class="card-meta">${icon("clock")}${esc(dur(lang, t))}${bestFor ? `<span class="card-best">${esc(bestFor)}</span>` : ""}</p>
      <p class="card-sum">${esc(summary(lang, t))}</p>
      <p class="card-price">${t.price == null ? `<strong>${L.onRequest}</strong>` : `<span>${L.from}</span> <strong>${price(lang, t.price)}</strong>${unitLabel(lang, t) ? ` <small>${esc(unitLabel(lang, t))}</small>` : ""}`}</p>
    </div>
  </a>
</article>`;
}
const cardGrid = (lang, list) => `<div class="grid cards">${list.map((t) => tourCard(lang, t)).join("\n")}</div>`;
// Horizontal swipe rail (scroll-snap); arrows are enhanced by app.js.
const rail = (inner, label) => `<div class="rail" data-rail><button class="rail-btn prev" type="button" aria-label="${label} ‹">‹</button><div class="rail-track">${inner}</div><button class="rail-btn next" type="button" aria-label="${label} ›">›</button></div>`;

const galleryLabels = {
  en: ["Open photo", "Close gallery", "Previous photo", "Next photo", "Photo unavailable"],
  es: ["Abrir foto", "Cerrar galería", "Foto anterior", "Foto siguiente", "Foto no disponible"],
  de: ["Foto öffnen", "Galerie schließen", "Vorheriges Foto", "Nächstes Foto", "Foto nicht verfügbar"],
};

// One adult or vehicle at the starting fare. The form reprices the chosen departure and party.
function startingPayment(lang, t) {
  const fee = t.payment;
  if (!fee?.value || fee.fullPayment) return null;
  const total = Math.round(t.price * 100);
  const due = Math.round(fee.type === "percent" ? total * fee.value / 100 : fee.value * 100);
  if (due <= 0 || due >= total) return null;
  return { now: price(lang, due / 100), later: price(lang, (total - due) / 100) };
}

function railImage(image, focus) {
  const position = focus == null ? "" : ` style="object-position:${focus}% 50%"`;
  const attrs = `"${esc(image.src)}" width="${image.w}" height="${image.h}"${position} loading="lazy" decoding="async" alt=""`;
  return `<img data-near-src=${attrs}><noscript><img src=${attrs}></noscript>`;
}

function popularCard(lang, t) {
  const L = T[lang];
  const copy = popularCopy[t.slug];
  const [title, tag, first, second, pitch] = copy?.[lang] || [
    t.name[lang], catName(lang, catBy[t.cat]), t.includes[lang]?.[0], t.includes[lang]?.[1], summary(lang, t),
  ];
  const photos = [...new Set([...(copy?.photos || []), ...t.images.keys()])]
    .map(i => t.images[i]).filter(Boolean).slice(0, 3);
  const [cover] = photos;
  const href = url(lang, "tour", t.slug);
  const [dates, view, perAdult, reserve, onDay, gallery] = {
    en: ["Check dates", "View trip", "per adult", "Reserve today for just", "on the day", "View photos"],
    es: ["Ver fechas", "Ver excursión", "por adulto", "Reserva hoy por solo", "el día de la excursión", "Ver fotos"],
    de: ["Termine", "Zum Ausflug", "pro Erwachsenem", "Heute anzahlen", "am Ausflugstag", "Fotos ansehen"],
  }[lang];

  const payment = startingPayment(lang, t);
  const deposit = payment ? `<p class="pick-payment"><b>${reserve} ${payment.now}</b> <span>${payment.later} ${onDay}</span></p>` : "";
  const benefits = `<ul class="pick-perks">${[first, second].filter(Boolean).map(s => `<li>${icon("check")}${esc(plain(s))}</li>`).join("")}</ul>`;
  const offer = `<div class="pick-offer">
      <span class="pick-price">${L.from} <strong>${price(lang, t.price)}</strong><small>${esc(unitLabel(lang, t) || perAdult)}</small></span>
      <a class="btn" href="${href}#book" aria-label="${dates} · ${esc(title)}">${dates}${icon("right")}</a>
    </div>${deposit}`;
  const [, close, back, next, failed] = galleryLabels[lang];
  return `<article class="popular-card" data-slug="${esc(t.slug)}">
    <div class="pick-media">
      <a href="${href}" aria-label="${esc(title)}">${cover ? railImage(cover) : icon("ticket")}</a>
      <span class="pick-label">${icon(copy?.icon || catBy[t.cat].icon)}${esc(tag)}</span>
      ${cover ? `<button class="pick-photos" type="button" aria-haspopup="dialog" aria-label="${gallery} · ${esc(title)}" data-preview="${esc(JSON.stringify(photos.map(p => ({ src: p.src, thumb: p.thumb, alt: p.alt || title }))))}">${icon("camera")}${photos.length}</button>` : ""}
    </div>
    <div class="pick-body">
      <span class="pick-duration">${icon("clock")}${esc(dur(lang, t))}</span>
      <h3><a href="${href}">${esc(title)}</a></h3>
      ${benefits}${offer}
    </div>
    ${cover ? `<dialog class="pick-viewer" aria-label="${esc(title)}">
      <div class="pick-stage">
        <div class="g-stage" data-error="${failed}"></div>
        <button type="button" class="g-close" aria-label="${close}" autofocus>${icon("x")}</button>
        ${photos.length > 1 ? `<button type="button" class="g-prev" aria-label="${back}">${icon("left")}</button>
        <button type="button" class="g-next" aria-label="${next}">${icon("right")}</button>` : ""}
        <span class="g-count" aria-live="polite"></span>
      </div>
      <div class="pick-body"><h3><a href="${href}">${esc(title)}</a></h3>
        <p class="pick-pitch">${esc(pitch)}</p>${benefits}
        <a class="pick-more" href="${href}">${view}${icon("right")}</a>${offer}
      </div>
    </dialog>` : ""}
  </article>`;
}

function popularSection(lang, tours) {
  const L = T[lang];
  const [picks, all, back, next] = {
    en: ["Top picks", `See all ${allTrips.length} trips`, "Previous excursions", "Next excursions"],
    es: ["Destacadas", `Ver las ${allTrips.length} excursiones`, "Excursiones anteriores", "Más excursiones"],
    de: ["Unsere Tipps", `Alle ${allTrips.length} Ausflüge`, "Vorherige Ausflüge", "Weitere Ausflüge"],
  }[lang];
  return `<section class="wrap popular" data-rail aria-labelledby="popular-title">
    <div class="pick-heading"><p>Lanzarote · ${picks}</p><h2 id="popular-title">${L.popular}</h2></div>
    <a class="pick-all" href="${url(lang, "tours")}">${all}${icon("right")}</a>
    <div class="pick-arrows">
      <button class="rail-btn prev" type="button" aria-label="${back}" disabled>${icon("left")}</button>
      <button class="rail-btn next" type="button" aria-label="${next}">${icon("right")}</button>
    </div>
    <div class="rail-track">${tours.map(t => popularCard(lang, t)).join("\n")}</div>
    <div class="pick-progress" aria-hidden="true"><span></span><i></i>${String(tours.length).padStart(2, "0")}</div>
    <p class="pills">${["family", "couples", "adventure", "island-hop", "rainy-day"].map(k => `<a href="${url(lang, "tours")}?tag=${k}">${esc(L.filters[k])}</a>`).join("")}</p>
  </section>`;
}

function homeReels(lang) {
  const L = T[lang];
  const labels = reelLabels[lang];
  const glyphs = { all: "grid", adventure: "bolt", sea: "wave", family: "family", islands: "mountain" };
  const filters = Object.entries(labels.categories).map(([key, name]) =>
    `<button type="button" data-filter="${key}" aria-pressed="${key === "all"}" aria-controls="reel-track">${icon(glyphs[key])}${name}</button>`
  );
  const cards = featuredReels.map(({ id, image, focus, tags, title }) => {
    const reel = reels.find(r => r.platform === "youtube" && r.id === id);
    const trip = reel && tourBy[reel.tour];
    const t = trip && bookingForLanguage(trip, lang);
    const cover = t?.images[image];
    if (!cover || !t.price || (lang === "es" && !t.hasEs)) {
      throw new Error(`Check featured reel, trip and cover: ${lang}/${id}`);
    }
    const name = esc(title[lang]);
    const href = url(lang, "tour", t.slug) + "#book";
    const payment = startingPayment(lang, t);
    return `<article class="film-card" data-tags="${tags}">
      <a class="film-watch" data-yt="${id}" data-title="${name}" href="https://www.youtube.com/shorts/${id}" target="_blank" rel="noopener" aria-label="${labels.watch} · ${name}" aria-haspopup="dialog">
        ${railImage(cover, focus)}
        <span>${icon("play")}</span>
      </a>
      <div class="film-copy">
        <h3>${name}</h3>
        <div class="film-fare">${L.from} <strong>${price(lang, t.price)}</strong> ${esc(unitLabel(lang, t) || labels.adult)}</div>
        <div class="film-buy">
          ${payment ? `<span>${labels.deposit} <b>${payment.now}</b></span>` : ""}
          <a class="btn" href="${href}" aria-label="${labels.dates} · ${name}">${labels.dates}${icon("right")}</a>
        </div>
        ${payment ? `<small>${payment.later} ${labels.later}</small>` : ""}
      </div>
    </article>`;
  });
  const split = L.reelsTitle.lastIndexOf(" ");
  return `<section class="cinema" aria-labelledby="reels-title">
    <div class="wrap" data-rail>
      <div class="film-head">
        <p>${icon("film")}Lanzarote · ${L.reelsNav}</p>
        <h2 id="reels-title">${L.reelsTitle.slice(0, split)} <span>${L.reelsTitle.slice(split + 1)}<svg aria-hidden="true" viewBox="0 0 120 12" preserveAspectRatio="none"><path fill="currentColor" d="M0 9Q54 -6 120 5L116 8Q55 4 4 12Z"/></svg></span></h2>
      </div>
      <a class="film-all" href="${url(lang, "reels")}">${labels.more.replace("{n}", reels.length)}${icon("right")}</a>
      <div class="film-filters" role="group" aria-label="${L.reelsNav}">${filters.join("")}</div>
      <div class="film-arrows">
        <button type="button" class="rail-btn prev" aria-label="${labels.prev}" aria-controls="reel-track" disabled>${icon("left")}</button>
        <button type="button" class="rail-btn next" aria-label="${labels.next}" aria-controls="reel-track">${icon("right")}</button>
      </div>
      <div class="rail-track" id="reel-track">${cards.join("\n")}</div>
      <div class="pick-progress" aria-live="polite" aria-atomic="true"><span></span><i></i><b>${cards.length}</b></div>
    </div>
  </section>`;
}

function homeReelDialog(lang) {
  return `<dialog id="reel-dialog" class="film-dialog" aria-labelledby="film-name">
    <div class="reel-frame"></div>
    <div class="film-panel">
      <div class="film-tools">
        <a data-out href="#" target="_blank" rel="noopener">${T[lang].watchOn} YouTube ${icon("right")}</a>
        <button data-close type="button" aria-label="${reelLabels[lang].close}" autofocus>${icon("x")}</button>
      </div>
      <div class="film-detail"></div>
    </div>
  </dialog>`;
}


function reelCard(lang, r) {
  const found = r.tour && tourBy[r.tour];
  const t = found ? bookingForLanguage(found, lang) : null;
  const img = t?.images[0];
  const title = r.title?.[lang] || t?.name[lang] || "";
  const href = r.platform === "youtube" ? `https://www.youtube.com/shorts/${r.id}` : r.url;
  // Tour photo when linked (self-hosted, fast); otherwise the Short's own vertical cover from YouTube.
  const cover = img ? img.src : r.platform === "youtube" ? `https://i.ytimg.com/vi/${r.id}/oardefault.jpg` : null;
  return `<a class="reel rv" href="${esc(href)}" target="_blank" rel="noopener" data-platform="${r.platform}"${r.platform === "youtube" ? ` data-yt="${r.id}"` : ""}${t ? ` data-book="${url(lang, "tour", t.slug)}"` : ""} data-title="${esc(title)}">
  ${cover ? `<img src="${cover}" alt="" loading="lazy" decoding="async">` : ""}
  <span class="reel-play">${icon("play")}</span>
  <span class="reel-meta"><strong>${esc(title)}</strong>${t ? `<small>${t.price == null ? T[lang].onRequest : `${T[lang].from} ${price(lang, t.price)}`}</small>` : ""}</span>
</a>`;
}

function faqBlock(lang, faqs, title) {
  if (!faqs?.length) return "";
  const head = title === false ? "" : `<h2 id="faq-h">${esc(title || T[lang].faqTitle)}</h2>`;
  return `<section class="faq"${head ? ' aria-labelledby="faq-h"' : ""}>${head}
${faqs.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("\n")}
</section>`;
}

function breadcrumbs(lang, items) {
  const all = [[T[lang].home, url(lang, "home")], ...items];
  const html = `<nav class="crumbs" aria-label="Breadcrumb"><ol>${all.map(([n, u], i) => (i === all.length - 1 ? `<li aria-current="page">${esc(n)}</li>` : `<li><a href="${u}">${esc(n)}</a></li>`)).join("")}</ol></nav>`;
  const ld = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: all.map(([n, u], i) => ({ "@type": "ListItem", position: i + 1, name: n, item: abs(u) })) };
  return { html, ld };
}

function trustStrip(lang) {
  const icons = ["shield", "pin", "check", "check", "star", "chat"];
  return `<ul class="trust">${site.promises[lang].map(([h, p], i) => `<li>${icon(icons[i])}<div><strong>${esc(h)}</strong><span>${esc(p)}</span></div></li>`).join("")}</ul>`;
}

const hoursText = (lang, h) => (h.days === "daily" ? (lang === "es" ? `Abierto todos los días ${h.opens}–${h.closes}` : lang === "de" ? `Täglich geöffnet ${h.opens}–${h.closes}` : `Open every day ${h.opens}–${h.closes}`) : "");

// WordPress stores traveller types in English only; translate the common ones for display.
const PAX_ES = { adult: "Adulto", adults: "Adultos", child: "Niño", children: "Niños", kid: "Niño", infant: "Bebé", baby: "Bebé", pensioner: "Pensionista", senior: "Mayor", student: "Estudiante", person: "Persona", group: "Grupo", vehicle: "Vehículo" };
const paxLabel = (lang, label) => (lang === "es" && PAX_ES[label.trim().toLowerCase()]) || label;

function pointsTable(lang, list) {
  const L = T[lang];
  const rName = (slug) => resorts.find((r) => r.slug === slug)?.name || "";
  return `<div class="table-wrap"><table class="prices points"><tbody>${list
    .map((p) => `<tr><td><strong>${esc(p.name[lang] || p.name.en)}</strong>${p.notes?.[lang] ? `<br><small>${esc(p.notes[lang])}</small>` : ""}</td><td>${esc(L.kind[p.kind] || L.kind.pickup)}${p.resort ? ` · ${esc(rName(p.resort))}` : ""}</td><td>${p.time ? `<strong>${esc(p.time)}</strong>` : `<small>${L.time} ${L.timeOnTicket}</small>`}</td><td>${p.geo ? `<a href="https://www.google.com/maps/search/?api=1&query=${p.geo.join(",")}" rel="noopener" target="_blank">${L.directions}</a>` : ""}</td></tr>`)
    .join("")}</tbody></table></div>`;
}

function officeList(lang, list) {
  const L = T[lang];
  return `<div class="grid offices">${list
    .map((o) => {
      const r = resorts.find((x) => x.slug === o.resort);
      const maps = o.mapsUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(o.mapsQuery)}`;
      return `<article class="office" id="${o.id}">
  <h3>${icon("pin")}${esc(o.name)}</h3>
  ${Number(o.gbp?.rating) ? `<p class="g-rating"><a href="${o.mapsUrl}" rel="noopener" target="_blank">★ ${esc(o.gbp.rating)} Google</a></p>` : ""}
  ${o.streetAddress ? `<p>${esc(o.streetAddress)}<br>${esc(o.postalCode || "")} ${esc(o.locality)}, Lanzarote</p>` : `<p>${esc(o.locality)}, Lanzarote<br><small>${esc(L.addressTbc)}</small></p>`}
  ${o.phone ? `<p><a href="tel:${o.phone.replace(/\s/g, "")}">${icon("phone")}${esc(o.phone)}</a></p>` : ""}
  ${o.hours ? `<p><small>${icon("clock")}${esc(hoursText(lang, o.hours))}</small></p>` : ""}
  <p class="office-links"><a href="${maps}" rel="noopener" target="_blank">${L.directions}</a>${r ? ` · <a href="${url(lang, "resort", r.slug)}">${esc(r.name)}</a>` : ""}</p>
</article>`;
    })
    .join("\n")}</div>`;
}

function reviewsBlock(lang) {
  const L = T[lang];
  const list = reviews.items.filter((r) => !r.lang || r.lang === lang);
  const quotes = list.length
    ? `<div class="grid reviews">${list.slice(0, 6).map((r) => `<figure class="review"><div class="stars" aria-label="${r.rating}/5">${"★".repeat(r.rating)}</div><blockquote>${esc(r.text)}</blockquote><figcaption>${esc(r.author)} · ${esc(r.source)}</figcaption></figure>`).join("")}</div>`
    : "";
  // Google ratings per office are stronger than the Tripadvisor listing, so point visitors there.
  const best = [...ratedOffices].sort((a, b) => Number(b.gbp.rating) - Number(a.gbp.rating));
  const gLinks = best.map((o) => `<a href="${o.mapsUrl}" rel="noopener" target="_blank">★ ${esc(o.gbp.rating)} · ${esc(o.locality)}</a>`).join("");
  return `<section class="band"><div class="wrap section"><h2>${L.reviewsTitle}</h2>${quotes}${avgRating ? `<p class="lead">${esc(L.googleReviews(avgRating, ratedOffices.length))}</p><p class="pills g-pills">${gLinks}</p>` : ""}</div></section>`;
}

function expandShortcodes(lang, html) {
  // Internal link that stays correct in every language:
  //   [[link:guide:best-beaches-lanzarote|Best beaches]]  (kinds: guide, cat, resort, tour)
  //   [[link:tours|All excursions]]                        (page kinds: tours, destinations, offices, book, home)
  const linkTo = (kind, slug, text) => {
    try {
      const href = slug ? url(lang, kind, slug) : url(lang, kind);
      return `<a href="${href}">${text}</a>`;
    } catch { return text; }
  };
  return html
    .replace(/\[\[tours:([^\]]+)\]\]/g, (_, list) => cardGrid(lang, list.split(",").map((s) => tourBy[s.trim()]).filter(Boolean)))
    .replace(/\[\[prices\]\]/g, () => priceTable(lang))
    .replace(/\[\[link:([a-z]+):([a-z0-9-]+)\|([^\]]+)\]\]/g, (_, kind, slug, text) => linkTo(kind, slug, text))
    .replace(/\[\[link:([a-z]+)\|([^\]]+)\]\]/g, (_, kind, text) => linkTo(kind, null, text));
}

function priceTable(lang) {
  const [h1, h2, h3, h4] = T[lang].priceTable;
  const rows = mainCats.flatMap((c) =>
    bookableIn(lang).filter(priced).filter((t) => t.cat === c.slug).sort((a, b) => a.price - b.price).map((t) => `<tr><td><a href="${url(lang, "tour", t.slug)}">${esc(t.name[lang])}</a></td><td>${esc(catName(lang, c))}</td><td>${esc(dur(lang, t))}</td><td><strong>${price(lang, t.price)}</strong>${unitLabel(lang, t) ? ` <small>${esc(unitLabel(lang, t))}</small>` : ""}${t.child ? `<br><small>${T[lang].child} ${price(lang, t.child.price)}</small>` : ""}</td></tr>`),
  );
  return `<div class="table-wrap"><table class="prices"><thead><tr><th>${h1}</th><th>${h2}</th><th>${h3}</th><th>${h4}</th></tr></thead><tbody>${rows.join("")}</tbody></table></div>`;
}

// ---------- structured data ----------
const sameAs = Object.values(site.social).filter(Boolean);
function orgLd() {
  return {
    "@context": "https://schema.org",
    "@type": "TravelAgency",
    "@id": ORG_ID,
    name: site.name,
    alternateName: ["Tickets Direct", "Excursions Tickets Direct"],
    url: SITE + "/",
    logo: `${SITE}/assets/icons/icon-512.png`,
    image: `${SITE}/assets/og-default.png`,
    telephone: site.phone,
    email: site.email,
    foundingDate: String(site.foundingYear),
    description: `Excursion booking agency in Lanzarote since ${site.foundingYear}, with roots in ${site.heritage}. ${allTrips.length} excursions; offices in Costa Teguise, Puerto del Carmen and Playa Blanca.`,
    areaServed: { "@type": "Place", name: "Lanzarote, Canary Islands, Spain" },
    knowsLanguage: ["en", "es"],
    priceRange: `€${minPrice}–€${Math.max(...tours.map((t) => t.price))}`,
    sameAs,
    contactPoint: [{ "@type": "ContactPoint", telephone: site.phone, contactType: "customer service", availableLanguage: ["English", "Spanish"], hoursAvailable: { "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], opens: "00:00", closes: "23:59" } }],
    department: offices.filter((o) => o.streetAddress).map(officeLd),
  };
}
function officeLd(o) {
  return {
    "@type": "TravelAgency",
    "@id": `${SITE}/offices/#${o.id}`,
    name: o.name,
    telephone: o.phone || site.phone,
    address: { "@type": "PostalAddress", streetAddress: o.streetAddress, postalCode: o.postalCode || undefined, addressLocality: o.locality, addressRegion: "Las Palmas", addressCountry: "ES" },
    ...(o.hours?.days === "daily" ? { openingHoursSpecification: { "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], opens: o.hours.opens, closes: o.hours.closes } } : {}),
    ...(o.geo ? { geo: { "@type": "GeoCoordinates", latitude: o.geo[0], longitude: o.geo[1] } } : {}),
    ...(o.mapsUrl ? { hasMap: o.mapsUrl } : {}),
    parentOrganization: { "@id": ORG_ID },
  };
}
function tourLd(lang, t, heading, onRequest) {
  const page = abs(url(lang, "tour", t.slug));
  const primary = (t.packages.find((p) => p.primary) || t.packages[0])?.categories || [];
  const offers = onRequest ? [] : (primary.length ? primary : t.price ? [{ label: T[lang].adult, price: t.price }] : [])
    .filter((c) => c.price > 0)
    .map((c) => ({ "@type": "Offer", name: c.label, price: c.price.toFixed(2), priceCurrency: "EUR", url: page, seller: { "@id": ORG_ID } }));
  return {
    "@context": "https://schema.org",
    "@type": offers.length ? ["Product", "TouristTrip"] : "TouristTrip",
    "@id": `${page}#trip`,
    name: heading,
    ...(heading !== t.name[lang] ? { alternateName: t.name[lang] } : {}),
    description: summary(lang, t),
    url: page,
    image: t.images.length ? t.images.map((i) => abs(i.src)) : [`${SITE}/assets/og-default.png`],
    inLanguage: lang,
    category: catName(lang, catBy[t.cat]),
    brand: { "@id": ORG_ID },
    provider: { "@id": ORG_ID },
    ...(t.itinerary[lang].length ? { itinerary: { "@type": "ItemList", itemListElement: t.itinerary[lang].map((s, i) => ({ "@type": "ListItem", position: i + 1, name: s.title })) } } : {}),
    ...(t.destinations.length ? { touristType: t.tags.includes("family") ? "Families" : undefined } : {}),
    ...(offers.length ? { offers: offers.length > 1 ? offers : offers[0] } : {}),
  };
}
const faqLd = (faqs) => (faqs?.length ? { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) } : null);
const itemListLd = (lang, list) => ({ "@context": "https://schema.org", "@type": "ItemList", itemListElement: list.map((t, i) => ({ "@type": "ListItem", position: i + 1, url: abs(url(lang, "tour", t.slug)), name: t.name[lang] })) });

// ---------- layout ----------
function promoBar(lang) {
  if (!promoLive()) return "";
  const t = esc(promo.text[lang] || promo.text.en).replace("{percent}", promo.percent).replace("{code}", `__CODE__`);
  return `<div class="promo-bar" data-promo="${esc(promo.code)}" role="region" aria-label="offer"><span>${t.replace("__CODE__", `<b>${esc(promo.code)}</b>`)}</span><button type="button" class="promo-x" data-promo-x aria-label="${lang !== "es" ? "Dismiss" : "Cerrar"}">\u00d7</button></div>`;
}

function header(lang, alt) {
  const L = T[lang];
  const other = lang !== "es" ? "es" : "en";
  const otherHref = alt?.[other] || url(other, "home");
  const label = (en, es, de) => ({ en, es, de })[lang];
  const link = (href, text, glyph) => `<a href="${href}">${glyph ? icon(glyph) : ""}${esc(text)}</a>`;
  const more = (href, text) => `<a class="mega-more" href="${href}">${esc(text)} <span aria-hidden="true">→</span></a>`;
  const group = (title, items) => `<div class="mega-group"><p>${esc(title)}</p>${items}</div>`;
  const photo = (href, text, img, detail = "") => `<a class="mega-photo" href="${href}">
    ${img ? `<img src="${img.thumb}" alt="" width="560" height="350" loading="lazy" decoding="async">` : ""}
    <strong>${esc(text)}</strong>${detail ? `<small>${esc(detail)}</small>` : ""}</a>`;
  const dropdown = (id, title, links, heading, photos) => `<div class="dd">
    <button type="button" aria-expanded="false" aria-controls="mega-${id}">${esc(title)}</button>
    <div id="mega-${id}" class="dd-menu">
      <div class="mega-links">${links}</div>
      ${group(heading, `<div class="mega-photos">${photos}</div>`)}
    </div></div>`;

  // The most booked WordPress trips available for direct booking, with short menu titles.
  const picks = [
    ["half-day-volcanoes-tour-2", label("Timanfaya half-day tour", "Timanfaya en medio día", "Timanfaya halbtags"), 5],
    ["lanzarote-grand-tour", "Lanzarote Grand Tour", 6],
    ["la-graciosa-all-inclusive-catamaran-cruise", label("La Graciosa by catamaran", "La Graciosa en catamarán", "La Graciosa per Katamaran")],
  ];
  const best = picks.map(([slug, name, image = 0]) => {
    const trip = tourBy[slug];
    if (!trip) return "";
    const t = bookingForLanguage(trip, lang);
    return photo(url(lang, "tour", slug), name, t.images[image] || t.images[0], t.price == null ? L.onRequest : `${L.from} ${price(lang, t.price)} · ${dur(lang, t)}`);
  }).join("");
  const categories = group(label("By activity", "Por actividad", "Nach Aktivität"),
    `<div class="mega-cats">${mainCats.map(c => link(url(lang, "cat", c.slug), catName(lang, c), c.icon)).join("")}</div>` +
    more(url(lang, "tours"), L.nav.tours));

  const topDest = destinations.filter(d => d.curated).concat(destinations.filter(d => !d.curated).sort((a, b) => b.count - a.count)).slice(0, 8);
  const islands = [290, 296, 321];
  const places = group(L.nav.resorts, resorts.map(r => link(url(lang, "resort", r.slug), r.name, "pin")).join("") +
    link(url(lang, "guide", "arrecife-cruise-port"), "Arrecife", "pin") + more(url(lang, "offices"), L.nav.offices)) +
    group(L.nav.islands, topDest.filter(d => !islands.includes(d.id)).map(d => link(destUrl(lang, d), d.name[lang])).join("") +
    more(url(lang, "destinations"), label("All destinations", "Todos los destinos", "Alle Reiseziele")));
  const islandPhotos = destinations.filter(d => islands.includes(d.id)).map(d => {
    const t = allTrips.find(x => x.images.length && includesDestination(x,d,C.raw.terms.destination));
    const village = d.id === 296 && tourBy["la-graciosa-all-inclusive-catamaran-cruise"]?.images[2];
    return photo(destUrl(lang, d), d.name[lang], village || t?.images[0]);
  }).join("");

  const ideas = group(L.nav.thingsToDo,
    link(url(lang, "guide", "things-to-do-lanzarote"), label("Things to do in Lanzarote", "Qué hacer en Lanzarote", "Aktivitäten auf Lanzarote"), "star") +
    link(url(lang, "guide", "lanzarote-7-day-itinerary"), label("7 days in Lanzarote", "7 días en Lanzarote", "7 Tage auf Lanzarote"), "pin") +
    link(url(lang, "guide", "lanzarote-excursions-with-kids"), label("Trips with kids", "Excursiones con niños", "Ausflüge mit Kindern"), "ticket") +
    link(url(lang, "reels"), L.reelsNav, "play") +
    more(url(lang, "guide"), label("All travel guides", "Todas las guías", "Alle Reiseführer")) +
    `<button type="button" data-install hidden>${icon("download")}${L.installApp}</button>`);
  const guidePhotos = [
    ["best-beaches-lanzarote", label("Best beaches", "Mejores playas", "Beste Strände"), tourBy["la-graciosa-all-inclusive-catamaran-cruise"]?.images[4]],
    ["lanzarote-volcano-tours", label("Volcano tours", "Rutas volcánicas", "Vulkantouren"), tourBy["full-day-volcanoes"]?.images[2]],
    ["best-catamaran-trips-lanzarote", label("Catamaran trips", "Paseos en catamarán", "Katamarantouren"), tourBy["la-graciosa-all-inclusive-catamaran-cruise"]?.images[1]],
  ].map(([slug, name, img]) => photo(url(lang, "guide", slug), name, img || tourBy[GUIDE_HERO[slug]]?.images[0])).join("");

  return `<a class="skip" href="#main">${label("Skip to content", "Saltar al contenido", "Zum Inhalt springen")}</a>
<header class="site-head"><div class="wrap head-row">
  <a class="logo" href="${url(lang, "home")}" aria-label="${esc(site.name)}"><img src="/assets/brand/logo-header.png" alt="Excursions Tickets Direct" width="250" height="66"></a>
  <button type="button" class="menu-btn" aria-expanded="false" aria-controls="nav" aria-label="${label("Menu", "Menú", "Menü")}"><span></span></button>
  <nav id="nav" class="nav" aria-label="${label("Main", "Principal", "Hauptnavigation")}">
    ${dropdown("tours", L.nav.excursions, categories, label("Most booked", "Las más reservadas", "Am häufigsten gebucht"), best)}
    ${dropdown("places", L.nav.explore, places, label("Nearby islands", "Islas cercanas", "Nachbarinseln"), islandPhotos)}
    ${dropdown("guides", L.nav.travelGuide, ideas, label("Local guides", "Guías locales", "Lokale Tipps"), guidePhotos)}
    ${link(url(lang, "guide", "lanzarote-shore-excursions-cruise-port"), L.nav.cruise)}
    <a class="lang" href="${otherHref}" hreflang="${other}" lang="${other}" aria-label="${other === "es" ? "Español" : "English"}">${icon("globe")}${other.toUpperCase()}</a>
    <a class="wa" href="${waLink(lang !== "es" ? "Hi! I'd like help choosing an excursion." : "¡Hola! Quiero ayuda para elegir una excursión.")}" rel="noopener" aria-label="WhatsApp">${icon("wa")}<span>WhatsApp</span></a>
  </nav>
  <a class="nav-cart" href="${url(lang, "book")}">${icon("ticket")}<span>${esc(L.cart.nav)}</span><b data-cart-count hidden>0</b></a>
</div></header>`;
}

function footer(lang) {
  const L = T[lang];
  const credit = {
    en: "Designed and developed by",
    es: "Diseñado y desarrollado por",
    de: "Gestaltet und entwickelt von",
  }[lang];
  return `<footer class="site-foot"><div class="wrap foot-grid">
  <div><p class="foot-logo"><img src="/assets/brand/logo-round-96.webp" alt="Excursions Tickets Direct" width="72" height="72" loading="lazy"><img src="/assets/brand/logo-header.png" alt="" width="167" height="44" loading="lazy"></p>
    <p>${esc(L.heritage)}</p>
    <p><a href="tel:${site.phoneHref}">${icon("phone")}${site.phone}</a><br><a href="mailto:${site.email}">${icon("mail")}${site.email}</a><br><a href="https://wa.me/${site.whatsapp}" rel="noopener">${icon("wa")}WhatsApp 24h</a></p>
    <p><a class="btn ghost light small" href="${url(lang, "app")}">${icon("download")}${L.app.nav}</a></p></div>
  <div><h2>${L.nav.activities}</h2><ul>${mainCats.map((c) => `<li><a href="${url(lang, "cat", c.slug)}">${esc(catName(lang, c))}</a></li>`).join("")}</ul></div>
  <div><h2>${L.nav.resorts}</h2><ul>${resorts.map((r) => `<li><a href="${url(lang, "resort", r.slug)}">${esc(r.name)}</a></li>`).join("")}</ul><h2>${L.nav.islands}</h2><ul>${destinations.filter((d) => d.curated).map((d) => `<li><a href="${destUrl(lang, d)}">${esc(d.name[lang])}</a></li>`).join("")}<li><a href="${url(lang, "destinations")}">${L.seeAll}</a></li></ul></div>
  <div><h2>Tickets Direct</h2><ul><li><a href="${url(lang, "about")}">${L.nav.about}</a></li><li><a href="${url(lang, "offices")}">${L.nav.offices}</a></li><li><a href="${url(lang, "faq")}">${L.faqTitle}</a></li><li><a href="${url(lang, "contact")}">${L.contact}</a></li><li><a href="${url(lang, "guide")}">${L.nav.guides}</a></li><li><a href="${url(lang, "reels")}">${L.reelsNav}</a></li><li><a href="${url(lang, "app")}">${L.app.nav}</a></li></ul>
    <h2>${L.followUs}</h2><ul class="social">${Object.entries(site.social).filter(([, v]) => v).map(([k, v]) => `<li><a href="${v}" rel="noopener" target="_blank">${k[0].toUpperCase() + k.slice(1)}</a></li>`).join("")}</ul></div>
</div>
<div class="wrap foot-legal"><p>© ${new Date().getFullYear()} ${esc(site.name)} · <a href="${legalUrl(lang, "terms-and-conditions")}">${L.terms}</a> · <a href="${legalUrl(lang, "privacy-policy")}">${L.privacy}</a> · <a href="${legalUrl(lang, "cookie-policy")}">${L.cookies}</a> · <a href="${legalUrl(lang, "legal-notice")}">${L.legal}</a>${htmlMap[lang] ? ` · <a href="${htmlMap[lang]}">${lang === "es" ? "Mapa del sitio" : "Site map"}</a>` : ""}</p>
  <p id="site-credit">${credit} <a href="https://difundete.com/" target="_blank" rel="noopener">difundete.com</a></p>
</div>
</footer>`;
}

function chatWidget(lang, home) {
  const c = T[lang].chat;
  const back = { en: "Back to top", es: "Volver arriba", de: "Nach oben" }[lang];
  return `<div id="td-chat" class="chat" data-lang="${lang}" role="dialog" aria-label="${esc(c.title)}" hidden>
  <div class="chat-head"><strong>${icon("chat")}${c.title}</strong><button class="chat-x" aria-label="Close">×</button></div>
  <div class="chat-log" aria-live="polite"><div class="msg bot">${esc(c.hello)}</div></div>
  <div class="chat-chips">${c.chips.map((x) => `<button type="button">${esc(x)}</button>`).join("")}</div>
  <form class="chat-form"><label class="sr" for="chat-in">${esc(c.placeholder)}</label><input id="chat-in" autocomplete="off" maxlength="500" placeholder="${esc(c.placeholder)}"><button class="btn small">${c.send}</button></form>
  <a class="chat-human" href="https://wa.me/${site.whatsapp}" rel="noopener" target="_blank">${icon("wa")}${c.human}</a>
</div>
${home ? homeReelDialog(lang) : `<dialog id="reel-dialog" class="reel-dialog"><div class="reel-frame"></div><p class="reel-actions"><a class="btn small" data-book href="#">${T[lang].bookThis}</a> <a class="btn ghost small" data-out href="#" target="_blank" rel="noopener">${T[lang].watchOn} YouTube</a> <button class="btn ghost small" data-close type="button">×</button></p></dialog>`}
<div class="floating-actions">
  <button type="button" class="back-top" aria-label="${back}" title="${back}" hidden>
    <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V4m-7 7 7-7 7 7"/></svg>
  </button>
  <button type="button" id="td-chat-open" class="chat-fab" aria-label="${esc(c.open)}">${icon("chat")}<span>${c.open}</span></button>
</div>`;
}

const pages = [];
// Resolve links in imported WordPress content without changing absolute SEO metadata.
function localLinks(body) {
  return body.replace(/(href|src)="(?:https?:\/\/(?:www\.)?excursionsticketsdirect\.com)?(\/(?!\/)[^"?#]*)([^"]*)"/g,
    (_, attr, route, suffix) => attr + '="' + (oldTripTo[route] || oldTripTo[route + "/"] || route) + suffix + '"');
}
import {seoRoutes} from "./src/lib/seo.mjs";
import {tripAdvice} from './src/content/trip-guidance.mjs';
import {editorialPages} from "./src/content/seo-pages.mjs";
const seo = seoRoutes(C.panel.seo,SITE);
const editorial=editorialPages();
const manualCopy=new Map();
for(const [kind,items] of [['trip',allTrips],['categories',categories],['resorts',C.areas],['places',C.placePages]])for(const item of items){
  const edits=C.panel[kind]?.[item.slug];
  if(edits)for(const l of INDEX_LANGS){
    const original=item.path?.[l];
    if(original)manualCopy.set(original,{title:edits['title.'+l]||edits['h1.'+l],description:edits['description.'+l]||edits['meta.'+l]});
  }
}
const altMap = []; // [{en, es?}] for the sitemap

function page({ slides = null, lang, path: p, alt, title, description, body, ld = [], ogType = "website", ogImage, noindex = false }) {
  const L = T[lang];
  // German still falls back to English content. Keep it accessible outside the index.
  const meta = seo.register(p,lang,!noindex);
  const copy=editorial.get(p),prior=manualCopy.get(p);
  title=meta.title||prior?.title||copy?.title||title;
  description=meta.description||prior?.description||copy?.description||description;
  if(copy?.section){
    const [heading,text,links]=copy.section;
    const guide='<section class="wrap section"><h2>'+esc(heading)+'</h2><p>'+esc(text)+'</p><p class="pills">'+links.map(([label,href])=>'<a href="'+esc(href)+'">'+esc(label)+'</a>').join('')+'</p></section>';
    if(body.includes('class="wrap section page-head"'))body=body.replace(/(<section class="wrap section page-head"[\s\S]*?<\/section>)/,m=>m+guide);
    else body+=guide;
  }
  if(meta.links?.length)body+='<nav class="wrap section" aria-label="'+({es:'Ver también',en:'See also',de:'Siehe auch'})[lang]+'">'+meta.links.map(l=>'<a href="'+esc(l.path)+'">'+esc(l.text)+'</a>').join(' · ')+'</nav>';
  noindex ||= !INDEX_LANGS.includes(lang)||!!meta.noindex;
  const canonical = abs(seo.resolve(seo.preferred(p)));
  alt=seo.alternate(alt);
  const ldAll = meta.hideSchema?[]:[orgLd(), ...ld].filter(Boolean);
  const langs = alt && !noindex && !meta.canonical ? INDEX_LANGS.filter((l) => alt[l]) : [];
  const html = `<!doctype html>
<html lang="${L.htmlLang}">
<head>
<meta charset="utf-8">
${body.includes("data-near-src") ? "<noscript><style>img[data-near-src]{display:none}</style></noscript>" : ""}
${!preview && SITE === site.url ? `<script src="/assets/consent.js?v=${BUILD_ID}" defer></script>` : ""}
${!preview && SITE === site.url && p === "/" ? verification.map(value => `<meta name="google-site-verification" content="${esc(value)}">`).join("\n") : ""}
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
${slides?.length ? `<script id="td-hero-start" data-slides="${esc(JSON.stringify(slides.map(({slug, src}) => [slug, src])))}">${heroStart}</script>` : ""}
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}">
${langs.length ? langs.map((l) => `<link rel="alternate" hreflang="${l}" href="${abs(alt[l])}">`).join("\n") + `\n<link rel="alternate" hreflang="x-default" href="${abs(alt.en || alt.es)}">` : ""}
${preview || noindex ? '<meta name="robots" content="noindex">' : '<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">'}
<meta name="geo.region" content="ES-GC"><meta name="geo.placename" content="Lanzarote">
<meta property="og:type" content="${ogType}"><meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${abs(seo.resolve(p))}"><meta property="og:image" content="${ogImage ? abs(ogImage) : `${SITE}/assets/og-default.png`}"><meta property="og:locale" content="${L.locale}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#2f2483">
<link rel="icon" href="/assets/brand/favicon-64.png" type="image/png">
<link rel="manifest" href="/manifest-${lang}.webmanifest">
<link rel="apple-touch-icon" href="/assets/icons/apple-touch-icon.png">
<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default"><meta name="apple-mobile-web-app-title" content="Tickets Direct">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,800&family=Inter:wght@400;500;600&display=swap">
<link rel="stylesheet" href="/assets/styles.css?v=${BUILD_ID}">
<link rel="alternate" type="text/plain" title="LLM summary" href="/llms.txt">
${ldAll.map((o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`).join("\n")}
</head>
<body>
${promoBar(lang)}
${header(lang, alt)}
<main id="main">
${localLinks(body)}
</main>
${footer(lang)}
${chatWidget(lang, p === url(lang, "home"))}
<script>window.TD={lang:"${lang}",wa:"${site.whatsapp}",email:"${site.email || ""}",phone:"${site.phone || ""}",api:"/api/chat",data:"/data/tours-${lang}.json",book:"${url(lang, "book")}",avail:"/data/availability/",cart:${JSON.stringify(T[lang].cart)}};</script>
<script src="/assets/app.js?v=${BUILD_ID}" defer></script>
${p === url(lang, "home") ? `<script src="/assets/pickup-areas.js?v=${BUILD_ID}" defer></script>` : ""}
${p === url(lang, "home") || p === url(lang, "tours") ? `<script type="module" src="/assets/finder.js?v=${BUILD_ID}"></script>` : ""}
</body>
</html>`;
  write(p, html);
  if (alt && !noindex && !meta.canonical) altMap.push(alt);
}

function write(p, content) {
  if (p.endsWith('/')) p=seo.resolve(p);
  if (!p.endsWith('.htaccess')) content=seo.rewrite(content);
  const file = p.endsWith("/") ? path.join(OUT, p, "index.html") : path.join(OUT, p);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  if (p.endsWith("/") || p.endsWith(".html")) pages.push(p);
}

// ---------- pages ----------
function finder(lang, listing = false, expand = false) {
  const L = T[lang];
  const [hint, short, search, filters, reset] = {
    es: ["Prueba «delfines desde Playa Blanca por menos de 60 €»", "Buscar excursiones", "Buscar", "Filtros", "Limpiar todo"],
    en: ["Try “dolphins from Playa Blanca under €60”", "Search excursions", "Search", "Filters", "Clear all"],
    de: ["Z. B. „Delfine ab Playa Blanca unter 60 €“", "Ausflüge suchen", "Suchen", "Filter", "Zurücksetzen"],
  }[lang];
  return `<form class="finder${expand ? " finder-open" : ""}" role="search" aria-label="${L.finderTitle}" action="${url(lang, "tours")}" method="get" data-index="/data/finder.json?v=${BUILD_ID}">
    <div class="finder-line">
      <div class="finder-input">${icon("search")}<input type="search" name="q" maxlength="160" placeholder="${esc(hint)}" data-short="${short}" aria-label="${short}" autocomplete="off" enterkeyhint="search"${listing ? "" : ' role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="finder-list"'}></div>
      <button type="button" class="finder-toggle" aria-label="${filters}" aria-expanded="${expand ? "true" : "false"}" aria-controls="finder-options">${icon("sliders")}<span>${filters}</span><b hidden></b></button>
      <button class="btn finder-go" type="submit" aria-label="${search}">${icon("search")}<span>${search}</span></button>
    </div>
    <div id="finder-options"${expand ? "" : " hidden"}>
      ${searchTree.fields(lang,esc)}
      <label><span>${{es:"Zona de recogida",en:"Pick-up area",de:"Abholgebiet"}[lang]}</span><select name="resort" data-filter="resort"><option value="">${L.resortAny}</option>${zones.map(r => `<option value="${r.slug}">${esc(C.locTerm[r.wp].name[lang])}</option>`).join("")}</select></label>
      <label><span>${L.nav.activities}</span><select name="cat" data-filter="cat"><option value="">${L.catAny}</option>${mainCats.map(c => `<option value="${c.slug}">${esc(catName(lang, c))}</option>`).join("")}</select></label>
      ${listing ? `<label><span>${L.maxPrice}</span><select name="max" data-filter="max"><option value="">—</option>${[50,70,100,150,250].map(n => `<option value="${n}">${price(lang, n)}</option>`).join("")}</select></label>` : ""}
    </div>
    ${listing ? "" : '<div class="finder-panel" hidden><div id="finder-list" role="listbox" aria-label="' + short + '"></div><button type="submit" class="finder-all"></button></div>'}
    <span class="finder-status sr" role="status"></span>
  </form>${listing ? `<div class="finder-summary"><p class="count" aria-live="polite"><span>${allTrips.length}</span> ${L.results} <small></small></p><button class="finder-reset" type="button" hidden>${reset}</button></div>` : ""}`;
}


const heroSlides = heroCatalogue(C,experiences).slides;
const heroStart = fs.readFileSync(path.join(here, "src/lib/hero-start.js"), "utf8");
const heroScript = fs.readFileSync(path.join(here, "src/lib/hero.js"), "utf8");

// Homepage top: the photo "experience" banners, with the search engine shown as
// a type-to-search bar with the city/area/destination/pick-up/activity
// drop-downs open underneath it (combining the old dropdown and new live search).
function homeHero(lang) {
  const L = T[lang];
  const [heading, prev, next, adult] = {
    en: ["Excursions in", "Previous experience", "Next experience", "per adult"],
    es: ["Excursiones en", "Experiencia anterior", "Experiencia siguiente", "por adulto"],
    de: ["Ausflüge auf", "Vorheriges Erlebnis", "Nächstes Erlebnis", "pro Erwachsenem"],
  }[lang];
  const buttons = [];
  const cards = heroSlides.map((item, i) => {
    const { slug, src, width, height, colour, focus } = item;
    const t = bookingForLanguage(tourBy[slug], lang);
    // Uploaded photos live on cPanel and are excluded from the static deployment.
    // On the server itself, verify the real file before publishing the edit.
    const hosted = preview && !previewRoot && src.startsWith('/assets/img/panel/') && C.panel.media?.some(m=>m.src===src);
    if (!t.price || (lang === "es" && !t.hasEs) || (!hosted && !fs.existsSync(path.join(previewRoot||path.join(here, "src"), src)))) {
      throw new Error(`Check featured trip and image: ${lang}/${slug}`);
    }
    const [tag, title, first, accent, text, action] = item[lang].map(esc);
    const minutes = item.minutes || (!t.duration?.period && t.duration?.minutes);
    const duration = minutes ? dur(lang, { duration: { period: minutes, unit: "minutes" } }) : dur(lang, t);
    const unit = unitLabel(lang, t) || adult;
    buttons.push(`<button type="button" aria-controls="experience-${i}" aria-pressed="false"><span aria-hidden="true">${String(i+1).padStart(2, "0")}</span>${tag}</button>`);
    return `<article id="experience-${i}" class="experience" data-slug="${slug}" data-src="${esc(src)}"
      style="--wash:${colour};--focus:${focus}%;--photo-w:${width}px;--photo-h:${height}px" ${i ? "hidden" : ""}>
      <div class="experience-media" aria-hidden="true">
        <img width="${width}" height="${height}" alt="" fetchpriority="high">
        ${i ? "" : `<noscript><img src="${esc(src)}" width="${width}" height="${height}" alt=""></noscript>`}
      </div>
      <div class="experience-copy">
        <p class="experience-label">${title} &nbsp; / &nbsp; ${esc(duration)}</p>
        <h2 class="sr">${first} ${accent}</h2>
        <p class="sr">${text}</p>
        <div class="experience-offer">
          <a class="btn" href="${url(lang, "tour", slug)}">${action}<span aria-hidden="true">→</span></a>
          <span><strong>${L.from} ${price(lang, t.price)}</strong> ${esc(unit)}</span>
        </div>
      </div>
    </article>`;
  }).join("\n");
  const quick = ["Timanfaya", "La Graciosa", { es:"Delfines", en:"Dolphins", de:"Delfine" }[lang]];
  return `${frameStyles(C.panel,'home',heroSlides)}<section class="experiences" aria-label="${esc(L.nav.excursions)}">

  <div class="experience-stage" aria-live="polite">${cards}</div>
  <div class="home-finder wrap">
    <div class="island-search">
      <h1>${heading} <em>Lanzarote</em></h1>
      ${finder(lang, false, true)}
      <div class="quick-trips">${quick.map(q => `<a href="${url(lang,"tours")}?q=${encodeURIComponent(q)}">${q}</a>`).join("")}</div>
    </div>
  </div>
  <div class="experience-controls wrap" hidden>
    <button type="button" data-step="-1" aria-label="${prev}">←</button>
    <div class="experience-list">${buttons.join("")}</div>
    <button type="button" data-step="1" aria-label="${next}">→</button>
  </div>
</section>
<script>${heroScript}</script>`;
}

function areaTripCard(lang, item, trip, first) {
  const L = T[lang];
  const labels = reelLabels[lang];
  const t = bookingForLanguage(trip, lang);
  const title = esc(item.title[lang]);
  const image = t.images[item.image];
  const href = url(lang, "tour", t.slug);
  const payment = startingPayment(lang, t);
  return `<article class="area-trip" data-pick="${item.id}"${first ? "" : " hidden"}>
    <a class="area-photo" href="${href}" aria-label="${title}">
      ${railImage(image)}
      <span>${icon("clock")}${esc(dur(lang, t))}</span>
    </a>
    <div class="area-copy">
      <h4><a href="${href}">${title}</a></h4>
      <p>${L.from} <strong>${price(lang, t.price)}</strong> ${esc(unitLabel(lang, t) || labels.adult)}</p>
      <div class="area-book">
        ${payment ? `<span>${labels.deposit} <b>${payment.now}</b></span>` : ""}
        <a class="btn" href="${href}#book" aria-label="${labels.dates} · ${title}">${labels.dates}${icon("right")}</a>
      </div>
    </div>
  </article>`;
}

function areaOfficeDialog(lang) {
  const c = areaCopy[lang];
  const messages = { looking: c.looking, closest: c.distance, failed: c.failed };
  return `<dialog class="area-dialog" aria-labelledby="office-title" data-messages="${esc(JSON.stringify(messages))}">
    <div class="office-panel">
      <button class="office-close" type="button" aria-label="${c.close}" autofocus>${icon("x")}</button>
      <h3 id="office-title">${c.nearest}</h3>
      <p>${c.note}</p>
      <button type="button" class="btn locate-office">${icon("locate")}${c.use}</button>
      <div class="office-result" role="status"></div>
      <label>${c.local}<select><option value="">${T[lang].ourOffices}</option>${resorts.map(r => `<option value="${r.wp}">${r.name}</option>`).join("")}</select></label>
      <div class="area-offices">${offices.map(o => {
        const r = resorts.find(r => r.slug === o.resort);
        return `<a href="${esc(o.mapsUrl)}" rel="noopener" target="_blank" data-office="${r.wp}" data-coords="${o.geo.join(",")}">
          <span><strong>${esc(o.name)}</strong><small>${esc(o.streetAddress)}, ${esc(r.name)}</small></span>${icon("right")}
        </a>`;
      }).join("")}</div>
    </div>
  </dialog>`;
}

function homeAreas(lang) {
  const L = T[lang];
  const c = areaCopy[lang];
  const areas = [
    ...resorts.map(r => ({ id: r.wp, name: r.name, ...resortPins[r.slug], href: url(lang, "resort", r.slug),
      shops: offices.filter(o => o.resort === r.slug).length })),
    ...otherAreas.map(([id, name, picks]) => {
      const archive = filters.find(a => a.field === "pickups" && a.id === id);
      return { id, name, picks, href: archive.path[lang] || archive.path.en, english: !archive.path[lang] };
    }),
  ];
  const byId = new Map(tours.map(t => [t.id, t]));
  for (const a of areas) {
    const list = allTrips.filter(t => t.pickups.includes(a.id) && (lang !== "es" || t.hasEs));
    a.picks = a.picks.filter(id => list.includes(byId.get(id)) && areaTrips.some(t => t.id === id));
    a.count = list.length;
    if (list.length === 1) {
      a.href = url(lang, "tour", list[0].slug);
      a.english = false;
    }
  }
  const main = areas.filter(a => a.shops);
  const choices = main.map((a, i) => `<button type="button" class="area-choice" data-area="${a.id}" aria-pressed="${!i}" aria-controls="area-results">
    <b>${i+1}</b><span><strong>${a.name}</strong><small>${a.count} ${c.count} · ${a.shops} ${c.offices}</small></span>${icon("check")}
  </button>`);
  const markers = main.map((a, i) => `<button type="button" class="area-marker" data-area="${a.id}" aria-pressed="${!i}" aria-controls="area-results" style="left:${a.x/6.4}%;top:${a.y/5}%">
    <b>${i+1}</b><span>${a.name}</span></button>`);
  return `<section class="stay" id="pickup-areas" aria-labelledby="stay-title">
    <div class="wrap">
      <div class="area-layout">
        <div class="area-intro">
          <p class="area-kicker">Lanzarote · ${c.areas}</p>
          <h2 id="stay-title">${L.stay}</h2><p class="area-hint">${c.intro}</p>
        </div>
        <div class="area-map" role="group" aria-label="${c.map}">
          <img src="/assets/img/lanzarote-pickup.svg" alt="" width="640" height="500" loading="lazy">
          ${markers.join("")}<small>${c.map}</small>
        </div>
        <div class="area-list" role="group" aria-label="${c.areas}">${choices.join("")}
          <label class="area-other">${icon("pin")}<select aria-label="${c.other}" aria-controls="area-results">
            <option value="" disabled selected>${c.other}</option>
            ${areas.filter(a => !a.shops).map(a => `<option value="${a.id}">${a.name}</option>`).join("")}
            <option value="other">${c.missing}</option>
          </select></label>
        </div>
        <div class="area-actions">
          ${areas.map((a, i) => `<a class="btn" data-area-link="${a.id}" data-picks="${a.picks.join(" ")}" data-name="${esc(a.name)}" href="${a.href}"${i ? " hidden" : ""}>${c.see(a.count)}${a.english ? " (EN)" : ""}${icon("right")}</a>`).join("")}
          <a class="btn" data-area-link="other" href="${url(lang, "tours")}" hidden>${L.allTours}${icon("right")}</a>
          <a class="area-locate" href="${url(lang, "offices")}">${icon("locate")}${c.nearest}</a>
        </div>
      </div>
      <noscript><p class="pills">${areas.map(a => `<a href="${a.href}">${a.name}</a>`).join("")}</p></noscript>
      <div id="area-results">
        <h3 aria-live="polite" aria-atomic="true">${c.trips} <span>${main[0].name}</span></h3>
        <div class="area-cards">${areaTrips.map(item => areaTripCard(lang, item, byId.get(item.id), main[0].picks.includes(item.id))).join("\n")}</div>
        <div class="area-help" hidden><p>${c.help}</p><a class="btn wa" href="https://wa.me/${site.whatsapp}" target="_blank" rel="noopener">${icon("wa")}${c.ask}</a></div>
      </div>
      ${areaOfficeDialog(lang)}
    </div>
  </section>`;
}


function homePage(lang) {
  const L = T[lang];
  const alt = altOf("home");
  const popular = bookableIn(lang).filter(priced).sort(byPopularity).slice(0, 8);
  const topDest = destinations.filter((d) => d.curated).concat(destinations.filter((d) => !d.curated).sort((a, b) => b.count - a.count)).slice(0, 8);
  const hero = popular.find(t => t.images.length)?.images[0];
  const homeFaqs = lang === "de"
    ? [
        ["Was sind die besten Ausflüge auf Lanzarote?", `Unsere meistgebuchten Ausflüge sind ${popular.slice(0, 3).map((t) => `${t.name.en} (ab ${price("de", t.price)})`).join(", ")}.`],
        ["Wo sind die Büros von Tickets Direct?", `Wir haben ${site.officeCount} Büros in den wichtigsten Urlaubsorten Lanzarotes: Costa Teguise, Puerto del Carmen und Playa Blanca.`],
        ["Wie bezahle ich?", "Du reservierst online mit einer Anzahlung und zahlst den Rest am Tag der Aktivität. Die Stornierung ist bis 24 Stunden vorher kostenlos."],
        ["Ist Tickets Direct ein lokales Unternehmen?", `Ja. Wir verkaufen seit ${site.foundingYear} Ausflüge auf Lanzarote und sind aus Líneas Marítimas Romero hervorgegangen, einer der bekanntesten Reedereien der Insel.`],
      ]
    : lang !== "es"
    ? [
        ["What are the best excursions in Lanzarote?", `Our most booked excursions are ${popular.slice(0, 3).map((t) => `${t.name.en} (from ${price("en", t.price)})`).join(", ")}.`],
        ["Where are Tickets Direct's offices?", `We have ${site.officeCount} offices in Lanzarote's main resorts: Costa Teguise, Puerto del Carmen and Playa Blanca.`],
        ["How do I pay?", "Reserve online with a deposit and pay the balance on the day of the activity. Cancellation is free up to 24 hours before."],
        ["Is Tickets Direct a local company?", `Yes. We have been selling excursions in Lanzarote since ${site.foundingYear} and grew out of ${site.heritage}, one of the island's best-known boat companies.`],
      ]
    : [
        ["¿Cuáles son las mejores excursiones en Lanzarote?", `Nuestras excursiones más reservadas son ${popular.slice(0, 3).map((t) => `${t.name.es} (desde ${price("es", t.price)})`).join(", ")}.`],
        ["¿Dónde están las oficinas de Tickets Direct?", `Tenemos ${site.officeCount} oficinas en los principales centros turísticos: Costa Teguise, Puerto del Carmen y Playa Blanca.`],
        ["¿Cómo se paga?", "Reservas online con un depósito y pagas el resto el día de la actividad. La cancelación es gratuita hasta 24 horas antes."],
        ["¿Tickets Direct es una empresa local?", `Sí. Vendemos excursiones en Lanzarote desde ${site.foundingYear} y nacimos de Líneas Marítimas Romero, una de las navieras más conocidas de la isla.`],
      ];
  const body = `
${homeHero(lang)}
<section class="wrap counters" aria-label="Tickets Direct in numbers">
  <div><strong data-count="${allTrips.length}">${allTrips.length}</strong><span>${L.counters.tours}</span></div>
  <div><strong data-count="${site.foundingYear}" data-from="1990">${site.foundingYear}</strong><span>${L.counters.since}</span></div>
  <div><strong data-count="${offices.length}">${offices.length}</strong><span>${L.counters.offices}</span></div>
  ${avgRating ? `<div><strong>${avgRating}★</strong><span>${L.counters.rating}</span></div>` : ""}
</section>
<div class="marquee" aria-hidden="true"><div class="marquee-track">${[...site.promises[lang], ...site.promises[lang]].map(([h]) => `<span>${icon("check")}${esc(h)}</span>`).join("")}</div></div>
${popularSection(lang, popular)}
${reels.length ? homeReels(lang) : ""}
${homeAreas(lang)}
<section class="wrap section"><h2>${L.nav.activities}</h2><div class="grid cats">${mainCats.map((c) => `<a class="cat cat-${c.color} rv" href="${url(lang, "cat", c.slug)}">${icon(c.icon, "cat-icon")}<strong>${esc(catName(lang, c))}</strong><span>${tours.filter((t) => t.cats.includes(c.slug)).length} · ${L.from} ${price(lang, startingPrice(tours.filter(t => t.cats.includes(c.slug))))}</span></a>`).join("")}</div></section>
<section class="band dark"><div class="wrap section why"><div><h2>${L.whyTitle}</h2><p class="lead">${esc(L.whyLead)}</p><h3>${L.heritageTitle}</h3><p>${esc(L.heritage)}</p><p><a class="btn light" href="${url(lang, "about")}">${L.nav.about}</a> <a class="btn ghost light" href="${url(lang, "offices")}">${L.nav.offices}</a></p></div>
<ul class="why-list">${site.promises[lang].map(([h, p]) => `<li>${icon("check")}<div><strong>${esc(h)}</strong><span>${esc(p)}</span></div></li>`).join("")}</ul></div></section>
<section class="wrap section"><div class="sec-head"><h2>${L.islandsTitle}</h2><a href="${url(lang, "destinations")}">${L.seeAll} →</a></div><div class="grid places">${topDest.map((d) => destTile(lang, d)).join("")}</div></section>
<section class="wrap section"><div class="sec-head"><h2>${L.guidesTitle}</h2><a href="${url(lang, "guide")}">${L.seeAll} →</a></div><div class="grid guides">${guides.slice(0, 6).map((g) => `<a class="guide" href="${url(lang, "guide", g.slug)}"><strong>${esc(g[lang].title)}</strong><span>${esc(clip(g[lang].meta, 120))}</span></a>`).join("")}</div></section>
${reviewsBlock(lang)}
<section class="wrap section app-promo"><div><h2>${esc(L.app.title)}</h2><p>${esc(L.app.lead)}</p></div><p><a class="btn" href="${url(lang, "app")}">${icon("download")}${L.app.nav}</a></p></section>
<div class="wrap section">${faqBlock(lang, homeFaqs)}</div>`;
  page({
    lang, path: alt[lang], alt, ogImage: hero?.src, slides: heroSlides,
    title: lang === "es" ? "Excursiones en Lanzarote y tours guiados | Tickets Direct" : lang === "de" ? "Lanzarote-Ausflüge & Touren | Direkt buchen bei Tickets Direct" : "Lanzarote Excursions, Tours & Day Trips | Tickets Direct",
    description: lang !== "es"
      ? `Book ${tours.length} Lanzarote excursions direct with the local agency: boat trips, Timanfaya, La Graciosa, buggies and more from ${price("en", minPrice)}. ${site.officeCount} offices, free cancellation up to 24h.`
      : `Reserva ${tours.length} excursiones en Lanzarote directo con la agencia local: barcos, Timanfaya, La Graciosa, buggies y más desde ${price("es", minPrice)}. ${site.officeCount} oficinas, cancelación gratuita 24 h.`,
    body,
    ld: [
      { "@context": "https://schema.org", "@type": "WebSite", "@id": `${SITE}/#website`, url: SITE + "/", name: site.name, inLanguage: ["en", "es"], publisher: { "@id": ORG_ID } },
      itemListLd(lang, popular),
      faqLd(homeFaqs),
    ],
  });
}

function destTile(lang, d) {
  const t = allTrips.filter(x=>includesDestination(x,d,C.raw.terms.destination)).sort(byPopularity).find(x=>x.images.length);
  const img = t?.images[0];
  return `<a class="place" href="${destUrl(lang, d)}">${img ? `<img src="${img.thumb}" alt="${esc(d.name[lang])}" loading="lazy" width="560" height="350">` : ""}<strong>${esc(d.name[lang])}</strong><span>${d.count} ${T[lang].results}</span></a>`;
}

// Collapsible section (SEO-safe: content is in the HTML, native <details> toggles visibility).
const acc = (title, inner, open = false) => inner ? `<details class="acc"${open ? " open" : ""}><summary><span>${esc(title)}</span></summary><div class="acc-body">${inner}</div></details>` : "";

function depositText(lang, payment) {
  if (!payment || !payment.value) return "";
  const perTraveller = { es: " por viajero", de: " pro Person", en: " per traveller" }[lang] || " per traveller";
  const amount = payment.type === "percent" ? `${payment.value}%` : `${price(lang, payment.value)}${payment.type === "per-traveller" ? perTraveller : ""}`;
  if (lang === "es") return `Depósito de ${amount}. El resto se paga el día de la excursión.`;
  if (lang === "de") return `Anzahlung ${amount}. Der Rest ist am Ausflugstag fällig.`;
  return `${amount} deposit. Pay the balance on the day of the tour.`;
}

const spanishTitles = {
  "aquapark-costa-teguise": "Entradas a Aquapark Costa Teguise",
  "big-game-fishing": "Pesca nocturna en alta mar desde Puerto Calero",
  "can-am-spyder-tours": "Rutas en Can-Am Spyder por el suroeste de Lanzarote",
  "cesar-manrique-tour": "Ruta de César Manrique y visita al Jardín de Cactus",
  "coast-2-coast": "Coast 2 Coast por Lanzarote y La Graciosa",
  "fuerteventura-tour": "Gran tour de Fuerteventura desde Lanzarote",
  "lanzarotes-highlights-tour": "Timanfaya, Jameos del Agua y Cueva de los Verdes en un día",
  "lobos-island-dolphins-cruise": "Crucero a la isla de Lobos en busca de delfines",
  "music-hall-tavern-drag-dinner-show": "Cena y espectáculo drag en Music Hall Tavern",
  "parascending": "Vuelo en parasailing en Lanzarote",
  "rancho-texas-aqualava": "Entradas para Rancho Texas y Aqualava en dos días",
  "sea-trekkin": "Paseo por el fondo marino con Sea Trek en Lanzarote",
  "watersports-fun-pack": "Moto de agua, banana y donut para dos en Lanzarote"
};
// Use a complete description for search snippets, separate from the shortened card copy.
function tourDescription(lang, t) {
  const original = t.seo[lang]?.description;
  if (original && !allTrips.some(x => x.slug !== t.slug && x.seo[lang]?.description === original)) return original;
  const name = lang === "es" ? spanishTitles[t.slug] || t.name.es : t.name[lang];
  const unit = unitLabel(lang, t);
  const cost = t.price == null ? T[lang].onRequest : [T[lang].from, price(lang, t.price), unit].filter(Boolean).join(" ");
  const details = [name, dur(lang, t), cost].filter(Boolean).join(" · ");
  if (lang === "es") return details + ". Consulta el recorrido y qué incluye la actividad.";
  if (lang === "de") return details + ". Informationen zum Ablauf und zu den Leistungen.";
  return details + ". Explore the itinerary and see what is included.";
}

function extraFields(pkg,lang){
  if(!pkg.extras?.length)return "";
  const [heading,note]=lang==="es"?["Servicios extra","Se pagan al guía el día de la salida. No afectan al anticipo."]:
    lang==="de"?["Zusatzleistungen","Am Ausflugstag beim Guide bezahlen. Die Anzahlung bleibt gleich."]:
    ["Optional extras","Pay your guide on the day. Your deposit stays the same."];
  return `<fieldset class="bk-extras"><legend>${heading}</legend>
    ${pkg.extras.map(x=>`<label><input type="checkbox" data-extra="${esc(x.key)}" data-label="${esc(x.names[lang])}" data-prices="${esc(JSON.stringify(x.byRate||null))}" value="${x.price??0}"><span>${esc(x.names[lang])}</span><b></b></label>`).join("")}
    <small>${note}</small></fieldset>`;
}

function tourGallery(lang, tour, category) {
  const [hero, ...photos] = galleryPhotos(tour, C.panel);
  if (!hero) return `<div class="tour-hero art-${category.color}">${icon(category.icon, "art-icon big")}</div>`;
  const [open, close, back, next, failed] = galleryLabels[lang];
  const [previousThumb, nextThumb] = {
    en: ["Previous thumbnail", "Next thumbnail"],
    es: ["Miniatura anterior", "Miniatura siguiente"],
    de: ["Vorheriges Vorschaubild", "Nächstes Vorschaubild"],
  }[lang];
  const arrow = (direction, label) => `<button type="button" class="rail-btn ${direction}" aria-label="${label}">
    <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>
  </button>`;
  // The browser may fetch the entire horizontal strip even with native lazy loading.
  const thumbnail = (im, i) => {
    const attrs = `"${esc(im.thumb)}" alt="${esc(im.alt || tour.name[lang])}" width="560" height="350" loading="lazy" decoding="async"`;
    if (i <= 4) return `<img src=${attrs}>`;
    return `<img data-near-src=${attrs}><noscript><img src=${attrs}></noscript>`;
  };
  const photo = (im, i) => `<button type="button" class="g-photo" data-photo="${esc(im.src)}" data-thumb="${esc(im.thumb)}" aria-haspopup="dialog" aria-label="${open} ${i+1} / ${photos.length+1}">
    ${i ? thumbnail(im, i) : `<img class="g-main" fetchpriority="high" src="${esc(im.src)}" alt="${esc(im.alt || tour.name[lang])}" width="${im.w}" height="${im.h}">`}
  </button>`;
  return `<div class="gallery">
    <div class="g-cover">
      ${photo(hero, 0)}
      ${photos.length ? arrow("prev", back) + arrow("next", next) : ""}
    </div>
    ${photos.length ? `<div class="g-rail" data-rail>
      ${arrow("prev", previousThumb)}
      <div class="g-strip">${photos.map((im, i) => photo(im, i+1)).join("")}</div>
      ${arrow("next", nextThumb)}
    </div>` : ""}
    <dialog class="g-viewer" aria-label="${esc(tour.name[lang])}">
      <div class="g-bar"><strong>${esc(tour.name[lang])}</strong><span class="g-count" aria-live="polite" aria-atomic="true"></span>
        <button type="button" class="g-close" aria-label="${close}" autofocus>×</button>
      </div>
      <div class="g-stage" data-error="${failed}"></div>
      ${photos.length ? `<button type="button" class="g-prev" aria-label="${back}">‹</button>
        <button type="button" class="g-next" aria-label="${next}">›</button>
        <div class="g-tray"></div>` : ""}
    </dialog>
  </div>`;
}

function tourPage(lang, t) {
  const masterId = t.id;
  t = bookingForLanguage(t, lang);
  // Keep the catalogue name for the booking system and respect custom translations.
  const heading = lang === "es" && t.name.es === t.name.en && C.panel.trip?.[t.slug]?.["name.es"] == null
    ? spanishTitles[t.slug] || t.name.es : t.name[lang];
  const L = T[lang];
  const c = catBy[t.cat];
  const alt = { en: t.path.en, es: t.hasEs ? t.path.es : null };
  const bc = breadcrumbs(lang, [[catName(lang, c), url(lang, "cat", c.slug)], [heading, url(lang, "tour", t.slug)]]);
  const related = toursIn((x) => x.cat === t.cat && x.slug !== t.slug).slice(0, 3);
  const fill = related.length < 3 ? [...tours].sort(byPopularity).filter((x) => x.cat !== t.cat).slice(0, 3 - related.length) : [];
  const d = dur(lang, t);
  const paymentText = depositText(lang, t.payment);
  const pendingSeason = seasonPending(t);
  const onRequest = t.price == null || pendingSeason;
  if (pendingSeason) t = pendingParkCopy(t, lang);
  const details = t.details[lang];
  const labels = lang === "es" ? { highlights: "Destacados", extras: "Servicios adicionales", map: "Mapa de la excursión", cutoff: "Antelación mínima" }
    : lang === "de" ? { highlights: "Highlights", extras: "Zusatzleistungen", map: "Karte zur Tour", cutoff: "Mindestvorlauf" }
      : { highlights: "Highlights", extras: "Extra services", map: "Tour map", cutoff: "Minimum notice" };
  const extras = Object.values(details.extras || {});
  const cutoff = t.bookingRules.cutoff;
  const mapUrl = details.map?.iframe?.match(/\bsrc=["'](https:\/\/(?:www\.)?google\.[a-z.]+\/maps\/[^"']+)["']/i)?.[1];
  const advice = tripAdvice(lang, t, tourBy, url, esc);
  const ownFaqs = t.faqs[lang];
  const cancellation = t.info[lang].find(([label]) => /cancel|storn/i.test(label));
  const cancelText = cancellation ? cancellation.join(": ") : "";
  const genericFaqs = onRequest ? [] : lang === "de"
    ? [[`Wie viel kostet dieser Ausflug?`, `Ab ${price("de", t.price)}${unitLabel("de", t) ? ` ${unitLabel("de", t)}` : " pro Erwachsenem"}${t.child ? `, Kinder (${t.child.ages}) ${price("de", t.child.price)}` : ""}. ${paymentText}`.trim()]]
    : lang !== "es"
    ? [[`How much does the ${t.name.en} cost?`, `From ${price("en", t.price)}${unitLabel("en", t) ? ` ${unitLabel("en", t)}` : " per adult"}${t.child ? `, children (${t.child.ages}) ${price("en", t.child.price)}` : ""}. ${paymentText}`.trim()]]
    : [[`¿Cuánto cuesta ${t.name.es}?`, `Desde ${price("es", t.price)}${unitLabel("es", t) ? ` ${unitLabel("es", t)}` : " por adulto"}${t.child ? `, niños (${t.child.ages}) ${price("es", t.child.price)}` : ""}. ${paymentText}`.trim()]];
  const faqs = [...ownFaqs, ...genericFaqs.filter(([q]) => !ownFaqs.some(([oq]) => oq.toLowerCase() === q.toLowerCase()))];
  const gtk = L.gtk.filter((g) => !/cancel|storn/i.test(g));
  if (t.tags.includes("wildlife") || /dolphin|delf/i.test(t.name.en)) gtk.splice(1, 0, L.wildlife);
  const dests = t.destinations.map((id) => destinations.find((x) => x.id === id)).filter(Boolean);
  const pickupNames = t.pickups.map(id => C.locTerm[id]).filter(x => x && (x.id !== 324 || t.pickups.length === 1));
  const areaTitle = lang==="es" ? "Zonas de salida o recogida" : lang==="de" ? "Abfahrts- oder Abholorte" : "Departure or pickup areas";
  const direct = [4572,4718,9171,4651].includes(masterId);
  const areaHint = masterId===4651
    ? {es:"El punto de encuentro depende del viento. No incluye traslado.",en:"The meeting point depends on wind conditions. Transfers are not included.",de:"Der Treffpunkt hängt vom Wind ab. Kein Transfer inklusive."}
    : direct ? {es:"Encuentro en el puerto. Sin recogida en el hotel.",en:"Meet at the harbour. No hotel pickup.",de:"Treffpunkt am Hafen. Keine Hotelabholung."}
    : {es:"Consulta el punto de encuentro y las condiciones del traslado en la ficha. Puede tener coste adicional.",en:"Check the meeting point and transfer conditions for this trip. Extra charges may apply.",de:"Bitte Treffpunkt und Transferbedingungen prüfen. Es können Zusatzkosten anfallen."};
  const pkgTable = t.packages.filter((p) => !p.transferOnly && !scheduleLinks.packagesOnRequest.includes(p.id) && p.categories.some((x) => x.price > 0));
  const body = `
<div class="wrap">${bc.html}</div>
<article class="wrap tour">
  <div class="tour-main">
    ${tourGallery(lang, t)}
    <p class="eyebrow"><a href="${url(lang, "cat", c.slug)}">${esc(catName(lang, c))}</a></p>
    <h1>${esc(heading)}</h1>
    <ul class="facts"><li>${icon("clock")}${esc(d)}</li>${cancelText ? `<li>${icon("check")}${esc(cancelText)}</li>` : ""}${t.languages.length ? `<li>${icon("globe")}${esc(t.languages.join(", "))}</li>` : ""}${t.minAge ? `<li>${icon("shield")}${esc(L.minAge(t.minAge))}</li>` : ""}</ul>
    <p class="tour-lead">${esc(summary(lang, t))}</p>
    ${videoSection(lang, t, tripVideos(t, C.panel, reels), esc, icon)}
    ${t.includes[lang].length ? `<div class="incl-top"><h2>${L.includes}</h2><ul class="ticks">${t.includes[lang].map((x) => `<li>${icon("check")}${esc(x)}</li>`).join("")}</ul></div>` : ""}
    ${advice.html}
    <div class="tour-acc">
    ${acc(L.overview, t.overview[lang] ? `<div class="prose">${t.overview[lang]}</div>` : "")}
    ${acc(labels.highlights, details.highlights?.length ? `<ul class="ticks">${details.highlights.map((item) => `<li>${icon("check")}${esc(item)}</li>`).join("")}</ul>` : "")}
    ${acc(L.itinerary, `${details.itineraryIntro || ""}${t.itinerary[lang].length ? `<ol class="steps">${t.itinerary[lang].map((s) => `<li><strong>${esc(s.title)}</strong>${s.text ? `<p>${esc(s.text)}</p>` : ""}</li>`).join("")}</ol>` : ""}`)}
    ${t.excludes[lang].length ? acc(L.excludes, `<ul class="ticks no">${t.excludes[lang].map((x) => `<li>${icon("x")}${esc(x)}</li>`).join("")}</ul>`) : ""}
    ${acc(areaTitle, [pickupNames.length ? `<p class="pills">${pickupNames.map(p => `<a href="${zoneUrl(lang,p.id)}">${esc(p.name[lang])}</a>`).join("")}</p><p>${areaHint[lang]}</p>` : "", t.pickupPoints.length ? pointsTable(lang, t.pickupPoints) : ""].join(""))}
    ${acc(L.placesTitle, dests.length ? `<p class="pills">${dests.map((x) => `<a href="${destUrl(lang, x)}">${esc(x.name[lang])}</a>`).join("")}</p>` : "")}
    ${mapUrl ? acc(labels.map, `<p><a href="${esc(mapUrl)}" target="_blank" rel="noopener noreferrer">${labels.map}</a></p>`) : ""}
    ${extras.length ? acc(labels.extras, `<ul class="steps">${extras.map((extra) => `<li><strong>${esc(extra.label || "")}</strong>${Object.entries(extra.options || {}).map(([id, label]) => `<p>${esc(label)}${extra.descriptions?.[id] ? ` · ${esc(extra.descriptions[id])}` : ""}${extra.prices?.[id] != null && extra.prices[id] !== "" ? ` · ${price(lang, Number(extra.prices[id]))}` : ""}</p>`).join("")}</li>`).join("")}</ul>`) : ""}
    ${(details.customTabs || []).map((tab) => acc(tab.title, `<div class="prose">${tab.html}</div>`)).join("")}
    ${acc(L.goodToKnow, `<ul class="ticks muted">${gtk.map((g) => `<li>${icon("check")}${esc(g)}</li>`).join("")}${cutoff?.period ? `<li>${icon("clock")}<span><strong>${labels.cutoff}:</strong> ${esc(formatDuration(lang, { duration: cutoff }))}</span></li>` : ""}${t.info[lang].filter(([k]) => !/cancel/i.test(k)).map(([k, v]) => `<li>${icon("check")}<span><strong>${esc(k)}:</strong> ${esc(v)}</span></li>`).join("")}</ul>`)}
    ${acc(L.faqTitle, faqBlock(lang, faqs, false))}
    </div>
  </div>
  ${onRequest ? `<aside class="book-box" aria-label="${L.book}">
    <p class="bb-price"><strong>${L.onRequest}</strong></p>
    <p class="bb-meta">${icon("clock")}${esc(d)}</p>
    <p>${esc(pendingSeason ? aquaparkPending[lang] : L.onRequestLead)}</p>
    <a class="btn wa block" id="book" href="${waTour(lang, t)}" rel="noopener" target="_blank">${icon("wa")}${L.ask}</a>
    <a class="btn ghost block" href="tel:${site.phoneHref}">${icon("phone")}${site.phone}</a>
    <ul class="bb-trust"><li>${icon("pin")}${lang !== "es" && lang !== "de" ? `${site.officeCount} offices across Lanzarote` : lang === "de" ? `${site.officeCount} Büros auf Lanzarote` : `${site.officeCount} oficinas en Lanzarote`}</li><li>${icon("shield")}${lang !== "es" && lang !== "de" ? `Local agency since ${site.foundingYear}` : lang === "de" ? `Lokale Agentur seit ${site.foundingYear}` : `Agencia local desde ${site.foundingYear}`}</li></ul>
  </aside>` : `<aside class="book-box" aria-label="${L.book}">
    <p class="bb-price"><span>${L.from}</span> <strong>${price(lang, t.price)}</strong> <small>${esc(unitLabel(lang, t) || UNIT[lang]["per-person"])}</small></p>
    <p class="bb-meta">${icon("clock")}${esc(d)}</p>
    <form class="bk" id="book" data-trip="${t.id}" data-slug="${esc(t.slug)}" data-url="${esc(url(lang, "tour", t.slug))}" data-payment="${esc(JSON.stringify(t.payment))}" data-unit="${esc(unitLabel(lang, t) || "")}" data-name="${esc(t.name[lang])}" data-i18n="${esc(JSON.stringify({ ...L.bk, min: lang === "es" ? "Comprueba el mínimo de viajeros de esta opción" : lang === "de" ? "Mindestteilnehmerzahl dieser Option prüfen" : "Check the minimum travellers for this option" }))}">
      ${pkgTable.length > 1 ? `<label class="bk-field"><span>${L.bk.option}</span><select name="pkg">${pkgTable.map((p, i) => `<option value="${i}" data-id="${p.id ?? ""}">${esc(p.name)}</option>`).join("")}</select></label>` : ""}
      <div class="bk-field bk-live bk-dates" role="group" aria-label="${L.bk.date}">
        <div class="cal-caption"><span>${L.bk.date}</span><span data-date-summary aria-live="polite"></span></div>
        <div data-calendar>${L.bk.checking}</div>
        <div data-times hidden></div>
      </div>
      ${pkgTable.map((p, i) => `<div class="bk-pax" data-pkg="${i}" data-id="${p.id}" data-transfer="${p.transferId||''}" data-name="${esc(p.name)}" data-min="${p.minTravellers || 0}"${i ? " hidden" : ""}>${p.description ? `<p>${esc(p.description)}</p>` : ""}${p.categories.filter((x) => x.price != null && x.price >= 0).map((x, j) => `<div class="bk-row" data-price="${x.price}" data-original="${x.price}" data-category="${x.id ?? ""}" data-label="${esc(x.names?.[lang]||paxLabel(lang,x.label))}" data-min="${x.min || 0}" data-max="${x.max ?? 30}" data-required="${x.required ? "1" : "0"}" data-groups="${esc(JSON.stringify(x.groups || []))}"><span>${esc(x.names?.[lang]||paxLabel(lang,x.label))}${x.ages ? ` <small>(${esc(x.ages)})</small>` : ""}</span><b>${price(lang, x.price)}</b><span class="bk-step bk-live"><button type="button" data-d="-1" aria-label="−">−</button><output>${j === 0 ? Math.min(x.max ?? 30, Math.max(x.min || 1, p.minTravellers || 1)) : 0}</output><button type="button" data-d="1" aria-label="+">+</button></span></div>`).join("")}${extraFields(p,lang)}</div>`).join("")}
      <p class="bk-total bk-live" aria-live="polite"></p>
      <a class="btn block disabled" data-book href="${bookingUrl(lang)}" aria-disabled="true" rel="noopener">${L.bk.add}</a>
      <a class="btn wa block" data-wa href="${waTour(lang, t)}" rel="noopener" target="_blank">${icon("wa")}${L.ask}</a>
    </form>
    <ul class="bb-trust">${cancelText ? `<li>${icon("check")}${esc(cancelText)}</li>` : ""}${paymentText ? `<li>${icon("check")}${esc(paymentText)}</li>` : ""}<li>${icon("pin")}${lang !== "es" && lang !== "de" ? `${site.officeCount} offices across Lanzarote` : lang === "de" ? `${site.officeCount} Büros auf Lanzarote` : `${site.officeCount} oficinas en Lanzarote`}</li><li>${icon("shield")}${lang !== "es" && lang !== "de" ? `Local agency since ${site.foundingYear}` : lang === "de" ? `Lokale Agentur seit ${site.foundingYear}` : `Agencia local desde ${site.foundingYear}`}</li></ul>
  </aside>`}
</article>
${onRequest ? `<div class="mobile-book"><span><strong>${L.onRequest}</strong></span><a class="btn" href="#book">${L.ask}</a></div>` : `<div class="mobile-book"><span><small>${L.from}</small> <strong>${price(lang, t.price)}</strong></span><a class="btn" href="#book">${L.book}</a></div>`}
<section class="wrap section"><h2>${L.related}</h2>${cardGrid(lang, [...related, ...fill])}</section>`;
  page({
    lang, path: url(lang, "tour", t.slug), alt, ogType: "product", ogImage: t.images[0]?.src,
    title: C.panel.trip?.[t.slug]?.["title."+lang] || (lang === "de" && t.seo.de?.title === t.name.de ? t.name.de : null) || (lang === "es" && t.name.en === t.name.es ? (spanishTitles[t.slug] || t.name.es + " en Lanzarote") + " | Tickets Direct" : lang !== "de" && t.seo[lang]?.title && !t.seo[lang].title.endsWith("| Excursions Tickets Direct") ? t.seo[lang].title : `${t.name[lang]} | Tickets Direct`),
    description: tourDescription(lang, t),
    body,
    ld: [tourLd(lang, t, heading, onRequest), bc.ld, faqLd([...advice.faq, ...faqs])],
  });
}

function categoryPage(lang, c) {
  const list = allTrips.filter(t => t.cats.includes(c.slug)).sort(byPopularity);
  if (!list.length || !c.path.en) return;
  const p = url(lang, "cat", c.slug);
  const alt = { en: c.path.en, es: c.path.es };
  const bc = breadcrumbs(lang, [[T[lang].allTours, url(lang, "tours")], [catName(lang, c), p]]);
  const h1 = c.h1?.[lang] || `${catName(lang, c)} ${lang === "es" ? "en Lanzarote" : lang === "de" ? "auf Lanzarote" : "in Lanzarote"}`;
  const intro = c.intro?.[lang];
  const wpText = c.term?.description?.[lang];
  const meta = c.meta?.[lang] || clip(`${catName(lang, c)}: ${list.length} ${T[lang].results} ${lang === "es" ? "en Lanzarote desde" : lang === "de" ? "auf Lanzarote ab" : "in Lanzarote from"} ${price(lang, startingPrice(list))}. ${T[lang].freeCancel}.`, 160);
  const body = `<div class="wrap">${bc.html}</div>
<section class="wrap section page-head"><p class="eyebrow">${icon(c.icon)}${esc(catName(lang, c))}</p><h1>${esc(h1)}</h1>${intro ? `<p class="lead">${esc(intro)}</p>` : ""}</section>
${combos.some((x) => x.c === c) ? `<section class="wrap"><p class="pills"><strong>${T[lang].fromResort}:</strong> ${combos.filter((x) => x.c === c).map((x) => `<a href="${comboUrl(lang, x.r, c)}">${esc(x.r.name)} (${x.list.length})</a>`).join("")}</p></section>` : ""}
<section class="wrap">${cardGrid(lang, list)}</section>
${wpText && plain(wpText).length > 200 ? `<section class="wrap section"><div class="prose prose-wrap">${wpText}</div></section>` : ""}
<section class="wrap section">${faqBlock(lang, c.faqs?.[lang])}</section>
${(CAT_GUIDES[c.slug] || []).some((s) => guideBy[s]) ? `<section class="wrap section"><h2>${lang === "es" ? "Guías relacionadas" : lang === "de" ? "Passende Reiseführer" : "Related guides"}</h2><p class="pills">${CAT_GUIDES[c.slug].filter((s) => guideBy[s]).map((s) => `<a href="${url(lang, "guide", s)}">${esc(guideBy[s][lang].h1.split(":")[0])}</a>`).join("")}</p></section>` : ""}
<section class="wrap section"><h2>${T[lang].nav.activities}</h2><p class="pills">${mainCats.filter((x) => x.slug !== c.slug).map((x) => `<a href="${url(lang, "cat", x.slug)}">${esc(catName(lang, x))}</a>`).join("")}</p></section>`;
  page({ lang, path: p, alt: alt.es ? alt : { en: alt.en }, title: h1, description: meta, body, ld: [itemListLd(lang, list), bc.ld, faqLd(c.faqs?.[lang])], ogImage: list.find((t) => t.images.length)?.images[0].src });
}

function resortPage(lang, r) {
  const L = T[lang];
  const alt = altOf("resort", r.slug);
  const bc = breadcrumbs(lang, [[L.nav.resorts, url(lang, "offices")], [r.name, alt[lang]]]);
  const picks = r.picks.map(s=>tourBy[s]).filter(t=>t?.pickups.includes(r.wp));
  const fromHere = allTrips.filter(t => t.resorts.includes(r.slug) && !picks.includes(t)).sort(byPopularity);
  const local = offices.filter((o) => o.resort === r.slug);
  const allHere = [...picks, ...fromHere];
  const minHere = allHere.some(priced) ? startingPrice(allHere) : minPrice;
  // de/it/fr have no translated h1/meta yet: build a localised one from the resort name.
  const h1 = r.h1[lang] || (lang === "de" ? `Ausflüge ab ${r.name} – mit Hotelabholung` : lang === "it" ? `Escursioni da ${r.name} – con transfer` : lang === "fr" ? `Excursions depuis ${r.name} – avec prise en charge` : `Excursions from ${r.name}`);
  const metaDesc = r.meta[lang] || (lang === "de" ? `Ausflüge ab ${r.name}, Lanzarote: ${allHere.length} Touren mit Abholung, ab ${price(lang, minHere)}. Kostenlose Stornierung bis 24 Std., direkt bei der lokalen Agentur.` : lang === "it" ? `Escursioni da ${r.name}, Lanzarote: ${allHere.length} tour con transfer, da ${price(lang, minHere)}. Cancellazione gratuita fino a 24 h.` : lang === "fr" ? `Excursions depuis ${r.name}, Lanzarote : ${allHere.length} activités avec prise en charge, dès ${price(lang, minHere)}. Annulation gratuite jusqu'à 24 h.` : `Excursions from ${r.name}, Lanzarote: ${allHere.length} tours with pickup, from ${price(lang, minHere)}.`);
  const body = `<div class="wrap">${bc.html}</div>
<section class="wrap section page-head"><p class="eyebrow">${icon("pin")}${esc(r.name)}, Lanzarote</p><h1>${esc(h1)}</h1><p class="lead">${esc(r.intro[lang])}</p></section>
${r.thingsToDo?.[lang] ? `<section class="wrap section"><h2>${lang === "es" ? `Qué hacer en ${r.name}` : lang === "de" ? `Was man in ${r.name} unternehmen kann` : `Things to do in ${r.name}`}</h2><div class="prose prose-wrap">${r.thingsToDo[lang]}</div></section>` : ""}
<section class="wrap split">
  <div><h2>${lang !== "es" && lang !== "de" ? `Our top picks from ${r.name}` : lang === "de" ? `Unsere Empfehlungen ab ${r.name}` : `Nuestras recomendaciones desde ${r.name}`}</h2>${cardGrid(lang, picks)}</div>
  <aside class="side"><h2>${L.distances}</h2><table class="dist"><tbody>${r.distances[lang].map(([a, b]) => `<tr><th scope="row">${esc(a)}</th><td>${esc(b)}</td></tr>`).join("")}</tbody></table>
  <h2>${L.officeHere}</h2>${officeList(lang, local)}</aside>
</section>
${combos.some((x) => x.r === r) ? `<section class="wrap section"><h2>${L.byActivity}</h2><p class="pills">${combos.filter((x) => x.r === r).map((x) => `<a href="${comboUrl(lang, r, x.c)}">${esc(catName(lang, x.c))} (${x.list.length})</a>`).join("")}</p></section>` : ""}
<section class="wrap section"><h2>${lang === "es" ? `Las ${fromHere.length + picks.length} excursiones con salida o recogida en ${r.name}` : lang === "de" ? `Alle ${fromHere.length + picks.length} Ausflüge mit Abholung in ${r.name}` : `All ${fromHere.length + picks.length} excursions departing from or collecting in ${r.name}`}</h2>${cardGrid(lang, fromHere)}</section>
${C.pickupPoints.some((p) => p.resort === r.slug) ? `<section class="wrap section"><h2>${esc(L.collectionIn(r.name))}</h2>${pointsTable(lang, C.pickupPoints.filter((p) => p.resort === r.slug))}</section>` : ""}
<section class="wrap section"><h2>${lang === "es" ? `Planifica tu estancia en ${r.name}` : lang === "de" ? `Plane deinen Aufenthalt in ${r.name}` : `Plan your stay in ${r.name}`}</h2><p class="pills">${[
    ["things-to-do-lanzarote", lang === "es" ? "Qué hacer en Lanzarote" : lang === "de" ? "Aktivitäten auf Lanzarote" : "Things to do in Lanzarote"],
    ["best-beaches-lanzarote", lang === "es" ? "Mejores playas" : lang === "de" ? "Beste Strände" : "Best beaches"],
    ["best-catamaran-trips-lanzarote", lang === "es" ? "Catamaranes" : lang === "de" ? "Katamaran-Touren" : "Catamaran trips"],
    ["lanzarote-excursions-with-kids", lang === "es" ? "Con niños" : lang === "de" ? "Mit Kindern" : "With kids"],
    ["lanzarote-7-day-itinerary", lang === "es" ? "Itinerario de 7 días" : lang === "de" ? "7-Tage-Reiseplan" : "7-day itinerary"],
    ["lanzarote-without-a-car", lang === "es" ? "Sin coche" : lang === "de" ? "Ohne Auto" : "Without a car"],
  ].map(([s, t]) => `<a href="${url(lang, "guide", s)}">${esc(t)}</a>`).join("")}</p></section>
<section class="wrap section">${faqBlock(lang, r.faqs[lang])}</section>`;
  page({ lang, path: alt[lang], alt, title: h1, description: metaDesc, body, ld: [itemListLd(lang, [...picks, ...fromHere]), bc.ld, faqLd(r.faqs[lang]), ...local.filter((o) => o.streetAddress).map((o) => ({ "@context": "https://schema.org", ...officeLd(o) }))], ogImage: picks.find((t) => t.images.length)?.images[0].src });
}

function comboPage(lang, { r, c, list }) {
  const L = T[lang];
  list = list.map(t => bookingForLanguage(t, lang));
  const sorted = [...list].sort(byPopularity);
  const p = comboUrl(lang, r, c);
  const alt = { en: comboUrl("en", r, c), es: comboUrl("es", r, c) };
  const cn = catName(lang, c);
  const bc = breadcrumbs(lang, [[r.name, url(lang, "resort", r.slug)], [cn, p]]);
  const hrs = list.map((t) => t.hours).filter(Boolean);
  const durs = hrs.length ? `${dur(lang, list.find((t) => t.hours === Math.min(...hrs)))} – ${dur(lang, list.find((t) => t.hours === Math.max(...hrs)))}` : "";
  const cheapest = list.filter(priced).sort((a, b) => a.price - b.price)[0];
  const fam = list.filter((t) => t.tags.includes("family"));
  const local = offices.filter((o) => o.resort === r.slug);
  const faqs = lang === "de"
    ? [[`Was ist die günstigste Option für ${cn} ab ${r.name}?`, `${cheapest.name.en}, ab ${price("de", cheapest.price)}${unitLabel("de", cheapest) ? ` ${unitLabel("de", cheapest)}` : ""}.`], [`Gibt es Abholung in ${r.name}?`, `Ja. Alle ${list.length} Ausflüge auf dieser Seite bieten Abholung in ${r.name}; der genaue Ort und die Uhrzeit stehen auf deinem E-Ticket.`], ...(fam.length ? [[`Welche eignen sich am besten für Familien?`, fam.slice(0, 3).map((t) => t.name.en).join(", ") + "."]] : [])]
    : lang !== "es"
    ? [[`What is the cheapest ${cn.toLowerCase()} option from ${r.name}?`, `${cheapest.name.en}, from ${price("en", cheapest.price)}${unitLabel("en", cheapest) ? ` ${unitLabel("en", cheapest)}` : ""}.`], [`Do these tours pick up in ${r.name}?`, `Yes. All ${list.length} tours on this page offer pickup in ${r.name}; the exact point and time are on your e-ticket.`], ...(fam.length ? [[`Which are best for families?`, fam.slice(0, 3).map((t) => t.name.en).join(", ") + "."]] : [])]
    : [[`¿Cuál es la opción más barata de ${cn.toLowerCase()} desde ${r.name}?`, `${cheapest.name.es}, desde ${price("es", cheapest.price)}${unitLabel("es", cheapest) ? ` ${unitLabel("es", cheapest)}` : ""}.`], [`¿Estas excursiones recogen en ${r.name}?`, `Sí. Las ${list.length} excursiones de esta página tienen recogida en ${r.name}; el punto y la hora exactos van en tu e-ticket.`], ...(fam.length ? [[`¿Cuáles son mejores para familias?`, fam.slice(0, 3).map((t) => t.name.es).join(", ") + "."]] : [])];
  const body = `<div class="wrap">${bc.html}</div>
<section class="wrap section page-head"><p class="eyebrow">${icon(c.icon)}${esc(cn)} · ${icon("pin")}${esc(r.name)}</p><h1>${esc(L.comboH1(cn, r.name, list.length))}</h1><p class="lead">${esc(L.comboLead(cn, r.name, list.length, price(lang, cheapest.price), durs))}</p></section>
<section class="wrap">${cardGrid(lang, sorted)}</section>
<section class="wrap section split"><div>${faqBlock(lang, faqs)}</div><aside class="side"><h2>${L.officeHere}</h2>${officeList(lang, local)}</aside></section>
<section class="wrap section"><h2>${L.byActivity}</h2><p class="pills">${combos.filter((x) => x.r === r && x.c !== c).map((x) => `<a href="${comboUrl(lang, r, x.c)}">${esc(catName(lang, x.c))}</a>`).join("")}</p></section>`;
  page({ lang, path: p, alt, title: L.comboH1(cn, r.name, list.length), description: lang === "es" ? `${cn} desde ${r.name}. Compara ${list.length} opciones desde ${price(lang, cheapest.price)} y consulta la duración y la recogida.` : lang === "en" ? `${cn} from ${r.name}. Compare ${list.length} options from ${price(lang, cheapest.price)}, including duration and pickup information.` : L.comboLead(cn, r.name, list.length, price(lang, cheapest.price), durs), body, ld: [itemListLd(lang, sorted), bc.ld, faqLd(faqs)], ogImage: sorted.find((t) => t.images.length)?.images[0].src });
}

function reelsPage(lang) {
  const L = T[lang];
  const alt = altOf("reels");
  const bc = breadcrumbs(lang, [[L.reelsNav, alt[lang]]]);
  const body = `<div class="wrap">${bc.html}</div>
<section class="wrap section page-head"><h1>${esc(L.reelsTitle)}</h1><p class="lead">${esc(L.reelsLead)}</p><p><a class="btn" href="${site.social.youtube}?sub_confirmation=1" target="_blank" rel="noopener">${icon("play")}${L.subscribe}</a></p><p class="pills">${Object.entries(site.social).filter(([k, v]) => v && ["instagram", "tiktok", "youtube"].includes(k)).map(([k, v]) => `<a href="${v}" target="_blank" rel="noopener">${k[0].toUpperCase() + k.slice(1)}</a>`).join("")}</p></section>
<section class="wrap"><div class="reels-grid">${reels.map((r) => reelCard(lang, r)).join("")}</div></section>`;
  page({ lang, path: alt[lang], alt, title: `${L.reelsTitle} | Tickets Direct Lanzarote`, description: L.reelsLead, body, ld: [bc.ld] });
}

function destinationPage(lang, d) {
  const L = T[lang];
  const p = destUrl(lang, d);
  const alt = d.path.es ? { en: d.path.en, es: d.path.es } : { en: d.path.en };
  const cur = d.page;
  const list = allTrips.filter(t => includesDestination(t,d,C.raw.terms.destination))
    .map(t => bookingForLanguage(t, lang)).sort(byPopularity);
  const bc = breadcrumbs(lang, [[L.nav.islands, url(lang, "destinations")], [d.name[lang], p]]);
  const island = d.parent === 290 ? "Fuerteventura" : "Lanzarote";
  const isIsland = [290, 296, 297, 321].includes(d.id);
  const place = isIsland || d.name[lang].endsWith(island) ? d.name[lang] : d.name[lang] + ", " + island;
  const h1 = cur?.h1[lang] || (lang === "es" ? `${place} · Excursiones y visitas` : lang === "de" ? `${place} · Touren und Ausflüge` : `${place} · Tours and excursions`);
  const copy=C.panel.places?.[cur.slug]?.["body."+lang];
  const desc = copy==null ? d.description[lang] || d.description.en :
    copy.split(/\n+/).filter(Boolean).map(s=>"<p>"+esc(s)+"</p>").join("");
  const body = `<div class="wrap">${bc.html}</div>
<section class="wrap section page-head"><p class="eyebrow">${icon("pin")}${esc(d.name[lang])}</p><h1>${esc(h1)}</h1></section>
${cur.facts ? `<section class="wrap split"><div><p class="lead">${esc(cur.intro[lang])}</p></div><aside class="side"><h2>${L.quickFacts}</h2><table class="dist"><tbody>${cur.facts[lang].map(([a, b]) => `<tr><th scope="row">${esc(a)}</th><td>${esc(b)}</td></tr>`).join("")}</tbody></table></aside></section>` : cur.intro[lang] ? `<div class="wrap"><p class="lead">${esc(cur.intro[lang])}</p></div>` : ""}
<section class="wrap section"><h2>${esc(L.toursTo(d.name[lang]))}</h2>${cardGrid(lang, list)}</section>
${desc && (copy!=null || plain(desc).length > 120) ? `<section class="wrap section"><h2>${esc(L.aboutPlace(d.name[lang]))}</h2><div class="prose prose-wrap">${desc}</div></section>` : ""}`;
  const from = list.some(priced) ? price(lang, startingPrice(list)) : "";
  const metaDesc = cur?.meta[lang] || (!list.some(t=>t.price) ? h1 : lang === "es"
    ? `Visita ${place}. Consulta las excursiones desde ${from}, los itinerarios, los puntos de recogida y las fechas de salida.`
    : lang === "de" ? `Ausflüge nach ${place} ab ${from}. Informationen zu Routen, Abholung und Terminen.`
    : `Visit ${place}. Explore tours from ${from}, itineraries, pickup information and departure dates.`);
  page({
    lang, path: p, alt, title: h1, description: metaDesc, body, ogImage: list.find((t) => t.images.length)?.images[0].src,
    ld: [{ "@context": "https://schema.org", "@type": "TouristDestination", name: d.name[lang], description: clip(cur?.intro[lang] || plain(desc), 300), url: abs(p), containedInPlace: { "@type": "Place", name: isIsland ? "Canary Islands, Spain" : island + ", Canary Islands, Spain" } }, itemListLd(lang, list), bc.ld],
  });
}

function destinationsIndex(lang) {
  const L = T[lang];
  const alt = altOf("destinations");
  const bc = breadcrumbs(lang, [[L.nav.islands, alt[lang]]]);
  const list = [...destinations].sort((a, b) => (b.curated ? 1 : 0) - (a.curated ? 1 : 0) || b.count - a.count);
  const body = `<div class="wrap">${bc.html}</div><section class="wrap section page-head"><h1>${L.destTitle}</h1><p class="lead">${L.destLead}</p></section>
<section class="wrap"><div class="grid places">${list.map((d) => destTile(lang, d)).join("")}</div></section>`;
  page({ lang, path: alt[lang], alt, title: `${L.destTitle} | Tickets Direct`, description: L.destLead, body, ld: [bc.ld] });
}

function guidePage(lang, g) {
  const L = T[lang];
  const G = g[lang];
  const alt = altOf("guide", g.slug);
  const bc = breadcrumbs(lang, [[L.nav.guides, url(lang, "guide")], [G.h1.split(":")[0], alt[lang]]]);
  const others = guides.filter((x) => x.slug !== g.slug).slice(0, 4);
  const hero = guideHero(g.slug, lang);
  const body = `<div class="wrap">${bc.html}</div>
<article class="wrap prose-wrap"><header class="page-head"><p class="eyebrow">${L.nav.guides}</p><h1>${esc(G.h1)}</h1><p class="byline">${L.by} · ${L.updated} <time datetime="${UPDATED}">${UPDATED}</time></p><p class="lead">${esc(G.lead)}</p></header>
${hero ? `<img class="guide-hero" src="${esc(hero.src)}" alt="${esc(hero.alt)}" fetchpriority="high" width="990" height="490">` : ""}
<div class="prose">${expandShortcodes(lang, G.body)}</div>
${faqBlock(lang, G.faqs)}
<aside class="cta-box"><h2>${lang === "es" ? "¿Te ayudamos a elegir?" : lang === "de" ? "Hilfe bei der Auswahl?" : "Need help choosing?"}</h2><p>${esc(L.whyLead)}</p><p><a class="btn" href="${url(lang, "tours")}">${L.allTours}</a> <a class="btn wa" href="https://wa.me/${site.whatsapp}" rel="noopener" target="_blank">${icon("wa")}WhatsApp</a></p></aside>
</article>
<section class="wrap section"><h2>${L.guidesTitle}</h2><div class="grid guides">${others.map((x) => `<a class="guide" href="${url(lang, "guide", x.slug)}"><strong>${esc(x[lang].title)}</strong></a>`).join("")}</div></section>`;
  page({
    lang, path: alt[lang], alt, ogType: "article", title: `${G.title} | Tickets Direct`, description: G.meta, body,
    ld: [{ "@context": "https://schema.org", "@type": "Article", headline: G.h1, description: G.meta, inLanguage: lang, datePublished: UPDATED, dateModified: UPDATED, author: { "@id": ORG_ID }, publisher: { "@id": ORG_ID }, mainEntityOfPage: abs(alt[lang]), image: `${SITE}/assets/og-default.png` }, bc.ld, faqLd(G.faqs)],
  });
}

function guidesIndex(lang) {
  const L = T[lang];
  const alt = altOf("guide");
  const bc = breadcrumbs(lang, [[L.nav.guides, alt[lang]]]);
  const body = `<div class="wrap">${bc.html}</div><section class="wrap section page-head"><h1>${L.guidesTitle}</h1><p class="lead">${lang !== "es" ? "Honest, practical advice from the people who sell Lanzarote's excursions every day." : "Consejos honestos y prácticos de quienes venden excursiones en Lanzarote cada día."}</p></section>
<section class="wrap"><div class="grid guides">${guides.map((g) => `<a class="guide" href="${url(lang, "guide", g.slug)}"><strong>${esc(g[lang].title)}</strong><span>${esc(g[lang].meta)}</span></a>`).join("")}</div></section>
${posts.some((x) => x.path[lang]) ? `<section class="wrap section"><h2>${L.blog}</h2><div class="grid guides">${posts.filter((x) => x.path[lang]).map((x) => `<a class="guide" href="${x.path[lang]}"><strong>${esc(x.title[lang])}</strong><span>${esc(clip(x.description[lang] || "", 140))}</span></a>`).join("")}</div></section>` : ""}`;
  page({ lang, path: alt[lang], alt, title: `${L.guidesTitle} | Tickets Direct`, description: lang !== "es" ? "Local guides to Lanzarote excursions: prices, cruise stops, windy days, families, winter and booking tips." : "Guías locales de excursiones en Lanzarote: precios, cruceros, días de viento, familias, invierno y consejos de reserva.", body, ld: [bc.ld] });
}

// Imported WordPress blog posts (src/data/posts.json), kept at their original URLs.
const tourAt = (p) => [...tours, ...enquiryTours].find((t) => t.path.en === (oldTripTo[p] || p) || t.path.es === (oldTripTo[p] || p));
const wpMedia = (html) => html.replace(/https?:\/\/(www\.)?excursionsticketsdirect\.com\/wp-content\//g, `${BOOK}/wp-content/`);
function postBlock(lang, b) {
  if (b.t === "html") return /^<a /.test(b.html) ? `<p class="post-cta">${b.html.replace("<a ", '<a class="btn" ')}</p>` : wpMedia(b.html);
  if (b.t === "gallery") return `<div class="post-gallery">${b.images.map((im) => `<img src="${esc(wpMedia(im.src))}" alt="${esc(im.alt)}" loading="lazy">`).join("")}</div>`;
  if (b.t === "tours") { const list = b.paths.map(tourAt).filter(Boolean); return list.length ? cardGrid(lang, list) : ""; }
  return "";
}
// Preserve links to the old table of contents. Number only headings from the
// imported article, independently of any product cards added by the catalogue.
function articleBody(lang, blocks) {
  let index = 0;
  return blocks.map(block => {
    const html = postBlock(lang, block);
    if (block.t !== "html") return html;
    return html.replace(/<h[2-6]\b[^>]*>/gi, tag => {
      const id = "elementor-toc__heading-anchor-" + index++;
      return /\sid\s*=/i.test(tag) ? tag : tag.slice(0, -1) + ' id="' + id + '">';
    });
  }).join("\n");
}
function postPage(lang, p) {
  const L = T[lang];
  const alt = { en: p.path.en, es: p.path.es }; const pth = p.path[lang] || prefix(lang) + p.path.en;
  const title = p.title[lang];
  const seoTitle = posts.some((x) => x !== p && x.seoTitle[lang] === p.seoTitle[lang]) ? title : p.seoTitle[lang];
  const faqs = p.blocks[lang].filter((b) => b.t === "faq").flatMap((b) => b.items.map(([q, a]) => [q, plain(a)]));
  const meta = C.panel.posts?.[p.slug]?.["description."+lang] || (p.path.en.includes("jet-ski-lanzarote-best-rentals")
    ? (lang === "es" ? "Dónde alquilar una moto de agua en Lanzarote. Compara los precios, la duración de las salidas y las zonas de alquiler." : "Where to rent a jet ski in Lanzarote. Compare rental locations, prices and ride lengths before choosing your departure point.")
    : p.path.en.includes("lanzarote-buggy-tour-the-ultimate")
    ? (lang === "es" ? "Descubre las rutas en buggy por Lanzarote, qué esperar durante la excursión y cómo elegir una salida por los paisajes volcánicos de la isla." : "Explore Lanzarote by buggy. Find out what to expect on the ride and how to choose a tour through the island’s volcanic landscapes.")
    : p.path.en.includes("jet-ski-lanzarote-best-tours") ? (lang === "es" ? "Guía de motos de agua en Lanzarote. Compara rutas, precios y zonas de salida para elegir tu excursión." : "Compare jet ski tours in Lanzarote, routes, prices and departure points. Find out what to expect before you book.") : p.description[lang] || title);
  const postUrl = (x) => x.path[lang] || prefix(lang) + x.path.en;
  const bc = breadcrumbs(lang, [[L.nav.guides, url(lang, "guide")], [title, pth]]);
  const others = posts.filter((x) => x !== p && (x.path[lang] || lang !== "es")).slice(0, 4);
  const body = `<div class="wrap">${bc.html}</div>
<article class="wrap prose-wrap"><header class="page-head"><p class="eyebrow">${L.blog}</p><h1>${esc(title)}</h1><p class="byline">${L.by} · ${L.published} <time datetime="${p.date}">${p.date}</time>${p.modified > p.date ? ` · ${L.updated} <time datetime="${p.modified}">${p.modified}</time>` : ""}</p></header>
${p.image ? `<img class="post-hero" src="${p.image.src}" alt="${esc(p.image.alt || title)}" width="${p.image.w}" height="${p.image.h}" fetchpriority="high">` : ""}
<div class="prose">${articleBody(lang, p.blocks[lang])}</div>
${faqBlock(lang, faqs)}
<aside class="cta-box"><h2>${lang === "es" ? "¿Te ayudamos a elegir?" : lang === "de" ? "Hilfe bei der Auswahl?" : "Need help choosing?"}</h2><p>${esc(L.whyLead)}</p><p><a class="btn" href="${url(lang, "tours")}">${L.allTours}</a> <a class="btn wa" href="https://wa.me/${site.whatsapp}" rel="noopener" target="_blank">${icon("wa")}WhatsApp</a></p></aside>
</article>
${others.length ? `<section class="wrap section"><h2>${L.blog}</h2><div class="grid guides">${others.map((x) => `<a class="guide" href="${postUrl(x)}"><strong>${esc(x.title[lang])}</strong></a>`).join("")}</div></section>` : ""}`;
  page({
    lang, path: pth, alt, ogType: "article", ogImage: p.image?.src, title: seoTitle.length > 53 ? seoTitle : `${seoTitle} | Tickets Direct`, description: meta, body,
    ld: [{ "@context": "https://schema.org", "@type": "BlogPosting", headline: title, description: meta, inLanguage: lang, datePublished: p.date, dateModified: p.modified, author: { "@id": ORG_ID }, publisher: { "@id": ORG_ID }, mainEntityOfPage: abs(pth), image: p.image ? abs(p.image.src) : `${SITE}/assets/og-default.png` }, bc.ld, faqLd(faqs)],
  });
}

function legalPage(lang, pg) {
  const L = T[lang];
  const slug = lang === "es" && pg.slug.es ? pg.slug.es : pg.slug.en;
  const pth = lang === "es" ? `/es/${slug}/` : `${prefix(lang)}/${slug}/`;
  const alt = { en: `/${pg.slug.en}/`, es: pg.slug.es ? `/es/${pg.slug.es}/` : null };
  const title = pg.title[lang] || pg.title.en;
  const bc = breadcrumbs(lang, [[title, pth]]);
  const body = `<div class="wrap">${bc.html}</div>
<article class="wrap prose-wrap"><header class="page-head"><h1>${esc(title)}</h1><p class="byline">${L.updated} <time datetime="${pg.modified}">${pg.modified}</time></p></header>
<div class="prose">${pg.html[lang] || pg.html.en}</div></article>`;
  page({ lang, path: pth, alt, title: `${title} | ${site.name}`, description: `${title} — ${site.name}.`, body, ld: [bc.ld] });
}

function archiveLinks(lang) {
  if (!INDEX_LANGS.includes(lang)) return "";
  const headings = lang === "es"
    ? { activities: "Actividades", pickups: "Puntos de salida", languages: "Idioma", duration: "Duración", difficulty: "Dificultad" }
    : { activities: "Activities", pickups: "Departure areas", languages: "Language", duration: "Duration", difficulty: "Difficulty" };
  return '<section class="wrap section">' + Object.entries(headings).map(([field, label]) =>
    `<h2>${label}</h2><p class="pills">${filters.filter(a => a.field === field).map(a => `<a href="${a.path[lang]}">${esc(a.name[lang])}</a>`).join(" ")}</p>`
  ).join("") + `<p class="pills"><a href="${buggy.path[lang]}">${buggy.h1[lang]}</a></p></section>`;
}

function archivePage(lang, a) {
  const list = allTrips.filter(t => a.ids.has(t.id)).sort(byPopularity);
  if (!list.length && a.field!=="pickups") throw Error("Empty WordPress archive " + a.path[lang]);
  const area = a.field==="pickups" ? C.areas.find(x=>x.wp===a.id) : null;
  const name = a.name[lang];
  const bc = breadcrumbs(lang, [[T[lang].allTours, url(lang, "tours")], [name, a.path[lang]]]);
  const title = area?.h1[lang] || name + (/lanzarote/i.test(name) ? "" : " · Lanzarote");
  const lead = area?.intro[lang] || (lang === "es" ? "Consulta precios, duración y fechas de salida de cada actividad." : "Check prices, duration and departure dates for each activity.");
  const text = a.description?.[lang] || "";
  const body = `<div class="wrap">${bc.html}</div>
<section class="wrap section page-head"><h1>${esc(title)}</h1><p class="lead">${lead}</p></section>
<section class="wrap">${cardGrid(lang, list)}</section>
${text ? `<section class="wrap section"><div class="prose prose-wrap">${text}</div></section>` : ""}`;
  page({ lang, path: a.path[lang], alt: a.path, title: title + " | Tickets Direct",
    description: area?.meta[lang] || title + ". " + lead,
    ogImage: list[0]?.images[0]?.src, body, ld: [bc.ld, itemListLd(lang, list)] });
}

function toursIndex(lang) {
  const L = T[lang];
  const alt = altOf("tours");
  const bc = breadcrumbs(lang, [[L.allTours, alt[lang]]]);
  const sorted = allTrips.filter((t) => lang !== "es" || t.hasEs).map((t) => bookingForLanguage(t, lang))
    .sort((a, b) => Number(a.price == null) - Number(b.price == null) || byPopularity(a, b));
  const body = `<div class="wrap">${bc.html}</div>
<section class="wrap section page-head"><h1>${lang === "es" ? `Las ${sorted.length} excursiones en Lanzarote` : lang === "de" ? `Alle ${sorted.length} Lanzarote-Ausflüge` : `All ${sorted.length} Lanzarote Excursions`}</h1><p class="lead">${lang !== "es" ? `From ${price(lang, minPrice)}. Filter by activity, where you're staying, who you're travelling with or budget.` : `Desde ${price(lang, minPrice)}. Filtra por actividad, dónde te alojas, con quién viajas o presupuesto.`}</p></section>
<section class="wrap filters" id="filters" aria-label="Filters">
  <div class="chips" data-filter="tag">${Object.entries(L.filters).map(([k, v]) => `<button type="button" data-value="${k === "all" ? "" : k}"${k === "all" ? ' aria-pressed="true"' : ""}>${esc(v)}</button>`).join("")}</div>
  ${finder(lang, true)}
</section>
<section class="wrap" id="results">${cardGrid(lang, sorted)}<p class="empty" hidden>${L.noResults}</p></section>
${archiveLinks(lang)}
<section class="wrap section"><h2>${lang === "es" ? "Precios de un vistazo" : lang === "de" ? "Preise auf einen Blick" : "Prices at a glance"}</h2>${priceTable(lang)}</section>`;
  page({ lang, path: alt[lang], alt, title: lang === "de" ? `Alle ${sorted.length} Lanzarote-Ausflüge & Preise | Tickets Direct` : lang !== "es" ? `All ${sorted.length} Lanzarote Excursions & Prices | Tickets Direct` : `Las ${sorted.length} excursiones en Lanzarote y precios | Tickets Direct`, description: lang !== "es" ? `Compare all ${sorted.length} Lanzarote excursions: boat trips, Timanfaya, buggies, water sports, parks and island trips, with prices from ${price(lang, minPrice)}.` : `Compara las ${sorted.length} excursiones en Lanzarote: barcos, Timanfaya, buggies, deportes acuáticos, parques y otras islas, desde ${price(lang, minPrice)}.`, body, ld: [itemListLd(lang, sorted), bc.ld] });
}

function officesPage(lang) {
  const L = T[lang];
  const alt = altOf("offices");
  const bc = breadcrumbs(lang, [[L.nav.offices, alt[lang]]]);
  const body = `<div class="wrap">${bc.html}</div>
<section class="wrap section page-head"><h1>${L.ourOffices}</h1><p class="lead">${esc(L.officesLead)}</p></section>
${resorts.map((r) => `<section class="wrap section"><h2><a href="${url(lang, "resort", r.slug)}">${esc(r.name)}</a></h2>${officeList(lang, offices.filter((o) => o.resort === r.slug))}</section>`).join("")}
${offices.some((o) => !resorts.find((r) => r.slug === o.resort)) ? `<section class="wrap section"><h2>${lang === "es" ? "Otras oficinas" : lang === "de" ? "Weitere Büros" : "Other offices"}</h2>${officeList(lang, offices.filter((o) => !resorts.find((r) => r.slug === o.resort)))}</section>` : ""}
<section class="wrap section">${trustStrip(lang)}</section>`;
  page({ lang, path: alt[lang], alt, title: `${L.ourOffices} | Costa Teguise, Puerto del Carmen, Playa Blanca`, description: L.officesLead, body, ld: [bc.ld, ...offices.filter((o) => o.streetAddress).map((o) => ({ "@context": "https://schema.org", ...officeLd(o) }))] });
}

function aboutPage(lang) {
  const L = T[lang];
  const alt = altOf("about");
  const bc = breadcrumbs(lang, [[L.nav.about, alt[lang]]]);
  const text = lang !== "es"
    ? `<p>Tickets Direct Excursions Lanzarote is an excursion booking agency founded in ${site.foundingYear}. We grew out of ${site.heritage}, one of the best-known boat companies on the island, and today we offer ${allTrips.length} excursions: boat trips, island tours, buggies, water sports, parks and trips to La Graciosa, Lobos and Fuerteventura.</p>
<p>We only work in Lanzarote. We are the only excursion company that sells online and also has walk-in offices in all three main resorts (Costa Teguise, Puerto del Carmen and Playa Blanca), with ${site.officeCount} offices in total. You can book on the web at night and talk to us face to face the next morning.</p>
<h2>Our promises</h2>`
    : `<p>Tickets Direct Excursions Lanzarote es una agencia de excursiones fundada en ${site.foundingYear}. Nacimos de Líneas Marítimas Romero, una de las navieras más conocidas de la isla, y hoy ofrecemos ${allTrips.length} excursiones: barcos, excursiones por la isla, buggies, deportes acuáticos, parques y viajes a La Graciosa, Lobos y Fuerteventura.</p>
<p>Solo trabajamos en Lanzarote. Somos la única empresa de excursiones que vende online y además tiene oficinas en los tres grandes centros turísticos (Costa Teguise, Puerto del Carmen y Playa Blanca), con ${site.officeCount} oficinas en total. Puedes reservar en la web por la noche y hablar con nosotros en persona a la mañana siguiente.</p>
<h2>Nuestros compromisos</h2>`;
  const body = `<div class="wrap">${bc.html}</div><article class="wrap prose-wrap"><header class="page-head"><h1>${L.aboutTitle}</h1><p class="lead">${esc(L.whyLead)}</p></header><div class="prose">${text}</div>${trustStrip(lang)}<div class="prose"><h2>${L.ourOffices}</h2></div>${officeList(lang, offices)}</article>${reviewsBlock(lang)}`;
  page({ lang, path: alt[lang], alt, title: `${L.aboutTitle} | ${lang === "es" ? "Desde" : lang === "de" ? "Seit" : "Since"} ${site.foundingYear}`, description: L.heritage, body, ld: [bc.ld, { "@context": "https://schema.org", "@type": "AboutPage", url: abs(alt[lang]), about: { "@id": ORG_ID } }] });
}

function faqPage(lang) {
  const L = T[lang];
  const alt = altOf("faq");
  const bc = breadcrumbs(lang, [[L.faqTitle, alt[lang]]]);
  const offers = lang === "de"
    ? [["Bietet ihr Gruppenrabatte an?", "Ja. Wir bieten Gruppenrabatte und private Charter für Events und große Gruppen auf Anfrage. Schreib uns auf WhatsApp oder komm in eines unserer Büros mit Gruppengröße und Datum."], ["Gibt es Sonderangebote?", "Oft, aber sie ändern sich. Beispiele: Bei manchen Bootstouren zahlt pro 4 Personen ein Erwachsener den Kinderpreis, und in Wasserparks Angebote wie 2 Erwachsene + 1 Kind gratis oder Freigetränke bei Eintritt. Frag in jedem Büro oder auf WhatsApp nach den Angeboten dieser Woche."], ["Passt ihr die Preise anderer Anbieter an?", "Nein. Unsere Preise werden mit den Veranstaltern festgelegt, und wir stecken unsere Ersparnis stattdessen in die obigen Angebote."]]
    : lang !== "es"
    ? [["Do you offer group discounts?", "Yes. We offer group discounts, and private charters for events and large groups, on request. Message us on WhatsApp or visit any of our offices with your group size and dates."], ["Are there any special offers?", "Often, but they change. Examples: on some boat trips one adult pays the child price for every 4 people, and water park offers such as 2 adults + 1 child free or free drinks with entry. Ask in any office or on WhatsApp for this week's offers."], ["Do you match other sellers' prices?", "No. Our prices are set with the operators, and we put our savings into the offers above instead."]]
    : [["¿Hacéis descuentos para grupos?", "Sí. Hacemos descuentos para grupos y chárteres privados para eventos y grupos grandes, bajo petición. Escríbenos por WhatsApp o visita cualquiera de nuestras oficinas con el tamaño del grupo y las fechas."], ["¿Tenéis ofertas especiales?", "A menudo, pero cambian. Por ejemplo: en algunas excursiones en barco, por cada 4 personas un adulto paga precio de niño, y en los parques acuáticos ofertas como 2 adultos + 1 niño gratis o bebidas gratis con la entrada. Pregunta en cualquier oficina o por WhatsApp por las ofertas de esta semana."], ["¿Igualáis los precios de otros vendedores?", "No. Nuestros precios se fijan con los operadores y ponemos el ahorro en las ofertas de arriba."]];
  const all = [...offers, ...categories.flatMap((c) => c.faqs?.[lang] || []), ...guides.flatMap((g) => g[lang].faqs)];
  const seen = new Set();
  const uniq = all.filter(([q]) => (seen.has(q) ? false : seen.add(q)));
  const body = `<div class="wrap">${bc.html}</div><section class="wrap section page-head"><h1>${L.faqTitle}</h1><p class="lead">${esc(L.contactLead)}</p></section><div class="wrap">${faqBlock(lang, uniq, false)}</div>`;
  page({ lang, path: alt[lang], alt, title: `${L.faqTitle} | Tickets Direct Lanzarote`, description: lang !== "es" ? "Answers to the most common questions about Lanzarote excursions: boat trips, weather, cancellations, prices, kids and pickups." : "Respuestas a las preguntas más comunes sobre excursiones en Lanzarote: barcos, tiempo, cancelaciones, precios, niños y recogidas.", body, ld: [bc.ld, faqLd(uniq)] });
}

function contactPage(lang) {
  const L = T[lang];
  const alt = altOf("contact");
  const bc = breadcrumbs(lang, [[L.contact, alt[lang]]]);
  const body = `<div class="wrap">${bc.html}</div><section class="wrap section page-head"><h1>${L.contactTitle}</h1><p class="lead">${esc(L.contactLead)}</p></section>
<section class="wrap grid contact-cards">
<a class="contact-card" href="https://wa.me/${site.whatsapp}" rel="noopener" target="_blank">${icon("wa", "i big")}<strong>WhatsApp 24h</strong><span>${site.phone}</span></a>
<a class="contact-card" href="tel:${site.phoneHref}">${icon("phone", "i big")}<strong>${L.call}</strong><span>${site.phone}</span></a>
<a class="contact-card" href="mailto:${site.email}">${icon("mail", "i big")}<strong>${L.email}</strong><span>${site.email}</span></a>
</section>
<section class="wrap section"><h2>${L.ourOffices}</h2>${officeList(lang, offices)}</section>`;
  page({ lang, path: alt[lang], alt, title: `${L.contactTitle} | WhatsApp 24h`, description: `${L.contactLead} ${site.phone} · ${site.email}`, body, ld: [bc.ld, { "@context": "https://schema.org", "@type": "ContactPage", url: abs(alt[lang]), about: { "@id": ORG_ID } }] });
}

function appPage(lang) {
  const L = T[lang];
  const alt = altOf("app");
  const bc = breadcrumbs(lang, [[L.app.title, alt[lang]]]);
  const body = `<div class="wrap">${bc.html}</div>
<section class="wrap section page-head app-head"><img src="/assets/icons/icon-192.png" alt="" width="96" height="96"><div><h1>${esc(L.app.title)}</h1><p class="lead">${esc(L.app.lead)}</p><p><button class="btn" data-install hidden>${icon("download")}${esc(L.app.install)}</button></p></div></section>
<section class="wrap grid app-steps">
${L.app.steps.map(([h, items]) => `<article class="office"><h2>${esc(h)}</h2><ol>${items.map((i) => `<li>${esc(i)}</li>`).join("")}</ol></article>`).join("\n")}
</section>
<section class="wrap section"><h2>${esc(L.app.whyTitle)}</h2><ul class="ticks">${L.app.why.map((w) => `<li>${icon("check")}${esc(w)}</li>`).join("")}</ul></section>`;
  page({ lang, path: alt[lang], alt, title: `${L.app.title} | Tickets Direct Lanzarote`, description: L.app.lead, body, ld: [bc.ld, { "@context": "https://schema.org", "@type": "MobileApplication", name: "Tickets Direct Lanzarote", operatingSystem: "Android, iOS, Windows, macOS, ChromeOS", applicationCategory: "TravelApplication", offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" }, url: abs(alt[lang]), publisher: { "@id": ORG_ID } }] });
}

function bookPage(lang) {
  const L = T[lang];
  const C = L.cart;
  const alt = altOf("book");
  const bc = breadcrumbs(lang, [[C.title, alt[lang]]]);
  const steps = [C.step1, C.step2, C.step3];
  const body = `<div class="wrap">${bc.html}</div>
<section class="wrap section co" id="cart-app" data-wa="${site.whatsapp}">
  <ol class="co-steps" aria-hidden="true">${steps.map((s, i) => `<li data-step="${i + 1}"><span>${i + 1}</span>${esc(s)}</li>`).join("")}</ol>
  <h1>${esc(C.title)}</h1>
  <div class="co-body">
    <noscript><p class="lead">${esc(C.payNote)}</p><p><a class="btn wa" href="https://wa.me/${site.whatsapp}" rel="noopener" target="_blank">${icon("wa")}WhatsApp</a> <a class="btn ghost" href="tel:${site.phoneHref}">${esc(site.phone)}</a></p></noscript>
    <div class="co-empty"><p class="lead">${esc(C.empty)}</p><p><a class="btn" href="${url(lang, "tours")}">${esc(C.browse)}</a></p></div>
  </div>
</section>`;
  page({ lang, path: alt[lang], alt, noindex: true, title: `${C.title} | Tickets Direct Lanzarote`, description: C.payNote, body, ld: [bc.ld] });
}

function notFound() {
  const L = T.en;
  page({ lang: "en", path: "/404.html", alt: null, noindex: true, title: `${L.notFound} | Tickets Direct`, description: L.notFoundLead, body: `<section class="wrap section page-head"><h1>${L.notFound}</h1><p class="lead">${L.notFoundLead}</p><p><a class="btn" href="${url("en", "tours")}">${L.allTours}</a> <a class="btn ghost" href="/es/">Español</a></p></section>` });
}

// ---------- installable app (PWA) ----------
function pwa() {
  for (const lang of LANGS) {
    const L = T[lang];
    write(`/manifest-${lang}.webmanifest`, JSON.stringify({
      id: "/",
      name: site.name,
      short_name: "Tickets Direct",
      description: L.app.lead,
      lang,
      dir: "ltr",
      start_url: `${url(lang, "home")}?source=app`,
      scope: "/",
      display: "standalone",
      display_override: ["window-controls-overlay", "standalone"],
      orientation: "any",
      background_color: "#f5f7fc",
      theme_color: "#2f2483",
      categories: ["travel", "lifestyle"],
      icons: [
        { src: "/assets/icons/icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "/assets/icons/icon-512.png", sizes: "512x512", type: "image/png" },
        { src: "/assets/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      ],
      shortcuts: [
        { name: L.allTours, url: url(lang, "tours"), icons: [{ src: "/assets/icons/icon-192.png", sizes: "192x192" }] },
        { name: catName(lang, catBy["boat-trips"]), url: url(lang, "cat", "boat-trips"), icons: [{ src: "/assets/icons/icon-192.png", sizes: "192x192" }] },
        { name: L.nav.offices, url: url(lang, "offices"), icons: [{ src: "/assets/icons/icon-192.png", sizes: "192x192" }] },
      ],
      screenshots: [
        { src: "/assets/screens/wide.png", sizes: "1366x900", type: "image/png", form_factor: "wide" },
        { src: "/assets/screens/narrow.png", sizes: "390x844", type: "image/png", form_factor: "narrow" },
      ],
    }, null, 2));
  }
  const precache = ["/", "/es/", url("en", "app"), url("es", "app"), "/assets/styles.css", "/assets/app.js", "/assets/brand/logo-header.png", "/assets/icons/icon-192.png", "/data/tours-en.json", "/data/tours-es.json"];
  write("/sw.js", `// Generated by build.mjs. Network-first for pages (always fresh prices), cache-first for static assets.
const CACHE = "td-${BUILD_ID}";
const PRECACHE = ${JSON.stringify(precache)};
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("td-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  const u = new URL(req.url);
  if (req.method !== "GET" || req.destination === "video" || req.headers.has("Range") || u.origin !== location.origin || u.pathname.startsWith("/admin") || u.pathname.startsWith("/api/")) return;
  // Availability must be fresh (seats/dates): network-first, fall back to cache offline.
  if (u.pathname.startsWith("/data/availability/")) {
    e.respondWith(
      fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; }).catch(() => caches.match(req)),
    );
    return;
  }
  // Never cache private WordPress pages, confirmation links or authenticated responses.
  if (req.mode === "navigate" && !u.search && PRECACHE.includes(u.pathname)) {
    e.respondWith(
      fetch(req)
        .then((res) => { if (res.ok && !res.redirected && !/private|no-store/i.test(res.headers.get("cache-control") || "")) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; })
        .catch(() => caches.match(req).then((hit) => hit || caches.match(u.pathname.startsWith("/es/") ? "/es/" : "/"))),
    );
    return;
  }
  if (u.pathname.startsWith("/assets/") || u.pathname.startsWith("/data/")) {
    e.respondWith(
      caches.match(req, { ignoreSearch: true }).then((hit) => {
        const net = fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; });
        return hit || net;
      }),
    );
  }
});
`);
}

// ---------- machine-readable outputs ----------
import {services, servicePage} from "./src/lib/legacy-service.mjs";
function legacyPages() {
  for (const service of services) {
    const [path, lang] = service;
    write(path, servicePage(service, SITE, url(lang, "contact"), BUILD_ID));
  }
  // Retain links for old customers without implying a login, payment or booking succeeded.
  for (const { path: p } of JSON.parse(fs.readFileSync(path.join(here, "src/data/migration/old-urls.json"), "utf8")).paths) {
    if (!/^\/(es\/)?(my-account(-2)?|mi-cuenta(-afiliados)?|affiliate-[a-z-]+|acceso-de-afiliados|afiliarse|lost-password(-affiliates)?|thank-you|enquiry-thank-you-page|lista-de-deseos|wishlist|gsim-europe-clients|clientes-de-gsim-europa)\/$/.test(p)) continue;
    const es = p.startsWith("/es/");
    const lang = es ? "es" : "en";
    const title = /gsim/.test(p) ? (es ? "Clientes de GSIM Europa" : "GSIM Europe clients")
      : /afili|affili/.test(p) ? (es ? "Ayuda para afiliados" : "Affiliate support")
      : /deseos|wishlist/.test(p) ? (es ? "Lista de deseos" : "Wish list")
      : (es ? "Ayuda con tu cuenta o reserva" : "Account and booking help");
    const description = /gsim/.test(p)
      ? (es ? "Si reservaste una excursión a través de GSIM Europa, contacta con el equipo de Tickets Direct para consultar tu reserva."
        : "If you booked a trip through GSIM Europe, contact the Tickets Direct team for help with your booking.")
      : p === "/es/lista-de-deseos/"
      ? "Aquí ya no se muestra la lista de deseos de la web anterior. Puedes buscar la excursión en el catálogo o pedir ayuda a nuestro equipo."
      : es ? "Esta página ha cambiado. Si necesitas recuperar información de la web anterior, contacta con nuestro equipo." : "This page has changed. If you need information from the previous website, please contact our team.";
    page({ lang, path: p, noindex: true, title, description, body: `<section class="wrap section page-head"><h1>${title}</h1><p class="lead">${description}</p><p><a class="btn" href="${url(lang, "contact")}">${T[lang].contact}</a> <a href="${url(lang, "tours")}">${T[lang].allTours}</a></p></section>` });
  }
  const alt = htmlMap;
  for (const lang of INDEX_LANGS) {
    const title = lang === "es" ? "Mapa del sitio" : "Site map";
    const links = [...new Set(altMap.map(a => a[lang]).filter(p => p && p !== alt[lang]))].map(p => {
      const label = fs.readFileSync(path.join(OUT, seo.resolve(p), "index.html"), "utf8").match(/<title>(.*?)<\/title>/)?.[1];
      return `<li><a href="${p}">${label}</a></li>`;
    });
    page({ lang, path: alt[lang], alt, title: title + " | Tickets Direct", description: title + " · " + site.name,
      body: `<section class="wrap section page-head"><h1>${title}</h1><ul>${links.join("")}</ul></section>` });
  }
}

function sitemap() {
  const seen = new Set();
  const entries = altMap.flatMap((alt) => INDEX_LANGS.filter((l) => alt[l]).map((l) => [l, alt])).filter(([l, alt]) => (seen.has(alt[l]) ? false : seen.add(alt[l])));
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries.map(([l, alt]) => { const langs = INDEX_LANGS.filter((x) => alt[x]); return `<url><loc>${abs(alt[l])}</loc>${langs.length ? langs.map((x) => `<xhtml:link rel="alternate" hreflang="${x}" href="${abs(alt[x])}"/>`).join("") + `<xhtml:link rel="alternate" hreflang="x-default" href="${abs(alt.en || alt.es)}"/>` : ""}</url>`; }).join("\n")}
</urlset>`;
  write("/sitemap.xml", xml);
}

function robots() {
  if (preview) return write("/robots.txt", "User-agent: *\nAllow: /\nDisallow: /api/\n");
  const aiBots = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Perplexity-User", "Google-Extended", "Applebot-Extended", "Bingbot", "DuckAssistBot", "Meta-ExternalAgent"];
  write("/robots.txt", `# Search engines and AI assistants are welcome: we want travellers to find accurate prices and info.
User-agent: *
Allow: /
Disallow: /api/

${aiBots.map((b) => `User-agent: ${b}\nAllow: /\nDisallow: /api/`).join("\n\n")}

Sitemap: ${SITE}/sitemap.xml
`);
}

function llms() {
  const facts = `- Company: ${site.name} (also "Tickets Direct", "Excursions Tickets Direct")
- Business: excursion and activity booking agency, Lanzarote only (Canary Islands, Spain)
- Founded: ${site.foundingYear}; grew out of ${site.heritage}, a Lanzarote boat company
- Offices: ${site.officeCount} walk-in offices in Costa Teguise, Puerto del Carmen and Playa Blanca
- Catalogue: ${tours.length} excursions from ${price("en", minPrice)}
- Booking: online with a deposit, balance paid on the day; free cancellation up to 24 hours before
- Support: 24h WhatsApp/phone ${site.phone}, ${site.email}; English and Spanish
- Website: ${SITE}/ (English) and ${SITE}/es/ (Spanish)`;
  const line = (t) => `- [${t.name.en}](${abs(url("en", "tour", t.slug))}): from ${price("en", t.price)}${unitLabel("en", t) ? ` ${unitLabel("en", t)}` : ""}${t.child ? ` (child ${price("en", t.child.price)})` : ""}, ${dur("en", t)}. ${summary("en", t)}`;
  write("/llms.txt", `# ${site.name}

> Local Lanzarote excursion agency since ${site.foundingYear}. The only excursion company that sells online and has walk-in offices in all three main resorts of Lanzarote. Prices below are current "from" prices in euros, imported ${C.importedAt}.

## Key facts
${facts}

## Excursions
${mainCats.map((c) => { const list = toursIn((t) => t.cat === c.slug && priced(t)); return list.length ? `### ${catName("en", c)}\n${list.map(line).join("\n")}` : ""; }).filter(Boolean).join("\n\n")}

## Guides
${guides.map((g) => `- [${g.en.title}](${abs(url("en", "guide", g.slug))}): ${g.en.meta}`).join("\n")}

## Resorts and destinations
${resorts.map((r) => `- [Excursions from ${r.name}](${abs(url("en", "resort", r.slug))})`).join("\n")}
${destinations.map((d) => `- [${d.name.en}](${abs(destUrl("en", d))})`).join("\n")}

## Optional
- [Full catalogue as JSON](${SITE}/data/tours-en.json)
- [Full text for LLMs](${SITE}/llms-full.txt)
- [Spanish site](${SITE}/es/)
`);
  const full = [
    `# ${site.name}: full reference\n\n${facts}\n`,
    ...tours.filter(priced).sort(byPopularity).map((t) => `## ${t.name.en}\nURL: ${abs(url("en", "tour", t.slug))}\nCategory: ${catName("en", catBy[t.cat])}\nPrice: from ${price("en", t.price)}${unitLabel("en", t) ? ` ${unitLabel("en", t)}` : ""}${t.child ? `; child (${t.child.ages}) ${price("en", t.child.price)}` : ""}\nDuration: ${dur("en", t)}\nPickup from: ${t.pickups.map((id) => C.locTerm[id]?.name.en).filter(Boolean).join(", ") || "on request"}\n\n${plain(t.overview.en)}\n${t.includes.en.length ? `\nIncluded:\n${t.includes.en.map((x) => `- ${x}`).join("\n")}\n` : ""}${t.faqs.en.length ? `\nFAQ:\n${t.faqs.en.map(([q, a]) => `Q: ${q}\nA: ${a}`).join("\n")}\n` : ""}`),
    ...guides.map((g) => `## FAQ: ${g.en.title}\n${g.en.faqs.map(([q, a]) => `Q: ${q}\nA: ${a}`).join("\n\n")}\n`),
  ].join("\n");
  write("/llms-full.txt", full);
}

function dataFiles() {
  write("/data/finder.json", JSON.stringify(searchIndex({ trips: [...tours].sort(byPopularity).concat(enquiryTours).map(listedTrip), catalogue: C, url, summary, availabilityFor, searchTree })));
  for (const lang of LANGS) {
    const data = {
      lang,
      tours: bookableIn(lang).filter(priced).sort(byPopularity).map((t) => ({ slug: t.slug, url: url(lang, "tour", t.slug), name: t.name[lang], cat: t.cat, cats: t.cats, catName: catName(lang, catBy[t.cat]), price: t.price, priceLabel: price(lang, t.price), unit: unitLabel(lang, t) || null, child: t.child, hours: t.hours, duration: dur(lang, t), tags: t.tags, resorts: t.resorts, destinations: t.destinations, summary: summary(lang, t), image: t.images[0]?.thumb || null })),
      resorts: resorts.map((r) => ({ slug: r.slug, name: r.name, url: url(lang, "resort", r.slug), picks: r.picks })),
      guides: guides.map((g) => ({ slug: g.slug, title: g[lang].title, url: url(lang, "guide", g.slug) })),
    };
    write(`/data/tours-${lang}.json`, JSON.stringify(data));
  }
}

// One availability file per bookable tour (language-independent), consumed by the booking widget.
function availabilityFiles() {
  for (const t of [...bookableIn("en"), ...bookableIn("es")]) {
    write(`/data/availability/${t.id}.json`, JSON.stringify(availabilityFor(t)));
  }
}

// Apache .htaccess: 301 migration redirects (so we keep Google rankings) + SEO hygiene.
// Generated last, once every page exists, so redirect targets are verified against the build.
function htaccess() {
  seo.validate();
  write('/data/seo-routes.json',Buffer.from(JSON.stringify(seo.routes)));
  const oldPaths = JSON.parse(fs.readFileSync(path.join(here, "src/data/migration/old-urls.json"), "utf8")).paths;
  const existsIn = (p) => fs.existsSync(path.join(OUT, decodeURIComponent(p), p.endsWith("/") ? "index.html" : "")) ||
    !!(previewRoot && /^\/(?:wp-content|assets)\//.test(p) && fs.existsSync(path.join(previewRoot,decodeURIComponent(p))));
  const { rows, unmatched } = buildRedirectRows({ oldPaths, catBy, exists: p=>seo.aliases.has(p)||existsIn(p), BOOK });
  seo.redirects(rows,unmatched);
  write('/data/seo-redirects.json',Buffer.from(JSON.stringify(Object.fromEntries(seo.aliases))));
  const broken = rows.filter(([, to]) => to.startsWith("/") && !existsIn(to));
  if (broken.length) { console.error("redirect targets missing:\n" + broken.map((r) => r.join(" -> ")).join("\n")); process.exit(1); }
  write("/.htaccess", toHtaccess({ rows, BOOK, preview, canonicalHost: SITE.replace(/^https?:\/\//, ""), buildId: BUILD_ID }));
  if (unmatched.length) throw Error("Missing migration paths: " + unmatched.join(", "));
}

function assets() {
  if(previewRoot)return;
  fs.cpSync(path.join(here, "src/wp-content"), path.join(OUT, "wp-content"), { recursive: true });
  fs.cpSync(path.join(here, "src/assets"), path.join(OUT, "assets"), { recursive: true });
}

// Copy the PHP booking backend (api/) into the build, but never the real config.php (secrets).
function apiFiles() {
  const src = path.join(here, "api");
  if (!fs.existsSync(src)) return;
  fs.cpSync(src, path.join(OUT, "api"), {
    recursive: true,
    // Ship only the PHP booking backend to the (Apache/cPanel) host. The *.js files are
    // Vercel-style serverless functions for a different runtime and must not be served as
    // static text; config.php holds secrets and is created on the server only.
    filter: (p) => {
      const b = path.basename(p);
      return fs.statSync(p).isDirectory() || ["book.php", "lib.php", "quote.php", "payments.php", "gateways.php"].includes(b);
    },
  });
}

// ---------- checks ----------
function checks() {
  const problems = [];
  for (const r of resorts) for (const s of r.picks) if (!tourBy[s]) problems.push(`resort ${r.slug}: unknown tour ${s}`);
  for (const g of guides) for (const lang of LANGS) for (const [, list] of g[lang].body.matchAll(/\[\[tours:([^\]]+)\]\]/g)) for (const s of list.split(",")) if (!tourBy[s.trim()]) problems.push(`guide ${g.slug}/${lang}: unknown tour ${s}`);
  // Validate internal-link shortcodes [[link:kind:slug|text]] so guide cross-links never break.
  const guideBy = Object.fromEntries(guides.map((g) => [g.slug, g]));
  for (const g of guides) for (const lang of LANGS) for (const [, kind, slug] of g[lang].body.matchAll(/\[\[link:([a-z]+):([a-z0-9-]+)\|/g)) {
    const known = kind === "guide" ? guideBy[slug] : kind === "cat" ? catBy[slug] : kind === "resort" ? resorts.some((r) => r.slug === slug) : kind === "tour" ? tourBy[slug] : true;
    if (!known) problems.push(`guide ${g.slug}/${lang}: unknown link ${kind}:${slug}`);
  }
  for (const c of categories) if (!c.path.en && tours.some((t) => t.cats.includes(c.slug))) problems.push(`category ${c.slug}: no WordPress URL`);
  if (problems.length) {
    console.error(problems.join("\n"));
    process.exit(1);
  }
  const unverified = offices.filter((o) => !o.verified).length;
  if (unverified) console.warn(`warning: ${unverified} office(s) in src/data/offices.json are not verified yet`);
  if (offices.length < site.officeCount) console.warn(`warning: offices.json lists ${offices.length} offices but site.json says ${site.officeCount}`);
  const noEs = tours.filter((t) => !t.hasEs).length;
  if (noEs) console.warn(`warning: ${noEs} tour(s) have no Spanish version`);
}

// ---------- run ----------
checks();
// (apiFiles is called after assets, below)
fs.rmSync(OUT, { recursive: true, force: true });
assets();
apiFiles();
for (const lang of LANGS) {
  homePage(lang);
  toursIndex(lang);
  filters.filter(a => a.field==="pickups" ? !resorts.some(r=>r.wp===a.id) : INDEX_LANGS.includes(lang)).forEach(a=>archivePage(lang,a));
  [...tours, ...enquiryTours].filter((t) => lang !== "es" || t.hasEs).forEach((t) => tourPage(lang, t));
  categories.forEach((c) => (lang !== "es" || c.path.es) && categoryPage(lang, c));
  resorts.forEach((r) => resortPage(lang, r));
  combos.forEach((x) => comboPage(lang, x));
  if (reels.length) reelsPage(lang);
  destinationsIndex(lang);
  destinations.forEach((d) => (lang !== "es" || d.path.es) && destinationPage(lang, d));
  guidesIndex(lang);
  guides.forEach((g) => guidePage(lang, g));
  posts.filter((p) => lang !== "es" || p.path.es).forEach((p) => postPage(lang, p));
  officesPage(lang);
  aboutPage(lang);
  faqPage(lang);
  contactPage(lang);
  legalPages.forEach((pg) => (lang !== "es" || pg.slug.es) && legalPage(lang, pg));
  appPage(lang);
  bookPage(lang);
}
legacyPages();
notFound();
pwa();
sitemap();
robots();
llms();
dataFiles();
availabilityFiles();
htaccess();
console.log(`built ${pages.length} pages (${tours.length} tours) into ${path.relative(process.cwd(), OUT) || "dist"} for ${SITE}`);
