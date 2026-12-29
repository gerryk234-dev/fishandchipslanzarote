import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {loadCatalog} from '../src/lib/catalog.mjs';
import {applySchedule,applyCatalogue,copyBlocks} from '../src/lib/management.mjs';
const read=name=>JSON.parse(fs.readFileSync('src/data/'+name+'.json','utf8'));
const links=read('wordpress-schedule-links');
test('Las fechas cerradas se retiran del calendario maestro y una pausa incluye las variantes separadas',()=>{
 const raw=read('catalog'),departures=read('departures');
 const t=raw.trips.find(t=>t.bookingEs&&t.price.packages.length&&departures.trips[t.id][0].dates.length);
 const pkg=departures.trips[t.id][0],date=pkg.dates[0].date;
 const panel={days:{[t.slug]:{[pkg.id]:{[date]:{closed:true}}}}};
 applySchedule({raw,panel},departures,links);
 assert(!pkg.dates.some(d=>d.date===date));
 const ferry=raw.trips.find(r=>r.slug==='la-graciosa-express-transfer-ferry');
 panel.trip={[ferry.slug]:{paused:true}};
 applySchedule({raw,panel},departures,links);
 for(const id of [ferry.id,ferry.bookingEs.id])assert(departures.trips[id].every(p=>!p.dates.length));
});
test('La tarifa base y las salidas usan el mismo precio',()=>{
 const raw=read('catalog'),departures=read('departures');
 const t=raw.trips[0],pkg=t.price.packages[0],c=pkg.categories[0];
 const panel={trip:{[t.slug]:{['fare.'+pkg.id+'.'+c.id]:321}}};
 applyCatalogue({panel,raw,site:read('site'),categories:[],resorts:[],places:[],profiles:[],pk:{}});
 applySchedule({raw,panel},departures,links);
 assert.equal(t.price.from,321);
 assert.equal(c.price,321);
 assert.equal(departures.trips[t.id].find(p=>p.id===pkg.id).dates[0].prices.find(v=>v.id===c.id).price,321);
});
test('El editor mantiene enlaces y escapa texto',()=>{
 const page={html:{es:'<p>Texto</p><p><a href="/es/">Inicio</a></p>'}};
 copyBlocks(page,'legal',{'part.es.0':'Hola <prueba>'});
 assert.equal(page.html.es,'<p>Hola &lt;prueba&gt;</p><p><a href="/es/">Inicio</a></p>');
});
test('Una compilación no publica archivos de administración',()=>{
 assert(!fs.existsSync('dist/admin'));assert(!fs.existsSync('dist/local'));
 assert(fs.readFileSync('dist/sw.js','utf8').includes('u.pathname.startsWith("/admin")'));
 const C=loadCatalog('src/data');
 assert.equal(JSON.parse(fs.readFileSync('dist/data/finder.json')).trips.length,C.tours.length+C.enquiryTours.length);
});
test('Cada idioma de una excursión tiene sus propios campos de descripción',()=>{
 const id=read('catalog').trips[0].slug;
 const {fields}=JSON.parse(execFileSync(process.execPath,['admin/catalogue.mjs'],{
   input:JSON.stringify({action:'editor',kind:'trip',id}),encoding:'utf8'
 }));
 for(const [lang,tab] of Object.entries({es:'Español',en:'Inglés',de:'Alemán'})){
   const keys=fields.filter(f=>f.tab===tab).map(f=>f.key);
   assert(keys.includes('overview.'+lang),tab);
   assert(keys.includes('name.'+lang),tab);
   assert(keys.every(k=>k.endsWith('.'+lang)),tab);
   assert.equal(new Set(keys).size,keys.length);
 }
});
