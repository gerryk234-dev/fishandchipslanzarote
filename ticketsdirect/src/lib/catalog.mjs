// Shared catalogue model used by the site generator (build.mjs) and the assistant (api/chat.js).
// Raw tour data comes from src/data/catalog.json (written by scripts/import-wp.mjs);
// editorial data (category intros, curated places, resorts, offices) lives beside it.
import fs from "node:fs";
import {reviewImportedQuestions} from "./review-questions.mjs";
import {reviewTourCopy} from "./tour-copy.mjs";
import {germanTripDetails} from "../content/trip-details-de.mjs";
import {aquaparkId, describeAquapark} from "./aquapark.mjs";
import {germanOverviews} from "../content/overview-de.mjs";
import {germanTrips} from "../content/trips-de.mjs";
import {prepareFares} from "./fares.mjs";
import path from "node:path";
import { readPanel, applyCatalogue } from "./management.mjs";
import { applyGeography, completeSections } from "./geography.mjs";
import { localiseSpanish } from "./catalog-es.mjs";

// WordPress "activities" term ids → our filter tags.
const ACT = { family: [280], couples: [277], "half-day": [282], "full-day": [281], adventure: [275], wildlife: [289], culture: [276], "island-hop": [278, 279], nightlife: [284], private: [285], offers: [541], recommended: [287] };
const DEST_ISLANDS = [296, 321, 290, 292]; // La Graciosa, Lobos, Fuerteventura, Corralejo
const DEST_INDOOR = [302, 305]; // Cueva de los Verdes, Jameos del Agua

