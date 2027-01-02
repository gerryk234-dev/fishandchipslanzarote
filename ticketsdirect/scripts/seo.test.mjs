import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {changeSEO,seoRoutes} from '../src/lib/seo.mjs';
import {auditSEO} from '../admin/seo.mjs';
import {archives} from '../src/lib/archives.mjs';
import {formatDuration,loadCatalog} from '../src/lib/catalog.mjs';
import {seoPages} from '../src/content/seo-pages.mjs';
import {germanTripDetails} from '../src/content/trip-details-de.mjs';
test('Las traducciones respetan los cambios de respuesta y la edición del panel',()=>{
 const field={en:[['How far are the pickup points?', 'Meeting points tend to be within 5 to 10 minutes of walking distance if not across the road.']]};
 const q=germanTripDetails(field,'faqs');
 assert.match(q.de[0][0],/Abholpunkt/);
 const spaced=field.en.map(([q,a])=>[q,a.replace(' to ','\n to\u00a0')]);
 assert.deepEqual(germanTripDetails({en:spaced},'faqs').de,q.de);
 assert.equal(q.en,field.en);
 const altered={en:[[field.en[0][0],'Check the new meeting point.']]};
 assert.deepEqual(germanTripDetails(altered,'faqs').de,altered.en);
 const manual={...field,de:[['Frage','Antwort']]};
 assert.equal(germanTripDetails(manual,'faqs'),manual);
 assert.deepEqual(germanTripDetails({en:[['Time of Day','Morning']]},'info').de,[['Tageszeit','Vormittags']]);
});
import {germanTrips} from '../src/content/trips-de.mjs';
import {tripGuidance} from '../src/content/trip-guidance.mjs';
import {germanOverviews} from '../src/content/overview-de.mjs';
import {bookingSections,bookingQuestions} from '../src/content/booking-guides.mjs';
import {visitorSections,visitorQuestions} from '../src/content/visitor-guides.mjs';
test('Cada comparativa tiene enlaces distintos en su idioma y se publica una sola vez',()=>{
 const pages=auditSEO({}).pages;
 const byPath=new Map(pages.map(p=>[p.path,p]));
 const guides=new Map(Object.entries({...bookingSections,...visitorSections}).map(([id,[heading,,links]])=>[heading,{id,links}]));
 assert.equal(guides.size,Object.keys(bookingSections).length+Object.keys(visitorSections).length);
 const found=new Set();
 for(const p of pages){
   const html=fs.readFileSync('dist'+p.path+'index.html','utf8');
   for(const [,heading,pills] of html.matchAll(/<section class="wrap section"><h2>([^<]+)<\/h2><p>[^<]+<\/p><p class="pills">([\s\S]*?)<\/p><\/section>/g)){
     const match=guides.get(heading.replaceAll('&amp;','&'));
     if(!match)continue;
     assert(!found.has(heading),heading);
     found.add(heading);
     assert.equal(p.lang,match.id.startsWith('/es/')?'es':'en',p.path);
     const targets=[...pills.matchAll(/href="([^"]+)"/g)].map(x=>x[1]);
     assert.equal(new Set(targets).size,match.links.length,heading);
     for(const href of targets){
       assert.notEqual(href,p.path);
       assert.equal(byPath.get(href)?.lang,p.lang,href);
     }
   }
 }
 assert.equal(found.size,guides.size);
 if(!fs.existsSync('src/data/management.json')){
   const counts=new Map();
   for(const p of pages.filter(p=>p.listed)){
     const html=fs.readFileSync('dist'+p.path+'index.html','utf8');
     const answers=html.match(/<section class="trip-advice">/g)||[];
     const sections=html.match(/<section class="wrap section"><h2>[^<]+<\/h2><p>[^<]+<\/p><p class="pills">/g)||[];
     counts.set(p.path,answers.length+sections.length);
   }
   for(const [route,n] of counts)assert.equal(n,1,route);
 }
 for(const [slug,info] of Object.entries({...bookingQuestions,...visitorQuestions})){
   assert.equal(tripGuidance[slug],info);
   assert.equal(new Set(info.related).size,2,slug);
   assert(!info.related.includes(slug));
 }
});
test('Las preguntas importadas no muestran intervalos de minutos concatenados',()=>{
 if(fs.existsSync('src/data/management.json'))return;
 const pages=auditSEO({}).pages;
 for(const p of pages){
   const html=fs.readFileSync('dist'+p.path+'index.html','utf8');
   assert.doesNotMatch(html,/\b(?:1520|3035) (?:minutes|minutos)\b/i,p.path);
   assert.doesNotMatch(html,/16:0017:00/,p.path);
   assert.doesNotMatch(html,/potable water.{0,70}erupt again|agua potable.{0,90}erupción|safe from ear infections|a salvo de infecciones de oído/i,p.path);
   if(p.id.includes('/sea-trekkin/'))assert.doesNotMatch(html,/\b45\s*(?:-|y |minutes|minutos|Minuten)/i,p.path);
   if(/\/(?:aquapark-costa-teguise|aqualava-playa-blanca)\//.test(p.id)){
     assert.doesNotMatch(html,/(?:from|desde) (?:Costa Teguise|Playa Blanca)[^<\n]{0,40}\b35(?:€|<)|around 4€ in a taxi|a unos 4€ en taxi/i,p.path);
     assert.match(html,/taxi company|compañía de taxis|Taxiunternehmen/,p.path);
   }
   if(p.id.includes('boat-cruise-watersports/')||p.id.includes('crucero-en-barco-deportes-acuaticos/')){
     assert.doesNotMatch(html,/Marina Rubicón|SEO Optimized Description/i,p.path);
   }
 }
});
test('Cada excursión tiene un resumen propio en alemán',()=>{
 const overviews=Object.values(germanOverviews);
 assert.deepEqual(Object.keys(germanOverviews),Object.keys(germanTrips));
 assert.equal(new Set(overviews).size,overviews.length);
 if(fs.existsSync('src/data/management.json'))return;
 const pages=auditSEO({}).pages.filter(p=>p.lang==='de');
 for(const [id,summary] of Object.entries(germanOverviews)){
   const page=pages.find(p=>p.title===germanTrips[id][0]);
   assert(page && summary.length>120 && !/[<>]/.test(summary),id);
   const html=fs.readFileSync('dist'+page.path+'index.html','utf8');
   assert(html.includes('<p>'+summary.replaceAll('&','&amp;')+'</p>'),page.path);
   assert(!html.includes('SEO Optimized Description'),page.path);
 }
});
test('Las fichas alemanas tienen textos propios y se mantienen fuera del sitemap',()=>{
 const pages=auditSEO({}).pages.filter(p=>p.lang==='de');
 assert.equal(pages.filter(p=>p.listed).length,0);
 const defaults=Object.values(germanTrips);
 assert.equal(new Set(defaults.map(([name])=>name)).size,defaults.length);
 for(const [name,description] of defaults){
   assert(name.length<=65&&description.length>=70&&description.length<=160,name);
   if(!fs.existsSync('src/data/management.json')){
     assert(pages.some(x=>x.h1===name&&x.title===name&&x.description===description),name);
   }
 }
});
test('Las respuestas traducidas se muestran completas y coinciden con FAQPage',()=>{
 if(fs.existsSync('src/data/management.json'))return;
 const pages=auditSEO({}).pages.filter(p=>p.lang==='de');
 const catalog=loadCatalog('src/data');
 const esc=text=>text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 let count=0;
 for(const trip of [...catalog.tours,...catalog.enquiryTours]){
   const page=pages.find(p=>p.title===trip.name.de);
   assert(page,trip.slug);
   const html=fs.readFileSync('dist'+page.path+'index.html','utf8');
   const faqs=[...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)]
     .map(m=>JSON.parse(m[1])).filter(x=>x['@type']==='FAQPage').flatMap(x=>x.mainEntity);
   for(const [i,[q,a]] of trip.faqs.de.entries()){
     const [original,answer]=trip.faqs.en[i];
     if(q===original&&a===answer)continue;
     count++;
     assert(html.includes('<summary>'+esc(q)+'</summary><p>'+esc(a)+'</p>'),page.path+' '+q);
     assert(faqs.some(x=>x.name===q&&x.acceptedAnswer?.text===a),page.path+' '+q);
   }
 }
 assert(count>0);
});
test('Cada respuesta editorial visible coincide con FAQPage y enlaza en su idioma',()=>{
 const pages=auditSEO({}).pages;
 let count=0;
 for(const page of pages){
   const html=fs.readFileSync('dist'+page.path+'index.html','utf8');
   const part=html.split('<section class="trip-advice">')[1]?.split('</section>')[0];
   if(!part)continue;
   count++;
   const faq=[...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map(m=>JSON.parse(m[1])).find(x=>x['@type']==='FAQPage');
   if(page.types.length)assert(faq?.mainEntity.some(x=>part.includes('<h2>'+x.name+'</h2><p>'+x.acceptedAnswer.text+'</p>')),page.path);
   for(const [,url] of part.matchAll(/href="([^"]+)"/g))assert(pages.some(x=>x.path===url&&x.lang===page.lang),url);
 }
 if(!fs.existsSync('src/data/management.json'))assert.equal(count,2*Object.keys(tripGuidance).length);
});
test('Las duraciones públicas respetan los minutos, límites y packs de días',()=>{
 const trips=[0.5,1,2,4,7,null].map((hours,id)=>({id,hours,taxonomies:{duration:[327],difficulty:[]},languages:[],duration:{unit:id===5?'days':'hours'}}));
 const groups=archives({terms:{activities:[],location:[]},trips});
 const ids=id=>Array.from(groups.find(a=>a.field==='duration'&&a.id===id).ids);
 assert.deepEqual(ids(327),[0,1]);
 assert.deepEqual(ids(325),[1,2,3]);
 assert.deepEqual(ids(326),[3,4]);
 assert.equal(formatDuration('es',{duration:{period:0,minutes:20,unit:'hours'}}),'20 min');
});
test('Los valores editoriales son únicos por página y cumplen los límites del panel',()=>{
 const entries=Object.values(seoPages);
 for(const i of [0,1])assert.equal(new Set(entries.map(row=>row[i])).size,entries.length);
 for(const [path,[title,description]] of Object.entries(seoPages)){
   assert(title.length<=65 && description.length>=70 && description.length<=165,path);
 }
});
const a='/trip/first/',b='/trip/second/';
const inv={pages:['/',a,b,'/es/trip/first/'].map(id=>({id,path:id,lang:id.startsWith('/es/')?'es':'en',listed:true}))};
test('Rechaza colisiones, servicios, rutas externas y enlaces de otro idioma',()=>{
 for(const changes of [{slug:'second'},{aliases:['/api/bad/']},{slug:'../x'},{canonical:'/es/trip/first/'},{canonical:b,noindex:true},{aliases:['//web.com/']},{links:[{text:'X',path:'/es/trip/first/'}]},{title:'<script>'}]){
   assert.throws(()=>changeSEO({},{id:a,changes},inv));
 }
 assert.throws(()=>changeSEO({},{id:'/',changes:{slug:'home'}},inv));
 assert.throws(()=>changeSEO({},{id:a,changes:{slug:'new'}},inv,true));
});
test('Cambia varias veces de ruta con 301 directas y mantiene enlaces externos',()=>{
 const panel={},inventory=structuredClone(inv);
 changeSEO(panel,{id:a,changes:{slug:'next'}},inventory);
 inventory.pages[1].path='/trip/next/';
 changeSEO(panel,{id:a,changes:{slug:'final'}},inventory);
 const s=seoRoutes(panel.seo);
 assert.equal(s.resolve(a),'/trip/final/');
 assert.equal(s.resolve('/trip/next/'),'/trip/final/');
 assert.equal(s.rewrite('href="/trip/first/?x"'), 'href="/trip/final/?x"');
 assert.equal(s.rewrite('href="https://other.example/trip/first/"'),'href="https://other.example/trip/first/"');
 assert.equal(s.rewrite('<loc>https://excursionsticketsdirect.com/trip/first/</loc>'),'<loc>https://excursionsticketsdirect.com/trip/final/</loc>');
});
test('Excluye canonical alternativa y noindex de hreflang',()=>{
 for(const rule of [{noindex:true},{canonical:b}]){
   const s=seoRoutes({[a]:rule});
   assert.deepEqual(s.alternate({en:a,es:'/es/'}),{es:'/es/'});
 }
});
test('Auditoría del HTML servido, sin exposición de estadísticas privadas',()=>{
 const {pages}=auditSEO(fs.existsSync('src/data/management.json')?JSON.parse(fs.readFileSync('src/data/management.json')):{});
 assert.ok(pages.filter(p=>p.listed).length>450);
 assert.ok(pages.every(p=>p.lang!=='de'||!p.listed));
 assert.ok(!fs.existsSync('dist/data/seo-search.json'));
 assert.ok(pages.every(p=>!p.issues.includes('JSON-LD inválido')));
});
test('Solo una compra real pagada con consentimiento y sin datos del comprador',()=>{
 const events={},window={},document={referrer:'',addEventListener:(name,fn)=>events[name]=fn,createElement:()=>({}),head:{append(){},appendChild(){}},cookie:''};
 vm.runInNewContext(fs.readFileSync('src/assets/consent.js','utf8'),{window,document,location:{origin:'https://excursionsticketsdirect.com',pathname:'/'},setTimeout:f=>f()});
 const paid={reference:'QA-TEST',total:32,mode:'live',state:'paid',email:'private',items:[{name:'Tour',pkgName:'AM'}]};
 const purchases=()=>window.dataLayer.filter(x=>x[1]==='purchase');
 window.tdPurchase(paid);assert.equal(purchases().length,0);
 window.getCkyConsent=()=>({isUserActionCompleted:true,categories:{analytics:true}});
 events.cookieyes_banner_load();
 window.tdPurchase({...paid,mode:'demo'});window.tdPurchase({...paid,state:'review'});assert.equal(purchases().length,0);
 window.tdPurchase(paid);window.tdPurchase(paid);assert.equal(purchases().length,1);
 assert.ok(!JSON.stringify(purchases()).includes('private'));
});

import {toHtaccess} from '../src/lib/redirects.mjs';

test('La migración consolida protocolo, dominio y ruta sin desviar el cPanel temporal',()=>{
 const opts={BOOK:'https://excursionsticketsdirect.com',rows:[['/old-tour/','/trip/current/']]};
 const release=toHtaccess(opts);
 const preview=toHtaccess({...opts,preview:true});
 const legacy='RewriteRule "^old-tour/?$" "https://excursionsticketsdirect.com/trip/current/" [R=301,L,NE]';
 assert(release.includes(legacy));
 assert(release.indexOf(legacy)<release.indexOf('RewriteCond %{HTTPS}'));
 assert(release.includes('RewriteCond %{THE_REQUEST}'));
 assert(release.includes('RewriteCond %{REQUEST_FILENAME}/index.html -f'));
 assert(!release.includes('https://%{HTTP_HOST}'));
 assert(preview.includes('RewriteRule "^old-tour/?$" "/trip/current/" [R=301,L,NE]'));
 assert(!preview.includes('https://'));
});

test('La guía de buggies conserva los enlaces a sus apartados importados',()=>{
 const id='/lanzarote-buggy-tour-the-ultimate-off-road-adventure/';
 const page=auditSEO({}).pages.find(p=>p.id===id||p.path===id||p.path.endsWith(id));
 assert(page);
 const html=fs.readFileSync('dist'+page.path+'index.html','utf8');
 const anchors=[...html.matchAll(/<h[2-6]\b[^>]*id="elementor-toc__heading-anchor-(\d+)"/g)].map(m=>Number(m[1]));
 assert(anchors.length>=5);
 assert.deepEqual(anchors,anchors.map((_,i)=>i));
});

import {services} from '../src/lib/legacy-service.mjs';
test('Los enlaces antiguos conservan su servicio sin exponer datos al índice ni al carrito',()=>{
 const rules=fs.readFileSync('dist/.htaccess','utf8');
 const sitemap=fs.readFileSync('dist/sitemap.xml','utf8');
 const entries=[...services,['/book/'],['/es/reservar/'],['/es/lista-de-deseos/'],['/gsim-europe-clients/'],['/es/clientes-de-gsim-europa/']];
 for(const [path,lang,kind] of entries){
   assert(!sitemap.includes('<loc>https://excursionsticketsdirect.com'+path+'</loc>'),path);
   const html=fs.readFileSync('dist'+path+'index.html','utf8');
   assert.match(html,/<meta name="robots" content="noindex/);
   assert(!html.includes('<link rel="alternate" hreflang='),path);
   if(!kind)continue;
   assert(!rules.includes('RewriteRule "^'+path.slice(1)+'?$"'),path);
   assert(html.includes('<html lang="'+lang+'">'));
   assert(html.includes('name="referrer" content="no-referrer"'));
   assert(!html.includes('consent.js')&&!html.includes('app.js'));
   assert.equal(html.includes('/admin/?legacy'),kind==='tickets');
   assert.equal(html.includes('/assets/second-trip.js'),kind==='dates');
 }
});

test('El nombre público de cada excursión coincide con el encabezado sin modificar su identidad comercial',()=>{
 const routes=JSON.parse(fs.readFileSync('dist/data/seo-routes.json','utf8'));
 let checked=0;
 for(const [,path,lang] of routes){
   if(lang!=='es')continue;
   const html=fs.readFileSync('dist'+path+'index.html','utf8');
   const trip=[...html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)]
     .map(m=>JSON.parse(m[1])).find(node=>node['@id']?.endsWith('#trip'));
   if(!trip?.alternateName)continue;
   const h1=html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1].replace(/<[^>]*>/g,'').trim();
   assert.equal(h1,trip.name.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'),path);
   assert.notEqual(trip.name,trip.alternateName,path);
   checked++;
 }
 assert(checked>0);
});

test('La portada anticipa solo la imagen inicial y respeta la rotación', () => {
  const source = fs.readFileSync('src/lib/hero-start.js','utf8');
  function start(previous, blocked = false, featured = false, remember = true) {
    const script = {dataset:{slides:JSON.stringify([['a','/a.webp'],['b','/b.webp']])},hasAttribute:()=>featured};
    const hints = [], storage = {
      getItem: key => key === 'td_rotation_allowed' ? (remember ? 'yes' : 'no') : previous,
      setItem: (key,value) => { previous = value; }
    };
    const window = blocked ? {} : {localStorage:storage};
    const document = {currentScript:script, createElement:()=>({}), head:{append:hint=>hints.push(hint)}};
    vm.runInNewContext(source,{document,window,localStorage:window.localStorage,history:{state:{experience:0}}});
    assert.equal(hints.length,1);
    assert.deepEqual(hints[0],{rel:'preload',as:'image',fetchPriority:'high',href:script.selection.current?'/b.webp':'/a.webp'});
    return hints[0].href;
  }
  assert.equal(start(null), '/a.webp');
  assert.equal(start('removed'), '/a.webp');
  assert.equal(start('a'), '/b.webp');
  assert.equal(start('b'), '/a.webp');
  assert.equal(start(null,true), '/b.webp');
});

test('Los horarios y las preguntas de cada salida concuerdan en los tres idiomas',()=>{
  const catalog=loadCatalog('src/data');
  const trips=new Map([...catalog.tours,...catalog.enquiryTours].map(t=>[t.id,t]));
  assert.equal(trips.get(4466).hours,7);
  for(const trip of trips.values()) for(const lang of ['en','es']){
    assert.doesNotMatch(JSON.stringify([trip.includes[lang],trip.faqs[lang],trip.details?.[lang]?.highlights,trip.details?.[lang]?.customTabs]),/\b(?:1[3-9]|2[0-3]):[0-5]\d PM\b/);
  }
  for(const lang of ['en','es','de']){
    for(const id of [4385,4469]){
      const trip=trips.get(id);
      assert.equal(trip.hours,5);
      assert.doesNotMatch(JSON.stringify(trip.faqs[lang]),/17:00/);
    }
    for(const id of [4472,4484]){
      const trip=trips.get(id);
      const ferry=trip.faqs[lang].filter(([,a])=>/35 (?:minut|Minut)/i.test(a));
      assert.equal(ferry.length,1);
      assert.doesNotMatch(JSON.stringify(trip.faqs[lang]),/35-40|30-35|Covid/i);
    }
    for(const id of [4513,4527]){
      const trip=trips.get(id);
      assert.equal(trip.hours,2.5);
      assert.match(formatDuration(lang,trip),/30/);
      assert.doesNotMatch(JSON.stringify([trip.includes[lang],trip.faqs[lang]]),/80%|16:00|picnic|si desea nadar|desire to swim/i);
    }
  }
  for(const id of [6096,4729,4745,4747])assert.equal(trips.get(id).faqs.de.filter(([q],i)=>q===trips.get(id).faqs.en[i][0]).length,0);
});

test('El repaso del catálogo conserva respuestas y duraciones personalizadas',async()=>{
  const {reviewTourCopy}=await import('../src/lib/tour-copy.mjs');
  const trip={id:4472,hours:3,faqs:{en:[['How long is the ferry to La Graciosa?','Updated by the operator.'],['How long is the ferry to La Graciosa?','The ferry takes around 30-35 minutes to reach La Graciosa and back.']]}};
  const copy=structuredClone(trip);
  reviewTourCopy(trip);
  assert.deepEqual(trip,copy);
});

test('Los packs y la ruta de motos de agua no mezclan las condiciones de conductor y pasajero',()=>{
  const catalog=loadCatalog('src/data');
  const trips=new Map([...catalog.tours,...catalog.enquiryTours].map(t=>[t.id,t]));
  for(const id of [4605,5769,5933]){
    const t=trips.get(id);
    const copy=JSON.stringify([t.faqs,t.excludes,t.details.en.customTabs,t.details.es.customTabs]);
    assert.doesNotMatch(copy,/70 mph|under the parent|supervisión de los padres|Drivers must (?:have|be) at least 16|conductores deben tener al menos 16|let go to break|soltar para romper|tener al menos 7 años|Passengers must be at least 7/i);
    assert.match(copy,/jet ski driver is 18/);
    assert.match(copy,/La plaza de pasajero no autoriza a conducir/);
    assert.match(copy,/passenger booking does not authorise/);
  }
  assert.equal(trips.get(4605).minAge,null);
  assert.equal(trips.get(4605).faqs.de.filter(([q],i)=>q===trips.get(4605).faqs.en[i][0]).length,0);
  for(const id of [4567,4677,5933])assert.doesNotMatch(JSON.stringify(trips.get(id).faqs),/no (?:hay )?tiburones|no sharks|never been any shark|dont have sharks/i);
});

test('El catálogo no promete un porcentaje de avistamiento en salidas o packs',()=>{
  const catalog=loadCatalog('src/data');
  for(const trip of [...catalog.tours,...catalog.enquiryTours]){
    const copy=JSON.stringify([trip.includes,trip.faqs]);
    assert.doesNotMatch(copy,/80\s*%[^.]{0,80}(?:dolphin|delfines|ballenas|whales)/i);
    if([4505,4513,4527,5766,5780,5793].includes(trip.id)){
      assert.match(copy,/sightings of wild animals cannot be guaranteed/);
      assert.match(copy,/no se puede garantizar el avistamiento/);
    }
  }
});

test('El catálogo de referencia tiene todas las FAQ de excursiones en alemán',()=>{
  if(fs.existsSync('src/data/management.json'))return;
  const catalog=loadCatalog('src/data');
  const trips=[...catalog.tours,...catalog.enquiryTours];
  let total=0;
  for(const trip of trips){
    assert.equal(trip.faqs.de.length,trip.faqs.en.length,trip.slug);
    const seen=new Set();
    for(const [i,[q,a]] of trip.faqs.de.entries()){
      assert(q.trim()&&a.trim(),trip.slug);
      assert.notEqual(q,trip.faqs.en[i][0],trip.slug+' '+q);
      assert.notEqual(a,trip.faqs.en[i][1],trip.slug+' '+q);
      assert(!seen.has(q),trip.slug+' '+q);
      seen.add(q);
      total++;
    }
  }
  assert(total>=1057);
});

test('El texto alemán depende de la actividad y respeta los cambios del editor',()=>{
  const question=['How long is the trekking?','The hike lasts for approximately 2 hours, and we cover 8 km at a moderate pace.'];
  const source={en:[question]};
  assert.match(germanTripDetails(source,'faqs',4688).de[0][1],/acht Kilometer/);
  assert.deepEqual(germanTripDetails(source,'faqs',4694).de,source.en);
  const updated={en:[[question[0],'The operator has changed the route.']]};
  assert.deepEqual(germanTripDetails(updated,'faqs',4688).de,updated.en);
  const custom={...source,de:[['Wie lange?','Neue Strecke.']]};
  assert.equal(germanTripDetails(custom,'faqs',4688),custom);
});

test('Las preguntas de temporada, acceso y duración coinciden con la ficha y no inventan tarifas',()=>{
  if(fs.existsSync('src/data/management.json'))return;
  const catalog=loadCatalog('src/data');
  const byId=new Map([...catalog.tours,...catalog.enquiryTours].map(t=>[t.id,t]));
  for(const lang of ['en','es','de']){
    const faq=id=>JSON.stringify(byId.get(id).faqs[lang]);
    assert.doesNotMatch(faq(4756),/7\s*(?:€|euros)|€7/);
    assert.doesNotMatch(faq(4671),/35 50|perfectly safe|perfectamente seguro/);
    assert.doesNotMatch(faq(9171),/13:30|easy access ramp to hop/);
    assert.doesNotMatch(faq(4677),/kick with your legs|patadas con las piernas/);
    assert.doesNotMatch(faq(4694),/\b8 km\b/);
    assert.doesNotMatch(JSON.stringify(byId.get(4651).details[lang].customTabs),/2030 [Mm]in|4045 [Mm]in/);
    assert.doesNotMatch(JSON.stringify(byId.get(4671).details[lang].customTabs),/Minimum age 8|Edad mínima: 8/);
  }
  assert.match(JSON.stringify(byId.get(4694).faqs.de),/neun Kilometer/);
  assert.match(JSON.stringify(byId.get(4671).faqs.de),/zweijährigen Kind/);
});
