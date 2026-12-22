// Imports the live tour catalogue from the WordPress / WP Travel Engine site into
// src/data/catalog.json and optimised images into src/assets/img/.
//   npm run import            (uses cached API responses in .cache/wp when present)
//   npm run import -- --fresh (ignores the cache)
// Content stays editable in WordPress; re-run this, then `npm run build`.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { importDepartures, depositPolicy, localiseDepartures } from "./wp-booking-data.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WP = (process.env.WP_URL || "https://excursionsticketsdirect.com").replace(/\/$/, "");
const API = `${WP}/wp-json`;
const CACHE = path.join(root, ".cache/wp");
const IMG_DIR = path.join(root, "src/assets/img/trips");
const FRESH = process.argv.includes("--fresh");
const REFRESH_IMAGES = process.argv.includes("--refresh-images");
const UA = "Mozilla/5.0 (compatible; TicketsDirectImporter/1.0)";

fs.mkdirSync(CACHE, { recursive: true });
fs.mkdirSync(IMG_DIR, { recursive: true });

// ---------- http with cache ----------
async function fetchCached(url, { as = "json", maxBytes } = {}) {
  const key = crypto.createHash("sha1").update(url).digest("hex");
  const file = path.join(CACHE, key + (as === "json" ? ".json" : as === "text" ? ".txt" : ".bin"));
  if (!FRESH && fs.existsSync(file)) {
    const buf = fs.readFileSync(file);
    return as === "json" ? JSON.parse(buf) : as === "text" ? buf.toString() : buf;
  }
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(45000) });
      if (res.status === 400 && as === "json") {
        const error = await res.json().catch(() => null);
        if (error?.code === "rest_post_invalid_page_number") return null;
      }
      if (!res.ok) throw new Error(`${res.status} ${url}`);
      let buf;
      if (maxBytes) {
        // Only the <head> is needed for hreflang links; stop reading early.
        const reader = res.body.getReader();
        const chunks = [];
        let size = 0;
        while (size < maxBytes) {
          const { done, value } = await reader.read();
          if (done) break;
          chunks.push(value);
          size += value.length;
        }
        reader.cancel().catch(() => {});
        buf = Buffer.concat(chunks);
      } else {
        buf = Buffer.from(await res.arrayBuffer());
      }
      fs.writeFileSync(file, buf);
      return as === "json" ? JSON.parse(buf) : as === "text" ? buf.toString() : buf;
    } catch (err) {
      if (attempt >= 3) throw err;
      await new Promise((r) => setTimeout(r, 1500 * attempt));
    }
  }
}

async function pool(items, limit, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: limit }, async () => {
      while (i < items.length) {
        const n = i++;
        out[n] = await fn(items[n], n);
      }
    }),
  );
  return out;
}

async function allPages(base) {
  const out = [];
  for (let page = 1; page < 10; page++) {
    const batch = await fetchCached(`${base}${base.includes("?") ? "&" : "?"}per_page=100&page=${page}`);
    if (!Array.isArray(batch) || !batch.length) break;
    out.push(...batch);
    if (batch.length < 100) break;
  }
  return out;
}

// ---------- text helpers ----------
const decode = (s) =>
  String(s ?? "")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&hellip;/g, "…")
    .replace(/&ndash;/g, "–")
    .replace(/&mdash;/g, "—")
    .replace(/&rsquo;/g, "’")
    .replace(/&lsquo;/g, "‘")
    .replace(/&ldquo;/g, "“")
    .replace(/&rdquo;/g, "”")
    .replace(/&euro;/g, "€");
