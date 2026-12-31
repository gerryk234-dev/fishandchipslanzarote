// Run after node build.mjs. Tests use the actual published catalogue, never the booking API.
import assert from "node:assert/strict";
import fs from "node:fs";
import { createFinder } from "../src/assets/finder.js";

const read = path => fs.readFileSync("dist" + path, "utf8");
const index = JSON.parse(read("/data/finder.json"));
const search = createFinder(index);
const { trips } = index;
assert.equal(new Set(trips.map(t=>t.slug)).size, trips.length);
assert.equal(search().hits.length, trips.length);
for (const t of trips) {
  for (const name of t.name) assert(search(name).hits.some(x=>x.slug===t.slug), name);
  for (const link of t.link) assert(fs.existsSync("dist" + link + "index.html"), link);
}
for (const lang of ["/", "/es/", "/de/"]) {
  const html = read(lang+"index.html");
  const hero = html.match(/<section class="experiences"[^>]*>([\s\S]*?)<\/section>/)?.[1];
  assert(hero?.includes('class="home-finder wrap"'), lang + " search must be inside the hero");
  assert.equal((html.match(/<form class="finder"/g)||[]).length, 1);
  assert(hero.includes('name="q"') && hero.includes('id="finder-options" hidden'));
  for (const field of ["city", "area", "destination", "resort", "cat"]) {
    assert(hero.indexOf('name="q"') < hero.indexOf('name="'+field+'"'), lang + field);
  }
  assert(hero.includes('class="experience-stage"') && hero.includes('class="experience-controls wrap"'));
  const banners = [...hero.matchAll(/<article id="(experience-\d+)" class="experience" data-slug="([^"]+)" data-src="([^"]+)"/g)];
  assert(banners.length >= 1, lang + " panorama must contain an experience");
  assert.equal(new Set(banners.map(b=>b[2])).size,banners.length,lang+" duplicate slides");
  for (const [,id,slug,src] of banners) {
    assert(hero.includes('aria-controls="'+id+'"'), id);
    assert(trips.some(t=>t.slug===slug), slug);
    assert(fs.existsSync("dist"+src) || (process.env.DEPLOY_PREVIEW==="1" && /^\/assets\/img\/panel\/[a-f0-9-]{36}\.webp$/.test(src)), src);
  }
  const quick = hero.match(/<div class="quick-trips">([\s\S]*?)<\/div>/)?.[1] || "";
  const links = [...quick.matchAll(/<a href="([^"]+)">([^<]+)<\/a>/g)];
  assert.equal(links.length, 3);
  for (const [, href, label] of links) {
    const url = new URL(href, "https://example.test");
    assert.equal(url.pathname, lang+"trip/");
    assert.equal(url.searchParams.get("q"), label);
    assert(search(label).hits.length, lang + label);
  }
  const listing = read(lang+"trip/index.html");
  // The five activity filters remain available on the listing.
  for (const tag of ["family","couples","adventure","island-hop","rainy-day"]) {
    assert(listing.includes('data-value="'+tag+'"'),lang+tag);
    const matches=search("",{tag}).hits;
    assert(matches.length && matches.every(t=>t.tags.includes(tag)),lang+tag);
  }
  for(const page of [html,listing]){
    const fields=['city','area','destination'].map(name=>page.indexOf('name="'+name+'"'));
    assert(fields[0]>0&&fields[0]<fields[1]&&fields[1]<fields[2]);
    const options=[...page.matchAll(/<option value="([^"]+)" data-city="([^"]+)" data-area="([^"]+)">/g)];
    assert(options.length>0);
    for(const [,destination,city,area] of options){
      assert(page.includes('<option value="'+area+'" data-city="'+city+'">'),area);
      const expected=trips.filter(t=>t.visits.includes(destination));
      assert.deepEqual(search('',{city,area,destination}).hits.map(t=>t.slug).sort(),expected.map(t=>t.slug).sort(),destination);
    }
  }
  assert.equal((listing.match(/class="card rv"/g)||[]).length, trips.length);
  assert(listing.includes('/assets/finder.js?'));
}

function hits(text, filters) {
  const result = search(text, filters).hits;
  assert(result.length, text);
  return result;
}
const slugs = q => hits(q).map(t=>t.slug).sort();
assert.deepEqual(slugs("delfines"), slugs("DOLPHINS"));
assert.deepEqual(slugs("Timanfya"), slugs("Timanfaya"));
assert.deepEqual(slugs("jet ski"), slugs("motos de agua"));
assert.deepEqual(slugs("qué hacer en Lanzarote con niños si llueve"), slugs("what can I do with my kids on a rainy day"));
assert.deepEqual(slugs("Delfine ab Playa Blanca unter 60 €"), slugs("ver delfines desde Playa Blanca por menos de 60 euros"));
assert(hits("boat from Playa Blanca under €60").every(t=>t.price!=null && t.price<60));
assert(hits("entre 30 y 70 euros").every(t=>t.price>=30 && t.price<=70));
assert(hits("Delfines al atardecer")[0].name.join(" ").toLowerCase().includes("sunset"));
assert(hits("buggy de cuatro plazas dos horas").every(t=>t.hours===2 && t.seats===4));
assert(hits("Timanfaya en español").every(t=>t.languages.includes("Spanish")));
assert(hits("jet ski 20 minutos").every(t=>Math.round(t.hours*60)===20));
assert(hits("barco privado").some(t=>t.cats.includes("private")));
assert(hits("buggy", {resort:"costa-teguise",cat:"buggy-tours"}).every(t=>t.resorts.includes("costa-teguise")&&t.cats.includes("buggy-tours")));
assert(hits("familia", {tag:"family",max:"70"}).every(t=>t.price!=null && t.price<=70 && t.tags.includes("family")));
assert(hits("delfines o volcanes").length>hits("delfines").length);
assert.equal(search("xyzabc123notavailable").hits.length,0);
assert.equal(search("catamarán por menos de 1 euro").hits.length,0);

// Relative dates, weekday + time, cutoff and sold-out handling in Canary time.
const now = new Date("2026-12-17T12:00:00Z");
const day = Math.floor(now.getTime()/86400000);
const fixture = createFinder({trips:[{...trips[0],cutoff:0,days:[[day,day+2,"09:00,15:30"]]}]});
for(const q of ["mañana a las 9","18 de diciembre de 2026 a las 09:00","viernes por la mañana","tomorrow at 9am","18/12/2026 09:00"]){
  assert.deepEqual(fixture(q,{},now).hits[0]?.slot,{date:"2026-12-18",time:"09:00"},q);
}
for(const q of ["hoy a las 9","lunes","mañana a las 11","31/02/2027"])assert.equal(fixture(q,{},now).hits.length,0,q);
assert.equal(fixture("hoy por la tarde",{},now).hits[0].slot.time,"15:30");
assert.equal(createFinder({trips:[{...trips[0],cutoff:2,days:[[day,day+2,""]]}]})("mañana",{},now).hits.length,0);
console.log("Search passed for",trips.length,"trips, all names and URLs, languages, prices, filters, spelling and dates.");
