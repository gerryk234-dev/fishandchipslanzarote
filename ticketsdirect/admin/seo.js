export async function mountSEO(root,{api,db,esc,notify,refresh,online}){
 const {pages,search}=await api('seo');
 if(!root.isConnected)return;
 const $=q=>root.querySelector(q);
 const total=(key)=>search.totals.reduce((n,r)=>n+r[key],0);
 const google=db.reports?.periods?.[28]?.g;
 const byPath=new Map(pages.map(r=>[r.path,r]));
 const paths=pages.map(r=>r.path);
 const meter=r=>r?`${r.before} → ${r.clicks} · ${r.impressions} impr. · pos. ${r.position||'—'}`:'Sin datos de URL';
 const ranking=arr=>arr.map(r=>`<p><b>${esc(r.key)}</b> · ${esc(meter(r))}</p>`).join('');
 root.innerHTML=`<style>
 #seo-panel{display:grid;gap:16px;min-width:0}#seo-panel .card{padding:20px;min-width:0;overflow-wrap:anywhere}
 #seo-panel .seo-grid{display:grid;grid-template-columns:minmax(280px,2fr) minmax(340px,3fr);gap:16px;align-items:start}
 #seo-panel summary{cursor:pointer;font-weight:650}#seo-panel details,#seo-panel label{display:block;margin:12px 0}
 #seo-panel input:not([type=checkbox]),#seo-panel textarea,#seo-panel select{width:100%;margin:4px 0;padding:9px;border:1px solid #ccdadd;border-radius:8px;background:white}
 #seo-panel .s-list{max-height:680px;overflow:auto}#seo-panel .s-list button{white-space:normal;text-align:left;width:100%;display:block;margin:6px 0;height:auto;overflow-wrap:anywhere;padding:12px}
 #seo-panel button[aria-pressed=true]{background:#e5f7f3;border-color:var(--sea)}#seo-panel small{display:block;color:#476468;font-size:13px;margin:4px 0}
 #seo-panel .s-warn{color:#a34825}#seo-panel .s-preview{border-left:3px solid var(--sea);padding-left:12px;margin:16px 0}#seo-panel .s-preview b{color:#214094;font-size:18px}
 @media(max-width:950px){#seo-panel .seo-grid{grid-template-columns:100%}#seo-panel .s-list{max-height:270px}}
 </style><section class="card"><h1>SEO</h1>
 <p>${pages.filter(p=>p.listed).length} URL en el sitemap · ${pages.filter(p=>p.listed&&p.issues.length).length} con avisos · ${pages.filter(p=>p.lang==='de').length} en alemán fuera del índice</p>
 <small>La vista previa siempre lleva noindex. Los ajustes de indexación se aplican al futuro lanzamiento.</small>
 <details><summary>Search Console · ${search?total('before')+' → '+total('clicks')+' clics de dominio':'Sin comparación importada'}</summary>
 ${search?`<p>${esc(search.labels[1])} frente a ${esc(search.labels[0])} · ${total('impressions')} impresiones</p>
 <small>Web de texto. Las fichas muestran solo la URL HTTPS exacta. Los totales del dominio incluyen también HTTP.</small>
 ${ranking(search.totals)}<details><summary>Mercados</summary>${ranking(search.countries)}</details>
 <input id="s-term" placeholder="Filtrar consultas" aria-label="Filtrar consultas"><div id="s-terms"></div>`:'<p>Importa la comparación de Google con scripts/seo-import.mjs en esta copia.</p>'}
 ${google?`<h3>Site Kit · ${esc(google.start)} – ${esc(google.end)}</h3><p>${google.days.reduce((n,row)=>n+row[1],0)} clics · Serie independiente</p>${google.queries.map(([k,c,i])=>`<small>${esc(k)} · ${c} clics · ${i} impresiones</small>`).join('')}`:''}
 <p><a href="https://search.google.com/search-console/performance/search-analytics?resource_id=sc-domain%3Aexcursionsticketsdirect.com" target="_blank" rel="noopener">Abrir Search Console ↗</a></p></details>
 <details><summary>Reservas orgánicas</summary>Las reservas pagadas se miden en producción con consentimiento. En GA4 filtra el evento purchase por el canal de sesión Organic Search. El valor corresponde a la reserva completa. Las pruebas y los anticipos no generan compras adicionales. Sin cifras verificadas en esta copia.</details></section>
 <div class="seo-grid"><section class="card"><input id="s-query" type="search" aria-label="Buscar URL o título" placeholder="Buscar URL, título o palabra clave">
 <select aria-label="Idioma" id="s-lang"><option value="">Todos los idiomas</option><option value="en">Inglés</option><option value="es">Español</option><option value="de">Alemán</option></select>
 <select aria-label="Estado" id="s-state"><option value="listed">En sitemap</option><option value="">Todas las fichas</option><option value="issues">Con avisos</option><option value="drop">Pérdida de clics</option><option value="edited">Personalizadas</option><option value="excluded">Fuera del sitemap</option></select>
 <small id="s-count"></small><div class="s-list"></div></section><section class="card" id="s-edit"></section></div>`;
 if(search){
   const terms=()=>{const q=$('#s-term').value.toLowerCase(),items=search.queries.filter(r=>r.key.toLowerCase().includes(q)).sort((a,b)=>b.impressions-a.impressions);$('#s-terms').innerHTML=`<small>${items.length} consultas · Hasta 40 por impresiones</small>`+ranking(items.slice(0,40))};
   $('#s-term').oninput=terms;terms();
 }
 let current,dirty=false;
 const list=$('.s-list'),box=$('#s-edit');
 const score=p=>(p.metrics?.impressions||0)*(/\/trip\/.+/.test(p.id)?1.5:1)+150*Math.max(0,(p.metrics?.before||0)-(p.metrics?.clicks||0));
 pages.sort((a,b)=>score(b)-score(a));
 function redraw(){
   const q=$('#s-query').value.toLowerCase(),lang=$('#s-lang').value,state=$('#s-state').value;
   const hits=pages.filter(p=>(!lang||p.lang===lang)&&[p.title,p.path,p.settings.keyword,p.h1].join(' ').toLowerCase().includes(q)&&(!state||({listed:p.listed,issues:p.issues.length,drop:p.metrics?.before>p.metrics?.clicks,edited:Object.keys(p.settings).length,excluded:!p.listed})[state]));
   $('#s-count').textContent=hits.length===1?'1 página':hits.length+' páginas por prioridad';
   list.innerHTML=hits.map(p=>`<button type="button" aria-pressed="${p===current}" data-url="${esc(p.path)}">${p.lang.toUpperCase()} · ${esc(p.h1)}<small>${esc(p.path)}</small><small>${esc(meter(p.metrics))}</small>${p.issues.length?`<small class="s-warn">${esc(p.issues.join(' · '))}</small>`:''}</button>`).join('');
   if(!dirty&&!hits.includes(current)){
     if(hits.length)open(hits[0]);
     else{current=null;box.textContent='Sin resultados. Revisa los filtros de búsqueda.'}
   }
 }
 function open(p){
   if(dirty&&!confirm('¿Descartar los cambios sin guardar?'))return;
   dirty=false;current=p;
   for(const b of list.children)b.setAttribute('aria-pressed',String(b.dataset.url===p.path));
   const x=p.settings,field=(k,name,hint='',disabled=false)=>`<label>${name}<input name="${k}" placeholder="${esc(hint)}" value="${esc(x[k])}" ${disabled?'readonly':''}></label>`;
   const urls=items=>items.map(i=>`<a href="${esc(paths[i])}" rel="noopener" target="_blank">${esc(paths[i])}</a><br>`).join('');
   box.innerHTML=`<h2>${esc(p.h1)}</h2><a href="${esc(p.path)}" rel="noopener" target="_blank">${esc(p.path)} ↗</a>
   <small>${esc(meter(p.metrics))} · ${p.listed?'En sitemap':'Fuera del sitemap'}</small><p class="s-warn">${esc(p.issues.join(' · '))}</p>
   <form><fieldset style="border:0;padding:0;min-width:0" ${db.readonly?'disabled':''}>
   ${field('keyword','Consulta objetivo')}${field('title','Título SEO',p.title)}
   <label>Descripción SEO<textarea rows="4" name="description" placeholder="${esc(p.description)}">${esc(x.description)}</textarea></label>
   <small>En blanco se utiliza el texto del catálogo.</small><div class="s-preview"></div>
   <details><summary>URL, canonical e indexación</summary>
   ${field('slug','Slug',p.id.split('/').at(-2),online||/^\/(?:(?:de|es)\/)?$/.test(p.id))}
   <small>Al cambiar el slug se guarda una redirección 301. En cPanel requiere desplegar las reglas.</small>
   <label>Otros orígenes 301 · una ruta por línea<textarea name="aliases" ${online?'readonly':''}>${esc((x.aliases||[]).join('\n'))}</textarea></label>
   ${field('canonical','Canonical alternativa · ruta original del mismo idioma',p.canonical)}
   <label><input type="checkbox" name="noindex" ${x.noindex?'checked':''}> Excluir de Google</label>
   <small>La canonical alternativa retira esta URL del sitemap. El alemán sigue bloqueado.</small></details>
   <details><summary>Datos estructurados</summary>${esc(p.types.join(' · '))}<label><input type="checkbox" name="hideSchema" ${x.hideSchema?'checked':''}> Omitir JSON-LD en esta URL</label></details>
   <details><summary>Enlaces · ${p.incoming.length} entrantes · ${p.outgoing.length} salientes</summary>
   <label>Enlaces relacionados · texto | ruta original<textarea name="links" rows="4">${esc((x.links||[]).map(l=>l.text+' | '+l.path).join('\n'))}</textarea></label>
   <details><summary>Entrantes</summary>${urls(p.incoming)}</details><details><summary>Salientes</summary>${urls(p.outgoing)}</details><p>${esc(p.broken.join(' '))}</p></details>
   <p role="alert" class="s-warn"></p><button class="primary">Guardar y regenerar</button></fieldset></form>`;
   const form=box.querySelector('form'),f=form.elements;
   function preview(){
     const title=f.namedItem('title').value||p.title,desc=f.description.value||p.description;
     $('.s-preview').innerHTML=`<b>${esc(title)}</b><p>${esc(desc)}</p><small>${title.length} caracteres de título · ${desc.length} de descripción</small>`;
   }
   preview();form.oninput=()=>{dirty=true;preview()};
   form.onsubmit=async e=>{
     e.preventDefault();
     const changes=Object.fromEntries(new FormData(form));
     for(const k of ['hideSchema','noindex'])changes[k]=f[k].checked;
     const lines=s=>s.split('\n').map(l=>l.trim()).filter(Boolean);
     changes.aliases=lines(changes.aliases);
     changes.links=lines(changes.links).map(l=>{const [text,path]=l.split('|');return {text:text.trim(),path:path?.trim()}});
     const btn=form.querySelector('button');btn.disabled=true;
     try{
       await api('update',{kind:'seo',version:db.version,id:p.id,changes});
       dirty=false;notify('SEO guardado. Puedes deshacerlo en Historial.');await refresh();
     }catch(err){form.querySelector('[role=alert]').textContent=err.message;btn.disabled=false}
   };
 }
 list.onclick=e=>{const b=e.target.closest('button');if(b)open(byPath.get(b.dataset.url))};
 $('#s-query').oninput=redraw;
 $('#s-lang').onchange=()=>{if($('#s-lang').value==='de')$('#s-state').value='';redraw()};
 $('#s-state').onchange=redraw;redraw();
}
