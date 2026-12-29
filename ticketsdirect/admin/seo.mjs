import fs from 'node:fs';
import {changeSEO} from '../src/lib/seo.mjs';
const read=f=>fs.readFileSync(f,'utf8');
const plain=s=>(s||'').replace(/<[^>]*>/g,'').replaceAll('&amp;','&').replaceAll('&quot;','"').trim();
const dataFile='local/datos/seo-search.json';
export function auditSEO(panel,root=process.env.TD_ONLINE_ROOT||'dist'){
 const routes=JSON.parse(read(root+'/data/seo-routes.json'));
 const listed=new Set([...read(root+'/sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>new URL(m[1]).pathname));
 const graph=new Map(), incoming=new Map(), used=new Map();
 const search=fs.existsSync(dataFile)?JSON.parse(read(dataFile)):null;
 const pages=routes.map(([id,path,lang])=>{
   if(!/^\/[^\\:?#\s]*$/.test(path)||path.includes('..'))throw Error('Ruta inválida');
   const h=read(root+path+'index.html'),issues=[],settings=panel.seo?.[id]||{};
   const title=plain(h.match(/<title>(.*?)<\/title>/s)?.[1]);
   const description=plain(h.match(/<meta name="description" content="([^"]*)"/)?.[1]);
   const headings=[...h.matchAll(/<h1(?:\s[^>]*)?>(.*?)<\/h1>/gs)];
   const canonical=h.match(/<link rel="canonical" href="([^"]*)"/)?.[1]||'';
   const types=[];
   for(const [,s] of h.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)){
     try{const type=JSON.parse(s)['@type'];if(type)types.push(type);else issues.push('Falta @type')}catch{issues.push('JSON-LD inválido')}
   }
   const links=new Set([...h.matchAll(/<a\b[^>]*?\shref="(\/[^"?#]*\/|\/)(?:[?#][^"]*)?"/g)].map(m=>m[1]).filter(x=>x!==path));
   graph.set(path,links);
   for(const target of links){
     if(!incoming.has(target))incoming.set(target,[]);
     incoming.get(target).push(path);
   }
   if(headings.length!==1)issues.push('H1 × '+headings.length);
   if(!title||title.length>65)issues.push('Título');
   if(description.length<70||description.length>165)issues.push('Descripción');
   if(!types.length)issues.push('Sin datos estructurados');
   if(listed.has(path)&&!canonical.endsWith('.com'+path))issues.push('Canonical');
   if((lang!=='de'&&!settings.noindex&&!settings.canonical)!==listed.has(path))issues.push('Sitemap');
   if(lang!=='de'&&listed.has(path)){
     for(const value of [title,description]){
       if(used.has(value)){issues.push('Texto duplicado');used.get(value).push('Texto duplicado')}
       used.set(value,issues);
     }
   }
   const metrics=search?.pages?.[id]||search?.pages?.[path];
   if(metrics&&metrics.before>=4&&metrics.clicks<=metrics.before/2)issues.push('Caída ≥ 50 %');
   return {id,path,lang,title,description,h1:plain(headings[0]?.[1]),canonical,types,issues,settings,listed:listed.has(path),metrics};
 });
 const available=new Map(pages.map((p,i)=>[p.path,i]));
 for(const p of pages){
   const links=graph.get(p.path);
   p.incoming=(incoming.get(p.path)||[]).map(x=>available.get(x));
   p.outgoing=[...links].filter(x=>available.has(x)).map(x=>available.get(x));
   p.broken=[...links].filter(x=>!available.has(x)&&!fs.existsSync(root+x+'index.html'));
   if(p.broken.length)p.issues.push('Revisar enlaces');
   if(!p.incoming.length&&p.listed)p.issues.push('Huérfana');
 }
 return {pages,search:search&&{...search,pages:undefined}};
}
export function editSEO(panel,req){
 return changeSEO(panel,req,auditSEO(panel),!!process.env.TD_ONLINE_ROOT);
}
