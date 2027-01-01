import {mountReports} from './reports.js?v=2';
import {icons} from './icons.js';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const env=document.body.dataset.env, online=document.body.dataset.online==='1', live=document.body.dataset.live==='1';
const endpoint=online?'/admin/?api=1':'/admin/api';
const esc=v=>String(v??'').replace(/[<>"'&]/g,k=>({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','&':'&amp;'}[k]));
const icon=k=>`<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[k]}</svg>`;
const money=n=>new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR',minimumFractionDigits:Number(n)%1?2:0}).format(n);
const fmt=(day,opt={day:'numeric',month:'short'})=>new Date(day.length===10?day+'T12:00:00Z':day).toLocaleDateString('es-ES',{...opt,timeZone:'Atlantic/Canary'});
const plus=(day,n)=>new Date(Date.parse(day)+n*86400000).toISOString().slice(0,10);
const norm=s=>String(s||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
const includes=(s,q)=>norm(s).includes(norm(q).trim());
const stateNames={pending:'Pendiente',confirmed:'Confirmada',cancelled:'Cancelada'};
const tag=(s,type='')=>`<span class="tag ${type}">${esc(s)}</span>`;
const empty=message=>`<div class="empty">${icon('Compass')}${esc(message)}</div>`;
const button=(text,action,ico,cls='')=>`<button type="button" class="${cls}" data-action="${esc(action)}">${ico?icon(ico):''}${esc(text)}</button>`;
const choices=(list,value)=>list.map(([k,label])=>`<option value="${esc(k)}" ${String(value)===String(k)?'selected':''}>${esc(label)}</option>`).join('');
const link=(text,url)=>`<a class="button" href="${esc(url)}" target="_blank" rel="noopener">${icon('ExternalLink')}${esc(text)}</a>`;
async function api(action,data={}){
 const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','X-TD-Panel':$('meta[name=csrf]').content},body:JSON.stringify({action,...data})});
 const d=await r.json();
 if(r.status===401&&!$('#login'))location.reload();
 if(!r.ok||d.error)throw Error(d.error||'No se pudo completar la operación.');
 return d;
}
if($('#login'))$('#login').onsubmit=async e=>{
 e.preventDefault();const f=e.currentTarget,pass=f.password.value;
 try{await api('login',{username:f.username.value,password:pass});location.reload()}catch(err){$('[role=alert]').textContent=err.message}
};
if($('#login'))$('#login button').disabled=false;
const nav=[
 ['Inicio','home','LayoutDashboard'],
 ['Operaciones'],['Reservas','bookings','Tickets'],['E-tickets','tickets','Download'],['E-tickets de oficina','office','Building2'],['Pagos','payments','Wallet'],['Calendario','calendar','CalendarDays'],['Clientes','clients','Users'],
 ['Catálogo'],['Excursiones','trip','Ship'],['Tarifas estándar','standards','TicketPercent'],['Tarifas y anticipos','rates','Wallet'],['Categorías','categories','LayoutDashboard'],['Recogidas','pickup','MapPin'],['Ciudades','cities','MapPin'],['Zonas turísticas','resorts','Map'],['Destinos','places','Compass'],
 ['Sitio web'],['SEO','seo','Search'],['Portada','hero','PanelsTopLeft'],['Multimedia','media','Images'],['Vídeos','reels','Video'],['Blog','posts','FileText'],['Guías','guides','BookOpen'],['Reseñas','review','Star'],['Promociones','promo','TicketPercent'],['Páginas legales','legal','FileText'],
 ['Integraciones'],['FareHarbor','fareharbor','RefreshCw'],
 ['Gestión'],['Oficinas','offices','Building2'],['Configuración','site','Settings'],['Historial','history','History']
];
const title=k=>nav.find(n=>n[1]===k)?.[0]||'';
let db,active='home',query='',filter='',cat='',day='',picked='',dirty=false,busy=false,notifyTimer;
const modal=$('#modal');
function notify(text){
 const t=$('#toast');t.hidden=false;t.textContent=text;clearTimeout(notifyTimer);notifyTimer=setTimeout(()=>t.hidden=true,4500);
}
function report(err){
 const box=$('#modal[open] [role=alert]');
 if(box){box.textContent=err.message;box.scrollIntoView({block:'nearest'})}else notify(err.message);
}
function shell(){
 const count=db.bookings.filter(b=>b.status==='pending').length;
 $('#side').innerHTML=`<a class="brand" href="#home"><img src="/assets/brand/logo-round-96.webp" alt=""><span>Tickets Direct<small>ADMINISTRACIÓN</small></span></a>
 <nav>${nav.map(([text,key,i])=>key?`<a href="#${key}" data-page="${key}">${icon(i)}${text}${key==='bookings'&&count?`<b>${count}</b>`:''}</a>`:`<small>${text}</small>`).join('')}</nav>
 <div class="foot">${icon('Globe')}<div><strong>${esc(document.body.dataset.user)}</strong><small>Super Administrador</small><a style="display:block;color:inherit;font-size:12px;text-decoration:underline" href="#" data-action="password">Cambiar contraseña</a></div>${button('','logout','LogOut')}</div>`;
 $('#side .foot button').setAttribute('aria-label','Cerrar sesión');
 $('#top').innerHTML=`${button('Menú','menu','Menu','mobile')}<div class="global">${icon('Search')}<input id="find" placeholder="Buscar en el panel…" aria-label="Buscar en el panel" autocomplete="off"><kbd>Ctrl K</kbd><div id="results" hidden></div></div><div class="tools">${tag(env,'env')}${link('Ver web','/es/')}<button data-action="refresh" title="Actualizar datos" aria-label="Actualizar">${icon('RefreshCw')}</button></div>`;
 if(db.readonly)$('#top').insertAdjacentHTML('afterend','<p role="alert">Catálogo en modo de lectura. El editor no está disponible.</p>');
 $('#find').oninput=search;$('#find').onfocus=search;
}
function search(){
 const q=$('#find').value.trim(),out=$('#results');out.hidden=!q;
 if(!q)return;
 const hits=[...nav.filter(([s,k])=>k&&includes(s,q)).map(([s,k,i])=>button(s,'go:'+k,i)),
 ...db.office.filter(b=>includes(officeKey(b),q)).slice(0,4).map(b=>button(b.receipt+' · '+b.customer_name,'booking:'+b.reference,'Tickets')),
 ...db.bookings.filter(b=>includes(b.reference+' '+b.customer_name+' '+b.customer_email,q)).slice(0,4).map(b=>button(b.reference+' · '+b.customer_name,'booking:'+b.reference,'Tickets')),
 ...db.trips.filter(t=>includes([t.name,t.en,t.ref,t.id].join(' '),q)).slice(0,7).map(t=>button(t.name,'edit:trip:'+t.slug,'Ship'))];
 out.innerHTML=hits.join('')||empty('Sin coincidencias');
}
function route(){
 [active,filter='']=location.hash.slice(1).split('/');
 if(!active||!title(active))active='home';
 query='';cat='';picked='';day=db.today;
 render();window.scrollTo(0,0);
 const ref=location.hash.split('/')[2];
 if(active==='bookings'&&ref&&!modal.open&&db.bookings.some(b=>b.reference===ref))editBooking(ref);
}
let unmountFareHarbor;
function render(){
 unmountFareHarbor?.();unmountFareHarbor=null;
 document.body.classList.remove('show');$('#results').hidden=true;$('#find').value='';
 document.title=title(active)+' · Tickets Direct · '+env;
 $$('[data-page]').forEach(a=>a.setAttribute('aria-current',a.dataset.page===active?'page':'false'));
 if(active==='seo'){
   $('#view').innerHTML='<div id="seo-panel">Analizando la web…</div>';
   const root=$('#seo-panel');
   import('./seo.js?v=1').then(m=>m.mountSEO(root,{api,db,esc,notify,refresh,online})).catch(e=>{root.textContent=e.message});
   return;
 }
 if(active==='fareharbor'){
  $('#view').innerHTML='<div id="fh"><p>Cargando la simulación…</p></div>';
  const root=$('#fh');
  if(!$('#fh-css')){
   const link=document.createElement('link');
   link.rel='stylesheet';link.id='fh-css';link.href='/admin/?fh=panel.css&v=1';document.head.append(link);
  }
  import('/admin/?fh=panel.js&v=1').then(({mountFareHarbor})=>{
   if(root.isConnected)unmountFareHarbor=mountFareHarbor(root,{api,esc,icon,choices,money,fmt,db,notify});
  }).catch(()=>{root.textContent='No se pudo cargar FareHarbor. Recarga el panel.'});
  return;
 }
 const page=({home,trip:trips,rates:trips,standards:standardsPage,bookings,tickets:ticketLibrary,office:officePage,clients,calendar,history:historyView,hero:heroPage,media:library,payments:paymentsPage})[active]||section;
 $('#view').innerHTML=page();wire();
 if(active==='home')mountReports($('#reports'),db.reports,env);
}
const go=(k)=>{if(location.hash==='#'+k)route();else location.hash=k};
const heading=(h,sub,extra='')=>`<div class="heading"><div><h1>${esc(h)}</h1><p>${esc(sub)}</p></div><div class="actions">${extra}</div></div>`;
const cardHead=(label,to='',action='Ver todo')=>`<div class="cardhead"><h2>${label}</h2>${to?`<a href="#${to}">${action} ${icon('ArrowRight')}</a>`:''}</div>`;
// The booking API and calendar use the same master package, date and Canary Islands time.
function slotInfo(t,p,date,row){
 const prefix=p.id+':'+date+':',stock=db.calendar?.slots||{};
 const times=row?(row[2].length?row[2]:['']):Object.keys(stock).filter(k=>k.startsWith(prefix)).map(k=>k.slice(prefix.length));
 return times.map((hour,i)=>{
  const {booked=0,held=0}=stock[prefix+hour]||{};
  const limit=row?.[3]?.[i]??row?.[1]??null;
  const left=limit==null?null:Math.max(0,limit-booked-held);
  const state=t.paused?'En pausa':p.blocked?'Bajo consulta':p.changes[date]?.closed?'Cerrada':!row?'Sin salida':
   live&&!row[5]?'Sin cupo asignado':date<plus(db.today,t.cutoff)||date===db.today&&hour&&hour<=db.calendar?.clock?'Fuera de plazo':
   row[4]||left===0?'Agotada':left!=null&&left<(p.minimum||1)?'Sin mínimo':'Programada';
  return {hour,booked,held,limit,left,state};
 });
}
const dayOpen=(t,p,row)=>slotInfo(t,p,row[0],row).some(s=>s.state==='Programada');
const available=(t,date)=>t.packages.some(p=>p.dates.some(d=>d[0]===date&&dayOpen(t,p,d)));
const nextDate=t=>t.packages.map(p=>p.dates.find(d=>dayOpen(t,p,d))?.[0]).filter(Boolean).sort()[0];
const selling=t=>t.paused?'paused':t.price==null?'request':nextDate(t)?'open':'nodates';
const saleLabel={paused:'En pausa',request:'Bajo consulta',open:'Con fechas',nodates:'Sin próximas fechas'};
const tripCell=t=>`<div class="tour"><img src="${esc(t.photo)}" loading="lazy" alt=""><div><strong>${esc(t.name)}</strong><small>${esc(t.cat)} · ${esc(t.duration)}</small></div></div>`;
function home(){
 const list=db.trips, pending=db.bookings.filter(b=>b.status==='pending'),confirmed=db.bookings.filter(b=>b.status==='confirmed');
 const alerts=list.filter(t=>selling(t)!=='open');
 const dates=Array.from({length:7},(_,i)=>plus(db.today,i));
 const counts=dates.map(d=>list.filter(t=>available(t,d)).length),max=Math.max(...counts,1);
 const stats=[['Reservas confirmadas',confirmed.length,'Tickets','bookings/confirmed','Ver reservas'],[live?'Importe confirmado':'Importe de prueba',money(confirmed.reduce((s,b)=>s+Number(b.total),0)),'Wallet','bookings/confirmed','Valor de las reservas'],['Excursiones con fechas',list.length-alerts.length,'Ship','trip/open','De '+list.length+' en catálogo'],['Con salida hoy',counts[0],'CalendarDays','calendar','Hora de Canarias']];
 return heading('Resumen',fmt(db.today,{weekday:'long',day:'numeric',month:'long',year:'numeric'})+' · Lanzarote',button('Nueva excursión','edit:trip:new','Plus','primary'))+
 `<section id="reports" aria-label="Informes del sitio"></section>
 <div class="heading opsHeading"><div><h2>Operaciones · ${esc(env)}</h2><p>${live?'Ventas del motor de reservas.':'Reservas de prueba guardadas en esta web. Sin cobros ni emisión de billetes reales.'}</p></div></div>
 <div class="stats">${stats.map(([label,value,i,k,info])=>`<a href="#${k}" class="card stat"><span>${label}</span><b>${esc(value)}</b><small>${info}</small><i>${icon(i)}</i></a>`).join('')}</div>
 <div class="dashboard"><section class="card"><div class="pad">${cardHead('Salidas de la semana','calendar','Calendario')}
 <p>Excursiones distintas con salida por día</p>
 <div class="chart">${dates.map((d,i)=>`<button data-action="date:${d}" title="${fmt(d)} · ${counts[i]} excursiones"><b>${counts[i]}</b><span style="height:${Math.max(3,counts[i]/max*125)}px"></span><small>${i?fmt(d,{weekday:'short',day:'numeric'}):'Hoy'}</small></button>`).join('')}</div></div></section>
 <section class="card"><div class="pad">${cardHead('Para revisar')}<div class="checks">
 ${[['Reservas pendientes',pending.length,'bookings/pending','Tickets'],['Sin próximas fechas',list.filter(t=>selling(t)==='nodates').length,'trip/nodates','CalendarDays'],['Bajo consulta',list.filter(t=>selling(t)==='request').length,'trip/request','CircleHelp'],['Ventas en pausa',list.filter(t=>t.paused).length,'trip/paused','Clock3']].map(([s,n,k,i])=>`<a href="#${k}">${icon(i)}${s}<b>${n}</b>${icon('ChevronRight')}</a>`).join('')}</div></div></section></div>
 <section class="card pad">${cardHead('Excursiones destacadas','hero','Gestionar portada')}
 <div class="features">${db.sections.hero.slice(0,4).map(h=>{const t=list.find(t=>t.slug===h.id);return t&&{...t,photo:h.image}}).filter(Boolean).map(t=>`<button data-action="edit:trip:${t.slug}"><img src="${esc(t.photo)}" alt=""><strong>${esc(t.name)}</strong><small>${esc(t.duration)} · Desde ${money(t.price)}</small></button>`).join('')}</div></section>
 <section class="card pad">${cardHead('Últimas reservas','bookings')}${bookingList(db.bookings.slice(0,5))}</section>
 <p class="fine">Datos de prueba de ${env}. Calendario importado el ${fmt(db.imported,{dateStyle:'long'})}. Consulta los pagos y su entorno en Pagos.</p>`;
}
const searchBar=(placeholder,more='')=>`<div class="bar"><label class="search">${icon('Search')}<input type="search" id="query" placeholder="${placeholder}" aria-label="${placeholder}" value="${esc(query)}"></label>${more}<span id="count"></span></div>`;
const rateUnits=[['per-person','Persona'],['per-vehicle','Vehículo'],['per-ship','Barco'],['per-group','Grupo']];
function standardsPage(){
 return heading('Tarifas estándar','Plantillas comunes para todas las excursiones.',button('Gestionar plantillas','edit:standards:main','Pencil','primary'))+
 '<p class="hint">Los precios de referencia son opcionales. Se proponen al activar una opción. Cada excursión conserva sus propios importes.</p>'+
 [false,true].map(extra=>`<section class="card pad price-standards"><h2>${extra?'Servicios extra':'Tarifas'}</h2>
 ${db.templates.filter(r=>(r.unit==='extra')===extra).map(r=>`<div><strong>${esc(r.es)}</strong><small>${extra?'Extra opcional':esc(new Map(rateUnits).get(r.unit))}</small><b>${r.price==null?'Sin precio':money(r.price)}</b></div>`).join('')}</section>`).join('')+
 button('Precios por excursión','go:rates','Ship');
}
function priceEditor(field){
 const root=$('#form .price-editor'),standard=field.type==='templates';
 const model=structuredClone(field.value);
 const groups=standard?[{rates:model.filter(r=>r.unit!=='extra'),extras:model.filter(r=>r.unit==='extra')}]:model;
 const price=(r,k,disabled=false)=>`<label class="price-euro"><span>Precio (€)</span><input aria-label="Precio de ${esc(r.es||'la opción')} en euros" type="number" step="0.01" min="0" max="100000" placeholder="—" data-prop="${esc(k)}" value="${r.price??''}" ${disabled?'disabled':''}></label>`;
 const row=(r,extra,group)=>{
   const editable=standard||r.custom;
   const byRate=r.prices;
   const active=standard||r.active;
   const existing=standard&&field.value.some(x=>x.key===r.key);
   const name=editable?`<input data-prop="es" maxlength="65" aria-label="Nombre en español" placeholder="Nombre en español" required value="${esc(r.es)}">`:`<strong>${esc(r.es)}</strong>`;
   return `<article class="price-item" data-key="${esc(r.key)}" data-kind="${extra?'extras':'rates'}" data-on="${active}">
     <div class="price-main">${standard?'':`<input type="checkbox" data-prop="active" aria-label="Activar ${esc(r.es||'opción')}" ${active?'checked':''}>`}
     ${name}${byRate?'<small>Por tarifa</small>':price(r,'price',!active||r.grouped)}
     ${(standard&&!existing)||r.fresh?'<button type="button" class="plain" data-drop aria-label="Quitar">×</button>':''}</div>
     ${r.grouped?'<small>Precio por tramos. Se conservan las reglas de grupo.</small>':''}
     ${editable?`<div class="price-detail">
       ${extra?'':`<label>Unidad<select data-prop="unit" ${existing?'disabled':''}>${choices(rateUnits,r.unit)}</select></label>`}
       <details><summary>Inglés y alemán</summary>${['en','de'].map(k=>`<label>${k==='en'?'Inglés':'Alemán'}<input data-prop="${k}" maxlength="65" value="${esc(r[k])}"></label>`).join('')}</details></div>`:''}
     ${active&&byRate?`<div class="price-breakdown">${group.rates.filter(c=>c.active).map(c=>`<div><span>${esc(c.es||'Nueva tarifa')}</span>${price({es:c.es,price:byRate[c.key]},'by.'+c.key)}</div>`).join('')}</div>`:''}
   </article>`;
 };
 let selected=0;
 function render(){
   const g=groups[selected],scroll=root.closest('.contents'),top=scroll.scrollTop;
   root.innerHTML=(groups.length>1?`<label>Modalidad<select data-package>${choices(groups.map((x,i)=>[i,x.title]),selected)}</select></label>`:'')+
   (standard?'<p class="hint">Indica el nombre y, si quieres, un precio de referencia. Los nombres se comparten. Los importes ya configurados se mantienen.</p>':
   '<p class="hint">Marca las opciones que quieras ofrecer e indica el precio. Usa 0 para las opciones gratuitas. Los cambios de precio se aplican a todas las fechas de esta modalidad.</p>')+
   ['rates','extras'].map((k,i)=>`<div class="price-group"><h3>${i?'Servicios extra':'Tarifas'}</h3>
     ${i?'<p>Se pagan al guía el día de la salida. Los nuevos extras se cobran una vez por reserva de esta excursión.</p>':''}
     ${g[k].map(r=>row(r,i,g)).join('')}
     <button type="button" data-new="${k}">+ Añadir ${i?'extra':'tarifa'} ${standard?'estándar':i?'personalizado':'personalizada'}</button>
   </div>`).join('');
   scroll.scrollTop=top;
 }
 function current(input){
   const el=input.closest('[data-key]'),list=groups[selected][el.dataset.kind];
   return [list,list.find(r=>r.key===el.dataset.key)];
 }
 root.oninput=e=>{
   const el=e.target,k=el.dataset.prop;
   if(!k)return;
   const [,r]=current(el);
   if(k.startsWith('by.'))r.prices[k.slice(3)]=el.value===''?null:Number(el.value);
   else if(k==='price')r.price=el.value===''?null:Number(el.value);
   else if(k==='active'){r.active=el.checked;render();return}
   else r[k]=el.value;
 };
 root.onchange=e=>{
   if(e.target.matches('[data-package]')){selected=Number(e.target.value);render()}
   if(e.target.dataset.prop==='es'&&e.target.closest('[data-kind=rates]')){
     const g=groups[selected];
     root.querySelectorAll('.price-breakdown span').forEach((el,i)=>el.textContent=g.rates.filter(x=>x.active)[i]?.es||'Nueva tarifa');
   }
 };
 root.onclick=e=>{
   const b=e.target.closest('button');
   if(!b||busy)return;
   const k=b.dataset.new;
   if(k){
     const key=(standard?'s':'c')+crypto.randomUUID().replaceAll('-','').slice(0,16);
     groups[selected][k].push({key,es:'',en:'',de:'',price:null,unit:k==='rates'?'per-person':'extra',active:true,custom:!standard,fresh:true});
     render();root.querySelector('[data-key="'+key+'"] [data-prop=es]').focus();
   }else if(b.hasAttribute('data-drop')){
     const [list,r]=current(b);list.splice(list.indexOf(r),1);render();
   }
   dirty=true;
 };
 render();
 return ()=>{
   const out=standard?[...groups[0].rates,...groups[0].extras]:model;
   if(standard&&out.every(r=>field.value.some(x=>JSON.stringify(r)===JSON.stringify(x)))&&out.length===field.value.length)return field.value;
   return out;
 };
}

function trips(){
 const rates=active==='rates';
 return heading(title(active),rates?'Precios por modalidad y condiciones de anticipo.':'Fichas, fotografías, idiomas, SEO y disponibilidad.',rates?'':button('Nueva excursión','edit:trip:new','Plus','primary'))+
 `<section class="card">${searchBar('Buscar por nombre o código',`<select id="category" aria-label="Categoría">${choices([['','Categorías'],...[...new Set(db.trips.map(t=>t.cat))].sort().map(c=>[c,c])],cat)}</select>
 <select id="filter" aria-label="Estado">${choices([['','Todos los estados'],...Object.entries(saleLabel)],filter)}</select>`)}
 <div id="list"></div></section>`;
}
function table(head,body){return `<div class="scroll"><table class="table-${active}"><thead><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${body.replace(/<tr>(.*?)<\/tr>/gs,(_,row)=>{let i=0;return '<tr>'+row.replaceAll('<td>',()=>'<td data-label="'+esc(head[i++])+'">')+'</tr>'})}</tbody></table></div>`}
function tripList(){
 const rows=db.trips.filter(t=>(!cat||t.cat===cat)&&(!filter||selling(t)===filter)&&includes([t.name,t.en,t.ref,t.slug,t.id].join(' '),query));
 $('#count').textContent=rows.length+' excursiones';
 return !rows.length?empty('No hay excursiones con esos filtros.'):table(['Excursión','Desde','Próxima salida','Venta',''],rows.map(t=>{
 const next=nextDate(t);
 return `<tr><td><button class="row" data-action="edit:trip:${t.slug}:${active==='rates'?'Tarifas':''}">${tripCell(t)}</button></td><td>${t.price?money(t.price):'—'}</td><td>${t.packages.length?button(next?fmt(next):'Calendario','schedule:'+t.slug,'CalendarDays','plain'):'—'}</td><td>${tag(saleLabel[selling(t)],selling(t))}</td><td>${button(active==='rates'?'Tarifas':'Editar','edit:trip:'+t.slug+(active==='rates'?':Tarifas':''),'Pencil')}</td></tr>`;
 }).join(''));
}
const officeKey=b=>[b.receipt,b.customer_name,b.customer_email,b.customer_phone,b.items[0].name,b.items[0].dateLabel,b.locator,b.seller,b.tickets[0].number].join(' ');
function officePage(){
 return heading('E-tickets de oficina','Ventas presenciales con datos y precios introducidos a mano.',button('Crear e-ticket desde cero','officeNew','Tickets','primary'))+
 `<section class="card">${searchBar('Referencia, viajero, localizador o excursión',`<select id="filter" aria-label="Estado">${choices([['','Todos los billetes'],['confirmed','Vigentes'],['cancelled','Anulados']],filter)}</select>`)}<div id="list"></div></section>`;
}
function redrawOffice(){
 const rows=db.office.filter(b=>(!filter||b.status===filter)&&includes(officeKey(b),query));
 $('#count').textContent=rows.length+' e-tickets';
 $('#list').innerHTML=rows.length?table(['E-ticket','Cliente','Excursión','Importe','Estado'],rows.map(b=>`<tr>
 <td>${button(b.receipt,'booking:'+b.reference,'','plain')}<small class="payid">${esc(b.tickets[0].number)}</small></td>
 <td>${esc(b.customer_name)}<small class="payid">${esc(b.seller)}</small></td>
 <td><strong>${esc(b.items[0].name)}</strong><small class="payid">${esc(b.items[0].dateLabel)} · ${esc(b.locator)}</small>${ticketButton(b,0)}</td>
 <td>${money(b.total)}<small class="payid">Saldo ${money((Math.round(b.total*100)-Math.round(b.deposit*100))/100)}</small></td>
 <td>${tag(b.status==='cancelled'?'Anulado':live?'Vigente':'Prueba',b.status)}</td></tr>`).join('')):empty('No hay e-tickets de oficina que mostrar.');
}
function officeDetail(b){
 const closed=b.status==='cancelled',ref=b.reference;
 dialog(b.receipt,'Venta de oficina',`<div class="ticket-summary">${tag(closed?'Anulado':live?'Vigente':'Simulación · Sin validez',b.status)}
  <h3>${esc(b.items[0].name)}</h3><p>${esc(b.items[0].dateLabel)} · ${esc(b.locator)}</p>
  <div class="ticket-client"><strong>${esc(b.customer_name)}</strong><p>${esc([b.customer_email,b.customer_phone].filter(Boolean).join(' · '))}</p></div>
  <p>${esc(b.seller||'Venta de oficina')} · ${recordDate(b.created)} · ${esc(b.created_by)}</p>
  <h3>Total ${money(b.total)} · Cobrado ${money(b.deposit)} · Pendiente ${money((Math.round(b.total*100)-Math.round(b.deposit*100))/100)}</h3></div>
  ${ticketButton(b,0,true)}
  ${closed?`<p>${esc(b.reason)} · ${esc(b.cancelled_by)} · ${recordDate(b.cancelled_at)}</p>`:button('Anular e-ticket','officeCancel:'+ref,'','plain')}`,async()=>{});
 $('#form button[type=submit]').remove();
 $('#form').onsubmit=e=>e.preventDefault();
 $('#form .modalfoot button').textContent='Cerrar';
}
function cancelOffice(ref){
 const b=db.office.find(row=>row.reference===ref);
 dialog('Anular e-ticket',b.receipt,`<h3>${esc(b.customer_name)} · ${esc(b.items[0].name)}</h3>
 <div class="notice">Se invalidarán el QR y los enlaces de descarga. Si procede alguna devolución, tramítala en la oficina.</div>
 <label>Motivo de anulación<textarea name="reason" required maxlength="500"></textarea></label>
 <label class="check"><input type="checkbox" required>Confirmo que quiero anular este e-ticket.</label>`,
 async data=>{
  await api('officeCancel',{ref,revision:Number(b.tickets[0].revision),reason:data.get('reason')});
  return {message:'E-ticket de oficina anulado'};
 },'Anular e-ticket');
}
async function officeEditor(existing){
 let saved;
 if(existing){
  busy=true;
  try{saved=await api('ticket',{ref:existing,line:0})}finally{busy=false}
 }
 const ref=existing||'OF-'+Array.from(crypto.getRandomValues(new Uint8Array(12)),v=>v.toString(16).padStart(2,'0')).join('');
 const doc=saved?.document||{issued:db.today,lang:'es',rates:[{qty:1}]},values={...doc,...doc.manual};
 const field=(k,label,max=90,attrs='',type='text')=>`<label>${label}<input type="${type}" name="${k}" value="${esc(values[k])}" maxlength="${max}" ${attrs}></label>`;
 const rate=(r={qty:1})=>`<div class="of-rate">
 <label>Tarifa o servicio<input name="label" value="${esc(r.label)}" placeholder="Adulto, niño, extra…" maxlength="90" required></label>
 <label>Uds.<input name="qty" type="number" value="${r.qty}" min="1" max="999" step="1" required></label>
 <label>Precio (€)<input name="price" type="number" inputmode="decimal" step="0.01" min="0" max="999999.99" value="${esc(r.price)}" required></label>
 <output></output><button type="button" class="plain" data-remove aria-label="Eliminar tarifa">${icon('X')}</button></div>`;
 const amount=(k,title)=>`<label>${title} (€)<input type="number" name="${k}" inputmode="decimal" min="0" max="999999.99" value="${(doc[k]||0)/100}" step="0.01" required></label>`;
 dialog(existing?'Editar e-ticket de oficina':'Crear e-ticket desde cero','Venta de oficina · '+env,`
 <section class="of-editor">
 <div class="notice">${existing?'Al modificar el billete se invalidan el QR y los enlaces anteriores.':'Esta venta se guarda en E-tickets de oficina. No descuenta plazas ni procesa cobros.'} ${live?'':'El PDF será de prueba.'}</div>
 <h3>Venta</h3><div class="of-grid">
 ${field('reference','Referencia de la oficina',60,'placeholder="Automática si se deja en blanco"')}${field('seller','Oficina y vendedor',110)}
 ${field('locator','Localizador del proveedor',70)}${field('issued','Fecha de emisión *',10,'required','date')}</div>
 <h3>Cliente</h3><div class="of-grid">
 ${field('customer','Nombre y apellidos *',160,'required')}${field('country','País',80)}
 ${field('email','Email',190,'','email')}${field('phone','Teléfono internacional',60,'placeholder="+34 …"','tel')}
 ${field('hotel','Hotel y habitación',200)}<label>Idioma de envío<select name="lang">${choices([['es','Español'],['en','Inglés'],['de','Alemán'],['fr','Francés'],['it','Italiano']],doc.lang)}</select></label></div>
 <h3>Excursión</h3>${field('tour','Nombre de la excursión *',200,'required')}
 <div class="of-grid">${field('day','Fecha de salida *',10,'required','date')}${field('start','Hora de salida',5,'','time')}
 ${field('package','Modalidad o paquete',180)}${field('language','Idioma del trip',45)}
 ${field('point','Punto de recogida',240)}${field('time','Hora de recogida',5,'','time')}</div>
 <h3>Tarifas y servicios</h3><div id="ofRates">${doc.rates.map(rate).join('')}</div>
 <button type="button" id="addRate">+ Añadir tarifa o servicio</button>
 <div class="of-grid">${amount('discount','Descuento')}${amount('paid','Importe cobrado')}</div>
 <div class="ticket-summary ticket-totals" aria-live="polite">${['Subtotal','Total','Pendiente'].map(label=>`<div><small>${label}</small><strong></strong></div>`).join('')}</div>
 <label>Notas para el viajero<textarea maxlength="700" name="notes" rows="3">${esc(values.notes)}</textarea></label>
 <small>* Campos obligatorios. Podrás enviar el PDF después de emitirlo.</small></section>`,async data=>{
  const pdf=await import('./ticket-pdf.js?v=coast1');
  await pdf.ready();
  const fields=Object.fromEntries(data);
  fields.rates=$$('#ofRates .of-rate').map(row=>({label:row.querySelector('[name=label]').value,qty:Number(row.querySelector('[name=qty]').value),price:row.querySelector('[name=price]').value}));
  const issued=await api('officeSave',{ref,data:fields,revision:saved?.revision||0});
  let message='E-ticket de oficina guardado · PDF preparado';
  try{await pdf.download(issued)}catch{message='E-ticket guardado. Usa Descargar PDF para volver a intentarlo.'}
  return {message,reopenBooking:ref};
 },existing?'Guardar y descargar PDF':'Emitir y descargar PDF');
 const update=()=>{
  const rows=$$('#ofRates .of-rate');
  let sum=0;
  for(const row of rows){
   const subtotal=Math.round(Number(row.querySelector('[name=price]').value)*100)*Number(row.querySelector('[name=qty]').value);
   sum+=subtotal;row.querySelector('output').textContent=money(subtotal/100);
   row.querySelector('[data-remove]').disabled=rows.length===1;
  }
  $('#addRate').disabled=rows.length>=30;
  const total=sum-Math.round($('#form [name=discount]').value*100),balance=total-Math.round($('#form [name=paid]').value*100);
  $$('.of-editor .ticket-totals strong').forEach((el,i)=>el.textContent=money([sum,total,balance][i]/100));
  $('.of-editor .ticket-totals').classList.toggle('of-error',balance<0);
 };
 $('#form').autocomplete='off';
 $('#form').addEventListener('input',update);
 $('#addRate').onclick=()=>{$('#ofRates').insertAdjacentHTML('beforeend',rate());dirty=true;update();$('#ofRates .of-rate:last-child input').focus()};
 $('#ofRates').onclick=e=>{const del=e.target.closest('[data-remove]');if(del&&!del.disabled){del.closest('.of-rate').remove();dirty=true;update()}};
 update();
}
function bookings(){
 return heading('Reservas',live?'Las reservas se confirman al verificar el cobro.':'Reservas de prueba guardadas tras el pago simulado o de prueba. Se actualizan automáticamente.',button('E-ticket de oficina','officeNew','Tickets','primary')+(filter==='cancelled'?button('Todas las reservas','go:bookings','Tickets'):button('Cancelaciones y devoluciones','go:bookings/cancelled','Wallet'))+button('Exportar CSV','csv','Download'))+
 `<section class="card">${searchBar('Referencia, viajero, email o excursión',`<select id="filter" aria-label="Estado">${choices([['','Todos los estados'],...Object.entries(stateNames)],filter)}</select>`)}<div id="list"></div></section>`;
}
const matching=()=>db.bookings.filter(b=>(!filter||b.status===filter)&&includes([b.customer_name,b.reference,b.customer_email,b.customer_phone,...Object.values(b.tickets||{}).map(t=>t.number),...b.items.map(t=>t.name+' '+t.date)].join(' '),query));
function redrawBookings(){
 const items=matching();
 $('#count').textContent=items.length+' reservas';
 $('#list').innerHTML=bookingList(items);
}
function bookingList(rows){
 return !rows.length?empty('No hay reservas que mostrar.'):table(['Referencia','Cliente','Salida','Importe','Estado'],rows.map(b=>`<tr><td>${button(b.reference,'booking:'+b.reference,'','plain')}</td><td>${esc(b.customer_name)}<small class="payid">${esc(b.source?.includes('demo')?'Simulación':b.source)}</small></td>
 <td>${b.items.map((t,i)=>`<strong>${esc(t.name)}</strong><small class="payid">${esc(t.dateLabel)} · ${t.pax.map(p=>esc(p.qty+' × '+p.label)).join(' · ')}</small>${ticketButton(b,i)}`).join('')}</td>
 <td>${money(b.total)}<small class="payid">${b.status==='confirmed'?'Saldo '+money(Math.max(0,b.total-b.deposit)):''}</small></td><td>${tag(stateNames[b.status],b.status)}${refundBadge(b)}</td></tr>`).join(''));
}
function clients(){
 const map=new Map();
 for(const b of db.bookings){const k=b.customer_email.toLowerCase();if(!map.has(k))map.set(k,[]);map.get(k).push(b)}
 return heading('Clientes','Viajeros agrupados por el correo de la reserva.')+`<section class="card pad">${map.size?table(['Cliente','Correo','Teléfono','Reservas'],[...map.values()].map(list=>`<tr><td>${esc(list[0].customer_name)}</td><td>${esc(list[0].customer_email)}</td><td>${esc(list[0].customer_phone)}</td><td>${list.map(b=>button(b.reference,'booking:'+b.reference,null,'plain')).join('')}</td></tr>`).join('')):empty('Los clientes aparecerán al recibir las primeras reservas.')}</section>`;
}

function calendar(){
 const opts=db.trips.filter(t=>t.packages.length).sort((a,b)=>a.name.localeCompare(b.name)).map(t=>[t.slug,t.name]);
 return heading('Calendario de salidas','Hora de Canarias. Las plazas libres descuentan reservas y retenciones de pago. Actualización automática cada 15 segundos.',button('Gestionar salida','addDate','Plus','primary'))+
 `<section class="card"><div class="bar"><input aria-label="Fecha" type="date" id="day" min="${db.today}" value="${day}"><select class="wide" aria-label="Excursión" id="picked">${choices([['','Todas las excursiones'],...opts],picked)}</select></div>
 <div class="week">${Array.from({length:7},(_,i)=>plus(day,i)).map(d=>`<button data-action="date:${d}"><small>${fmt(d,{weekday:'short'})}</small><b>${fmt(d)}</b><small>${db.trips.filter(t=>(!picked||picked===t.slug)&&available(t,d)).length} excurs.</small></button>`).join('')}</div>
 <div class="pad">${cardHead(fmt(day,{weekday:'long',day:'numeric',month:'long'}))}</div>${calendarList()}</section>`;
}
function calendarList(){
 const lines=[];
 for(const t of db.trips){
  if(picked&&picked!==t.slug)continue;
  for(const p of t.packages){
    const row=p.dates.find(r=>r[0]===day),closed=p.changes[day]?.closed;
    const slots=slotInfo(t,p,day,row);
    if(!row&&!closed&&!picked&&!slots.length)continue;
    if(!slots.length)slots.push({state:t.paused?'En pausa':p.blocked?'Bajo consulta':closed?'Cerrada':'Sin salida'});
    for(const s of slots){
     const sold=s.booked?db.bookings.filter(b=>b.status==='confirmed'&&b.items.some(item=>
      item.date===day&&(item.time||'')===s.hour&&(item.pkgId===p.id||p.translations?.includes(item.pkgId)))):[];
     const refs=sold.map(b=>button(b.reference,'booking:'+b.reference,'','plain')).join(' ');
     const capacity=!row?'—':s.limit==null?'Sin cupo indicado':s.left+' / '+s.limit;
     lines.push(`<tr><td>${tripCell(t)}<small>${esc(p.name)}</small></td><td>${esc(s.hour||'—')}</td><td><strong>${capacity}</strong></td>
      <td>${s.booked??'—'}${refs?`<div>${refs}</div>`:''}</td><td>${s.held??'—'}</td>
      <td>${tag(s.state,s.state==='Programada'?'open':'pending')}</td><td>${!t.paused&&!p.blocked?button('Gestionar','day:'+t.slug+':'+p.id,'Pencil'):''}</td></tr>`);
    }
  }
 }
 return lines.length?table(['Excursión y modalidad','Hora','Libres / cupo','Reservadas','Retenidas','Estado',''],lines.join('')):empty('Sin salidas programadas para este día.');
}
const descriptions={
 hero:'Textos del carrusel por idioma. Para cambiar la excursión o la foto usa Gestionar carrusel en Portada.',pickup:'Puntos de encuentro y recogida asignados a cada excursión.',review:'Añade únicamente opiniones reales con su autor y fuente.',promo:'Anuncio de código promocional. Por sí solo no aplica descuentos en el pago.',offices:'Direcciones, teléfonos y horarios de los puntos de venta.',site:'Identidad, datos de contacto y redes sociales.',guides:'Titulares, introducciones, SEO y bloques de texto de las guías.',posts:'Títulos, SEO y bloques de texto. Se conservan las galerías y los enlaces.',legal:'Títulos y bloques sencillos de las páginas legales.',reels:'Títulos de los vídeos asociados al catálogo.',categories:'Nombres, introducciones y SEO de las categorías.',cities:'Organiza las zonas y sus destinos. Pulsa el nombre para editar o el número de zonas para abrirlas.',resorts:'Cada zona pertenece a una ciudad. Las zonas nuevas sirven para clasificar destinos. Las recogidas se configuran por separado.',places:'Elige una ciudad y una zona para cada destino. Las recogidas y los itinerarios se conservan.'
};
const levels=['cities','resorts','places'];
function hierarchyFilters(level,city='',zone=''){
 const list=db.sections;
 const picker=(attr,label,items,value,all)=>`<label>${label}<select data-tree="${attr}">${choices([['',all],...items.map(n=>[n.id,n.label])],value)}</select></label>`;
 return '<div class="tree-filters">'+picker('city','Ciudad',list.cities,city,'Todas las ciudades')+
   (level==='places'?picker('zone','Zona turística',list.resorts.filter(z=>!city||z.city===city),zone,'Todas las zonas'):'')+'</div>';
}
function linkFilters(root,redraw){
 const city=root.querySelector('[data-tree=city]'),zone=root.querySelector('[data-tree=zone]');
 if(!city)return;
 city.onchange=()=>{
   if(zone)zone.innerHTML=choices([['','Todas las zonas'],...db.sections.resorts.filter(z=>!city.value||z.city===city.value).map(z=>[z.id,z.label])],'');
   redraw();
 };
 if(zone)zone.onchange=()=>{
   if(zone.value)city.value=db.sections.resorts.find(z=>z.id===zone.value).city;
   redraw();
 };
 root.querySelector('.tree-filters').oninput=e=>e.stopPropagation();
}
function hierarchyPage(){
 const level=levels.indexOf(active);
 const {cities,resorts}=db.sections;
 const area=level===2&&resorts.find(z=>z.id===filter);
 const parent=cities.find(c=>c.id===(area?.city||filter));
 const add=level===2?'':button(level?'Nueva zona turística':'Nueva ciudad','edit:'+active+':new','Plus','primary');
 const path=levels.map((k,i)=>`<a href="#${k}" ${i===level?'aria-current="page"':''}>${title(k)}</a>`).join(icon('ChevronRight'));
 return heading(title(active),descriptions[active],add)+`<section class="card tree-card">
   <div class="tree-path">${path}</div>
   ${level?hierarchyFilters(active,parent?.id,area?.id):''}
   ${searchBar('Buscar en '+title(active).toLowerCase())}<div id="list"></div></section>`;
}
function hierarchyList(){
 const city=$('#view [data-tree=city]')?.value,zone=$('#view [data-tree=zone]')?.value;
 const next=levels[levels.indexOf(active)+1];
 const rows=db.sections[active].filter(x=>(!city||x.city===city)&&(!zone||x.zone===zone)&&includes(x.label+' '+x.trail,query));
 $('#count').textContent=rows.length+' registros';
 return rows.map(x=>`<div class="tree-row"><button class="entry" data-action="edit:${active}:${esc(x.id)}">
   ${icon(nav.find(n=>n[1]===active)[2])}<div><strong>${esc(x.label)}</strong>
   <small>${esc([x.trail,x.hint].filter(Boolean).join(' · '))}</small></div>${icon('ChevronRight')}</button>
   ${next?`<a href="#${next}/${esc(x.id)}">${x.count} ${(next==='resorts'?'zona':'destino')+(x.count===1?'':'s')} ${icon('ArrowRight')}</a>`:''}</div>`).join('')||empty('No hay registros con estos filtros.');
}
function hierarchyEditor(kind,id){
 const form=$('#form'),zone=form.elements.namedItem('zone');
 if(kind==='resorts'&&id==='new')form.elements.city.value=$('#view [data-tree=city]').value;
 if(kind==='places'){
   const city=db.sections.resorts.find(z=>z.id===zone.value).city;
   zone.closest('label').insertAdjacentHTML('beforebegin',hierarchyFilters('resorts',city));
   const picker=form.querySelector('[data-tree=city]');
   picker.options[0].textContent='Selecciona la ciudad';
   picker.required=true;
   const update=value=>{
     zone.innerHTML=choices([['','Selecciona la zona'],...db.sections.resorts.filter(z=>z.city===picker.value).map(z=>[z.id,z.label])],value);
   };
   picker.onchange=()=>update('');
   update(zone.value);
 }
 if(kind!=='trip')return;
 for(const [tab,section,prefix] of [['Zonas turísticas','resorts','pickups'],['Destinos','places','destinations']]){
   const root=form.querySelector('[data-panel="'+tab+'"]');
   if(!root)continue;
   const items=new Map(db.sections[section].filter(n=>n.wp||n.ref).map(n=>[String(n.ref||n.wp),n]));
   const checks=[...root.querySelectorAll('input[type=checkbox]')].map(el=>{
     const node=items.get(el.name.slice(prefix.length+1));
     if(node?.trail){
       const meta=document.createElement('small');meta.textContent=node.trail;
       el.parentElement.append(meta);
     }
     return {el,node};
   });
   root.querySelector('label')?.insertAdjacentHTML('beforebegin',hierarchyFilters(section)+'<p class="tree-summary" aria-live="polite"></p>');
   const redraw=()=>{
     const city=root.querySelector('[data-tree=city]').value,zone=root.querySelector('[data-tree=zone]')?.value;
     let total=0,hidden=0,shown=0;
     for(const {el,node} of checks){
       const hide=!!(city&&node?.city!==city||zone&&node?.zone!==zone);
       el.parentElement.hidden=hide;
       if(!hide)shown++;
       if(el.checked){total++;if(hide)hidden++}
     }
     root.querySelector('.tree-summary').textContent=shown+' visibles · '+total+' marcados en total'+(hidden?' · '+hidden+' fuera del filtro':'');
   };
   if(checks.length){linkFilters(root,redraw);root.addEventListener('change',redraw);redraw()}
 }
}

function section(){
 if(levels.includes(active))return hierarchyPage();
 const extra=['review','pickup'].includes(active)?button(active==='review'?'Añadir reseña':'Añadir punto','edit:'+active+':new','Plus','primary'):'';
 return heading(title(active),descriptions[active],extra)+`<section class="card">${searchBar('Buscar en '+title(active).toLowerCase())}<div id="list"></div></section>`;
}
function sectionList(){
 if(levels.includes(active))return hierarchyList();
 const rows=db.sections[active].filter(x=>includes(x.label+' '+x.hint,query));
 $('#count').textContent=rows.length+' registros';
 return rows.map(x=>`<button class="entry" data-action="edit:${active}:${esc(x.id)}">${x.image?`<img src="${esc(x.image)}" alt="">`:icon(nav.find(n=>n[1]===active)[2])}<div><strong>${esc(x.label)}</strong><small>${esc(x.hint)}</small></div>${x.disabled?tag('Oculto'):''}${active==='promo'?tag(db.promo?'Activo':'Inactivo'):''}${icon('ChevronRight')}</button>`).join('')||empty('No hay registros que mostrar.');
}
function historyView(){
 return heading('Historial de la web','Las restauraciones afectan al catálogo y los contenidos de esta copia. Las reservas se conservan.',db.log.length?button('Deshacer último cambio','undo','RotateCcw'):'')+`<div class="card">${db.log.map(l=>`<div class="entry">${icon('History')}<div><strong>${esc(l.label)}</strong><small>${new Date(l.date).toLocaleString('es-ES')}</small></div></div>`).join('')||empty('Aquí se registrarán las ediciones de la web.')}</div>`;
}
function wire(){
 const list=$('#list');
 if(list){
   const redraw=()=>{
    if(['trip','rates'].includes(active))list.innerHTML=tripList();
    else if(active==='bookings')redrawBookings();
    else if(active==='tickets')redrawTickets();
    else if(active==='office')redrawOffice();
    else list.innerHTML=sectionList();
   };
   if(levels.includes(active))linkFilters($('#view'),redraw);
   $('#query').oninput=e=>{query=e.target.value;redraw()};
   if($('#filter'))$('#filter').onchange=e=>{filter=e.target.value;redraw()};
   if($('#category'))$('#category').onchange=e=>{cat=e.target.value;redraw()};
   redraw();
 }
 if($('#day')){
   $('#day').onchange=e=>{if(e.target.value>=db.today){day=e.target.value;render()}};
   $('#picked').onchange=e=>{picked=e.target.value;render()};
 }
}
function closeModal(){
 if(busy||dirty&&!confirm('¿Descartar los cambios sin guardar?'))return;
 modal.close();dirty=false;
}
function dialog(title,subtitle,body,save,submit='Guardar cambios'){
 dirty=false;
 modal.innerHTML=`<form id="form" novalidate><div class="modalhead"><div><small>${esc(subtitle)}</small><h2>${esc(title)}</h2></div>${button('','close','X','plain')}</div>
 <div class="contents">${body}<div role="alert"></div></div>
 <div class="modalfoot">${button('Cancelar','close')}<button class="primary" type="submit">${icon('Check')}${esc(submit)}</button></div></form>`;
 $('#form [data-action=close]').setAttribute('aria-label','Cerrar');
 modal.showModal();
 $('#form').oninput=()=>dirty=true;
 $('#form').onsubmit=async e=>{
   e.preventDefault();if(busy)return;
   const f=e.currentTarget,btn=f.querySelector('[type=submit]');
   const bad=f.querySelector(':invalid:not(fieldset)');
   if(bad){const tab=bad.closest('[data-panel]');if(tab)showTab(tab.dataset.panel);bad.reportValidity();return}
   const old=btn.innerHTML;
   try{
    busy=true;btn.disabled=true;btn.textContent='Guardando…';$('#modal [role=alert]').textContent='';
    const response=await save(new FormData(f));
    dirty=false;
    if((levels.includes(active)||active==='hero')&&!response?.showResult){
      btn.textContent='Actualizando catálogo…';
      try{await refresh()}catch{
        modal.close();notify('Cambios guardados. Recarga el panel para ver la lista actualizada.');return;
      }
      modal.close();notify('Cambios guardados en '+env);return;
    }
    modal.close();
    if(response?.showResult)return response.showResult();
    await refresh();
    if(response?.reopenBooking)editBooking(response.reopenBooking);
    notify(response?.message||'Cambios guardados en '+env);
   }catch(err){report(err)}finally{busy=false;btn.disabled=false;btn.innerHTML=old}
 };
}
const descriptionLanguages={'Español':'es','Inglés':'en','Alemán':'de'};
function editorNavigation(kind,tabs){
 if(tabs.length<2)return '';
 const languages=kind==='trip'?tabs.filter(k=>Object.hasOwn(descriptionLanguages,k)):[];
 const sections=tabs.filter(k=>!languages.includes(k));
 if(languages.length)sections.splice(1,0,'Descripciones');
 const bar=`<div class="tabs">${sections.map(k=>`<button type="button" data-tab="${esc(k)}">${languages.length&&k==='Descripciones'?icon('Globe'):''}${esc(k)}</button>`).join('')}</div>`;
 if(!languages.length)return bar;
 return `<div class="trip-nav">${bar}
   <div class="description-picker" role="group" aria-labelledby="description-language" hidden>
    <strong id="description-language">Idioma de la descripción</strong>
    <div>${languages.map(k=>`<button type="button" data-tab="${esc(k)}" aria-pressed="false">${esc(k)}</button>`).join('')}</div>
   </div>
 </div>`;
}
function showTab(k){
 const picker=$('#form .description-picker');
 let section=k;
 if(picker){
   if(k==='Descripciones')k=picker.dataset.current||picker.querySelector('button').dataset.tab;
   picker.hidden=!Object.hasOwn(descriptionLanguages,k);
   if(!picker.hidden){
     section='Descripciones';
     picker.dataset.current=k;
     picker.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===k)));
   }
 }
 $$('#form [data-panel]').forEach(p=>p.hidden=p.dataset.panel!==k);
 $$('#form .tabs [data-tab]').forEach(b=>{
   const selected=section===b.dataset.tab;
   b.setAttribute(picker?'aria-pressed':'aria-selected',String(selected));
   if(selected&&picker)b.scrollIntoView({block:'nearest',inline:'nearest'});
 });
 $('#form .contents').scrollTop=0;
}
const grip = '<button type="button" class="media-grip" title="Arrastrar o mover con las flechas del teclado"><span aria-hidden="true"></span></button>';
function sortableMedia(list,photo,refresh){
 const scroll=list.closest('.contents');
 const items=()=>[...list.children];
 const status=document.createElement('span');
 status.className='order-status';
 status.setAttribute('role','status');
 list.after(status);
 function number(){
   refresh?.();
   const all=items();
   all.forEach((item,i)=>{
     const handle=item.querySelector('.media-grip');
     handle.hidden=all.length<2;
     handle.setAttribute('aria-label',`Mover ${photo?'foto':'vídeo'} ${i+1} de ${all.length} con las flechas`);
     if(photo){
       item.querySelector('.photo-num').textContent=i+1;
       item.querySelector('input')?.setAttribute('aria-label','Portada · Foto '+(i+1));
     }
   });
 }
 function move(item,target){
   const all=items(),from=all.indexOf(item),to=all.indexOf(target);
   if(to<0||from===to)return;
   if(from<to)target.after(item);else target.before(item);
   dirty=true;number();
   status.textContent=(photo?'Foto':'Vídeo')+' en posición '+(to+1)+' de '+all.length;
 }
 list.addEventListener('keydown',e=>{
   const handle=e.target.closest('.media-grip');
   if(!handle||busy)return;
   const cols=photo?getComputedStyle(list).gridTemplateColumns.split(' ').length:1;
   const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-cols,ArrowDown:cols}[e.key];
   if(!step)return;
   e.preventDefault();
   const item=handle.closest('.photo-item,.clip-row'),all=items();
   move(item,all[all.indexOf(item)+step]);
   handle.focus({preventScroll:true});handle.scrollIntoView({block:'nearest'});
 });
 list.addEventListener('pointerdown',e=>{
   if(busy||!e.isPrimary||e.button!==0||list.children.length<2)return;
   if(e.target.closest('input,a,button:not(.media-grip)'))return;
   const item=e.target.closest('.photo-item,.clip-row');
   if(!item||(!photo&&!e.target.closest('.clip-top')))return;
   if(photo&&e.pointerType==='touch'&&!e.target.closest('.media-grip'))return;
   const {clientX:x,clientY:y,pointerId:id}=e;
   const ctrl=new AbortController(), options={signal:ctrl.signal};
   let ghost,target,frame,px=x,py=y;
   function draw(){
     const bounds=scroll.getBoundingClientRect();
     const top=Math.max(bounds.top,scroll.querySelector('.tabs,.hero-bar')?.getBoundingClientRect().bottom??bounds.top);
     const speed=py<top+32?-1:py>bounds.bottom-32?1:0;
     if(speed)scroll.scrollTop+=speed*10;
     ghost.style.transform='translate('+Math.round(px-ghost.offsetWidth/2)+'px,'+Math.round(py-ghost.offsetHeight/2)+'px)';
     const rect=list.getBoundingClientRect();
     let next=null,best=Infinity;
     if(px>=rect.left-15&&px<=rect.right+15&&py>=rect.top-16&&py<=rect.bottom+16){
       for(const row of items()){
         const b=row.getBoundingClientRect();
         const distance=photo?Math.hypot(px-b.left-b.width/2,py-b.top-b.height/2):Math.max(0,b.top-py,py-b.bottom);
         if(distance<best){best=distance;next=row}
       }
     }
     if(target!==next){
       target?.classList.remove('media-target');
       target=next;
       if(target&&target!==item)target.classList.add('media-target');
     }
     frame=requestAnimationFrame(draw);
   }
   function end(commit){
     ctrl.abort();cancelAnimationFrame(frame);
     if(!ghost)return;
     if(list.hasPointerCapture(id))list.releasePointerCapture(id);
     ghost.remove();item.classList.remove('media-source');target?.classList.remove('media-target');
     if(commit&&target)move(item,target);
   }
   window.addEventListener('pointermove',ev=>{
     if(ev.pointerId!==id)return;
     px=ev.clientX;py=ev.clientY;
     if(ghost||Math.hypot(px-x,py-y)<5)return;
     list.setPointerCapture(id);
     ghost=document.createElement('div');
     ghost.className='media-ghost';
     ghost.setAttribute('aria-hidden','true');
     if(photo)ghost.append(item.querySelector('img').cloneNode());
     else ghost.textContent=item.querySelector('strong').textContent;
     modal.append(ghost);item.classList.add('media-source');draw();
   },options);
   window.addEventListener('pointerup',ev=>{
     if(ev.pointerId!==id)return;
     if(ghost){px=ev.clientX;py=ev.clientY;cancelAnimationFrame(frame);draw()}
     end(true);
   },options);
   const cancel=()=>end(false);
   window.addEventListener('pointercancel',cancel,options);
   window.addEventListener('blur',cancel,options);
   modal.addEventListener('close',cancel,options);
   list.addEventListener('lostpointercapture',ev=>{if(ev.target===list)cancel()},options);
   window.addEventListener('keydown',ev=>{
     if(ev.key==='Escape'){ev.preventDefault();cancel()}
   },{...options,capture:true});
 });
 number();
 return number;
}
function galleryField(f,name){
 const photos=new Map(f.options);
 const extras=f.options.filter(([src])=>!f.gallery.includes(src));
 const radio=src=>`<label><input type="radio" ${name} value="${esc(src)}" ${f.value===src?'checked':''}><img draggable="false" loading="lazy" src="${esc(photos.get(src))}" alt=""></label>`;
 return `<p class="hint">Arrastra las fotos para ordenarlas. En móvil usa el asa de puntos. La primera abre la galería y el círculo elige la portada de las tarjetas.</p>
 <div class="photos photo-order">${f.gallery.map(src=>`<div class="photo-item">${radio(src)}<span class="photo-num"></span>${grip}</div>`).join('')}</div>
 ${extras.length?`<details class="other-covers"><summary>Otras fotos disponibles para portada</summary><div class="photos">${extras.map(([src],i)=>radio(src).replace('alt=""','alt="Foto adicional '+(i+1)+'"')).join('')}</div></details>`:''}`;
}
function tripVideoEditor(field,limits){
 const root=$('#trip-videos-editor'),list=root.querySelector('.clip-list');
 const mb=n=>Math.floor(n/1048576*10)/10;
 root.querySelector('.clip-limits').textContent=`MP4 o WebM · Hasta ${mb(limits.each)} MB por archivo y ${mb(limits.total)} MB en total por guardado.`;
 const rows=()=>[...list.children];
 const renumber=()=>{
   rows().forEach((row,i)=>{
     row.querySelector('strong').textContent='Vídeo '+(i+1);
     row.querySelector('[data-clip=up]').disabled=i===0;
     row.querySelector('[data-clip=down]').disabled=i===list.children.length-1;
   });
   root.querySelectorAll('[data-clip=add],[data-clip=upload]').forEach(b=>b.disabled=list.children.length>=12);
   root.querySelector('.clip-empty').hidden=!!list.children.length;
 };
 function append(item={},upload=false){
   const row=document.createElement('section');
   row.className='clip-row';
   const stored=item.url?.startsWith('/assets/img/panel/');
   const action=(key,text,glyph)=>`<button type="button" data-clip="${key}" aria-label="${text}" title="${text}">${glyph}</button>`;
   row.innerHTML=`<div class="clip-top">${grip}<strong></strong><div>${action('up','Subir posición','↑')}${action('down','Bajar posición','↓')}${action('remove','Quitar de la ficha','Quitar')}</div></div>
     ${upload?'<label>Archivo de vídeo<input required type="file" accept="video/mp4,video/webm,.mp4,.webm"></label>':
     stored?`<input type="hidden" class="clip-url" value="${esc(item.url)}">${link('Ver archivo guardado',item.url)}`:
     `<label>Enlace del vídeo<input class="clip-url" type="url" required maxlength="1500" placeholder="https://…" value="${esc(item.url||'')}"></label>`}
     <label class="check"><input type="checkbox" class="clip-vertical" ${item.vertical?'checked':''}>Formato vertical · Shorts</label>
     <label>Título en español (opcional)<input maxlength="110" data-language="es" value="${esc(item.es)}" placeholder="Nombre de la excursión"></label>
     <details><summary>Títulos en inglés y alemán</summary>
     <label>Inglés<input maxlength="110" data-language="en" value="${esc(item.en)}"></label>
     <label>Alemán<input maxlength="110" data-language="de" value="${esc(item.de)}"></label></details>`;
   const url=row.querySelector('input[type=url]');
   if(url)url.oninput=()=>{
     if(url.value.includes('/shorts/'))row.querySelector('.clip-vertical').checked=true;
   };
   const file=row.querySelector('[type=file]');
   if(file)file.onchange=()=>{
     file.setCustomValidity(file.files[0]?.size>limits.each?'El archivo supera el límite permitido.':'');
     file.reportValidity();
   };
   list.append(row);return row;
 }
 field.value.forEach(item=>append(item));
 const numberClips=sortableMedia(list,false,renumber);
 root.onclick=e=>{
   const btn=e.target.closest('[data-clip]');
   if(!btn||busy)return;
   const action=btn.dataset.clip,row=btn.closest('.clip-row');
   if(action==='add'||action==='upload'){
     const next=append({},action==='upload');
     next.querySelector('input').focus();
   }else if(action==='remove'){
     row.remove();
   }else{
     if(action==='up')row.previousElementSibling.before(row);
     else row.nextElementSibling.after(row);
     row.scrollIntoView({block:'nearest'});
   }
   dirty=true;numberClips();
 };
 return files=>{
   let bytes=0;
   const result=rows().map((row,i)=>{
     const file=row.querySelector('[type=file]')?.files[0];
     if(file){
       files.append('clip'+i,file);bytes+=file.size;
     }
     const item={url:row.querySelector('.clip-url')?.value.trim()||'',vertical:row.querySelector('.clip-vertical').checked};
     row.querySelectorAll('[data-language]').forEach(input=>item[input.dataset.language]=input.value.trim());
     return item;
   });
   if(bytes>limits.total)throw Error('Superas el límite total de archivos. Guarda en varias veces.');
   return result;
 };
}
function field(f){
 if(['templates','pricing'].includes(f.type))return '<div class="price-editor"></div>';
 if(f.type==='videos')return `<div id="trip-videos-editor">
  <p class="hint">Arrastra el asa de puntos para ordenar los vídeos. Puedes añadir hasta 12. Puedes pegar enlaces de YouTube, Shorts, Vimeo o vídeos MP4 y WebM por HTTPS.</p>
  <div class="clip-list"></div><p class="clip-empty">Esta excursión aún no tiene vídeos.</p>
  <div class="clip-add"><button type="button" data-clip="add">${icon('Video')} Añadir enlace</button><button type="button" data-clip="upload">Subir archivo</button></div>
  <p class="hint clip-limits"></p><p class="hint">Los cambios se publican al guardar. Quitar un vídeo lo retira solo de esta excursión. El archivo se conserva para poder deshacer el cambio.</p></div>`;
 const name=`name="${esc(f.key)}" ${f.required?'required':''} ${f.readonly?'readonly':''}`;
 const language=f.key.startsWith('overview.')&&Object.hasOwn(descriptionLanguages,f.tab)?f.tab.toLocaleLowerCase('es'):'';
 const title=language?'Descripción en '+language:esc(f.label);
 if(f.type==='check')return `<label class="check"><input type="checkbox" ${name} ${f.value?'checked':''}>${title}</label>`;
 if(f.type==='order')return '';
 if(f.type==='image'&&f.gallery)return galleryField(f,name);
 if(f.type==='image')return `<p>${title} · Selecciona una foto para la portada de la ficha.</p><div class="photos">${f.options.map(([src,thumb],i)=>`<label><input type="radio" ${name} value="${esc(src)}" ${f.value===src?'checked':''}><img loading="lazy" src="${esc(thumb)}" alt="Foto ${i+1}"></label>`).join('')}</div>`;
 const input=f.type==='area'?`<textarea rows="5" ${name}>${esc(f.value)}</textarea>`:f.type==='select'?`<select ${name}>${choices(f.options,f.value)}</select>`:
 `<input type="${f.type}" ${name} value="${esc(f.value)}" ${f.type==='number'?`min="${f.min}" max="${f.max}" step="${f.key==='hours'?'any':f.step}"`:''}>`;
 return `<label>${title}${f.readonly?' · tarifa de grupo (solo lectura)':''}${input}</label>`;
}
async function edit(kind,id,start){
 const def=await api('editor',{kind,id});
 const tabs=[...new Set(def.fields.map(f=>f.tab))];
 let readVideos,readPricing;
 if(kind==='trip')tabs.sort((a,b)=>['Destinos','Zonas turísticas','General'].indexOf(b)-['Destinos','Zonas turísticas','General'].indexOf(a));
 if(kind==='trip'&&tabs.includes('Vídeos')){
   tabs.splice(tabs.indexOf('Vídeos'),1);
   tabs.splice(1,0,'Vídeos');
 }
 const trip=kind==='trip'&&db.trips.find(t=>t.slug===id);
 const intro=kind==='trip'&&id==='new'?'La ficha se creará en esta copia. Añade después las fechas en Calendario.':descriptions[kind]||'';
 dialog(id==='new'?({trip:'Nueva excursión',review:'Nueva reseña',pickup:'Nuevo punto',cities:'Nueva ciudad',resorts:'Nueva zona turística'})[kind]:def.title,title(kind)+' · '+env,
 `${editorNavigation(kind,tabs)}
 ${intro?`<p class="hint">${esc(intro)}</p>`:''}
 ${tabs.map(k=>`<div data-panel="${k}">${k==='Tarifas'?'<p class="hint">Al reservar solo se cobra el anticipo sobre la tarifa base. El resto y todos los extras se pagan al guía el día de la salida.</p>':''}
 ${k==='General'&&trip?`<div class="editHero">${tripCell(trip)}${link('Ver ficha',trip.url)}</div>`:''}
 ${k==='Zonas turísticas'?'<p class="hint">Marca solo las zonas desde las que se sale o se ofrece recogida. El traslado puede tener coste. Lanzarote es la zona general.</p>':k==='Destinos'?'<p class="hint">Marca los lugares de la ruta. Las recogidas se indican en Zonas turísticas.</p>':''}
   ${def.fields.filter(f=>f.tab===k).map(field).join('')}</div>`).join('')}`,async data=>{
   const changes={},files=new FormData();
   for(const f of def.fields){
     if(['templates','pricing'].includes(f.type)){
       const value=readPricing();
       if(id==='new'||JSON.stringify(value)!==JSON.stringify(f.value))changes[f.key]=value;
       continue;
     }
     if(f.type==='videos'){
       const videos=readVideos(files);
       if(JSON.stringify(videos)!==JSON.stringify(f.value))changes.videos=videos;
       continue;
     }
     if(f.type==='order'){
       const order=$$('#form .photo-order input').map(i=>i.value);
       if(order.some((src,i)=>src!==f.value[i])||'cover' in changes)changes.photoOrder=order;
       continue;
     }
     const value=f.type==='check'?data.has(f.key):data.get(f.key);
     if(f.type==='area'&&value===String(f.value).replaceAll('\r',''))continue;
     if(!f.readonly&&(id==='new'||String(value)!==String(f.value)))changes[f.key]=value;
   }
   if(!Object.keys(changes).length)throw Error('No hay cambios que guardar.');
   if(!files.keys().next().done){
     files.append('tripEdit',JSON.stringify({action:'update',kind,id,changes,version:db.version}));
     const response=await fetch(endpoint,{method:'POST',headers:{'X-TD-Panel':$('meta[name=csrf]').content},body:files});
     const result=await response.json().catch(()=>({}));
     if(!response.ok||!result.saved)throw Error(result.error||'No se ha podido guardar el vídeo. Comprueba el tamaño y vuelve a intentarlo.');
   }else await api('update',{kind,id,changes,version:db.version});
 },id==='new'?'Crear y guardar':'Guardar cambios');
 if($('#form .description-picker')){
   for(const panel of $$('#form [data-panel]')){
     const language=descriptionLanguages[panel.dataset.panel];
     if(language)panel.querySelectorAll('input,textarea').forEach(input=>input.lang=language);
   }
 }
 const pricing=def.fields.find(f=>['templates','pricing'].includes(f.type));
 if(pricing){
   readPricing=priceEditor(pricing);
   const target=$('#form [name=rule]')?.closest('label');
   if(target){
     const bar=document.createElement('div');
     bar.className='deposit-fields';
     target.before(bar);
     bar.append(target,$('#form [name=deposit]').closest('label'));
   }
 }
 const gallery=$('#form .photo-order');
 if(gallery)sortableMedia(gallery,true);
 const clips=def.fields.find(f=>f.type==='videos');
 if(clips)readVideos=tripVideoEditor(clips,def.videoLimits);
 hierarchyEditor(kind,id);
 showTab(tabs.includes(start)?start:tabs[0]);
}
function refundLabel(r){
 if(!r)return '';
 if(r.pending)return r.history[0].state==='review'?'Revisar devolución':'Devolución pendiente';
 if(r.returned===r.paid)return 'Devuelto';
 if(r.history[0]?.state==='failed')return 'Devolución fallida';
 return r.returned?'Devolución parcial':'Sin devolver';
}
function refundBadge(b){
 const r=b?.refund;
 if(!r)return '';
 const tone=r.pending||r.history[0]?.state==='failed'?'pending':r.returned?'confirmed':'';
 return '<div class="refund-badge">'+tag(refundLabel(r),tone)+(r.returned?'<small>'+money(r.returned/100)+'</small>':'')+'</div>';
}
const refundStates={processing:'En curso',pending:'Pendiente',review:'Por verificar',succeeded:'Devuelto',failed:'Fallido'};
const recordDate=stamp=>new Date(stamp*1000).toLocaleString('es-ES',{dateStyle:'short',timeStyle:'short',timeZone:'Atlantic/Canary'});
function refundPanel(b){
 const r=b.refund;
 if(!r)return '<p class="notice">Sin pago verificado en este motor. No se puede tramitar una devolución desde esta ficha.</p>';
 const pending=r.history.find(row=>['processing','pending','review'].includes(row.state));
 const action=r.mode==='demo'?'Simular devolución':r.mode==='test'?'Devolver en pruebas':'Devolver dinero';
 return `<section class="refund-box">
 <div class="cardhead"><h3>Devoluciones · ${providerName[r.gateway]}</h3>${tag(paymentLabels[r.mode])}</div>
 <div class="refund-amounts">${[['Cobrado',r.paid],['Devuelto',r.returned],['Disponible',r.available]].map(([label,v])=>`<div><small>${label}</small><strong>${money(v/100)}</strong></div>`).join('')}</div>
 ${!r.enabled?'<p>La pasarela no está habilitada en este entorno.</p>':pending?
 `<p>Hay una devolución de ${money(r.pending/100)} sin confirmar. Comprueba su estado antes de solicitar otra.</p>${button('Comprobar devolución','refundStatus:'+b.reference,'RefreshCw')}`:
 r.available?button(action,'refund:'+b.reference,'Wallet','primary'):tag('Importe íntegro devuelto','confirmed')}
 ${r.history.map(h=>`<div class="refund-log">${tag(refundStates[h.state],h.state==='succeeded'?'confirmed':'pending')} <strong>${money(h.amount/100)}</strong>
 <p>${esc(h.reason)}</p><small>${recordDate(h.created)} · ${esc(h.actor)} · Hora canaria</small>
 <small>${esc(h.id)}${h.provider_id?' · '+esc(h.provider_id):''}</small></div>`).join('')}
 </section>`;
}
function refundDialog(ref,verify){
 const b=db.bookings.find(item=>item.reference===ref),r=b?.refund;
 if(!r?.enabled||b.status!=='cancelled')return;
 if(dirty&&!confirm('¿Descartar los cambios de la nota interna?'))return;
 const issue=r.history.find(h=>['processing','pending','review'].includes(h.state));
 if(verify?!issue:r.pending||!r.available)return;
 modal.close();
 const max=(r.available/100).toFixed(2),demo=r.mode==='demo',real=r.mode==='live';
 const provider=providerName[r.gateway];
 const action=verify?'Comprobar estado':demo?'Simular devolución':real?'Confirmar devolución':'Devolver en pruebas';
 dialog(verify?'Verificar devolución':'Devolver dinero',ref+' · '+provider+' · '+paymentLabels[r.mode],
 `<h3>${esc(b.customer_name)}</h3><p>${b.items.map(t=>esc(t.name)+' · '+esc(t.dateLabel)).join('<br>')}</p>
 <div class="notice">${real?'El importe volverá al método de pago original.':'Prueba sin movimiento de dinero real.'} ${verify?'Solo se consultará el estado de la operación.':'Saldo disponible para devolver <strong>'+money(r.available/100)+'</strong>.'}</div>
 ${verify?`<p>${esc(issue.id)} · ${money(issue.amount/100)}</p>${!issue.provider_id&&!demo?`<label>Identificador de devolución de ${provider}<input name="provider" required maxlength="160" autocomplete="off"></label>`:''}`:
 `<label>Importe a devolver (€)<input name="amount" inputmode="decimal" required maxlength="10" value="${max.replace('.',',')}"></label>
 <small>Deja el saldo completo o escribe un importe menor para una devolución parcial.</small>
 <label>Motivo de la devolución<textarea name="reason" rows="3" maxlength="500" required></textarea></label>
 <label class="check"><input type="checkbox" required name="confirmed">He revisado la reserva y el importe.</label>`}`,
 async data=>{
   let result;
   if(verify)result=await api('refundStatus',{ref,id:issue.id,provider:data.get('provider')});
   else{
     const value=String(data.get('amount')).trim().replace(',','.');
     if(!/^\d{1,6}(?:\.\d{1,2})?$/.test(value))throw Error('Indica un importe con un máximo de dos decimales.');
     const [units,decimals='']=value.split('.');
     const amount=Number(units)*100+Number(decimals.padEnd(2,'0'));
     if(amount<1||amount>r.available)throw Error('El importe debe estar entre 0,01 € y '+money(r.available/100)+'.');
     const reason=String(data.get('reason')).trim();
     if(!reason||!data.has('confirmed'))throw Error('Indica el motivo y confirma el importe.');
     if(!confirm((real?'¿Devolver ':demo?'¿Simular la devolución de ':'¿Devolver en pruebas ')+money(amount/100)+' por '+provider+' para '+ref+'?'))throw Error('Operación descartada.');
     result=await api('refund',{ref,amount,reason,confirmed:true,version:r.history.length});
   }
   return {reopenBooking:ref,message:(demo?'Simulación · ':'')+refundStates[result.state]};
 },action);
}
const deliveryStates={
 demo:'Simulación',sending:'Pendiente de comprobación',failed:'Error de envío',accepted:'Aceptado por el servidor · Entrega sin confirmar',prepared:'Mensaje preparado · Falta enviar en WhatsApp',pdf_ready:'PDF preparado · Envío sin confirmar',
 smtp_ok:'Aceptado por el servidor SMTP',smtp_connect:'No se pudo conectar al servidor SMTP',smtp_login:'El remitente no pudo autenticarse',
 smtp_rejected:'El servidor rechazó el correo',smtp_unknown:'Recepción del correo sin confirmar',smtp_off:'Falta conectar el buzón'
};
function isTrial(b,t){
 return !live&&b.office&&b.receipt==='PRUEBA-ENVIO'&&Number(t.revision)===1;
}
function trialButtons(id){
 return button('Probar email','trial:'+id+':email','','send-email')+button('Probar WhatsApp','trial:'+id+':whatsapp','','send-chat');
}
function deliverySummary(t){
 return Object.entries(t.deliveries||{}).map(([channel,x])=>
  `<p class="delivery-log"><strong>${({email:'Email',whatsapp:'WhatsApp',test_email:'Prueba de email',test_wa:'Prueba de WhatsApp'})[channel]}</strong> · ${esc(deliveryStates[x.state])} · ${recordDate(x.created)} · ${esc(x.actor)}</p>`).join('');
}
function ticketLibrary(){
 return heading('E-tickets','Descarga la versión vigente de cada billete sin volver a enviarlo.','<a class="button" href="/admin/?legacy">Archivo y segunda fecha</a>'+button('E-ticket de oficina','officeNew','Tickets','primary'))+
 `<section class="card">${searchBar('Número, referencia, viajero o excursión',`<select id="filter" aria-label="Filtrar billetes">${choices([['','Todos los billetes'],['web','Web'],['office','Oficina'],['available','Disponibles'],['cancelled','Anulados']],filter)}</select>`)}<div id="list"></div></section>`;
}
function redrawTickets(){
 const entries=[];
 for(const b of [...db.bookings,...db.office]){
  const source=b.office?'office':'web',status=b.status==='confirmed'?'available':'cancelled';
  if(filter&&filter!==source&&filter!==status)continue;
  for(const [line,t] of Object.entries(b.tickets||{})){
   const item=b.items[line],reference=b.receipt||b.reference;
   if(!item||!includes([t.number,reference,b.customer_name,b.customer_email,item.name,item.dateLabel,b.locator].join(' '),query))continue;
   entries.push({b,t,line,item,reference,available:status==='available'});
  }
 }
 entries.sort((a,b)=>b.t.issued_at-a.t.issued_at);
 $('#count').textContent=entries.length+(entries.length===1?' e-ticket':' e-tickets');
 $('#list').innerHTML=entries.length?entries.map(({b,t,line,item,reference,available})=>{
  const id=b.reference+':'+line;
  return `<article class="pdf-row">
   <div><small>${b.office?'Oficina':'Web'} · ${recordDate(t.issued_at)} · v${Number(t.revision)}</small>
    <strong>${esc(t.number)}</strong>${button(reference,'booking:'+b.reference,'','plain')}</div>
   <div><strong>${esc(b.customer_name)}</strong><p>${esc(item.name)}</p><small>${esc(item.dateLabel)}</small></div>
   <div class="pdf-actions ticket-actions">${available?
    button('Descargar PDF','ticketPdf:'+id+':'+t.revision,'Download','primary')+(isTrial(b,t)?trialButtons(id):button('Email','deliver:'+id+':email')+button('WhatsApp','deliver:'+id+':whatsapp','','send-chat')):
    tag('Anulado','cancelled')}</div>
  </article>`;
 }).join(''):empty(query||filter?'No hay billetes que coincidan.':'Los billetes aparecerán aquí al emitirlos desde Reservas o E-tickets de oficina.');
}
function saveAttachment(encoded,type,filename){
 const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([bytes],{type}));a.download=filename;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
