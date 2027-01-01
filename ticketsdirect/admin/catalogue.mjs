import {confirmedSeason,openDays,seasonText} from '../src/lib/aquapark-season.mjs';
import {publishFiles} from '../src/lib/publish-preview.mjs';
import fs from 'node:fs';
import {templates,checkTemplates,initialPlan,checkPlan} from '../src/lib/fares.mjs';
import {tripVideos, validateVideos} from '../src/lib/trip-videos.mjs';
import {randomUUID,createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {loadCatalog,formatDuration} from '../src/lib/catalog.mjs';
import {applyPages,applySchedule,copyBlocks,galleryPhotos} from '../src/lib/management.mjs';
import {heroCatalogue,heroEditor,saveHero} from '../src/lib/hero-editor.mjs';
import {experiences} from '../src/content/experiences.mjs';
import {guides} from '../src/content/guides.mjs';
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const data=f=>read('src/data/'+f+'.json');
const C=loadCatalog('src/data'), panel=C.panel;
const rows=[...C.tours,...C.enquiryTours], links=data('wordpress-schedule-links');
const file='src/data/management.json', privateDir='local/datos', history=privateDir+'/historial';
const rev=()=>createHash('sha256').update(fs.existsSync(file)?fs.readFileSync(file):'{}').digest('hex');
const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Atlantic/Canary'});
const pages={experiences,guides,reviews:data('reviews'),promo:data('promo'),posts:data('posts').posts,
  reels:data('reels').items,legalPages:data('legal').pages};
applyPages(panel,pages);
const carousel=heroCatalogue(C,experiences);
const departures=data('departures');
applySchedule(C,departures,links);
const options=list=>list.map(x=>[x.slug,x.name.es||x.name]);
const cats=C.categories.filter(c=>!c.secondary).map(c=>[c.wp,c.name.es]);
import {destinationTree} from '../src/lib/destination-tree.mjs';
const tree=destinationTree(C);
const groups={
  standards:[{id:'main',name:'Tarifas estándar y extras'}],
  categories:C.categories,...tree,offices:C.offices,
  hero:carousel.slides,guides,posts:pages.posts,reels:pages.reels,legal:pages.legalPages,
  site:[C.site],promo:[pages.promo],trip:rows,
  review:Object.entries(panel.review||{}).map(([id,e])=>({...e,id})),
  pickup:Object.entries(panel.pickup||{}).map(([id,e])=>({...e,id}))
};
const key=x=>String(x.slug?.en||x.slug||x.id||'main');
function info(kind,x){
 const id=key(x);
 if(kind==='hero')return {id,label:carousel.options.get(id).name,image:x.src,hint:x.es[0]+' · '+x.es[1]};
 if(Object.hasOwn(tree,kind)){
   const {label,city,zone,wp,ref}=x;
   const parent=tree.cities.find(c=>c.id===city).label;
   const area=tree.resorts.find(z=>z.id===zone)?.label;
   const trail=kind==='cities'?'':kind==='places'?parent+' › '+area:parent;
   const count=kind==='cities'?tree.resorts.filter(z=>z.city===id).length:tree.places.filter(d=>d.zone===id).length;
   const field=kind==='resorts'?'pickups':'destinations';
   const related=kind==='cities'?[]:rows.filter(t=>t[field].includes(wp));
   const total=tree.places.filter(d=>d.city===id).length;
   const hint=kind==='cities'?total+(total===1?' destino':' destinos'):
     kind==='resorts'&&!wp&&!ref?'Zona de clasificación':related.length+' asignaciones directas';
   return {id,label,city,zone,wp,ref,trail,hint,count,image:related[0]?.images[0]?.thumb};
 }
 const label=x.name?.es||x.name||x.title?.es||(Array.isArray(x.es)&&x.es[1])||x.es?.title||x.es||x.author||x.code||'Anuncio de promoción';
 const hint=x.streetAddress||x.meta?.es||x.description?.es||x.text?.es||x.text||x.address||x.es?.meta||'';
 const image=x.image?.src||x.src||C.tourBy[x.tour]?.images[0]?.thumb;
 return {id,label,hint:typeof hint==='string'?hint.slice(0,120):'',image,disabled:x.disabled};
}
const valid=(condition,message='Revisa los datos del formulario.')=>{if(!condition)throw Object.assign(Error(message),{safe:true})};
const unlinked=t=>t.bookingEs?.price.packages.filter(s=>!links.packages[s.id])||[];
const schedule=t=>[...(departures.trips[t.id]||[]),...(departures.trips[t.bookingEs?.id]||[]).filter(pkg=>unlinked(t).some(s=>s.id===pkg.id))].map(pkg=>{
 const es=t.bookingEs?.price.packages.find(s=>links.packages[s.id]===pkg.id);
 const translated=unlinked(t).find(s=>s.id===pkg.id);
 const definition=translated||t.packages.find(s=>s.id===pkg.id);
 const suffix=definition?.transferOnly?' · Con transporte':definition?.transferId?' · Sin transporte':'';
 const name=es?.name||(translated?'ES · '+translated.name:(t.bookingEs?'EN/DE · ':'')+(t.packages.find(x=>x.id===pkg.id)?.name||'Estándar'));
 const dates=pkg.dates.filter(d=>d.date>=today).map(d=>[d.date,d.seatsLeft,d.times.map(s=>s.start),d.times.map(s=>s.seatsLeft),!!(d.seatsLeft===0||/closed|unavailable|sold.out|cancelled/i.test(d.status||'')||d.times.length&&d.times.every(s=>s.seatsLeft===0)),!!d.localAllocation]);
 const minimum=(translated||t.packages.find(s=>s.id===pkg.id))?.minTravellers||1;
 const translations=t.bookingEs?.price.packages.filter(s=>links.packages[s.id]===pkg.id).map(s=>s.id)||[];
 return {id:pkg.id,name:name+suffix,dates,minimum,translations,blocked:!!definition?.blocked||links.packagesOnRequest.includes(pkg.id),changes:panel.days?.[t.slug]?.[pkg.id]||{}};
});
function snapshot(){
 const trips=rows.map(t=>({id:t.id,slug:t.slug,name:t.name.es,en:t.name.en,ref:t.bookingRules.code||t.id,photo:t.images[0]?.thumb,price:t.price,
   cat:C.catBy[t.cat].name.es,duration:formatDuration('es',t),url:t.path.es||t.path.en,paused:!!panel.trip?.[t.slug]?.paused,
   cutoff:Number(t.bookingRules.cutoff?.period||0),packages:schedule(t),popularity:t.popularity}));
 return {version:rev(),today,imported:departures.importedAt,trips,
    templates:templates(panel),media:panel.media||[],sections:Object.fromEntries(Object.entries(groups).filter(([k])=>k!=='trip').map(([k,list])=>[k,list.map(x=>info(k,x))])),
    log:panel.log||[],promo:pages.promo.active,offices:C.offices.length};
}
const plain=s=>String(s||'').replace(/<\/(p|h\d|li)>|<br\s*\/?>/gi,'\n').replace(/<[^>]*>/g,'').replaceAll('&amp;','&').replaceAll('&nbsp;',' ').trim();
const lang={es:'Español',en:'Inglés',de:'Alemán'};
import {frameEditor,saveFrame} from '../src/lib/hero-framing.mjs';
function frameTarget(id){
 const [,scope,slug,...rest]=id.split('/');
 valid(!rest.length&&slug&&scope);
 const slides=scope==='home'?carousel.slides:null;
 return [panel,scope,slides?.find(x=>x.slug===slug)];
}
function editor(kind,id){
 if(kind==='hero'&&typeof id==='string'&&id.startsWith('@frame/'))return {...frameEditor(...frameTarget(id)),version:rev()};
 if(kind==='hero'&&id==='@carousel')return {...heroEditor(carousel),version:rev()};
 valid(Object.hasOwn(groups,kind));
 const fresh=id==='new'&&['trip','review','pickup','cities','resorts'].includes(kind);
 const x=fresh?{}:groups[kind].find(t=>key(t)===id);
 valid(x,'No se ha encontrado la ficha.');
 let tab='General';
 const fields=[], add=(key,label,value='',type='text',extra={})=>fields.push({key,label,value:value??'',type,tab,...extra});
 const text=(key,label,value,required=true)=>add(key,label,value,'text',{required});
 const num=(key,label,value,min=0,max=100000,step=.01)=>add(key,label,value,'number',{required:true,min,max,step});
 const select=(key,label,value,options)=>add(key,label,value,'select',{options,required:true});
 const multi=(field,title,area=false)=>{for(const l of Object.keys(lang)){
    if(l==='de'&&['posts','legal'].includes(kind))continue;
    tab=lang[l];add(field+'.'+l,title,(x.page||x)[field]?.[l],area?'area':'text',{required:l!=='de'&&!!(x.page||x)[field]?.[l]});
 }};
 const images=(list,selected)=>add('cover','Imagen principal',selected,'image',{options:[...new Map([...(panel.media||[]),...list].map(i=>[i.src,i.thumb||i.src]))],required:true});
 if(kind==='cities'){
    text('name','Nombre de la ciudad',x.label);
 }else if(kind==='standards'){
    add('templates','Tarifas estándar',templates(panel),'templates');
 }else if(kind==='trip'&&fresh){
    text('es','Nombre en español');text('en','Nombre en inglés');text('slug','URL corta (letras, números y guiones)');
    select('category','Categoría',cats[0][0],cats);num('deposit','Anticipo (%)',30,0.01,100);num('hours','Duración en horas',2,.01,72);
    add('introEs','Descripción en español','','area',{required:true});add('introEn','Descripción en inglés','','area',{required:true});
    tab='Fotografía';images(rows.map(t=>t.images[0]).filter(Boolean),'');
    tab='Tarifas';add('pricing','Tarifas y extras',initialPlan(panel),'pricing');
 }else if(kind==='trip'){
    const e=panel.trip?.[id]||{};
    add('paused','Pausar las ventas y conservar la ficha',e.paused||false,'check');
    select('category','Categoría principal',C.catBy[x.cat].wp,cats);
    num('hours','Duración en horas',x.hours||0,0,720,.0001);num('age','Edad mínima (0 si no se indica)',Number(x.minAge)||0,0,120,1);
    num('cutoff','Antelación mínima en días',x.bookingRules.cutoff?.period||0,0,365,1);
    tab='Tarifas';
    select('rule','Tipo de anticipo',x.payment?.type||'percent',[['percent','Porcentaje'],['per-traveller','Euros por unidad'],['per-booking','Euros por reserva']]);
    num('deposit','Importe del anticipo',x.payment?.value||0,0.01);
    add('pricing','Tarifas y extras',C.raw.trips.find(t=>t.id===x.id).farePlans,'pricing');
    tab='Galería';
    const gallery=galleryPhotos(x,panel);
    images(gallery,x.images[0]?.src);
    const order=gallery.map(i=>i.src);
    fields.at(-1).gallery=order;
    add('photoOrder','Orden de las fotos',order,'order');
    const original=C.raw.trips.find(t=>t.id===x.id);
    for(const l of Object.keys(lang)){
      tab=lang[l];text('name.'+l,'Nombre de la excursión',original.name[l],l!=='de');
      add('overview.'+l,'Descripción · texto por párrafos',plain(original.overview[l]),'area');
      for(const [k,label] of [['includes','Incluye'],['excludes','No incluye']])add(k+'.'+l,label+' · una línea por elemento',original[k][l]?.join('\n'),'area');
      add('itinerary.'+l,'Itinerario · título | explicación por línea',original.itinerary[l]?.map(i=>i.title+' | '+(i.text||'')).join('\n'),'area');
      add('faqs.'+l,'Preguntas frecuentes · pregunta | respuesta por línea',original.faqs[l]?.map(pair=>pair.join(' | ')).join('\n'),'area');
      text('title.'+l,'Título SEO',original.seo[l]?.title,false);
      add('description.'+l,'Descripción SEO',original.seo[l]?.description,'area');
    }
 }else if(['categories','resorts','places'].includes(kind)){
    if(kind==='resorts'){
      if(fresh||(!x.wp&&!x.ref))text('zoneName','Nombre de la zona',x.label);
      select('city','Ciudad',x.city||'',[['','Selecciona la ciudad'],...tree.cities.map(c=>[c.id,c.label])]);
    }
    if(kind==='places'){
      select('zone','Zona turística',x.zone,tree.resorts.map(z=>[z.id,z.label]));
    }
    if(kind!=='categories'&&!x.page)return {fields,title:x.label||'Nueva zona turística'};
    if(kind==='categories')multi('name','Nombre');
    multi('h1','Título principal');multi('meta','Descripción SEO',true);multi('intro','Introducción',true);
    if(kind==='places'){
      const d=C.destTerm[x.wp];
      for(const l of Object.keys(lang)){
        tab=lang[l];
        add('body.'+l,'Sobre el destino · texto por párrafos',panel.places?.[id]?.['body.'+l]??plain(d.description[l]||d.description.en),'area');
      }
    }
 }else if(kind==='offices'){
    for(const [k,label] of Object.entries({name:'Nombre',phone:'Teléfono',streetAddress:'Dirección',locality:'Localidad',postalCode:'Código postal'}))text(k,label,x[k]);
    add('mapsUrl','Google Maps',x.mapsUrl,'url');for(const k of ['opens','closes'])add(k,k==='opens'?'Apertura':'Cierre',x.hours?.[k],'time',{required:true});
 }else if(kind==='promo'){
    add('active','Mostrar el anuncio',x.active,'check');text('code','Código',x.code,false);num('percent','Descuento anunciado (%)',x.percent,1,100);add('expires','Último día',x.expires,'date');multi('text','Texto con {percent} y {code}',true);
 }else if(kind==='site'){
    for(const [k,title] of Object.entries({name:'Nombre comercial',shortName:'Nombre corto',phone:'Teléfono',whatsapp:'WhatsApp con prefijo, solo dígitos'}))text(k,title,x[k]);
    add('email','Correo electrónico',x.email,'email',{required:true});tab='Redes sociales';for(const [k,v] of Object.entries(x.social))add('social.'+k,k,v,'url',{required:true});
 }else if(kind==='hero'){
    for(const l of Object.keys(lang)){tab=lang[l];x[l].forEach((v,i)=>add(l+'.'+i,['Etiqueta','Excursión','Titular','Destacado','Descripción','Botón'][i],v,i===4?'area':'text',{required:true}))}
 }else if(kind==='guides'){
    for(const l of Object.keys(lang)){tab=lang[l];for(const k of ['title','h1','meta','lead'])add(k+'.'+l,({title:'Título SEO',h1:'Encabezado',meta:'Descripción SEO',lead:'Introducción'})[k],x[l]?.[k],k==='lead'||k==='meta'?'area':'text')}
 }else if(['posts','reels','legal'].includes(kind)){
    multi('title','Título');if(kind==='posts'){multi('seoTitle','Título SEO');multi('description','Descripción SEO',true)}
 }else if(kind==='review'){
    text('author','Autor',x.author);text('source','Fuente',x.source);select('lang','Idioma',x.lang||'es',Object.entries(lang));num('rating','Puntuación',x.rating||5,1,5,1);
    add('text','Reseña original',x.text,'area',{required:true});add('disabled','Ocultar reseña',!!x.disabled,'check');
 }else if(kind==='pickup'){
    text('es','Nombre en español',x.es);text('en','Nombre en inglés',x.en);text('address','Dirección',x.address);
    select('kind','Tipo',x.kind||'pickup',[['pickup','Recogida'],['meeting','Punto de encuentro']]);
    select('tour','Excursión',x.tour,options(rows));select('resort','Zona',x.resort,options(C.areas.map(a=>({...a,name:a.name.es||a.name}))));
    add('time','Hora (opcional)',x.time,'time');num('lat','Latitud',x.lat,-90,90,.000001);num('lng','Longitud',x.lng,-180,180,.000001);
    add('disabled','Ocultar punto',!!x.disabled,'check');
 }
 if(['posts','guides','legal'].includes(kind)){
    for(const block of copyBlocks(x,kind)){
      tab=lang[block.key.split('.')[1]];
      add(block.key,block.label,block.text,'area',{required:true});
    }
 }
 if(kind==='trip'){
   for(const [field,heading,terms] of [['pickups','Zonas turísticas',C.raw.terms.location],['destinations','Destinos',C.raw.terms.destination]]){
     tab=heading;
     for(const term of [...terms].sort((a,b)=>a.name.es.localeCompare(b.name.es,'es'))){
       add(field+'.'+term.id,term.name.es,!!x[field]?.includes(term.id),'check');
     }
   }
 }
 if(kind==='trip'){
   tab='Vídeos';
   add('videos','Vídeos de la excursión',fresh?[]:tripVideos(x,panel,pages.reels),'videos');
 }
 return {fields,title:fresh?'Nuevo registro':info(kind,x).label};
}

function parseField(f,input){
  const reject='Revisa «'+f.label+'».';
  if(f.type==='templates')return checkTemplates(input,f.value);
  if(f.type==='pricing')return checkPlan(input,f.value);
  if(f.type==='order'){
    const available=new Set(f.value);
    valid(Array.isArray(input)&&input.length===available.size&&input.every(src=>available.delete(src)),reject);
    return input;
  }
  if(f.type==='videos'){
    const videos=validateVideos(input);
    for(const video of videos)if(video.url.startsWith('/')){
      valid(fs.existsSync((process.env.TD_ONLINE_ROOT||'src')+video.url),'No se encuentra el archivo de vídeo.');
    }
    return videos;
  }
  if(f.type==='check'){valid(typeof input==='boolean',reject);return input}
  valid(typeof input==='string'||typeof input==='number',reject);
  const val=String(input).trim();
  valid(!f.required||val,reject);
  if(f.options){
    const option=f.options.find(([k])=>String(k)===val);
    valid(option,reject);return option[0];
  }
  if(f.type==='number'){
    const n=Number(val);valid(Number.isFinite(n)&&n>=f.min&&n<=f.max&&(f.key==='hours'||Math.abs(n/f.step-Math.round(n/f.step))<0.00001),reject);return n;
  }
  if(f.type==='email')valid(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(val),reject);
  if(f.type==='url'&&val)valid(/^https:\/\/[a-z0-9.-]+(\/[^\s"'<>]*)?$/i.test(val),reject);
  if(f.type==='time'&&val)valid(/^([01]\d|2[0-3]):[0-5]\d$/.test(val),reject);
  if(f.type==='date'&&val)valid(isDay(val),reject);
  if(f.key==='whatsapp')valid(/^\d{8,16}$/.test(val),reject);
  if(f.key==='phone')valid(/^\+?[\d ()-]{6,30}$/.test(val),reject);
  if(f.key==='code'&&val)valid(/^[a-z0-9_-]{1,35}$/i.test(val),reject);
  if(/^(faqs|itinerary)\./.test(f.key))valid(val.split('\n').every(s=>!s.trim()||s.indexOf('|')>0),reject);
  valid(!val.includes('[[')&&!/[<>\0]/.test(val)&&val.length<=(f.type==='area'?30000:500),reject);
  return val;
}
function isDay(s){return typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s}
function update({kind,id,changes}){
  valid(typeof id==='string'&&typeof kind==='string'&&Object.hasOwn(groups,kind)&&!Object.hasOwn(Object.prototype,id));
  if(kind==='hero'&&id.startsWith('@frame/'))return saveFrame(...frameTarget(id),changes);
  if(kind==='hero'&&id==='@carousel')return saveHero(panel,carousel,changes?.slides);
  const {fields,title}=editor(kind,id);
  const edit={};
  for(const [k,v] of Object.entries(changes)){
    const f=fields.find(f=>f.key===k);
    valid(f&&!f.readonly,'Campo desconocido o tarifa de grupo.');
    edit[k]=parseField(f,v);
  }
  valid(Object.keys(edit).length,'No hay cambios que guardar.');
  const result={...Object.fromEntries(fields.map(f=>[f.key,f.value])),...edit};
  if(kind==='cities'||kind==='resorts'){
    const label=result.name||result.zoneName||tree.resorts.find(z=>z.id===id)?.label;
    valid(label&&label.length<=90,'Escribe un nombre de hasta 90 caracteres.');
    valid(!tree[kind].some(n=>n.id!==id&&(kind==='cities'||n.city===result.city)&&
      !n.label.localeCompare(label,'es',{sensitivity:'base'})),'Ya existe ese nombre en este nivel.');
  }
  if(id==='new'){
    for(const f of fields)if(f.required)result[f.key]=parseField(f,result[f.key]);
    if(kind==='trip'){
      const slug=result.slug;
      valid(edit.pricing&&result.deposit>0,'Configura las tarifas y el anticipo.');
      result.price=edit.pricing[0].rates.find(r=>r.active&&r.price>0).price;
      valid(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)&&slug.length<110&&!Object.hasOwn(Object.prototype,slug)&&!rows.some(x=>x.slug===slug||Object.values(x.path).includes('/es/trip/'+slug+'/')),'Esa URL ya existe o contiene caracteres no admitidos.');
      const number=Math.max(900000,...C.raw.trips.flatMap(t=>[t.id,t.bookingEs?.id||0]))+1;
      (panel.newTrips??={})[slug]={...result,image:result.cover,id:number,created:today};
      return 'Alta de excursión · '+result.es;
    }
    id=randomUUID();Object.assign(edit,result);
  }
  if(kind==='trip'){
    if(result.rule==='percent')valid(result.deposit<=100,'El porcentaje no puede superar el 100 %.');
    if('rule'in edit)edit.deposit=result.deposit;
  }
  if(kind==='promo'&&result.active)valid(result.code&&(!result.expires||result.expires>=today),'Introduce un código y comprueba la fecha de fin.');
  if(kind==='offices')valid(result.opens<result.closes,'El cierre debe ser posterior a la apertura.');
  const section=panel[kind]??={};
  section[id]={...section[id],...edit};
  if(kind==='cities'||kind==='resorts'||kind==='places'){
    destinationTree(C);
    return ({cities:'Ciudad',resorts:'Zona turística',places:'Destino'})[kind]+' · '+(result.name||result.zoneName||title);
  }
  return String(title);
}
function changeDay({id,pkg,date,mode,seats,time}){
  const t=rows.find(x=>x.slug===id);
  valid(t&&isDay(date)&&date>=today,'Selecciona una fecha válida de hoy en adelante.');
  const option=schedule(t).find(x=>x.id===pkg);
  valid(option&&!option.blocked&&!panel.trip?.[id]?.paused,'Modalidad bajo consulta o en pausa.');
  const dates=(((panel.days??={})[id]??={})[pkg]??={});
  const found=option.dates.find(([d])=>d===date);
  const existing=dates[date]||{};
  if(mode==='restore'){valid(existing.closed);dates[date]={...existing,closed:false}}
  else if(mode==='close'){valid(found);dates[date]={...existing,closed:true}}
  else {
    valid(mode==='set'&&Number.isInteger(seats)&&seats>0&&seats<=5000,'Las plazas deben estar entre 1 y 5.000.');
    valid(!existing.closed,'Reabre la salida antes de editarla.');
    if(!found)valid(!time||/^([01]\d|2[0-3]):[0-5]\d$/.test(time));
    dates[date]=found?{...existing,seats}:{added:true,time:time||'',seats};
  }
  return t.name.es+' · '+date;
}
// Only catalogue pages and data produced by our build may reach the preview.
function aquaparkFiles(root,season){
  const item=read(root+'/data/finder.json').trips.find(t=>t.id===4756);
  valid(item?.slug==='aquapark-costa-teguise' && item.link.length===3);
  const files=['/data/finder.json'];
  const byDay=panel.days?.[item.slug]?.[4757]||{};
  const expected=new Set(openDays(season).filter(day=>!byDay[day]?.closed));
  for(const [date,edit] of Object.entries(byDay))if(edit.added&&!edit.closed)expected.add(date);
  const indexed=new Set();
  for(const [a,b] of item.days)for(let i=a;i<=b;i++)indexed.add(new Date(i*86400000).toISOString().slice(0,10));
  for(const [id,pkg] of [[4756,4757],[7698,13204]]){
    const path='/data/availability/'+id+'.json';
    files.push(path);
    const dates=read(root+path).packages.find(p=>p.id===pkg).dates.filter(d=>d.date.startsWith('2027-'));
    valid(dates.length===Array.from(expected).filter(d=>d.startsWith('2027-')).length);
    for(const d of dates)valid(expected.has(d.date)&&indexed.has(d.date));
    for(const d of indexed)if(d.startsWith('2027-'))valid(expected.has(d));
  }
  for(const [i,lang] of ['en','es','de'].entries()){
    const path=item.link[i]+'index.html';
    valid(path===(lang==='en'?'':'/'+lang)+'/trip/aquapark-costa-teguise/index.html');
    valid(fs.readFileSync(root+path,'utf8').includes(seasonText(season,lang)));
    files.push(path);
  }
  return files;
}
function publishPreview(stage,prior,selection,verify){
  const root=fs.realpathSync(process.env.TD_ONLINE_ROOT);
  valid(root==='/home/fishandchipslanz/realistic-navy-boar.192-250-229-19.cpanel.site');
  publishFiles(root,stage,prior,selection,verify);
}
import {auditSEO,editSEO} from './seo.mjs';
function persist(req){
  valid(req.version===rev(),'Hay cambios nuevos. Recarga el panel antes de guardar.');
  fs.mkdirSync(history,{recursive:true});
  const backup=fs.existsSync(file)?fs.readFileSync(file):null;
  let next=panel,label;
  if(req.action==='aquaparkSeason'){
    valid(process.env.TD_AQUAPARK_CRON==='1');
    const season=confirmedSeason(req.es,req.en);
    if(!season)return {status:'waiting',days:0};
    const days=openDays(season).length;
    if(panel.aquapark2027){
      valid(JSON.stringify(season)===JSON.stringify(panel.aquapark2027),'review');
      aquaparkFiles(process.env.TD_ONLINE_ROOT||'dist',season);
      return {status:'verified',days};
    }
    valid(!panel.trip?.['aquapark-costa-teguise']?.paused,'paused');
    panel.aquapark2027=season;
    label='Aquapark Costa Teguise · Apertura oficial de 2027';
  }else if(req.action==='media'){
    valid(typeof req.asset==='string'&&/^[a-f0-9-]{36}$/.test(req.asset));
    const base='/assets/img/panel/'+req.asset;
    const meta=read(privateDir+'/'+req.asset+'.json');
    (panel.media??=[]).unshift({src:base+'.webp',thumb:base+'-s.webp',w:meta.width,h:meta.height,alt:meta.alt});
    label='Nueva fotografía · '+meta.alt;
  }else if(req.action==='undo'){
    const last=panel.log?.[0];
    valid(last&&/^[\da-f-]{36}$/.test(last.key),'No hay una copia recuperable.');
    next=read(history+'/'+last.key+'.json');label='Restauración · '+last.label.slice(0,90);
  }else if(req.action==='update'&&req.kind==='seo')label=editSEO(panel,req);
  else label=req.action==='day'?changeDay(req):update(req);
  const key=randomUUID();
  fs.writeFileSync(history+'/'+key+'.json',backup||'{}');
  next.log=[{key,label,date:new Date().toISOString()},...(panel.log||[])].slice(0,40);
  const stage=privateDir+'/stage', prior=privateDir+'/previous-'+key;
  const swap=value=>{fs.writeFileSync(file+'.tmp',value);fs.renameSync(file+'.tmp',file)};
  swap(JSON.stringify(next,null,2)+'\n');
  try{
    execFileSync(process.execPath,['build.mjs'],{env:{...process.env,TD_STAGE:'1',DEPLOY_PREVIEW:'1'},timeout:90000,stdio:'pipe'});
    const finder=read(stage+'/data/finder.json');
    valid(finder.trips.length>=C.raw.trips.length-Object.keys(panel.newTrips||{}).length);
    const verify=req.action==='aquaparkSeason' ? root=>aquaparkFiles(root,next.aquapark2027) : null;
    const selection=verify?.(stage);
    if(process.env.TD_ONLINE_ROOT)publishPreview(stage,prior,selection,verify);
    else{
      fs.renameSync('dist',prior);
      try{fs.renameSync(stage,'dist')}catch(e){fs.renameSync(prior,'dist');throw e}
    }
  }catch(err){
    if(backup)swap(backup);else fs.unlinkSync(file);
    fs.writeFileSync(privateDir+'/build-error.txt',String(err.stderr||err));
    valid(false,'La web no se pudo regenerar. Se ha conservado la versión anterior.');
  }
  // prior is a generated directory in the private preview, never a source folder.
  try{fs.rmSync(prior,{recursive:true,force:true})}catch{}
  if(req.action==='aquaparkSeason')return {status:'published',days:openDays(next.aquapark2027).length};
  if(req.action==='media')return {saved:true,version:rev(),image:panel.media[0]};
  return {saved:true};
}
try{
 const req=JSON.parse(fs.readFileSync(0,'utf8'));
 const result=req.action==='seo'?auditSEO(panel):req.action==='snapshot'?snapshot():req.action==='editor'?editor(req.kind,req.id):persist(req);
 process.stdout.write(JSON.stringify(result));
}catch(e){
 if(!e.safe)console.error(e);
 process.stdout.write(JSON.stringify({error:e.safe?e.message:'No se pudo completar la operación. Revisa los datos.'}));
}
