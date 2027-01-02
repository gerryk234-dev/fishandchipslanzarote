// Run from ticketsdirect after build.mjs. No network or private analytics required.
import fs from "node:fs";
import { loadCatalog } from "../src/lib/catalog.mjs";
import { buildRedirectRows } from "../src/lib/redirects.mjs";

import {services} from "../src/lib/legacy-service.mjs";
const privatePages = new Set(services.map(([path])=>path));
const read = f => fs.readFileSync(f, "utf8");
const { site, catBy, tours, enquiryTours } = loadCatalog("src/data");
import {seoRoutes} from "../src/lib/seo.mjs";
const config=fs.existsSync('src/data/management.json')?JSON.parse(read('src/data/management.json')).seo||{}:{};
const seo = seoRoutes(config);
const overrides=new Map(Object.entries(config).map(([id,x])=>[seo.resolve(id),x]));
const galleries = new Map();
for (const tour of [...tours, ...enquiryTours]) {
  if (!tour.images.length) continue;
  for (const p of [tour.path.en, tour.path.es, "/de" + tour.path.en]) {
    if (p) galleries.set(seo.resolve(p), tour.images);
  }
}
const origin = process.env.CANONICAL_ORIGIN || site.url;
const preview = process.env.DEPLOY_PREVIEW === "1";
const oldPaths = JSON.parse(read("src/data/migration/old-urls.json")).paths;
const yoast = JSON.parse(read("src/data/migration/yoast-paths.json"));
const articles = new Map();
for (const post of JSON.parse(read("src/data/posts.json")).posts) {
  for (const lang of ["en", "es"]) if (post.path[lang]) articles.set(post.path[lang], post.blocks[lang]);
}
const exists = p => fs.existsSync("dist" + decodeURIComponent(p) + (p.endsWith("/") ? "index.html" : ""));
const { rows, unmatched } = buildRedirectRows({ oldPaths, catBy, exists:p=>seo.aliases.has(p)||exists(p) });
seo.redirects(rows,unmatched);
const redirects = new Map(rows.map(([p, to]) => [p, to]));
const errors = new Set(unmatched), seen = new Map(), graph = new Map(), titles = new Map(), descriptions = new Map();
const check = (cond, msg) => { if (!cond) errors.add(msg); };
for (const [from,to] of redirects) check((!exists(from) || from.toLowerCase() === to) && exists(to) && !redirects.has(to), from+" -> "+to);
for (const p of yoast) check(exists(p) || redirects.has(p), "Missing WP " + p);
const listed = new Set([...read("dist/sitemap.xml").matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]));
// Check the emitted server rules too. A valid in-memory map does not prove that
// the correct Apache configuration or the correct deployment mode was built.
const finderTrips = JSON.parse(read("dist/data/finder.json")).trips;
const pendingCards = new Set(finderTrips.filter(t => t.price == null).map(t => t.slug));
const apache = read("dist/.htaccess");
const emitted = [...apache.matchAll(/^  RewriteRule "(\^[^"]+)" "([^"]+)" \[R=301,L,NE\]$/gm)]
  .map(([,pattern,to])=>[new RegExp(pattern),to]);