const text = (html) => decode(String(html ?? "").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, " ")).replace(/[ \t\r]+/g, " ").replace(/\s*\n\s*/g, "\n").trim();
const escHtml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Reduce WordPress HTML to a small, safe subset: paragraphs, h3, lists, bold/italic.
function cleanHtml(html) {
  let s = String(html ?? "");
  s = s.replace(/<(script|style|iframe|noscript|form|svg)[\s\S]*?<\/\1>/gi, "");
  s = s.replace(/<!--[\s\S]*?-->/g, "");
  const blocks = [];
  // Tokenise into tags and text; rebuild with an allow-list and no attributes.
  const allow = { p: "p", h1: "h3", h2: "h3", h3: "h3", h4: "h3", h5: "h3", ul: "ul", ol: "ol", li: "li", strong: "strong", b: "strong", em: "em", i: "em", br: "br" };
  s = s.replace(/<\s*(\/?)\s*([a-z0-9]+)[^>]*>/gi, (_, close, tag) => {
    const t = allow[tag.toLowerCase()];
    if (!t) return " ";
    if (t === "br") return "<br>";
    return `<${close}${t}>`;
  });
  s = decode(s);
  // Re-escape text content (decode turned &lt; back into <, so escape anything that isn't our own tag).
  s = s.split(/(<\/?(?:p|h3|ul|ol|li|strong|em)>|<br>)/g).map((part, i) => (i % 2 ? part : escHtml(part))).join("");
  s = s.replace(/\s+/g, " ");
  s = s.replace(/<(p|h3|li|strong|em)>\s*<\/\1>/g, "");
  s = s.replace(/\s*(<\/?(?:p|h3|ul|ol|li)>)\s*/g, "$1");
  // Text that isn't inside a block becomes a paragraph.
  if (!/^<(p|h3|ul|ol)>/.test(s)) s = `<p>${s}`;
  if (!/<\/(p|h3|ul|ol)>$/.test(s)) s = `${s}</p>`;
  return s.replace(/<p><\/p>/g, "").trim();
}
const lines = (arr) => (Array.isArray(arr) ? arr : String(arr ?? "").split("\n")).map((x) => text(x)).filter(Boolean);
const pathOf = (link) => {
  try {
    return new URL(link).pathname;
  } catch {
    return null;
  }
};