function whatsappResult(query,result,draft){
 const {ref,line,revision}=query;
 const demo=result.state==='demo';
 const file=new File([Uint8Array.from(atob(result.pdf),c=>c.charCodeAt(0))],draft.filename,{type:'application/pdf'});
 const payload={files:[file]};
 let canShare=false;
 try{canShare=!demo&&typeof navigator.share==='function'&&navigator.canShare?.(payload)===true}catch{}
 const to=result.recipient;
 const chat=!demo&&result.chat==='https://wa.me/'+to.slice(1)?result.chat:null;
 modal.innerHTML=`<section id="form"><div class="modalhead"><div><small>WhatsApp · ${esc(to)}</small>
  <h2>${demo?'Simulación de WhatsApp':'PDF listo para compartir'}</h2></div>${button('Cerrar','close','','plain')}</div>
  <div class="contents delivery-body">
   <div class="ticket-summary"><strong>${esc(file.name)}</strong><p>PDF · ${Math.ceil(file.size/1024)} KB</p></div>
   <div class="notice" role="status">${demo?'Se ha preparado el PDF de prueba. No se ha abierto WhatsApp ni enviado ningún archivo.':canShare?
    'Elige WhatsApp, selecciona el contacto '+esc(to)+' y pulsa Enviar.':'Este navegador no permite compartir el PDF directamente. Descárgalo y adjúntalo como documento en el chat.'}</div>
   ${canShare?button('Compartir PDF','sharePdf','','primary'):''}
   ${button('Descargar PDF','savePdf','Download',canShare?'':'primary')}
   ${chat?`<a class="button chat-link" href="${esc(chat)}" rel="noopener noreferrer" target="_blank">Abrir chat</a>
    <p class="hint">Para adjuntarlo manualmente, abre el chat de ${esc(to)} y selecciona Adjuntar → Documento. Elige el PDF descargado.</p>`:''}
   <div role="alert"></div></div>
  <div class="modalfoot">${button(ref.startsWith('OF-')?'Volver al e-ticket':'Volver a la reserva','booking:'+ref,'Tickets')}</div></section>`;
 const share=$('[data-action=sharePdf]'),save=$('[data-action=savePdf]'),notice=$('#form [role=status]');
 async function sendFile(sharing,fresh=false){
  if(save.disabled)return;
  save.disabled=true;
  if(share)share.disabled=true;
  try{
   if(!fresh){
    const current=await api('ticket',{ref,line});
    if(current.revision!==revision)throw Error('El e-ticket ha cambiado. Abre la versión vigente desde E-tickets.');
   }
   if(!modal.open||!save.isConnected)return;
   if(!sharing){saveAttachment(result.pdf,file.type,file.name);return}
   try{
    await navigator.share(payload);
    notice.textContent='Comprueba en WhatsApp que el PDF se ha enviado al contacto '+to+'.';
   }catch(error){
    notice.textContent=error.name==='AbortError'?'Se cerró el menú de compartir. Puedes volver a intentarlo.':
     'No se pudo compartir el archivo. Descarga el PDF y adjúntalo como documento en WhatsApp.';
   }
  }catch(error){if(save.isConnected)report(error)}
  finally{save.disabled=false;if(share)share.disabled=false}
 }
 save.onclick=()=>sendFile(false);
 if(share)share.onclick=()=>sendFile(true);
 modal.showModal();
 // The server just checked this revision. Use the original click while it is still active.
 if(canShare&&navigator.userActivation?.isActive)sendFile(true,true);
}
function emailResult(query,result,draft,to,download){
 const {ref,line,revision}=query;
 const demo=result.state==='demo';
 const title=demo?'Simulación completada':deliveryStates[result.state];
 const text=result.state==='smtp_unknown'?'Se perdió la conexión durante el envío. Comprueba el buzón antes de repetirlo.':demo?'No se ha enviado nada al cliente.':
  ['accepted','smtp_ok'].includes(result.state)?'El servidor aceptó el mensaje con el PDF adjunto. La entrega en destino aún no está confirmada.':'El servidor no ha aceptado el correo. Revisa la configuración antes de reenviar.';
 modal.innerHTML=`<section id="form"><div class="modalhead"><div><small>Email · ${esc(ref)}</small><h2>${esc(title)}</h2></div>${button('Cerrar','close','','plain')}</div>
  <div class="contents delivery-body"><div class="notice">${esc(text)}</div>
  <strong>${esc(to)}</strong><p>${esc(draft.filename)}</p>
  ${button('Descargar PDF','savePdf','Download','primary')+(demo?button('Descargar correo de prueba (.eml)','saveMail','Download'):'')}
   ${result.gmail?`<p>Si el correo no llega, puedes abrir Gmail y pulsar Enviar. El borrador incluye un enlace privado al PDF válido durante 7 días.</p>
   <a class="button" href="${esc(result.gmail)}" rel="noopener noreferrer" target="_blank">Abrir Gmail con el enlace</a>`:''}
   <div role="alert"></div></div>
  <div class="modalfoot">${button(ref.startsWith('OF-')?'Volver al e-ticket':'Volver a la reserva','booking:'+ref,'Tickets','primary')}</div></section>`;
 if(result.eml)$('[data-action=saveMail]').onclick=()=>saveAttachment(result.eml,'message/rfc822',draft.filename.replace(/\.pdf$/,'.eml'));
 modal.showModal();
 const save=()=>saveAttachment(result.pdf,'application/pdf',draft.filename);
 const btn=$('[data-action=savePdf]');
 btn.onclick=async()=>{
  btn.disabled=true;
  try{
   const current=await api('ticket',{ref,line});
   if(current.revision!==revision)throw Error('El e-ticket ha cambiado. Abre la versión vigente desde E-tickets.');
   save();
  }catch(error){report(error)}finally{btn.disabled=false}
 };
 if(download)save();
}
async function deliveryDialog(ref,line,channel,personalTest=false){
 const b=(ref.startsWith('OF-')?db.office:db.bookings).find(item=>item.reference===ref),t=b?.tickets?.[line];
 if(!t||b.status!=='confirmed')return;
 if(dirty&&!confirm('¿Descartar los cambios sin guardar de la reserva?'))return;
 const query={ref,line,channel,personalTest,revision:Number(t.revision)};
 let draft;
 busy=true;
 try{draft=await api('deliveryDraft',query)}finally{busy=false}
 const mail=channel==='email',name=mail?'email':'WhatsApp',again=draft.history.length>0;
 if(modal.open)modal.close();
 if(draft.demo&&!mail&&/^0+$/.test(draft.recipient))draft.recipient='+447700900123';
 const submit=draft.demo?(mail?'Simular envío':'Simular WhatsApp'):mail?(draft.realTest?'Enviar prueba real':again?'Reenviar email':'Enviar email'):(typeof navigator.share==='function'?'Compartir PDF':'Preparar PDF');
 dialog((personalTest?'Prueba por ':'E-ticket por ')+name,personalTest?b.receipt:ref,`
 <section class="delivery-body">
 <div class="ticket-summary">${tag(draft.demo?'Simulación · Sin envío real':draft.realTest?'Prueba real · Destino fijo':'E-ticket · v'+query.revision,draft.demo?'pending':'confirmed')}
  <h3>${esc(b.customer_name)}</h3><p>${esc(b.items[line].name)}</p><p>${esc(draft.filename)}</p>
  ${button('Descargar PDF','ticketPdf:'+ref+':'+line+':'+query.revision,'Download')}</div>
 <label>${mail?'Email del destinatario':'WhatsApp con prefijo internacional'}
 <input type="${mail?'email':'tel'}" name="recipient" maxlength="${mail?254:35}" value="${esc(draft.recipient)}" ${personalTest?'readonly':'required'} autocomplete="off"></label>
 <small>${personalTest?(draft.realTest?(mail?'Solo se usará tu destino de prueba.':'Selecciona este número al compartir el PDF en WhatsApp.'):'Destino ficticio. No se enviará ningún mensaje.'):
  mail?'Los cambios del destinatario solo se aplican a este envío.':'Elige este contacto en WhatsApp antes de enviar.'}</small>
 ${mail?`<h3>${esc(draft.subject)}</h3><p class="delivery-text">${esc(draft.text)}</p>`:
  `<div class="notice"><strong>Documento PDF adjunto</strong><p>${draft.demo?'Podrás descargar el PDF de la simulación sin abrir WhatsApp.':
  'Elige WhatsApp en el menú Compartir y confirma el contacto. Si tu dispositivo no lo permite, podrás descargar el archivo y adjuntarlo en el chat.'}</p></div>`}
 ${draft.sender?`<p>Remitente · <strong>${esc(draft.sender)}</strong></p>${draft.smtpReady?'':'<p class="notice">El correo directo está desactivado. Puedes preparar un borrador de Gmail con el enlace al PDF.</p>'}`:''}
 ${mail?`<p>${draft.sender&&!draft.smtpReady?'El envío se confirma en Gmail.':'El correo incluye el PDF adjunto.'}</p>`:''}
 ${again?`<details class="delivery-history" open><summary>Historial de esta versión · ${draft.history.length}</summary>${draft.history.map(x=>`<p>${esc(deliveryStates[x.state])} · ${esc(x.destination)}<br><small>${recordDate(x.created)} · ${esc(x.actor)}</small></p>`).join('')}</details>`:''}
 ${mail?'<label class="check"><input type="checkbox" name="download">Descargar también el PDF al enviar</label>':''}
 <label class="check"><input type="checkbox" name="confirmed" required>He revisado el destinatario y el e-ticket${again?' y quiero repetir la operación':''}.</label>
 </section>`,async data=>{
  const recipient=data.get('recipient').trim();
  const result=await api('deliverTicket',{...query,recipient,confirmed:data.has('confirmed'),confirmTest:draft.realTest===true&&data.has('confirmed'),attempt:draft.attempt});
  t.deliveries??={};
  t.deliveries[personalTest?(mail?'test_email':'test_wa'):channel]={state:result.state,created:result.created,actor:result.actor};
  return {showResult:()=>mail?emailResult(query,result,draft,recipient,data.has('download')):whatsappResult(query,result,draft)};
 },draft.sender&&!draft.smtpReady?'Preparar borrador de Gmail':submit);
 $('#form [name=recipient]').addEventListener('input',()=>{$('#form [name=confirmed]').checked=false});
}
function ticketButton(b,line,detail=false){
 const t=b.tickets?.[line];
 if(b.status==='cancelled')return t?'<p>'+tag('E-ticket anulado','cancelled')+' '+esc(t.number)+'</p>':'';
 if(b.status!=='confirmed'||(!b.office&&!b.source?.includes('-')))return '';
 const action=b.reference+':'+line;
 return '<div class="ticket-actions">'+(t?
   button('Descargar PDF','ticketPdf:'+action,'Download')+
   (isTrial(b,t)?trialButtons(action):button('Email','deliver:'+action+':email','','send-email')+button('WhatsApp','deliver:'+action+':whatsapp','','send-chat'))+
   button('Editar e-ticket','ticket:'+action,'','plain'):
   button('Crear e-ticket','ticket:'+action,'Tickets',detail?'primary':''))+'</div>'+
   (t&&detail?'<small>'+esc(t.number)+' · v'+esc(t.revision)+' · '+recordDate(t.issued_at)+' · '+esc(t.actor)+'</small>'+deliverySummary(t):'');
}
async function ticketDialog(ref,line,downloadOnly,revisionShown){
 if(!downloadOnly&&dirty&&!confirm('¿Descartar los cambios sin guardar de la reserva?'))return;
 const query={ref,line};
 let ticket;
 busy=true;
 try{
  ticket=await api('ticket',query);
  if(downloadOnly){
   if(!ticket.token)throw Error('Todavía no se ha emitido este e-ticket.');
   if(revisionShown&&ticket.revision!==Number(revisionShown))throw Error('El e-ticket ha cambiado. Abre la versión vigente desde E-tickets.');
   const pdf=await import('./ticket-pdf.js?v=coast1');
   notify('Preparando PDF…');await pdf.download(ticket);notify('PDF preparado');
   return;
  }
 }finally{busy=false}
 const {document:d,revision}=ticket,m=d.manual;
 if(modal.open)modal.close();
 const input=(key,label,max,attrs='')=>`<label>${label}<input name="${key}" maxlength="${max}" value="${esc(m[key])}" ${attrs}></label>`;
 dialog(revision?'Editar e-ticket':'Crear e-ticket',ref,`
 <section class="ticket-summary">
  ${tag(d.demo?'Simulación · Sin validez':'Reserva confirmada',d.demo?'pending':'confirmed')}
  <h3>${esc(d.tour)}</h3><p>${esc(d.departure)} · ${esc(d.package)}</p>
  <div class="ticket-client"><strong>${esc(d.customer)}</strong><p>${esc(d.email)} · ${esc(d.phone)}</p></div>
  <p>${d.rates.map(p=>esc(p.qty+' × '+p.label)+' · '+money(p.price)).join(' / ')}</p>
  <div class="ticket-totals">${[['Total',d.total],['Pagado',d.paid],['Pendiente',d.total-d.paid]].map(([label,value])=>`<div><small>${label}</small><strong>${money(value/100)}</strong></div>`).join('')}</div>
 </section>
 <div class="ticket-fields">
  ${input('locator','Localizador del proveedor *',70,'required pattern=".*\\S.*"')}${input('language','Idioma de la excursión',45)}
 ${input('hotel','Hotel y habitación',200)}${input('country','País',80)}
 ${input('point','Punto de recogida',240)}${input('time','Hora de recogida',5,'type="time"')}
 </div>
 <label>Notas para el viajero<textarea name="notes" rows="2" maxlength="700">${esc(m.notes)}</textarea></label>
 <p>${revision?'Si modificas el e-ticket se sustituirá el QR anterior. ':''}El PDF se descargará sin enviar correos ni mensajes.</p>`,
 async data=>{
  const pdf=await import('./ticket-pdf.js?v=coast1');
  await pdf.ready();
  const saved=await api('issueTicket',{...query,manual:Object.fromEntries(data),revision});
  try{await pdf.download(saved)}
  catch{return {reopenBooking:ref,message:'E-ticket guardado. Vuelve a pulsar Descargar PDF.'}}
  return {reopenBooking:ref,message:'E-ticket guardado · PDF preparado'};
 },revision?'Guardar y descargar PDF':'Emitir y descargar PDF');
}
function editBooking(ref){
 if(ref.startsWith('OF-'))return officeDetail(db.office.find(b=>b.reference===ref));
 const b=db.bookings.find(x=>x.reference===ref);
 const cancelled=b.status==='cancelled', c=b.cancellation;
 dialog(ref,'Reserva · '+env,`<div class="notice">${cancelled?'Reserva cancelada'+(c?' · '+recordDate(c.cancelled_at)+' · '+esc(c.actor)+(c.reason?'<br>'+esc(c.reason):''):''):'La cancelación libera las plazas de toda la reserva. Después podrás gestionar la devolución.'}</div>
 <h3>${esc(b.customer_name)}</h3><p>Registrada el ${esc(b.created_at)} UTC · ${esc(b.source)}</p><p>${esc(b.customer_email)} · ${esc(b.customer_phone)}</p><p>${esc([b.hotel,b.pickup,b.notes].filter(Boolean).join(' · '))}</p>
 ${b.items.map((i,n)=>`<div class="item"><strong>${esc(i.name)}</strong><p>${esc(i.dateLabel)} · ${esc(i.pkgName)}</p><small>${[...i.pax,...(i.extras||[])].map(p=>esc(p.qty+' × '+p.label)+' · '+money(p.price)).join(' / ')}</small>${ticketButton(b,n,true)}</div>`).join('')}
 ${b.source?.includes('-')?tag(b.source.includes('demo')?'Simulación · sin cargo':'Pasarela · '+b.source,'pending'):''}
 <h3>Total ${money(b.total)} · ${b.source?.includes('demo')?'Pago simulado':b.source?.includes("-")?"Importe del pago":"Anticipo previsto"} ${money(b.deposit)}</h3>
 ${b.status==='confirmed'?'<p>Saldo en destino <strong>'+money(Math.max(0,b.total-b.deposit))+'</strong></p>':''}
 ${cancelled?refundPanel(b)+'<input type="hidden" name="status" value="cancelled">':`<label>Estado<select name="status">${choices(Object.entries(stateNames).filter(([k])=>!b.source?.includes("-")||k===b.status||k==="cancelled"),b.status)}</select></label>
 <label id="cancelReason" hidden>Motivo de la cancelación<textarea name="reason" rows="2" maxlength="500"></textarea></label>`}
 <label>Nota interna<textarea name="note" rows="3" maxlength="3000">${esc(b.note)}</textarea></label>`,
 async data=>{
  const cancel=data.get('status')==='cancelled'&&!cancelled;
  if(cancel&&!String(data.get('reason')).trim())throw Error('Indica el motivo de la cancelación.');
  if(cancel&&!confirm('¿Cancelar todas las excursiones de '+ref+' y liberar las plazas? Se anularán sus e-tickets. El dinero se devuelve en un paso aparte.'))throw Error('No se ha cancelado.');
  await api('booking',{ref,revision:b.revision,before:b.status,...Object.fromEntries(data)});
  if(cancel)return {reopenBooking:ref,message:'Reserva cancelada · Plazas liberadas'};
 });
 if(!cancelled){
   const status=$('#form select[name=status]');
   status.onchange=()=>{
     const cancel=status.value==='cancelled';
     $('#cancelReason').hidden=!cancel;
     $('#cancelReason textarea').required=cancel;
     $('#form button[type=submit]').textContent=cancel?'Cancelar reserva':'Guardar cambios';
   };
 }
 $('#form .modalfoot [data-action=close]').textContent='Cerrar';
}
function editDay(slug,pkg){
 const list=db.trips.filter(t=>!t.paused&&t.packages.some(p=>!p.blocked));
 if(!list.length)return notify('No hay excursiones disponibles.');
 if(slug&&!list.some(t=>t.slug===slug))return notify('Reanuda la venta o revisa las modalidades de esta excursión.');
 dialog('Gestionar salida','Calendario · '+env,`<label>Excursión<select id="tour">${choices(list.map(t=>[t.slug,t.name]),slug)}</select></label>
 <label>Modalidad<select id="pkg"></select></label><label>Fecha<input id="date" type="date" min="${db.today}" value="${day}" required></label><div id="slot"></div>`,
 async data=>{
  const mode=data.get('mode');
  if(mode==='close'&&!confirm('¿Cerrar esta fecha para todos los horarios de la modalidad? Las reservas existentes se conservan.'))throw Error('Cierre descartado.');
  const date=$('#date').value,id=$('#tour').value;
  await api('day',{date,id,mode,pkg:Number($('#pkg').value),seats:Number(data.get('seats')),time:data.get('time'),version:db.version});
  day=date;picked=id;
 });
 function redraw(){
   const t=list.find(t=>t.slug===$('#tour').value),p=t.packages.find(p=>p.id===Number($('#pkg').value)),date=$('#date').value;
   const row=p.dates.find(d=>d[0]===date),closed=p.changes[date]?.closed;
   const minimum=Math.max(1,...slotInfo(t,p,date,row).map(s=>s.booked+s.held));
   $('#slot').innerHTML=closed?'<p class="notice">Se volverán a habilitar los horarios de esta fecha.</p><input type="hidden" name="mode" value="restore">':
   `<label>Acción<select name="mode" id="mode">${choices(row?[['set','Actualizar plazas por horario'],['close','Cerrar todas las salidas del día']]:[['set','Añadir salida']])}</select></label>
    ${row?`<p>${esc(row[2].join(' · ')||'Sin horario fijo')}</p>`:'<label>Hora (opcional)<input type="time" name="time"></label>'}
    <label id="seatField">Cupo total por horario<input type="number" min="${minimum}" max="5000" name="seats" value="${row?.[1]??''}" required>
     <small>Incluye las plazas reservadas y retenidas. Mínimo actual por horario · ${minimum}.</small></label>
    <p class="hint">Las opciones marcadas ES o EN/DE tienen calendarios independientes. Las demás se aplican a todos los idiomas. La antelación mínima es de ${t.cutoff} días.</p>`;
   if($('#mode'))$('#mode').onchange=e=>{$('#seatField').hidden=$('#seatField input').disabled=e.target.value==='close'};
 }
 function modes(){
  const t=list.find(t=>t.slug===$('#tour').value);
  $('#pkg').innerHTML=choices(t.packages.filter(p=>!p.blocked).map(p=>[p.id,p.name]),pkg);redraw();
 }
 $('#tour').onchange=modes;$('#pkg').onchange=redraw;$('#date').onchange=redraw;modes();
}
function csv(){
 const rows=matching();if(!rows.length)return notify('No hay reservas que exportar.');
 const values=[['Referencia','Estado','Cliente','Correo','Fecha','Total EUR','Anticipo EUR','Devuelto EUR','Pendiente de devolución EUR','Estado de devolución','Motivo de cancelación'],...rows.map(b=>[b.reference,stateNames[b.status],b.customer_name,b.customer_email,b.items.map(i=>i.date).join(', '),b.total,b.deposit,(b.refund?.returned||0)/100,(b.refund?.pending||0)/100,refundLabel(b.refund),b.cancellation?.reason||''])];
 const raw=values.map(row=>row.map(v=>'"'+String(v).replace(/^\s*[=+@-]/,"'$&").replaceAll('"','""')+'"').join(';')).join('\r\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+raw],{type:'text/csv;charset=utf-8'}));a.download='reservas-'+db.today+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
let operationVersion='',checking=false;
async function refresh(){db=await api('snapshot');operationVersion='';shell();render()}
async function checkOperations(){
 const watches=()=>['home','bookings','tickets','office','payments','clients','trip','rates','calendar'].includes(active);
 if(checking||document.hidden||busy||dirty||!db||document.querySelector('dialog[open]')||!watches())return;
 const initial=db;
 checking=true;
 try{
  const result=await api('operations',{version:operationVersion});
  if(result.unchanged||db!==initial||busy||dirty||document.querySelector('dialog[open]')||!watches())return;
  if(!db.readonly&&(result.catalogueVersion!==db.version||result.calendar.today!==db.today)){
   const updated=await api('snapshot');
   if(db!==initial||busy||dirty||document.querySelector('dialog[open]'))return;
   db=updated;operationVersion='';
   if(day<db.today)day=db.today;
   if(picked&&!db.trips.some(t=>t.slug===picked))picked='';
   render();return;
  }
  // Keep the search, report filters and calendar controls intact on clock-only polls.
  const before=db.calendar?.clock,now=result.calendar.clock;
  const departurePassed=before!==now&&db.trips.some(t=>t.packages.some(p=>
   p.dates.find(d=>d[0]===db.today)?.[2].some(h=>h>before&&h<=now)));
  const inventoryChanged=departurePassed||JSON.stringify(db.calendar?.slots)!==JSON.stringify(result.calendar.slots);
  db.calendar=result.calendar;
  operationVersion=result.version;
  const officeChanged=JSON.stringify(db.office)!==JSON.stringify(result.office);
  db.office=result.office;
  if(active==='office'&&officeChanged)redrawOffice();
  const changed=JSON.stringify(db.bookings)!==JSON.stringify(result.bookings);
  const transactions=JSON.stringify(db.payments.rows)!==JSON.stringify(result.rows);
  const newest=result.bookings[0]?.reference;
  const added=changed&&newest&&!db.bookings.some(b=>b.reference===newest);
  db.bookings=result.bookings;db.payments.rows=result.rows;
  if(active==='calendar'&&(inventoryChanged||changed))render();
  else if(['trip','rates'].includes(active)&&inventoryChanged)$('#list').innerHTML=tripList();
  else if(active==='bookings'&&changed)redrawBookings();
  else if(active==='tickets'&&(changed||officeChanged))redrawTickets();
  else if(active==='home'&&(changed||inventoryChanged)||active==='clients'&&changed||active==='payments'&&(transactions||changed))render();
  if(added)notify('Nueva reserva · '+newest);
 }catch{notify('No se han podido actualizar las reservas. Se volverá a intentar.')}
 finally{checking=false}
}
async function handle(str){
 const [action,a,b,c]=str.split(':');
 if(action==='frame')return editFrame(a);
 if(action==='carousel')return manageHero(a);
 if(action==='edit')return edit(a,b,c);
 if(action==='booking')return editBooking(a);
 if(action==='officeNew')return officeEditor();
 if(action==='officeCancel')return cancelOffice(a);
 if(action==='ticket'&&a.startsWith('OF-'))return officeEditor(a);
 if(action==='ticket'||action==='ticketPdf')return ticketDialog(a,Number(b),action==='ticketPdf',c);
 if(action==='deliver'||action==='trial')return deliveryDialog(a,Number(b),c,action==='trial');
 if(action==='refund'||action==='refundStatus')return refundDialog(a,action==='refundStatus');
 if(action==='menu')document.body.classList.toggle('show');
 if(action==='close')closeModal();
 if(action==='go')go(a);
 if(action==='password'){
   dialog('Cambiar contraseña',env,`<p>El cambio solo se aplica a este panel y cierra sus sesiones abiertas.</p>
   <label>Contraseña actual<input name="current" type="password" autocomplete="current-password" required></label>
   <label>Nueva contraseña<input name="next" type="password" minlength="12" maxlength="72" autocomplete="new-password" required></label>
   <label>Repetir contraseña<input name="again" type="password" minlength="12" maxlength="72" autocomplete="new-password" required></label>`,
   async data=>{if(data.get('next')!==data.get('again'))throw Error('Las contraseñas nuevas no coinciden.');await api('password',{current:data.get('current'),next:data.get('next')});dirty=false;location.replace('/admin/')},'Guardar y cerrar sesión');
   $('#form').method='post';
 }
 if(action==='logout'){await api('logout');location.reload()}
 if(action==='refresh'){await refresh();notify('Datos actualizados')}
 if(action==='date'){
   if(active!=='calendar'){history.replaceState(null,'','#calendar');active='calendar';picked=''}
   day=a;render();
 }
 if(action==='schedule'){history.replaceState(null,'','#calendar');active='calendar';picked=a;day=nextDate(db.trips.find(t=>t.slug===a))||db.today;render();window.scrollTo(0,0)}
 if(action==='day')editDay(a,b);
 if(action==='addDate')editDay(picked);
 if(action==='csv')csv();
 if(action==='upload')upload();
 if(action==='gateway')gatewayDialog(a);
 if(action==='paymentProfile')paymentProfile();
 if(action==='recheck'){await api('recheck',{reference:a});await refresh();notify('Operación revisada')}
 if(action==='photo'){
   const image=db.media[Number(a)];
   if(image)window.open(image.src,'_blank','noopener');
 }
 if(action==='undo')dialog('Restaurar versión anterior','Historial','<p>Se revertirá el último cambio de la web. Las reservas se conservarán.</p>',()=>api('undo',{version:db.version}),'Restaurar');
}
const paymentLabels={demo:'Simulación',test:'Pruebas conectadas',off:'Desactivada',live:'Producción'};
const chargeLabels={deposit:'Anticipo de cada excursión'};
const providerName={stripe:'Stripe',paypal:'PayPal'};
if(modal){
 modal.oncancel=e=>{e.preventDefault();closeModal()};
 window.onbeforeunload=e=>{if(dirty){e.preventDefault();e.returnValue=''}};
 document.addEventListener('click',e=>{
   const btn=e.target.closest('[data-action]'),tab=e.target.closest('[data-tab]');
   if(!e.target.closest('.global')||btn)$('#results').hidden=true;
   if(e.target.id==='shade'||e.target.closest('nav a'))document.body.classList.remove('show');
   if(tab)showTab(tab.dataset.tab);
   if(btn?.dataset.action==='password')e.preventDefault();
   if(btn&&!busy)handle(btn.dataset.action).catch(report);
 });
 document.addEventListener('keydown',e=>{
   if(e.ctrlKey&&e.key==='k'&&!modal.open){e.preventDefault();$('#find').focus()}
   if(e.key==='Escape'){$('#results').hidden=true;document.body.classList.remove('show')}
   if(e.key==='Enter'&&e.target.id==='find')$('#results button')?.click();
 });
 try{
   db=await api('snapshot');shell();route();window.onhashchange=()=>{route();checkOperations()};
   setInterval(checkOperations,15000);window.addEventListener('focus',checkOperations);document.addEventListener('visibilitychange',checkOperations);
 }catch(err){$('#view').textContent=err.message}
}


// Use the published hero and styles from this site. The preview has its own
// responsive viewport and cannot run analytics, submit forms or follow links.
function heroPreview(root,page,slug,src,paint){
 const box=root.querySelector('.frame-window'),language=root.querySelector('.frame-language');
 const notice=root.querySelector('.frame-status');
 const home={es:'/es/',en:'/',de:'/de/'};
 const routes=page.url&&page.id!=='world'?{es:page.url,...db.territories.find(t=>t.id===page.id)?.path}:home;
 for(const option of [...language.options])if(!routes[option.value])option.remove();
 let device,view,request,disposed=false;
 function layout(){
   if(!view||disposed)return;
   const {frame,hero,media,rail,button,input,placeholder}=view;
   const [w,h]=device==='mobile'?[390,844]:[1440,900];
   frame.style.width=w+'px';frame.style.height=h+'px';
   const threshold=input.form.dataset.scope===''?235:410;
   input.placeholder=input.clientWidth<threshold?input.dataset.short||placeholder:placeholder;
   rail.scrollLeft=button.offsetLeft+(button.offsetWidth-rail.clientWidth)/2;
   const scale=box.clientWidth/w;
   frame.style.transform='scale('+scale+')';
   box.style.height=Math.ceil(hero.getBoundingClientRect().height*scale)+'px';
   const rect=media.getBoundingClientRect();
   view.size={w:rect.width*scale,h:rect.height*scale};
   paint();
 }
 const observer=new ResizeObserver(layout);
 observer.observe(box);
 function select(next){
   device=next;
   root.dataset.device=device;
   layout();
 }
 async function load(){
   const lang=language.value;
   request?.abort();
   const controller=request=new AbortController();
   const {signal}=controller;
   delete notice.dataset.failed;notice.textContent='Cargando vista previa…';
   try{
     const path=new URL(routes[lang],location.origin);
     if(path.origin!==location.origin)throw Error();
     const response=await fetch(path,{cache:'no-store',signal});
     if(!response.ok)throw Error();
     const template=document.createElement('template');
     template.innerHTML=await response.text();
     if(signal.aborted)return;
     const source=template.content,hero=source.querySelector('section.experiences');
     const slides=[...hero.querySelectorAll('.experience')],slide=slides.find(n=>n.dataset.slug===slug);
     if(!slide||slide.dataset.src!==src)throw Error();
     const controls=hero.querySelector('.experience-controls'),rail=controls.querySelector('.experience-list');
     const button=rail.children[slides.indexOf(slide)],input=hero.querySelector('.finder input[name=q]');
     slides.forEach((s,i)=>{s.hidden=s!==slide;rail.children[i].setAttribute('aria-pressed',String(s===slide))});
     controls.hidden=slides.length<2;
     hero.querySelectorAll('script,noscript,iframe,object,embed').forEach(n=>n.remove());
     const media=slide.querySelector('.experience-media'),image=media.querySelector('img');
     media.style.overflow='hidden';
     const frame=document.createElement('iframe');
     frame.setAttribute('sandbox','allow-same-origin');
     frame.tabIndex=-1;frame.inert=true;frame.title='Vista previa de la portada';
     const loaded=new Promise(resolve=>frame.onload=resolve);
     frame.src='/admin/?heroPreview=1';
     signal.addEventListener('abort',()=>frame.remove(),{once:true});
     box.append(frame);
     await loaded;
     if(signal.aborted)return;
     const doc=frame.contentDocument;
     if(!doc?.body.hasAttribute('data-preview'))throw Error();
     doc.documentElement.lang=lang;
     if(page.url){doc.body.id='td-top';doc.body.dataset.landing=page.id}
     const links=[...source.querySelectorAll('link[rel=stylesheet]')].map(link=>{
       const href=new URL(link.getAttribute('href'),location.origin);
       const required=href.origin===location.origin&&href.pathname.startsWith('/assets/');
       if(!required&&href.origin!=='https://fonts.googleapis.com')return;
       const css=doc.createElement('link');
       css.rel='stylesheet';css.href=href.href;
       return new Promise((resolve,reject)=>{
         css.onload=resolve;css.onerror=required?reject:resolve;doc.head.append(css);
       });
     });
     const glyphs=source.querySelector('svg defs')?.closest('svg');
     if(glyphs)doc.body.append(glyphs);
     const main=doc.createElement('main');main.id='main';main.append(hero);doc.body.append(main);
     image.src=src;
     await Promise.all([...links,image.decode()]);
     if(signal.aborted)return;
     view={frame,hero,media,image,rail,button,input,placeholder:input.placeholder};
     layout();
     frame.style.visibility='visible';
     box.classList.add('composed');notice.textContent='';
     observer.observe(hero);
     doc.fonts.ready.then(()=>{if(!signal.aborted)layout()});
   }catch{
     if(signal.aborted)return;
     controller.abort();
     notice.dataset.failed='';notice.textContent='No se pudo cargar esta portada. Se muestra solo la foto. Puedes volver a intentarlo.';
   }
 }
 function refresh(){
   if(view)observer.unobserve(view.hero);
   view=null;box.classList.remove('composed');box.style.height='';
   paint();load();
 }
 language.onchange=refresh;
 root.querySelector('.frame-retry').onclick=refresh;
 modal.addEventListener('close',()=>{disposed=true;observer.disconnect();request?.abort()},{once:true});
 load();
 return {select,get current(){return view}};
}

async function editFrame(slug){
 const page={id:'home',name:'Portada',slides:db.sections.hero};
 const slide=page.slides.find(x=>x.id===slug);
 if(!slide)throw Error('Actualiza la portada antes de editar.');
 const id='@frame/'+page.id+'/'+slug;
 const model=await api('editor',{kind:'hero',id});
 if(model.version!==db.version||model.src!==slide.image)throw Error('Hay cambios nuevos. Actualiza el panel antes de editar.');
 const values=structuredClone(model.values);
 let device=matchMedia('(max-width:800px)').matches?'mobile':'desktop',drag;
 dialog('Ajustar encuadre',page.name+' · '+slide.label,`<div class="frame-editor">
   <div class="frame-toolbar"><div class="frame-devices" role="group" aria-label="Vista previa">
    <button type="button" data-device="desktop">Ordenador</button><button type="button" data-device="mobile">Móvil</button>
   </div>
   <select class="frame-language" aria-label="Idioma de la vista previa"><option value="es">Español</option><option value="en">English</option><option value="de">Deutsch</option></select></div>
   <div class="frame-stage"><div class="frame-window">
    <img src="${esc(model.src)}" alt="${esc(slide.label)}" draggable="false">
   </div></div>
   <div class="frame-settings">
   <span class="frame-status" role="status"></span><button type="button" class="frame-retry">Reintentar</button>
   <p class="frame-help">Arrastra la foto para encuadrarla. El buscador y los textos quedan fijos. El encuadre se comparte en los tres idiomas.</p>
   <div class="frame-controls">${[['zoom','Zoom'],['x','Horizontal'],['y','Vertical']].map(([key,title])=>
     `<label>${title}<input type="range" min="${key==='zoom'?100:0}" max="${key==='zoom'?250:100}" step="1" data-frame="${key}"><output></output></label>`
   ).join('')}</div>
   <div class="frame-footer"><small></small><button type="button" data-reset-frame>${icon('RotateCcw')} Restablecer</button></div></div>
 </div>`,async()=>{
   if(!dirty)throw Error('Mueve la foto o ajusta el zoom antes de guardar.');
   await api('update',{kind:'hero',id,version:model.version,changes:{src:model.src,...values}});
 },'Guardar encuadre');
 const root=$('.frame-editor'),box=root.querySelector('.frame-window'),img=box.querySelector('img');
 const buttons=root.querySelectorAll('[data-device]'),reset=root.querySelector('[data-reset-frame]');
 const sliders=root.querySelectorAll('[data-frame]');
 const submit=$('#form [type=submit]');
 const same=(a,b)=>a.x===b.x&&a.y===b.y&&a.zoom===b.zoom;
 const preview=heroPreview(root,page,slug,model.src,draw);
 const hasChanges=()=>Object.keys(values).some(key=>!same(values[key],model.values[key]));
 function space(){
   const {w,h}=preview.current?.size||{w:box.clientWidth,h:box.clientHeight};
   const scale=Math.max(w/img.naturalWidth,h/img.naturalHeight)*values[device].zoom/100;
   return {x:Math.max(0,img.naturalWidth*scale-w),y:Math.max(0,img.naturalHeight*scale-h)};
 }
 function draw(){
   const v=values[device],pos=v.x+'% '+v.y+'%';
   for(const photo of [img,preview.current?.image]){
     if(!photo)continue;
     photo.style.objectPosition=photo.style.transformOrigin=pos;
     photo.style.transform='scale('+v.zoom/100+')';
   }
   const room=img.naturalWidth?space():{x:0,y:0};
   for(const input of sliders){
     const key=input.dataset.frame;
     input.value=v[key];
     input.nextElementSibling.textContent=v[key]+' %';
     input.disabled=key!=='zoom'&&room[key]<.5;
   }
   for(const btn of buttons){
     const key=btn.dataset.device;
     btn.setAttribute('aria-pressed',String(key===device));
     btn.classList.toggle('changed',!same(values[key],model.values[key]));
   }
   reset.disabled=same(v,model.defaults[device]);
   dirty=hasChanges();
   submit.disabled=!dirty||!img.naturalWidth;
 }
 function select(key){
   drag=null;device=key;
   preview.select(key);
   const [w,h]=model.sizes[key];
   box.style.aspectRatio=w+' / '+h;
   box.style.maxWidth=Math.min(680,270*w/h)+'px';
   root.querySelector('small').textContent=key==='mobile'?'Móvil · hasta 800 px':'Ordenador · más de 800 px';
   reset.setAttribute('aria-label','Restablecer solo el encuadre de '+(key==='mobile'?'móvil':'ordenador'));
   draw();
 }
 for(const btn of buttons)btn.onclick=()=>select(btn.dataset.device);
 reset.onclick=()=>{values[device]={...model.defaults[device]};draw()};
 // The shared form otherwise marks even a return to the initial value as dirty.
 $('#form').oninput=e=>{
   const key=e.target.dataset.frame;
   if(key){values[device][key]=Number(e.target.value);draw()}
 };
 box.onpointerdown=e=>{
   if(busy||!img.naturalWidth||!e.isPrimary||e.button!==0)return;
   e.preventDefault();box.setPointerCapture(e.pointerId);
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:{...values[device]},room:space()};
   box.classList.add('moving');
 };
 box.onpointermove=e=>{
   if(!drag||drag.id!==e.pointerId||busy)return;
   for(const [key,at] of [['x',e.clientX],['y',e.clientY]]){
     if(drag.room[key]<.5)continue;
     const percent=drag.start[key]-100*(at-drag[key])/drag.room[key];
     values[device][key]=Math.max(0,Math.min(100,Math.round(percent)));
   }
   draw();
 };
 box.onlostpointercapture=()=>{drag=null;box.classList.remove('moving')};
 img.onload=draw;
 img.onerror=()=>{if(root.isConnected)report(Error('No se pudo cargar la foto para encuadrarla.'))};
 select(device);
}

function heroPage(){
 const slides=db.sections.hero;
 return heading('Portada','Carrusel de excursiones · '+slides.length+' imágenes',button('Gestionar carrusel','carousel','Images','primary'))+
 `<section class="card pad">
  <div class="cardhead"><h2>Orden publicado</h2>${link('Ver portada','/es/')}</div>
  <p>La primera visita empieza en la imagen 1. Al volver, el visitante verá la siguiente del carrusel.</p>
  <div class="hero-published">${slides.map(({id,image,label,hint},i)=>`<article>
   <div class="hero-preview"><img src="${esc(image)}" alt="" loading="lazy"><span class="photo-num">${i+1}</span></div>
   <strong>${esc(label)}</strong><small>${esc(hint)}</small>
   <div>${button('Cambiar foto','carousel:'+id,'Images')}${button('Textos','edit:hero:'+id,'Pencil')}${button('Encuadre','frame:'+id,'SlidersHorizontal')}</div>
  </article>`).join('')}</div>
 </section>`;
}

async function manageHero(start){
 const model=await api('editor',{kind:'hero',id:'@carousel'});
 if(model.version!==db.version)throw Error('Hay cambios nuevos. Actualiza el panel antes de editar.');
 const bySlug=new Map(model.tours.map(t=>[t.slug,t]));
 const preview=src=>`<img draggable="false" loading="lazy" src="${esc(src)}" alt="">`;
 const card=({slug,src})=>`<div class="photo-item hero-item" data-slug="${esc(slug)}" data-src="${esc(src)}">
   <div class="hero-preview">${preview(src)}<span class="photo-num"></span></div>${grip}
   <strong>${esc(bySlug.get(slug).name)}</strong>
   <div><button type="button" data-slide="edit">Cambiar</button><button type="button" data-slide="remove">Quitar</button></div>
 </div>`;
 dialog('Gestionar carrusel','Portada · '+env,`<div class="hero-board">
   <div class="hero-bar"><strong></strong><button type="button" data-slide="new">${icon('Plus')} Añadir excursión</button></div>
   <p class="hint">Arrastra las fotos para ordenarlas. En móvil usa el asa de puntos. Quitar una foto del carrusel conserva la excursión y sus imágenes.</p>
   <div class="hero-grid-edit">${model.slides.map(card).join('')}</div>
 </div>
 <div class="hero-pick" hidden>
   <button type="button" data-slide="back">${icon('ChevronLeft')} Volver sin aplicar</button>
   <label>Excursión<select id="hero-trip"></select></label>
   <div class="hero-selected"></div>
   <div class="hero-sources"></div>
   <details class="hero-upload"><summary>Subir una foto nueva</summary>
     <p>JPG, PNG o WebP de hasta 12 MB y 16 megapíxeles. Recomendamos una foto horizontal. Al subirla se guardará en Multimedia aunque canceles la edición.</p>
     <label>Archivo<input type="file" accept="image/jpeg,image/png,image/webp"></label>
     <label>Descripción de la foto<input maxlength="180" type="text"></label>
     <button type="button" data-slide="upload">${icon('Images')} Subir y seleccionar</button>
   </details>
 </div>`,async()=>{
   const slides=read();
   if(JSON.stringify(slides)===JSON.stringify(model.slides))throw Error('No hay cambios que guardar.');
   await api('update',{kind:'hero',id:'@carousel',changes:{slides},version:model.version});
 },'Guardar cambios');

 const form=$('#form'),board=$('.hero-board'),list=$('.hero-grid-edit'),pick=$('.hero-pick'),trip=$('#hero-trip');
 const submit=form.querySelector('[type=submit]'),err=form.querySelector('[role=alert]');
 const read=()=>[...list.children].map(n=>({slug:n.dataset.slug,src:n.dataset.src}));
 const available=current=>{
   const used=new Set(read().map(x=>x.slug));
   return model.tours.filter(t=>current===t.slug||(!t.paused&&!used.has(t.slug)));
 };
 const number=sortableMedia(list,true,()=>{
   $('.hero-bar strong').textContent=list.children.length+(list.children.length===1?' imagen':' imágenes');
   for(const b of list.querySelectorAll('[data-slide=remove]'))b.disabled=list.children.length===1;
   $('[data-slide=new]').disabled=!available().length;
 });
 let editing,src,returnScroll,previousDirty;
 function choose(value){
   src=value;
   const photo=[...bySlug.get(trip.value).images,...db.media].find(x=>x.src===src);
   $('.hero-selected').innerHTML=preview(src)+'<span>'+photo.w+' × '+photo.h+' px</span>';
   for(const btn of pick.querySelectorAll('[data-photo]'))btn.setAttribute('aria-pressed',String(btn.dataset.photo===src));
 }
 function photos(value){
   const t=bySlug.get(trip.value);
   const group=(title,images)=>images.length?`<fieldset><legend>${title}</legend><div class="hero-options">${images.map((x,i)=>
     `<button type="button" data-photo="${esc(x.src)}" aria-label="${esc((x.alt||title)+' · '+(i+1))}">${preview(x.thumb||x.src)}</button>`).join('')}</div></fieldset>`:'';
   $('.hero-sources').innerHTML=group('Fotos de la excursión',t.images)+group('Multimedia',db.media.filter(m=>!t.images.some(x=>x.src===m.src)));
   choose(value||t.src);
 }
 function open(item){
   editing=item;previousDirty=dirty;returnScroll=$('#form .contents').scrollTop;
   const current=item?.dataset.slug,options=available(current);
   if(!options.length)return;
   trip.innerHTML=choices(options.map(t=>[t.slug,t.name+(t.paused?' · En pausa':'')]),current||options[0].slug);
   photos(item?.dataset.src);
   board.hidden=true;pick.hidden=false;
   err.textContent='';submit.textContent=item?'Aplicar al carrusel':'Añadir al carrusel';
   $('#form .contents').scrollTop=0;trip.focus({preventScroll:true});
 }
 function back(apply){
   dirty=previousDirty;
   if(apply){
     const slug=trip.value;
     if(!editing||editing.dataset.slug!==slug||editing.dataset.src!==src){
       if(editing)editing.outerHTML=card({slug,src});else list.insertAdjacentHTML('beforeend',card({slug,src}));
       dirty=true;number();
     }
   }
   board.hidden=false;pick.hidden=true;err.textContent='';
   $('.hero-upload').open=false;
   for(const input of pick.querySelectorAll('input'))input.value='';
   submit.innerHTML=icon('Check')+'Guardar cambios';
   $('#form .contents').scrollTop=returnScroll;
   if(apply&&!editing)list.lastElementChild.scrollIntoView({block:'nearest'});
 }
 async function uploadHero(btn){
   const file=pick.querySelector('input[type=file]').files[0],alt=pick.querySelector('input[type=text]').value.trim();
   if(!file||!alt)throw Error('Elige una foto y escribe su descripción.');
   const data=new FormData();
   data.set('photo',file);data.set('alt',alt);data.set('version',model.version);
   busy=true;btn.disabled=true;submit.disabled=true;pick.inert=true;
   const old=btn.innerHTML;btn.textContent='Subiendo…';
   try{
     const r=await fetch(endpoint,{method:'POST',headers:{'X-TD-Panel':$('meta[name=csrf]').content},body:data});
     const result=await r.json().catch(()=>({}));
     if(!r.ok||!result.image||!result.version)throw Error(result.error||'No se pudo subir la foto.');
     db.version=model.version=result.version;
     db.media.unshift(result.image);
     photos(result.image.src);dirty=true;
     $('.hero-upload').open=false;$('#form .contents').scrollTop=0;
   }finally{busy=false;btn.disabled=false;submit.disabled=false;pick.inert=false;btn.innerHTML=old}
 }
 trip.onchange=()=>photos();
 form.addEventListener('submit',e=>{
   if(pick.hidden)return;
   e.preventDefault();e.stopImmediatePropagation();if(!busy)back(true);
 },true);
 form.addEventListener('click',async e=>{
   const b=e.target.closest('[data-slide],[data-photo]');
   if(!b||busy)return;
   const item=b.closest('.hero-item');
   err.textContent='';
   if(b.dataset.photo){choose(b.dataset.photo);dirty=true;return}
   switch(b.dataset.slide){
     case 'new':open(null);break;
     case 'edit':open(item);break;
     case 'remove':if(list.children.length>1){item.remove();dirty=true;number()}break;
     case 'back':back(false);break;
     case 'upload':try{await uploadHero(b)}catch(error){report(error)}break;
   }
 });
 if(start)open([...list.children].find(n=>n.dataset.slug===start));
}

function library(){
 const photos=[...db.media,...db.trips.map(t=>({thumb:t.photo,alt:t.name,slug:t.slug}))];
 return heading('Multimedia','Sube fotos para usarlas en la galería de una excursión o al crear una ficha.',button('Subir fotografía','upload','Plus','primary'))+
 `<div class="card pad"><div class="features">${photos.map(x=>`<button data-action="${x.slug?'edit:trip:'+x.slug+':Galería':'photo:'+db.media.indexOf(x)}"><img loading="lazy" src="${esc(x.thumb)}" alt=""><strong>${esc(x.alt)}</strong><small>${x.slug?'Abrir galería':'Foto subida'}</small></button>`).join('')}</div></div>`;
}
function upload(){
 dialog('Subir fotografía','Multimedia',`<label>Archivo JPG, PNG o WebP · hasta 12 MB<input type="file" name="photo" accept="image/jpeg,image/webp,image/png" required></label>
 <label>Descripción para accesibilidad<input name="alt" required maxlength="180"></label>
 <p class="hint">La foto se optimizará en WebP y se podrá elegir como portada en la pestaña Galería de cada excursión.</p>`,async data=>{
  data.set('version',db.version);
  const r=await fetch(endpoint,{method:'POST',headers:{'X-TD-Panel':$('meta[name=csrf]').content},body:data});
  const result=await r.json();if(!r.ok||result.error)throw Error(result.error||'No se pudo subir la foto.');
 },'Subir fotografía');
}


function paymentsPage(){
 const {charge,methods,rows,date}=db.payments;
 const cancelled=new Map(db.bookings.filter(b=>b.status==='cancelled').map(b=>[b.reference,b]));
 const labels={open:'En curso',creating:'Iniciando',capturing:'Verificando',paid:'Verificado',cancelled:'Cancelado',expired:'Caducado',review:'Revisar',failed:'Fallido'};
 return heading('Pagos','Cobro automático en euros · '+env,live?'':(online?'':button('Exportar configuración','paymentProfile','Download')))+
 `<div class="card pad paytitle">${icon('Wallet')}<div><h2>${chargeLabels[charge]}</h2><p>Se cobra solo el anticipo. El guía recibe el saldo y los extras en la salida. Los anticipos se configuran en <a href="#rates">Tarifas y anticipos</a>.</p></div>${live?tag('Dominio definitivo'):tag('Cobros reales bloqueados','pending')}</div>
 <div class="gateways">${Object.entries(methods).map(([name,m])=>`<section class="card pad">
 <div class="cardhead"><div class="provider ${name}">${providerName[name]}</div>${tag(paymentLabels[m.mode],m.mode==='test'?'open':'')}</div>
 <h3>${name==='stripe'?'Tarjeta bancaria':'Cuenta PayPal'}</h3>
 <p>${name==='stripe'?'Stripe Checkout · Visa y Mastercard':'PayPal Checkout · Pago con cuenta'}</p>
 <div class="source"><strong>${icon('Globe')} excursionsticketsdirect.com</strong>
 <p>${live?'Perfil privado de producción':online?'Web temporal · Pagos simulados':m.bound?'Referencia de WordPress verificada el '+fmt(date,{dateStyle:'long'})+'.':m.available?'Referencia de WordPress desvinculada.':'Sin referencia de WordPress.'}</p>
 <p>${live?'Configuración gestionada en el servidor.':online?'Las cuentas reales se gestionan en el dominio definitivo.':m.test?'Pruebas verificadas el '+fmt(m.checked)+'.':'Sin credenciales de pruebas.'}</p></div>
 ${live?'':button('Configurar '+providerName[name],'gateway:'+name,'Settings')}</section>`).join('')}</div>
 <div class="card pad">${cardHead('Movimientos de pago','bookings/cancelled','Cancelaciones y devoluciones')}<p>${online&&!live?'Pruebas guardadas en esta web. Pulsa la referencia para abrir la reserva confirmada.':'Últimas 500 operaciones. Una cancelación de reserva no reembolsa el dinero.'}</p>
 ${!rows.length?empty('Todavía no hay operaciones.'):table(['Referencia','Fecha','Pasarela','Importe','Estado',''],rows.map(r=>`<tr>
 <td>${r.booking_status?button(r.reference,'booking:'+r.reference,'','plain'):esc(r.reference)}<small class="payid">${esc(r.payment_id||r.remote_id||'')}</small></td>
 <td>${new Date(r.started*1000).toLocaleString('es-ES',{dateStyle:'short',timeStyle:'short',timeZone:'Atlantic/Canary'})}</td>
 <td>${providerName[r.gateway]}<br>${tag(paymentLabels[r.mode])}</td>
 <td>${money(r.amount/100)}<br><small>de ${money(r.total/100)}</small></td>
 <td>${tag(r.state==='paid'&&r.mode==='demo'?'Simulado':labels[r.state],r.state==='paid'?'open':'pending')}${r.booking_status==='cancelled'?'<br>Reserva cancelada'+refundBadge(cancelled.get(r.reference)):''}</td>
 <td>${r.mode==='test'&&!['cancelled','paid'].includes(r.state)?button('Verificar','recheck:'+r.reference,'RefreshCw'):''}</td></tr>`).join(''))}
 </div>`;
}
function paymentProfile(){
 const {charge,methods}=db.payments;
 const profile={charge};
 const rows=Object.entries(methods).map(([name,m])=>{
   const linked=m.bound&&m.mode!=='off';
   profile[name]={linked,mode:linked?'live':'off'};
   return '<p><strong>'+providerName[name]+'</strong> · '+(linked?'Cuenta de WordPress':'Desactivada')+'</p>';
 });
 dialog('Exportar configuración','Pagos','<p>'+chargeLabels[charge]+'</p>'+rows.join('')+
 '<p class="hint">Descarga pagos.json con la selección para el servidor definitivo. No contiene claves ni operaciones. Solo se pueden cobrar pagos reales tras configurar el servidor y las notificaciones de cada pasarela.</p>',async()=>{
   const a=document.createElement('a');
   a.href=URL.createObjectURL(new Blob([JSON.stringify(profile,null,2)],{type:'application/json'}));
   a.download='pagos.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
 },'Descargar archivo');
}
function gatewayDialog(name){
 const m=db.payments.methods[name],stripe=name==='stripe';
 if(online)return dialog('Configurar '+providerName[name],'Pagos · '+env,`<label>Pasarela en la web temporal<select name="mode">${choices([['demo','Simulación sin cargo'],['off','Desactivada']],m.mode)}</select></label><p class="hint">Este dominio solo admite pruebas con datos ficticios.</p>`,data=>api('gateway',{gateway:name,mode:data.get('mode')}));
 dialog('Configurar '+providerName[name],'Pagos · '+env,`
 <label>Funcionamiento en esta copia<select name="mode">${choices([['demo','Simulación local sin cargo'],['test',stripe?'Stripe en modo de prueba':'PayPal Sandbox'],['off','Desactivada']],m.mode)}</select></label>
 <section id="testkeys" hidden><p class="hint">Usa exclusivamente datos de prueba. ${m.test?'Los campos vacíos conservan los valores guardados.':''} Al guardar se verifica la conexión con la pasarela.</p>
 ${stripe?'':'<label>Client ID de Sandbox<input name="client" autocomplete="off"></label>'}
 <label>${stripe?'Clave secreta de prueba de Stripe':'Secreto de Sandbox'}<input type="password" name="secret" autocomplete="new-password" placeholder="${stripe?'sk_test_…':''}"></label>
 <label>${stripe?'Firma del webhook de pruebas (whsec_…)':'ID del webhook de Sandbox'} · opcional en local<input type="password" name="webhook" autocomplete="new-password"></label>
 <small>El retorno comprueba el pago con la API. Las notificaciones requieren una URL HTTPS accesible.</small></section>
 ${m.test?'<label class="check" id="forget"><input type="checkbox" name="forget">Eliminar credenciales de prueba guardadas</label>':''}
 <h3>Cuenta de producción</h3>
 <label class="check"><input type="checkbox" name="linked" ${m.bound?'checked':''} ${m.available?'':'disabled'}>Vincular a la configuración de WordPress de Tickets Direct</label>
 <p class="hint">Se compara la referencia de la cuenta al activar el servidor definitivo. Las claves reales permanecen en WordPress y no se pueden usar en esta vista. La nueva web necesita su propio webhook.</p>`,
 async data=>{
  const mode=data.get('mode');
  await api('gateway',{gateway:name,mode,linked:data.has('linked'),forget:mode!=='test'&&data.has('forget'),
    ...(mode==='test'?{client:data.get('client')||'',secret:data.get('secret'),webhook:data.get('webhook')}:{})});
 });
 const select=$('#form select[name=mode]');
 select.onchange=()=>{$('#testkeys').hidden=select.value!=='test';if($('#forget'))$('#forget').hidden=select.value==='test'};
 select.onchange();
}
