// Import the comparative Search Console export locally. No credentials in dist or Git.
import fs from 'node:fs';
import path from 'node:path';
const dir=process.argv[2];
if(!dir)throw Error('Indica la carpeta con los CSV de la comparación de Search Console');
const read=f=>fs.readFileSync(path.join(dir,f+'.csv'),'utf8').replace(/^\uFEFF/,'').trim().split(/\r?\n(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(s=>s.replace(/\s*\r?\n\s*/g,' '));
const fields=s=>s.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(v=>v.replace(/^"|"$/g,'').replaceAll('""','"'));
const header=fields(read('Páginas')[0]);
const labels=header.slice(1,3).map(s=>s.replace(/ Clics$/,''));
const table=name=>{
 const [h,...rows]=read(name);
 if(fields(h).slice(1).join()!==header.slice(1).join()||header.length!==9||!header[1].endsWith(' Clics')||!header[7].endsWith(' Posición'))throw Error('Exporta una comparación de fechas con clics, impresiones, CTR y posición');
 return rows.map(line=>{
   const [key,c,b,i,j,,,p,q]=fields(line);
   if(!key||![c,b,i,j,p,q].every(n=>Number.isFinite(+n)&&+n>=0))throw Error('Fila incorrecta');
   return {key,clicks:+c,before:+b,impressions:+i,prior:+j,position:+p,was:+q};
 });
};
const pages={};
for(const {key,...values} of table('Páginas')){
 const url=new URL(key);
 if(url.hostname!=='excursionsticketsdirect.com')throw Error('Propiedad distinta');
 if(url.protocol==='https:'&&!url.search&&!url.hash)pages[url.pathname]=values;
}
const totals=table('Dispositivos'),countries=table('Países'),queries=table('Consultas');
const data={labels,pages,totals,countries,queries,imported:new Date().toISOString()};
const folder='local/datos';
fs.mkdirSync(folder,{recursive:true});
const dest=folder+'/seo-search.json';
fs.writeFileSync(dest+'.tmp',JSON.stringify(data),{mode:0o600});
fs.renameSync(dest+'.tmp',dest);
console.log(labels,Object.keys(pages).length,'rutas HTTPS y',queries.length,'consultas');