// ---------- fetch everything ----------
console.log("fetching trips…");
const tripsEn = await allPages(`${API}/wptravelengine/v2/trips`);
const tripsEsRaw = await allPages(`${API}/wptravelengine/v2/trips?lang=es`);
const tripsEs = tripsEsRaw.filter((t) => /\/es\//.test(t.link));
console.log(`  ${tripsEn.length} EN, ${tripsEs.length} ES trips`);
if (!tripsEn.length || !tripsEs.length) throw new Error("Missing WordPress trips or Spanish translations");

console.log("fetching taxonomies…");
const TAX = ["trip_types", "destination", "activities", "location", "tour_language"];
const tax = { en: {}, es: {} };
for (const t of TAX) {
  tax.en[t] = await allPages(`${API}/wp/v2/${t}?_fields=id,name,slug,count,description,link,parent`);
  tax.es[t] = await allPages(`${API}/wp/v2/${t}?lang=es&_fields=id,name,slug,count,description,link,parent`);
}

console.log("fetching packages and departures in both languages…");
const wpBookings = await pool([...tripsEn, ...tripsEs], 5, async (t) => {
  const packages = await fetchCached(`${API}/wptravelengine/v2/trips/${t.id}/packages`);
  if (!Array.isArray(packages)) throw new Error(`Unexpected package response for ${t.id}`);
  const raw = packages.length ? await fetchCached(`${API}/wptravelengine/v3/trips/${t.id}/dates`) : [];
  return { id: t.id, packages, departures: importDepartures(raw, packages) };
});

// EN ↔ ES pairs come from the hreflang links WPML prints in each page's <head>.
console.log("matching translations…");
async function esLinkOf(enLink) {
  // The site prints no hreflang tags, so read WPML's language switcher (about 200 KB into the page).
  const html = await fetchCached(enLink, { as: "text", maxBytes: 400000 });
  const sw = html.match(/wpml-ls-item-es[^>]*>\s*<a[^>]*href=["']([^"']+)["']/i);
  if (sw) return sw[1];
  const m = html.match(/<link[^>]+hreflang=["']es["'][^>]*>/i);
  const href = m && m[0].match(/href=["']([^"']+)["']/i);
  return href ? href[1] : null;
}
const tripEsLinks = await pool(tripsEn, 4, (t) => esLinkOf(t.link).catch(() => null));
const termEsLinks = {};
for (const t of ["trip_types", "destination", "activities"]) {
  const links = await pool(tax.en[t], 4, (term) => esLinkOf(term.link).catch(() => null));
  tax.en[t].forEach((term, i) => (termEsLinks[`${t}:${term.id}`] = links[i]));
}

// ---------- images ----------
console.log("downloading images…");
async function saveImage(url, base) {
  const out = { src: `/assets/img/trips/${base}.webp`, thumb: `/assets/img/trips/${base}-s.webp` };
  const full = path.join(IMG_DIR, `${base}.webp`);
  const small = path.join(IMG_DIR, `${base}-s.webp`);
  if (FRESH || REFRESH_IMAGES || !fs.existsSync(full) || !fs.existsSync(small)) {
    const buf = await fetchCached(url, { as: "bin" });
    const img = sharp(buf).rotate();
    await img.clone().resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 62 }).toFile(full);
    await img.clone().resize({ width: 560, height: 350, fit: "cover" }).webp({ quality: 58 }).toFile(small);
  }
  const meta = await sharp(full).metadata();
  return { ...out, w: meta.width, h: meta.height };
}

// ---------- build catalogue ----------
const byId = (list) => Object.fromEntries(list.map((x) => [x.id, x]));
const esTermByLink = {};
for (const t of ["trip_types", "destination", "activities"]) for (const term of tax.es[t]) esTermByLink[`${t}:${term.link}`] = term;
const esTripByLink = Object.fromEntries(tripsEs.map((t) => [t.link, t]));
const esTripByPath = Object.fromEntries(tripsEs.map((t) => [pathOf(t.link), t]));
const current = JSON.parse(fs.readFileSync(path.join(root, "src/data/catalog.json"), "utf8"));
const previous = process.env.WP_PREVIOUS_CATALOG ? JSON.parse(fs.readFileSync(process.env.WP_PREVIOUS_CATALOG, "utf8")) : current;
const previousTrips = byId(previous.trips);
const globalDeposit = process.env.WP_GLOBAL_DEPOSIT ? JSON.parse(process.env.WP_GLOBAL_DEPOSIT) : current.wordpressDeposit;

function termOut(t, term) {
  const es = esTermByLink[`${t}:${termEsLinks[`${t}:${term.id}`]}`];
  return {
    id: term.id,
    slug: term.slug,
    parent: term.parent || 0,
    count: term.count,
    name: { en: decode(term.name), es: decode(es?.name || term.name) },
    path: { en: pathOf(term.link), es: es ? pathOf(es.link) : null },
    description: { en: cleanHtml(term.description), es: es ? cleanHtml(es.description) : "" },
  };
}

function prices(pkgs) {
  const list = (Array.isArray(pkgs) ? pkgs : []).map((p) => ({
    id: p.id,
    name: decode(p.name),
    description: text(p.description),
    primary: !!p.is_primary,
    minTravellers: Number(p.min_pax) || 0,
    categories: (p.traveler_categories || []).map((c) => ({
      id: c.id,
      label: decode(c.label),
      ages: decode(c.age_group || ""),
      price: !["", null, undefined].includes(c.has_sale ? c.sale_price : c.price) ? Number(c.has_sale ? c.sale_price : c.price) : null,
      regular: c.price === "" || c.price == null ? null : Number(c.price),
      sale: c.has_sale && c.sale_price !== "" && c.sale_price != null ? Number(c.sale_price) : null,
      unit: c.pricing_type?.value || "per-person",
      description: text(c.description),
      min: Number(c.min_pax) || 0,
      max: Number(c.max_pax) || null,
      required: !!c.is_min_required,
      groups: c.has_group_pricing ? c.group_pricing : [],
    })),
  }));
  const primary = list.find((p) => p.primary) || list[0];
  const adult = primary?.categories.find((c) => /adult|adulto/i.test(c.label)) || primary?.categories[0];
  const child = primary?.categories.find((c) => /child|niñ|kid/i.test(c.label));
  const all = list.flatMap((p) => p.categories.map((c) => c.price)).filter((n) => n > 0);
  return { from: adult?.price || (all.length ? Math.min(...all) : null), unit: adult?.unit || "per-person", child: child ? { price: child.price, ages: child.ages } : null, packages: list };
}

const wpBookingById = byId(wpBookings);
const scheduleLinks = JSON.parse(fs.readFileSync(path.join(root, "src/data/wordpress-schedule-links.json"), "utf8"));
const importedAt = new Date().toISOString().slice(0, 10);
const datesByTrip = Object.fromEntries(wpBookings.map((t) => [t.id, t.departures]));

function linkSpanishCalendar(original, translation) {
  if (!translation) return;
  if (scheduleLinks.verifiedOn !== importedAt) throw Error("Revalidate WordPress master packages before replacing bilingual calendars");
  const master = wpBookingById[original.id];
  const local = wpBookingById[translation.id];
  datesByTrip[translation.id] = local.departures.map((item) => {
    if (item.dates.length) return item;
    const masterId = scheduleLinks.packages[item.id];
    const sourceDates = master.departures.find((entry) => entry.id === masterId);
    if (!sourceDates?.dates.length) return item;
    return localiseDepartures(sourceDates, master.packages.find((p) => p.id === masterId), local.packages.find((p) => p.id === item.id), scheduleLinks.categories);
  });
}

function bookingOf(t) {
  return {
    id: t.id,
    payment: depositPolicy(t, globalDeposit),
    price: prices(wpBookingById[t.id].packages),
    rules: {
      code: t.trip_code, type: t.trip_type, cutoff: t.cut_off_time, expiry: t.trip_expiry_date,
      excludedDates: t.exclude_dates, participants: t.participants, dailyLimit: t.max_travellers_per_day,
      capacityPerCategory: t.capacity_per_category, fixedDates: t.fsd,
    },
  };
}

const durationHours = (d) => {
  if (!d) return null;
  const n = Number(d.period) || 0;
  const unit = String(d.unit || "").toLowerCase();
  if (unit.startsWith("day")) return n * 24;
  if (unit.startsWith("min")) return Math.round((n / 60) * 100) / 100;
  return n + (Number(d.minutes) || 0) / 60;
};

const trips = [];
for (const [i, t] of tripsEn.entries()) {
  const esLink = tripEsLinks[i];
  const old = previousTrips[t.id];
  const es = esTripByLink[esLink] || esTripByPath[pathOf(esLink)] || esTripByPath[old?.path.es];
  linkSpanishCalendar(t, es);
  const slug = t.slug;
  const imgUrls = [t.yoast_head_json?.og_image?.[0]?.url, ...(t.gallery || []).map((g) => g.url)].filter(Boolean);
  const uniq = [...new Set(imgUrls)];
  const alts = Object.fromEntries((t.gallery || []).map((g) => [g.url, decode(g.alt || "")]));
  const images = (await pool(uniq, 4, async (u, n) => {
    try {
      return { ...(await saveImage(u, `${slug}-${n}`)), alt: alts[u] || decode(t.title.rendered) };
    } catch (err) {
      console.warn(`  image failed for ${slug}: ${err.message}`);
      return null;
    }
  })).filter(Boolean);
  const pick = (en, esVal) => ({ en, es: esVal ?? null });
  const booking = bookingOf(t);
  const details = (trip) => ({
    excerpt: text(trip.excerpt?.rendered),
    highlights: lines(trip.highlights),
    itineraryIntro: cleanHtml(trip.itinerary_description),
    customTabs: Object.values(trip.custom_tabs || {}).map((tab) => ({ title: text(tab.title || tab.name), html: cleanHtml(tab.content || tab.description) })).filter((tab) => tab.title && tab.html),
    map: trip.trip_map,
    extras: trip.trip_extra_services,
    files: trip.file_downloads,
    gallery: (trip.gallery || []).map(({ url, alt }) => ({ url, alt: decode(alt || "") })),
    videos: (trip.video_gallery || []).map((video) => video.url).filter(Boolean),
  });
  trips.push({
    id: t.id,
    slug,
    path: { en: pathOf(t.link), es: es ? pathOf(es.link) : null },
    name: pick(decode(t.title.rendered), es ? decode(es.title.rendered) : null),
    seo: pick(
      { title: decode(t.yoast_head_json?.title || ""), description: decode(t.yoast_head_json?.description || "") },
      es ? { title: decode(es.yoast_head_json?.title || ""), description: decode(es.yoast_head_json?.description || "") } : null,
    ),
    overview: pick(cleanHtml(t.overview), es ? cleanHtml(es.overview) : null),
    includes: pick(lines(t.cost_includes), es ? lines(es.cost_includes) : null),
    excludes: pick(lines(t.cost_excludes), es ? lines(es.cost_excludes) : null),
    itinerary: pick(
      (t.itineraries || []).map((s) => ({ title: text(s.title), text: text(s.content) })).filter((s) => s.title),
      es ? (es.itineraries || []).map((s) => ({ title: text(s.title), text: text(s.content) })).filter((s) => s.title) : null,
    ),
    faqs: pick(
      (t.faqs || []).map((f) => [text(f.question), text(f.answer)]).filter(([q, a]) => q && a),
      es ? (es.faqs || []).map((f) => [text(f.question), text(f.answer)]).filter(([q, a]) => q && a) : null,
    ),
    info: pick(
      (t.trip_info || []).map((x) => [text(x.label), text(x.content)]).filter(([a, b]) => a && b),
      es ? (es.trip_info || []).map((x) => [text(x.label), text(x.content)]).filter(([a, b]) => a && b) : null,
    ),
    duration: t.duration ? { period: Number(t.duration.period) || 0, unit: t.duration.unit, minutes: Number(t.duration.minutes) || 0 } : null,
    hours: durationHours(t.duration),
    minAge: Number(t.age_limit?.min) || null,
    payment: booking.payment,
    depositPercent: booking.payment?.type === "percent" ? booking.payment.value : null,
    price: booking.price,
    bookingEs: es ? bookingOf(es) : null,
    details: pick(details(t), es ? details(es) : null),
    bookingRules: booking.rules,
    taxonomies: { difficulty: t.difficulty, duration: t.tour_duration, tags: t.trip_tag },
    types: t.trip_types || [],
    destinations: t.destination || [],
    activities: t.activities || [],
    pickups: t.location || [],
    languages: t.tour_language || [],
    images,
    video: (t.video_gallery || []).map((v) => (v.url || "").replace(/^\/\//, "https://")).filter(Boolean)[0] || null,
    // Used only to rank "most popular"; booking counts are never published.
    popularity: Object.values(t["booked-seats"] || {}).reduce((n, b) => n + (Number(b?.booked) || 0), 0),
    modified: t.modified_gmt ? t.modified_gmt.slice(0, 10) : null,
  });
  for (const field of ["name", "seo", "overview", "includes", "excludes", "itinerary", "faqs", "info"]) {
    for (const lang of ["de", "it", "fr"]) {
      if (old?.[field]?.[lang] != null) trips.at(-1)[field][lang] = old[field][lang];
    }
  }
  if ((i + 1) % 10 === 0) console.log(`  ${i + 1}/${tripsEn.length}`);
}

const catalog = {
  source: WP,
  wordpressDeposit: globalDeposit,
  importedAt,
  trips,
  terms: Object.fromEntries(["trip_types", "destination", "activities", "location", "tour_language"].map((t) => [t, tax.en[t].map((term) => termOut(t, term))])),
};
fs.writeFileSync(path.join(root, "src/data/catalog.json"), JSON.stringify(catalog, null, 1));
const compactSchedules = Object.entries(datesByTrip).map(([id, value]) => `  "${id}": ${JSON.stringify(value)}`).join(",\n");
fs.writeFileSync(path.join(root, "src/data/departures.json"), `{"source":${JSON.stringify(WP)},"importedAt":"${catalog.importedAt}","timezone":"Atlantic/Canary","trips":{\n${compactSchedules}\n}}\n`);
const missingEs = trips.filter((t) => !t.path.es).map((t) => t.slug);
console.log(`wrote ${trips.length} trips, ${trips.reduce((n, t) => n + t.images.length, 0)} images`);
if (missingEs.length) console.warn(`no Spanish version found for: ${missingEs.join(", ")}`);
