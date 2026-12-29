// Run after node build.mjs. Cross-check rendered cards, taxonomy links and both filters.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { loadCatalog } from '../src/lib/catalog.mjs';
import { archives } from '../src/lib/archives.mjs';
import { createFinder } from '../src/assets/finder.js';
const C=loadCatalog('src/data'), raw=C.raw, index=JSON.parse(fs.readFileSync('dist/data/finder.json'));
const search=createFinder(index);
const page=href=>fs.readFileSync('dist'+href+'index.html','utf8');
const sorted=trips=>trips.map(t=>t.slug).sort();
const cards=html=>[...html.matchAll(/<article [^>]*data-slug="([^"]+)"/g)].map(m=>m[1]).sort();
const panel=data=>JSON.parse(execFileSync(process.execPath,['admin/catalogue.mjs'],{input:JSON.stringify(data),maxBuffer:32e6}));
const db=panel({action:'snapshot'});
let checks=0,links=0;
for(const [kind,terms] of [['resorts',C.areas],['places',C.placePages]]){
  // The editorial hierarchy also contains island groups without public archives.
  const sections=db.sections[kind];
  assert.deepEqual(sections.filter(x=>x.wp).map(x=>x.id).sort(),sorted(terms));
  for(const entry of sections.filter(x=>!x.wp)){
    assert.equal(kind,'resorts');
    assert(db.sections.cities.some(c=>c.id===entry.city));
    assert.equal(entry.hint,'Zona de clasificación');
  }
  assert.equal(new Set(terms.map(x=>x.slug)).size,terms.length);
}
const areas=archives(raw).filter(a=>a.field==='pickups');
for(const t of raw.trips){
  for(const [field,tax] of [['pickups','location'],['destinations','destination']]){
    assert.equal(new Set(t[field]).size,t[field].length);
    for(const id of t[field])assert(raw.terms[tax].some(x=>x.id===id),t.slug+' '+id);
    if(!C.panel.trip?.[t.slug]&&t.id<900000)assert(t[field].length,t.slug+' '+field);
  }
  for(const [i,lang] of ['en','es','de'].entries()){
    const html=page(index.trips.find(x=>x.id===t.id).link[i]);
    const body=html.split('<details class="acc"').slice(1).map(s=>s.split('</details>')[0]).join('');
    if([4718,4572,9171].includes(t.id))assert(body.includes(['No hotel pickup','Sin recogida en el hotel','Keine Hotelabholung'][i]));
    for(const id of t.destinations){
      const href=C.destTerm[id].path[lang]||'/de'+C.destTerm[id].path.en;
      assert(body.includes('href="'+href+'"'),lang+' '+t.slug+' '+href);links++;
    }
    for(const id of t.pickups){
      if(id===324&&t.pickups.length>1)continue;
      const a=areas.find(x=>x.id===id),r=C.resorts.find(x=>x.wp===id);
      const href=a.path[lang]||(r?'/de/excursions-from/'+r.slug+'/':'/de'+a.path.en);
      assert(body.includes('href="'+href+'"'),lang+' '+t.slug+' '+href);links++;
    }
  }
}
for(const [field,terms] of [['resort',raw.terms.location],['destination',raw.terms.destination]]){
  for(const term of terms){
    const dest=field==='destination',ids=[term.id,...terms.filter(x=>x.parent===term.id).map(x=>x.id)];
    const expected=sorted(raw.trips.filter(t=>t[dest?'destinations':'pickups'].some(id=>ids.includes(id))));
    if(dest||term.id!==324)assert.deepEqual(sorted(search('',{[field]:dest?String(term.id):term.slug}).hits),expected,field+' filter '+term.slug);
    if(!dest&&term.id!==324){
      for(const query of ['desde '+term.name.es,'from '+term.name.en]){
        assert.deepEqual(sorted(search(query).hits),expected,query);
      }
    }
    if(dest&&!expected.length)continue;
    const paths=dest?term.path:areas.find(x=>x.id===term.id).path;
    const r=!dest&&C.resorts.find(x=>x.wp===term.id);
    for(const href of [paths.en,paths.es,r?'/de/excursions-from/'+r.slug+'/':'/de'+paths.en]){
      assert.deepEqual(cards(page(href)),expected,href);
      checks++;
    }
  }
}
const editor=panel({action:'editor',kind:'trip',id:raw.trips.find(t=>t.id===4627).slug});
const fresh=panel({action:'editor',kind:'trip',id:'new'});
for(const k of ['pickups','destinations']){
  const choices=fresh.fields.filter(f=>f.key.startsWith(k+'.'));
  assert.equal(choices.length,k==='pickups'?C.areas.length:C.placePages.length);
  assert(choices.every(f=>f.type==='check'&&!f.value));
  const selected=editor.fields.filter(f=>f.key.startsWith(k+'.')&&f.value).map(f=>Number(f.key.split('.')[1]));
  assert.deepEqual(selected.sort(),[...raw.trips.find(t=>t.id===4627)[k]].sort());
}
console.log('Geography OK', {trips:raw.trips.length,areas:areas.length,destinations:C.destinations.length,archives:checks,links});