check(emitted.length===rows.length && redirects.size===rows.length,"Duplicate or missing Apache redirects");
for (const [from,to] of rows) {
  const request = decodeURIComponent(from.slice(1));
  const destination = (preview ? "" : origin) + to;
  for (const variant of new Set([request,request.replace(/\/$/,"")])) {
    const matches=emitted.filter(([pattern])=>pattern.test(variant));
    check(matches.length===1 && matches[0][1]===destination,"Apache migration /"+variant+" -> "+destination);
  }
  check(!emitted.some(([pattern])=>pattern.test(decodeURIComponent(to.slice(1)))),"Apache redirect chain "+from);
}
const robots=read("dist/robots.txt");
check(!/^Disallow:\s*\/\s*$/im.test(robots),"Blocked site");
check(preview ? !/^Sitemap:/im.test(robots) : robots.split(/\r?\n/).includes("Sitemap: "+origin+"/sitemap.xml"),"Wrong robots.txt mode");
const visited = new Map();
for (const f of fs.readdirSync("dist",{recursive:true}).filter(x=>x.endsWith(".html"))) {
  const p = "/" + f.replaceAll("\\","/").replace(/index\.html$/,"");
  const h = read("dist/"+f);
  if (galleries.has(p)) {
    const gallery = h.split('<div class="gallery">')[1]?.split("</dialog>")[0] || "";
    const buttons = [...gallery.matchAll(/<button [^>]*data-photo="([^"]+)" data-thumb="([^"]+)"/g)];
    const images = galleries.get(p);
    const deferred = gallery.split("<img data-near-src=").length - 1;
    check(deferred === Math.max(0, images.length - 5) && gallery.split("<noscript><img src=").length - 1 === deferred, "Gallery thumbnail fallback " + p);
    check(gallery.includes('class="g-main" fetchpriority="high"'), "Gallery priority " + p);
    check(gallery.includes('<dialog class="g-viewer"') && !gallery.includes('target="_blank"'), "Gallery viewer " + p);
    if (images.length > 1) {
      const [cover, rail] = gallery.split('<div class="g-rail" data-rail>');
      const arrows = html => ["prev", "next"].every(dir => html?.includes(`class="rail-btn ${dir}"`));
      check(cover.includes('class="g-cover"') && arrows(cover), "Main photo controls " + p);
      check(rail?.includes('class="g-strip"') && arrows(rail), "Thumbnail controls " + p);
    }
    check(buttons.length === images.length && buttons.every(([,full,thumb],i) =>
      full === images[i].src && thumb === images[i].thumb && exists(full) && exists(thumb)), "Gallery images " + p);
  }
  check(h.includes('src="/assets/consent.js?') === (!preview && origin === site.url && !privatePages.has(p)), "Consent " + p);
  if (articles.has(p)) {
    const blocks = articles.get(p).filter(b => b.t === "html" && b.html);
    const plain = html => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    const rendered = plain(h.split('<article class="wrap prose-wrap">')[1]?.split('<aside class="cta-box">')[0] || "");
    const paragraphs = blocks.flatMap(b => [...b.html.matchAll(/<p>(.*?)<\/p>/gs)].map(m => plain(m[1]))).filter(Boolean);
    check(paragraphs.length > 0 && paragraphs.every(t => rendered.includes(t)), "Missing blog content " + p);
  }
  const links = [...h.matchAll(/<link rel="alternate" hreflang="(.*?)" href="(.*?)"/g)].map(m=>m.slice(1));
  seen.set(origin+p,links);
  graph.set(origin+p,new Set());
  const custom=overrides.get(p)||{};
  const publicPage = !privatePages.has(p) && !custom.noindex&&!custom.canonical&& !/^\/(es\/)?(my-account|mi-cuenta|affiliate-|acceso-de-afiliados|afiliarse|lost-password|thank-you|enquiry-thank-you-page|lista-de-deseos|wishlist|gsim-europe-clients|clientes-de-gsim-europa)/.test(p) && !/^\/(de\/|404\.html|book\/|es\/reservar\/)/.test(p);
  check(listed.has(origin+p) === publicPage, "Sitemap " + p);
  check(h.includes('<meta name="robots" content="noindex') === (preview || (!publicPage&&!custom.canonical)), "Indexing " + p);
  check(h.includes('<link rel="canonical" href="'+origin+seo.resolve(custom.canonical||p)+'">') && h.includes('property="og:url" content="'+origin+p+'"'), "Canonical " + p);
  check((h.match(/<h1\b/g)||[]).length === 1, "H1 "+p);
  for (const m of h.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) {
    const schema = JSON.parse(m[1]);
    if (![schema['@type']].flat().includes('TouristTrip')) continue;
    const prices = [...h.matchAll(/<div class="bk-row[^"]*"[^>]*data-price="([^"]+)"/g)]
      .map(row => Number(row[1])).filter(price => price > 0);
    const offers = [schema.offers || []].flat();
    check(Boolean(prices.length) === Boolean(offers.length), "Booking and offers disagree " + p);
    check(offers.every(o => o.priceCurrency === 'EUR' && prices.includes(Number(o.price))), "Offer price " + p);
    check([schema['@type']].flat().includes('Product') === Boolean(offers.length), "Product without offer " + p);
  }
  for (const [card] of h.matchAll(/<article class="card rv"[^>]*>/g)) {
    const slug = card.match(/data-slug="([^"]+)"/)?.[1];
    if (pendingCards.has(slug)) check(card.includes('data-price=""'), "Price for an enquiry " + p + " " + slug);
  }
  if (publicPage) {
    check(!/<meta name="description" content="[^"]*…/.test(h), "Truncated description " + p);
    for(const [db,value] of [[titles,h.match(/<title>(.*?)<\/title>/s)?.[1]],[descriptions,h.match(/<meta name="description" content="([^"]*)"/)?.[1]]]){
      check(!!value && !/undefined|Infinity|NaN/.test(value), "Missing metadata " + p);
      check(!value?.includes("Lanzarote, Lanzarote"), "Repeated island name " + p);
      if(db.has(value)) check(false, (db===titles?"Title ":"Description ")+db.get(value)+" = "+p);
      db.set(value,p);
    }
    check(links.some(([lang,href])=>href===origin+p && lang===(p.startsWith("/es/")?"es":"en")), "Self hreflang "+p);
  }
  for(const m of h.matchAll(/<(?:a|img|script|source|video)\b[^>]*?\b(?:href|src)="([^"]+)"/g)){
    const u = new URL(m[1].replace(/&amp;/g,"&"), origin + p);
    if(privatePages.has(p) && u.pathname==='/admin/' && u.search==='?legacy')continue;
    if(u.origin !== origin || u.pathname.startsWith("/api/")) continue;
    if(publicPage && m[0].startsWith("<a ")) graph.get(origin+p).add(origin+u.pathname);
    if(!visited.has(u.pathname))visited.set(u.pathname,exists(u.pathname));
    check(visited.get(u.pathname),"Internal link "+u.pathname);
  }
}
for(const u of listed) {
  check(seen.has(u),"Absent "+u);
  for(const [,v] of seen.get(u)||[]) check(listed.has(v) && JSON.stringify(seen.get(v))===JSON.stringify(seen.get(u)), "Alternate "+u+" -> "+v);
}
// An isolated pair of translated pages can link to each other without being discoverable.
const reachable = new Set([origin+"/",origin+"/es/"]);
for (const u of reachable) {
  for (const v of graph.get(u) || []) if (listed.has(v)) reachable.add(v);
}
const orphans = [...listed].filter(u=>!reachable.has(u));
check(!orphans.length, "Orphan pages");
check((read("dist/index.html").match(/name="google-site-verification"/g) || []).length === (preview ? 0 : 2), "Search Console verification");
console.log({pages:seen.size,productionIndex:listed.size,yoast:yoast.length,same:yoast.filter(exists).length,redirected:yoast.filter(p=>redirects.has(p)).length,redirects:rows.length,orphans:orphans.length,errors:errors.size});
if(orphans.length) console.log(orphans.slice(0,12));
if(errors.size) { console.error([...errors].slice(0,45)); process.exitCode = 1; }