export function loadCatalog(dataDir) {
  const read = (f) => JSON.parse(fs.readFileSync(path.join(dataDir, f), "utf8"));
  const panel = readPanel(dataDir);
  const site = read("site.json");
  const categories = read("categories.json"), resorts = read("resorts.json"), places = read("places.json");
  const profiles = read("offices.json").offices, pk = read("pickups.json");
  const raw = read("catalog.json");
  // Correct imported text before applying any editor overrides.
  // These imported two-day packages were labelled as two hours. They have
  // separate outings, so no single number of continuous hours applies.
  const twoDayPacks = new Set([5759,5761,5668,5766,5780,5793,5789,5971,6027,6039]);
  for(const trip of raw.trips){
    if(trip.id===4745 && typeof trip.overview?.en==='string'){
      trip.overview.en=trip.overview.en.replace('<h3>Rancho Texas Park Interaction with Dolphins - SEO Optimized Description</h3>', '<h3>Meeting the dolphins at Rancho Texas</h3>');
    }
    // The imported copy lost range separators. Only restore values confirmed
    // by the other language, and keep variable transfer times open elsewhere.
    for(const lang of ['en','es']){
      for(const entry of trip.faqs?.[lang] || []){
        if(!Array.isArray(entry) || typeof entry[1]!=='string') continue;
        // Imported standalone and bundled FAQs made an unsupported eruption prediction.
        // MITECO, Guía de Timanfaya (Islote de Hilario) and Normas de visita.
        if(entry[1].includes("potable") && /erupt|erupción/i.test(entry[1])){
          const oldQuestion=lang==="es"?/^¿(?:Están los volcanes activos|Los volcanes están activos) y son peligrosos\?$/gm:/^Are the volcanoes active and dangerous\?$/gim;
          const question=lang==="es"?"¿Qué precauciones debo tomar al visitar Timanfaya?":"What precautions should I take when visiting Timanfaya?";
          const oldAnswer=lang==="es"?/^(?:Sí, )?Timanfaya es un volcán activo,? [^\r\n]*agua potable[^\r\n]*erupción[^\r\n]*$/gm:/^(?:Yes, )?Timanfaya is an active volcano,? [^\r\n]*potable water[^\r\n]*erupt again[^\r\n]*$/gm;
          const answer=entry[1].replace(oldAnswer,lang==="es"?"En el Islote de Hilario, las demostraciones muestran el calor que hay bajo la superficie. Sigue los itinerarios autorizados y las indicaciones del personal del parque.":"At Islote de Hilario, demonstrations show how hot the ground is just below the surface. Stay on authorised routes and follow the instructions of park staff.");
          if(answer!==entry[1]){
            entry[0]=entry[0].replace(oldQuestion,question);
            entry[1]=answer.replace(oldQuestion,question);
          }
        }
        // The same Rancho Texas visit in packages 5971 and 6039 retains both time separators.
        if([4729,4745,4747,5789].includes(trip.id) && entry[1].includes("16:0017:00")){
          entry[1]=entry[1].replace(/^.*16:0017:00.*$/gm,lang==="es"?"La visita empieza a las 10:00 y suele terminar entre las 16:00 y las 17:00. Si has reservado un traslado, consulta en tu billete la hora de regreso.":"The visit starts at 10:00 and usually ends between 16:00 and 17:00. If you have booked a transfer, check the return time on your ticket.");
        }
        // Conflicting taxi quotes in the imported park FAQs. Do not change transfer rates.
        if(trip.id===4749||trip.id===4756){
          if(entry[1].startsWith("No, the Waterpark is less than 10 minutes away and around 4€ in a taxi.") ||
             entry[1].startsWith("No, el Parque Acuático está a menos de 10 minutos y a unos 4€ en taxi.")){
            entry[1]=lang==="es"?"No. Si necesitas ayuda para pedir un taxi, indícalo en las observaciones de la reserva.":"No. If you need help arranging a taxi, add a note when booking.";
          }
          if(["How much are the taxi costs to the park?", "¿Cuánto cuesta el taxi hasta el parque?"].includes(entry[0]) && /\b35(?:€|$)/.test(entry[1])){
            entry[1]=lang==="es"?"La tarifa depende del punto de salida. Pide a la compañía de taxis una estimación desde tu alojamiento hasta el parque antes de viajar.":"The fare depends on your starting point. Ask the taxi company for an estimate from your accommodation to the park before travelling.";
          }
        }
        if(trip.id===4443 && lang==='en' && entry[1].includes('3035 minutes'))
          entry[1]=entry[1].replace('3035 minutes','30–35 minutes');
        if(!/\b1520 minutes?\b|\b1520 minutos?\b/i.test(entry[1]))continue;
        if([4486,4513,4527,4529,4583,4585,4587].includes(trip.id) && lang==='en'){
          entry[1]=entry[1].replace('1520','15–20');
        }else if([4505,4535,4549,4581,4671].includes(trip.id)){
          entry[1]=lang==='es'?'El tiempo hasta el puerto depende del punto de recogida. Consulta el horario de traslado de tu alojamiento antes de salir.':'The journey to the harbour depends on your pick-up point. Check the transfer time for your accommodation before setting off.';
        }
      }
    }
    // The imported overview and the itinerary name different departure ports.
    // Keep operational pick-up data untouched pending operator confirmation.
    if(trip.id===4549){
      if(trip.overview.en?.includes('from the picturesque Marina Rubicón')){
        trip.overview.en='<p>Spend four hours on a catamaran trip to the beaches of Papagayo. When the boat anchors in the bay, you can paddle a kayak, try stand-up paddleboarding or explore the water with a snorkel. Back on deck, the crew serves tapas and drinks.</p><p>Check your ticket for the departure harbour and the meeting point for your transfer. If you plan to travel independently, confirm the boarding location before leaving your accommodation.</p>';
      }
      if(trip.overview.es?.includes('Watersports.Take')){
        trip.overview.es='<p>El catamarán navega hacia las playas de Papagayo en una salida de cuatro horas. Cuando fondea en la bahía, puedes salir en kayak, probar el paddle surf o explorar el fondo con gafas y tubo. La tripulación sirve tapas y bebidas a bordo.</p><p>Comprueba en el billete el puerto de embarque y el punto de recogida del traslado. Si vas por tu cuenta, confirma el lugar de salida antes de desplazarte.</p>';
      }
      for(const lang of ['en','es']){
        const first=trip.itinerary?.[lang]?.[0];
        if(first?.text?.includes('Puerto Calero'))first.text=lang==='es'?'Confirma el horario y el punto de recogida para el traslado al catamarán. Consulta el puerto de salida en tu billete.':'Confirm the time and meeting point for the transfer to your catamaran. Check the departure harbour on your ticket.';
      }
    }
    reviewImportedQuestions(trip);
    reviewTourCopy(trip);
    const de=germanTrips[trip.id];
    if(de){
      const overview=germanOverviews[trip.id];
      if(overview && trip.overview && !trip.overview.de){
        trip.overview.de='<p>'+overview.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')+'</p>';
      }
      trip.name.de ||= de[0];
      trip.seo.de = {title:trip.name.de,description:de[1],...trip.seo.de};
    }
    if (trip.id === aquaparkId && !panel.aquapark2027) describeAquapark(trip);
    // Remove the imported duplicate and off-topic question before applying editor changes.
    if(trip.slug==='sea-trekkin'){
      for(const lang of ['en','es']){
        // Imported times disagree. Keep the briefing, transfer and time underwater distinct.
        if(Array.isArray(trip.includes?.[lang]))trip.includes[lang]=trip.includes[lang].map(item=>
          item==="45 Minutes of Sea Trekking."?"Guided underwater helmet walk.":item==="45 minutos de caminata por el mar."?"Paseo submarino guiado con casco.":item);
        for(const tab of trip.details?.[lang]?.customTabs||[]){
          if(typeof tab.html==="string")tab.html=tab.html.replace("<li>Duration: Half-day 2 hours.</li><li>Dive Duration: 45 Minutes.</li>","").replace("<li>Duración: Media jornada de 2 horas.</li><li>Duración de la inmersión: 45 minutos.</li>","");
        }
        if(!Array.isArray(trip.faqs?.[lang]))continue;
        trip.faqs[lang]=trip.faqs[lang].filter(([question])=>![
          'Can i go straight to the dive center.', '¿Puedo ir directamente al centro de buceo.',
          'Can pregnant women go on the submarine?', '¿Pueden subir al submarino las mujeres embarazadas?'
        ].includes(question)).map(([question,answer])=>{
          if(question==='Can i go straight to the dive center?')return ['Can I go straight to the dive centre?', 'Yes. Bring your booking confirmation and ticket to the dive centre.'];
          if(question==='How long is the dive?' && answer==='The dive is approximately 45 - 50 minutes long.')return [question,"Check the time in the water with the dive centre before booking. Allow extra time for the briefing and equipment fitting."];
          if(question==='¿Cuánto dura la inmersión?' && answer==='La inmersión dura aproximadamente entre 45 y 50 minutos.')return [question,'Confirma con el centro de buceo el tiempo bajo el agua antes de reservar. Añade tiempo para la explicación y la preparación del equipo.'];
          if(question==='I get ear infections , is it recommended for me to go do Sea Trekking?' && answer.includes('safe from ear infections'))return ["Can I take part in Sea Trek if I have ear problems?","If you have ear problems, consult a doctor familiar with diving before booking. A helmet does not protect you from pressure changes."];
          if(question==='Tengo otitis, ¿es recomendable que haga senderismo marino?' && answer.includes('a salvo de infecciones'))return ['¿Puedo hacer Sea Trek si tengo problemas de oído?', 'Consulta con un médico especializado en buceo antes de reservar. El casco no evita los cambios de presión.'];
          if(question==='How deep does do we go?')return ['How deep is the underwater walk?',answer];
          if(question==='How long is the activity?' && answer.includes('around 2 hours'))return ['How much time should I allow for transfers?', 'Check the pick-up and return times for your resort before making other plans.'];
          if(question==='¿Cuánto dura la actividad?' && answer.includes('unas 2 horas'))return ['¿Cuánto tiempo debo reservar para los traslados?', 'Consulta la hora de recogida y regreso de tu zona antes de organizar otros planes.'];
          return [question,answer];
        });
      }
    }
    if(twoDayPacks.has(trip.id) && trip.hours===2 && trip.duration?.unit==='hours'){
      trip.duration={period:2,unit:'days'};
      trip.hours=null;
    }
    if(trip.slug==="la-graciosa-express"&&trip.name.es==="La Graciosa Ticket de Ferry Ida y Vuelto")trip.name.es="Ferry a La Graciosa de ida y vuelta";
    if(trip.slug==="aqualava-playa-blanca")for(const key of Object.keys(trip.name))if(typeof trip.name[key]==="string")trip.name[key]=trip.name[key].replace(/Waterpar\b/g,"Waterpark");
    if(trip.seo?.en?.description?.startsWith("xperience "))trip.seo.en.description="E"+trip.seo.en.description;
  }
  const links = read("wordpress-schedule-links.json");
  const areas=completeSections(raw.terms.location,resorts);
  const placePages=completeSections(raw.terms.destination,places);
  applyCatalogue({panel,raw,site,categories,resorts:areas,places:placePages,profiles,pk,links});
  if (panel.aquapark2027) describeAquapark(raw.trips.find(t=>t.id===aquaparkId),panel.aquapark2027);
  applyGeography(raw,panel);
  for (const t of raw.trips) {
    const es = t.bookingEs;
    if (!es) continue;
    // Keep WPML IDs and translated copy, but sell the English master terms.
    es.payment = t.payment;
    es.rules = t.bookingRules;
    for (const pkg of es.price.packages) {
      const source = t.price.packages.find(p => p.id === links.packages[pkg.id]);
      if (!source) continue;
      pkg.minTravellers = source.minTravellers;
      for (const c of pkg.categories) {
        const master = source.categories.find(x => (links.categories[x.id] || x.id) === c.id);
        if (!master) throw Error("Missing fare mapping for package " + pkg.id);
        for (const k of ["price", "regular", "sale", "groups", "min", "max", "required", "ages", "unit"]) c[k] = master[k];
      }
    }
    for (const offer of [t.price, es.price]) {
      const pkg = offer.packages.find(p => p.primary) || offer.packages[0];
      // Display the lowest selectable duration, never a child or infant fare.
      if (pkg?.categories.length && pkg.categories.every(c => c.unit === "per-vehicle" && /^\d+ hours?$/.test(c.label) && c.price > 0 && !c.required)) {
        pkg.categories.sort((a,b) => a.price - b.price);
        offer.from = pkg.categories[0].price;
      }
    }
    const master=es.price.packages.find(s=>s.primary)||es.price.packages[0];
    if (!master || links.packages[master.id] || !Object.keys(panel.trip?.[t.slug]||{}).some(k=>k.startsWith('fare.'))) {
      es.price.from = t.price.from;
      es.price.child = t.price.child;
    }
  }
  for (const t of raw.trips) prepareFares(t,panel,links);
  for (const t of raw.trips) if (t.path.es) localiseSpanish(t);

  // Every Google profile we run; only physical ones are walk-in offices shown on the site.
  const offices = profiles.filter((o) => o.physical !== false);

  const catByWp = Object.fromEntries(categories.map((c) => [c.wp, c]));
  const resortByWp = Object.fromEntries(areas.map((r) => [r.wp, r]));
  const placeByWp = Object.fromEntries(places.map((p) => [p.wp, p]));
  const terms = raw.terms;
  const termById = (tax) => Object.fromEntries((terms[tax] || []).map((t) => [t.id, t]));
  const typeTerm = termById("trip_types");
  const destTerm = termById("destination");
  const langTerm = termById("tour_language");
  const locTerm = termById("location");

  // Category pages use the WordPress term URL and description, plus our editorial copy when we have it.
  for (const c of categories) {
    const term = typeTerm[c.wp];
    c.term = term || null;
    c.path = term?.path || { en: null, es: null };
  }

  // Tours with a price are bookable. Tours without one (no package in WP Travel Engine) still keep
  // their page and URL, sold on request, so their search traffic isn't lost.
  const normalise = (t) => {
      const cats = t.types.map((id) => catByWp[id]).filter(Boolean);
      const primary = cats.find((c) => !c.secondary && c.slug !== "special-packs") || cats.find((c) => !c.secondary) || cats[0] || categories[0];
      const tags = Object.entries(ACT).filter(([, ids]) => ids.some((id) => t.activities.includes(id))).map(([k]) => k);
      if (t.types.includes(265) || t.types.includes(561)) tags.push("adventure");
      if (t.destinations.some((d) => DEST_ISLANDS.includes(d))) tags.push("island-hop");
      if (t.destinations.some((d) => DEST_INDOOR.includes(d)) || t.types.includes(273)) tags.push("rainy-day");
      if (t.types.includes(272)) tags.push("pack");
      if (t.types.includes(269)) tags.push("nightlife");
      const es = !!t.path.es;
      // de/it/fr have no source content yet, so they fall back to English (staff translate later).
      const EXTRA = ["de", "it", "fr"];
      const has = (v) => v != null && (Array.isArray(v) ? v.length : v);
      const both = (field) => { const o = { en: field.en, es: es && has(field.es) ? field.es : field.en }; for (const l of EXTRA) o[l] = has(field[l]) ? field[l] : field.en; return o; };
      const oneline = (field) => { const o = { en: field.en, es: es && field.es ? field.es : field.en }; for (const l of EXTRA) o[l] = field[l] || field.en; return o; };
      return {
        id: t.id,
        slug: t.slug,
        path: t.path,
        hasEs: es,
        name: oneline(t.name),
        seo: both(t.seo),
        overview: both(t.overview),
        includes: both(t.includes),
        excludes: both(t.excludes),
        itinerary: both(t.itinerary),
        faqs: both(germanTripDetails(t.faqs,'faqs',t.id)),
        info: both(germanTripDetails(t.info,'info')),
        cat: primary.slug,
        cats: [...new Set(cats.map((c) => c.slug))],
        tags: [...new Set(tags)],
        price: t.price.from,
        unit: t.price.unit,
        child: t.price.child,
        packages: t.price.packages,
        deposit: t.depositPercent,
        payment: t.payment ?? (t.depositPercent ? { type: "percent", value: t.depositPercent } : null),
        bookingEs: t.bookingEs,
        details: both(t.details || { en: {}, es: null }),
        bookingRules: t.bookingRules || {},
        duration: t.duration,
        hours: t.hours,
        minAge: t.minAge,
        destinations: t.destinations.filter((d) => destTerm[d]),
        pickups: t.pickups.filter((l) => locTerm[l]),
        resorts: t.pickups.filter(l=>l!==324).map((l) => resortByWp[l]?.slug).filter(Boolean),
        languages: t.languages.map((l) => langTerm[l]?.name?.en).filter(Boolean),
        images: t.images,
        video: t.video,
        popularity: t.popularity || 0,
        modified: t.modified,
      };
    };
  const tours = raw.trips.filter((t) => t.price?.from && t.path?.en).map(normalise);
  const enquiryTours = raw.trips.filter((t) => !t.price?.from && t.path?.en).map(normalise);

  // Meeting / collection points (src/data/pickups.json), resolved per tour.

  const pointBy = Object.fromEntries((pk.points || []).map((p) => [p.id, p]));
  for (const t of [...tours, ...enquiryTours]) {
    const seen = new Set();
    t.pickupPoints = (pk.assignments || [])
      .filter((a) => (a.tours || []).includes(t.slug) || (a.categories || []).some((c) => t.cats.includes(c)))
      .flatMap((a) => a.points || [])
      .filter((x) => pointBy[x.point] && !seen.has(x.point) && seen.add(x.point))
      .map((x) => ({ ...pointBy[x.point], time: x.time || null }));
  }
  const tourBy = Object.fromEntries([...tours, ...enquiryTours].map((t) => [t.slug, t]));
  const catBy = Object.fromEntries(categories.map((c) => [c.slug, c]));
  const destinations = (terms.destination || [])
    .filter((d) => d.path?.en && d.count)
    .map((d) => ({ ...d, curated: placeByWp[d.id] || null, page: placePages.find(p=>p.wp===d.id) }));

  // Any {en, es, …} language map gets de/it/fr filled from English until it is translated.
  const fillLang = (o, seen = new Set()) => {
    if (!o || typeof o !== "object" || seen.has(o)) return;
    seen.add(o);
    if ("en" in o && "es" in o) for (const l of ["de", "it", "fr"]) if (!(l in o)) o[l] = o.en;
    // Never fill `path` (URLs are language-prefixed), `h1` or `meta` (so untranslated languages
    // fall through to the generator's localised title templates instead of showing English).
    for (const [k, v] of Object.entries(o)) if (!["path", "h1", "meta"].includes(k)) fillLang(v, seen);
  };
  [site, categories, areas, placePages, destinations, terms.location].forEach((x) => fillLang(x));

  return { panel, site, raw, categories, areas, placePages, resorts, places, offices, profiles, pickupPoints: pk.points || [], tours, enquiryTours, tourBy, catBy, destinations, destTerm, locTerm, placeByWp, importedAt: raw.importedAt };
}

