// Route identity stays separate from the published slug and booking IDs.
const pathOK = p => typeof p==='string' && /^\/(?:[a-z0-9][a-z0-9-]*\/)*$/.test(p) && p.length<300;
const root = p => /^\/(?:(?:es|de)\/)?$/.test(p);
const reserved = /^\/(?:(?:es|de)\/)?(?:api|assets|admin|data|book|reservar|wp-content|wp-admin|local|src|my-account|mi-cuenta|wp-json)\//;
const slugged=(p,slug)=>slug?p.replace(/[^/]+\/$/,slug+'/'):p;
const language=p=>p.match(/^\/(es|de)\//)?.[1]||'en';
const ensure=(test,message)=>{if(!test)throw Object.assign(Error(message),{safe:true})};

export function seoRoutes(settings={},site='https://excursionsticketsdirect.com'){
 const aliases=new Map(), renamed=new Map(), routes=[], seen=new Set();
 const preferred=p=>settings[p]?.canonical||p;
 const excluded=p=>!!(settings[p]?.noindex||settings[p]?.canonical);
 for(const [id,x] of Object.entries(settings)){
   const current=slugged(id,x.slug);
   if(x.slug){
     ensure(!root(id)&&pathOK(current)&&!reserved.test(current)&&language(current)===language(id),'Slug no válido');
     renamed.set(id,current);
   }
   for(const old of [id,...(x.aliases||[])])if(old!==current){
     ensure(pathOK(old)&&!reserved.test(old)&&!root(old)&&!aliases.has(old),'Origen 301 no válido o repetido');
     aliases.set(old,current);
   }
 }
 const resolve=p=>aliases.get(p)||p;
 function register(id,lang,editable){
   const path=resolve(id);
   ensure(!seen.has(path),'Ruta duplicada '+path);
   seen.add(path);
   if(editable)routes.push([id,path,lang]);
   else ensure(!settings[id]&&!aliases.has(id),'Ruta de servicio protegida');
   return settings[id]||{};
 }
 function validate(){
   const keys=new Set(routes.map(([id])=>id));
   for(const [id,x] of Object.entries(settings)){
     ensure(keys.has(id),'La ruta de origen ha cambiado. Revisa '+id);
     if(x.canonical)ensure(keys.has(x.canonical)&&!excluded(x.canonical)&&language(id)===language(x.canonical),'Canonical no válida');
     for(const link of x.links||[])ensure(keys.has(link.path),'Enlace inexistente');
   }
   for(const [src,to] of aliases)ensure(!seen.has(src)&&seen.has(to)&&!aliases.has(to),'Conflicto de redirección');
 }
 function rewrite(s){
   if(!aliases.size||typeof s!=='string')return s;
   return s.replace(/(["'>]|&quot;|\s)(https?:\/\/[^/"'\s]+)?(\/[^"'?#<>\s]*?\/)(?=["'?#\s<]|&quot;)/g,
     (m,q,h,p)=>h&&h!==site?m:q+(h||'')+resolve(p));
 }
 function redirects(rows,unmatched){
   for(const row of rows)row[1]=resolve(row[1]);
   for(const [from,to] of aliases){
     ensure(!rows.some(r=>r[0]===from),'Ruta histórica ocupada '+from);
     rows.push([from,to,'SEO']);
   }
   ensure(!unmatched.some(p=>aliases.has(p)),'Redirección en conflicto');
 }
 function alternate(alt){
   if(!alt)return alt;
   return Object.fromEntries(Object.entries(alt).filter(([,p])=>!excluded(p)));
 }
 return {resolve,preferred,register,validate,rewrite,redirects,alternate,routes,aliases,renamed};
}

export function changeSEO(panel,{id,changes:c},inventory,online=false){
 const list=inventory.pages, page=list.find(r=>r.id===id);
 ensure(page&&c&&typeof c==='object','Selecciona una página');
 const previous=panel.seo?.[id]||{}, x={};
 for(const [field,max] of Object.entries({title:100,description:260,slug:96,canonical:300,keyword:120})){
   const input=c[field]??'';
   ensure(typeof input==='string'&&input.length<=max&&!/[<>\x00-\x1f]/.test(input),'Revisa '+field);
   if(input.trim())x[field]=input.trim();
 }
 if(x.slug===id.split('/').at(-2))delete x.slug;
 if(x.slug)ensure(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(x.slug)&&!root(id),'Usa minúsculas, números y guiones');
 if(c.noindex===true)x.noindex=true;
 if(c.hideSchema===true)x.hideSchema=true;
 if(x.canonical){
   ensure(!x.noindex&&x.canonical!==id&&list.some(r=>r.id===x.canonical&&r.lang===page.lang&&r.listed),'Escoge una página indexable del mismo idioma');
 }
 ensure(!root(id)||(!x.noindex&&!x.canonical),'La portada debe conservar su canonical');
 ensure(!list.some(r=>r.id!==id&&((x.title&&r.title===x.title)||(x.description&&r.description===x.description))),'Hay otra URL con el mismo título o descripción');
 if(c.links?.length){
   ensure(Array.isArray(c.links)&&c.links.length<=6,'Máximo seis enlaces');
   x.links=c.links.map(l=>{
     ensure(typeof l?.text==='string'&&l.text.trim()&&l.text.length<=90&&!/[<>\x00-\x1f]/.test(l.text)&&list.some(r=>r.id===l.path&&r.id!==id&&r.lang===page.lang),'Revisa los enlaces del mismo idioma');
     return {path:l.path,text:l.text.trim()};
   });
 }
 const current=slugged(id,x.slug);
 ensure(!list.some(r=>r.id!==id&&(r.path===current||r.id===current)),'La URL ya existe');
 const aliases=(c.aliases??previous.aliases??[]);
 ensure(Array.isArray(aliases)&&aliases.length<=60,'Revisa el listado de redirecciones');
 for(const a of aliases)ensure(pathOK(a)&&!root(a)&&!reserved.test(a)&&language(a)===page.lang&&!list.some(r=>r.id!==id&&(r.path===a||r.id===a)),'Revisa el origen de la redirección');
 const all=[...new Set([...aliases,page.path])].filter(a=>a!==current&&a!==id);
 if(all.length)x.aliases=all;
 ensure(!online||(page.path===current&&JSON.stringify(x.aliases)===JSON.stringify(previous.aliases)),'Los cambios de rutas necesitan un despliegue de reglas en cPanel');
 const next={...panel.seo,[id]:x};
 if(!Object.keys(x).length)delete next[id];
 const map=seoRoutes(next);
 for(const r of list)map.register(r.id,r.lang,true);
 map.validate();
 panel.seo=next;
 return 'SEO · '+id;
}