export function bookingForLanguage(tour, lang) {
  const booking = lang === "es" ? tour.bookingEs : null;
  if (!booking) return tour;
  return {
    ...tour,
    id: booking.id,
    price: booking.price.from,
    unit: booking.price.unit,
    child: booking.price.child,
    packages: booking.price.packages,
    payment: booking.payment,
    deposit: booking.payment?.type === "percent" ? booking.payment.value : null,
    bookingRules: booking.rules,
  };
}

export const UNIT = {
  en: { "per-person": "per person", "per-group": "per group", "per-vehicle": "per vehicle", "per-2-person": "for 2 people", "per-ship": "per boat" },
  es: { "per-person": "por persona", "per-group": "por grupo", "per-vehicle": "por vehículo", "per-2-person": "para 2 personas", "per-ship": "por barco" },
  de: { "per-person": "pro Person", "per-group": "pro Gruppe", "per-vehicle": "pro Fahrzeug", "per-2-person": "für 2 Personen", "per-ship": "pro Boot" },
  it: { "per-person": "a persona", "per-group": "a gruppo", "per-vehicle": "a veicolo", "per-2-person": "per 2 persone", "per-ship": "a barca" },
  fr: { "per-person": "par personne", "per-group": "par groupe", "per-vehicle": "par véhicule", "per-2-person": "pour 2 personnes", "per-ship": "par bateau" },
};

export function formatPrice(lang, n) {
  const s = Number.isInteger(n) ? String(n) : n.toFixed(2);
  return lang === "en" ? `€${s}` : `${s.replace(".", ",")} €`;
}

export function formatDuration(lang, t) {
  if(t.slug==="sea-trekkin" && t.duration?.period===3 && t.duration.unit==="hours")
    return ({en:"Confirm duration",es:"Duración por confirmar",de:"Dauer auf Anfrage"})[lang] || "Confirm duration";
  const d = t.duration;
  if(d?.period===0 && d.minutes>0) return formatDuration(lang,{duration:{period:d.minutes,unit:'minutes'}});
  if (!d || !d.period) return "Flexible";
  const n = d.period;
  const u = String(d.unit || "hours").toLowerCase();
  const words = {
    en: { hour: ["hour", "hours"], day: ["day", "days"], minute: ["min", "min"] },
    es: { hour: ["hora", "horas"], day: ["día", "días"], minute: ["min", "min"] },
    de: { hour: ["Stunde", "Stunden"], day: ["Tag", "Tage"], minute: ["Min.", "Min."] },
    it: { hour: ["ora", "ore"], day: ["giorno", "giorni"], minute: ["min", "min"] },
    fr: { hour: ["heure", "heures"], day: ["jour", "jours"], minute: ["min", "min"] },
  }[lang] || { hour: ["hour", "hours"], day: ["day", "days"], minute: ["min", "min"] };
  const key = u.startsWith("day") ? "day" : u.startsWith("min") ? "minute" : "hour";
  let s = `${String(n).replace(".", lang === "en" ? "." : ",")} ${words[key][n === 1 ? 0 : 1]}`;
  if (key === "hour" && d.minutes) s += ` ${d.minutes} min`;
  return s;
}
