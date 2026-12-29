const numbers=new Intl.NumberFormat('es-ES',{maximumFractionDigits:2,useGrouping:'always'});
const money=new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR'});
const regions=new Intl.DisplayNames('es',{type:'region'});
const esc=s=>String(s??'').replace(/[<>"'&]/g,k=>({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','&':'&amp;'}[k]));
const num=v=>numbers.format(v);
const country=k=>/^[A-Z]{2}$/.test(k)?regions.of(k):'Sin identificar';
const date=s=>new Date((s.includes('-')?s:s.slice(0,4)+'-'+s.slice(4,6)+'-'+s.slice(6))+'T12:00:00Z');
const short=s=>date(s).toLocaleDateString('es-ES',{day:'numeric',month:'short',timeZone:'UTC'}).replace(' de ',' ');
const range=d=>short(d.start)+' – '+short(d.end)+' '+d.end.slice(0,4);
const labels={traffic:'Tráfico del sitio',map:'Mapa de tráfico',google:'Rendimiento en Google',queries:'Consultas de búsqueda',pages:'Páginas más visitadas',channels:'Canales de adquisición',browsers:'Navegadores principales',sources:'Fuentes de tráfico',store:'Resumen de la tienda',top:'Excursiones más reservadas',devices:'Dispositivos'};
const parts=Object.keys(labels);
const translated={'Direct':'Directo','Organic Search':'Búsqueda orgánica','AI Assistant':'Asistentes de IA','Organic Social':'Redes sociales orgánicas','Unassigned':'Sin asignar','Referral':'Referencias','Paid Search':'Búsqueda de pago',desktop:'Ordenador',mobile:'Móvil',tablet:'Tableta','(not set)':'Sin identificar','(direct) / (none)':'Directo / sin medio'};
const gaMetrics=['Sesiones','Usuarios activos','Páginas vistas'];
const gMetrics=['Clics','Impresiones','CTR','Posición media'];
const pct=(n,total)=>total?num(n*100/total)+' %':'—';
const sum=(list,i)=>list.reduce((s,r)=>s+r[i],0);
const format=(key,i,v)=>key==='google'&&i===2?num(v)+' %':num(v);
const source=(key)=>['store','top'].includes(key)?'WP Travel Engine':['google','queries'].includes(key)?'Search Console':'Google Analytics';
const card=(key,dates,body)=>`<section class="card rw rw-${key}"><header><div><small>${source(key)}</small><h2>${labels[key]}</h2></div><span>${dates?range(dates):"Pendiente"}</span></header>${body}</section>`;
function chart(key,data,metric){
 const seo=key==='google',rows=data.days,titles=seo?gMetrics:gaMetrics;
 const clicks=sum(rows,1),impressions=sum(rows,2);
 const totals=seo?[clicks,impressions,impressions?100*clicks/impressions:0,impressions?rows.reduce((s,r)=>s+r[3]*r[2],0)/impressions:0]:data.totals;
 const values=rows.map(r=>seo&&metric===2?(r[2]?100*r[1]/r[2]:0):r[metric+1]);
 const highest=Math.max(...values),peak=Math.max(highest,1),scale=10**Math.floor(Math.log10(peak)),upper=seo&&metric>1?Math.ceil(peak*2/scale)*scale/2:Math.ceil(peak/4/Math.max(1,scale/10))*4*Math.max(1,scale/10);
 const xy=i=>[44+540*i/Math.max(1,rows.length-1),18+166*(seo&&metric===3?values[i]/upper:1-values[i]/upper)];
 const line=values.map((v,i)=>xy(i).join(',')).join(' ');
 const names=[...new Set(Array.from({length:5},(_,i)=>Math.round(i*(rows.length-1)/4)))];
 return card(key,data,`<div class="rw-tabs">${titles.map((t,i)=>`<button data-curve="${key}" data-index="${i}" aria-pressed="${metric===i}"><span>${t}</span><b>${format(key,i,totals[i])}</b></button>`).join('')}</div>
 <div class="rw-plot"><svg viewBox="0 0 606 218" role="img" aria-label="${titles[metric]} por día">
 <defs><linearGradient id="wash-${key}" x1="0" x2="0" y1="0" y2="1"><stop stop-color="currentColor" stop-opacity=".24"/><stop offset="100%" stop-color="currentColor" stop-opacity=".015"/></linearGradient></defs>
 ${[0,.25,.5,.75,1].map(k=>`<path d="M44 ${18+166*k}h540" stroke="#dfebe9" stroke-dasharray="4 4"/><text x="36" y="${22+166*k}" text-anchor="end">${num(Math.round(upper*(seo&&metric===3?k:1-k)*100)/100)}</text>`).join('')}
 <polygon points="44,184 ${line} 584,184" fill="url(#wash-${key})"/>
 <polyline points="${line}" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.7" fill="none"/>
 ${names.map(i=>`<text x="${xy(i)[0]}" y="208" text-anchor="middle">${short(rows[i][0])}</text>`).join('')}
 <line data-rule x1="44" x2="44" y1="18" y2="184" stroke="currentColor" opacity=".4"/>
 <circle data-mark cx="44" cy="${xy(0)[1]}" r="5" stroke="white" fill="currentColor" stroke-width="2"/>
 </svg><input type="range" min="0" max="${rows.length-1}" value="${values.indexOf(highest)}" aria-label="Consultar ${titles[metric].toLowerCase()} por fecha" data-chart="${key}"></div>
 <div class="rw-tip"><i></i><output></output></div>`);
}
function ranked(key,list,unit,period){
 const high=Math.max(1,...list.map(r=>r[1]));
 return card(key,period,`<div class="rw-unit">${unit}</div><div class="rw-list">${list.map(([name,v])=>{
   const label=key==='pages'?(name==='/'?'Inicio · /':name):Object.hasOwn(translated,name)?translated[name]:name;
   return `<div class="rw-row"><span title="${esc(label)}">${key==='pages'&&name.startsWith('/')&&!name.startsWith('//')?`<a href="${esc(new URL('https://excursionsticketsdirect.com'+name.replaceAll('\\','')).href)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`:esc(label)}</span><strong>${num(v)}</strong><div><i style="width:${100*v/high}%"></i></div></div>`;
 }).join('')||'<p class="rw-empty">Sin resultados en este periodo.</p>'}</div>`);
}
function queries(g){
 return card('queries',g,`<div class="rw-search"><div class="rw-q"><b>Consulta</b><b>Clics</b><b>Impr.</b><b>Pos.</b></div>${g.queries.map(([s,c,i,r])=>`<div class="rw-q"><span title="${esc(s)}">${esc(s)}</span><strong>${num(c)}</strong><span>${num(i)}</span><span>${num(r)}</span></div>`).join('')||'<p>Sin consultas disponibles.</p>'}</div>`);
}
function storeCard(store){
 const rows=[['Valor de las reservas',money.format(store.total/100)],['Cobrado online',money.format(store.paid/100)],['Confirmadas',num(store.confirmed)],['Reserva media',store.confirmed&&!store.missing?money.format(store.total/100/store.confirmed):'—']];
 return card('store',store,`<div class="rw-sales">${rows.map(([t,v])=>`<div><small>${t}</small><b>${v}</b></div>`).join('')}</div>
 <div class="rw-status"><span>Confirmadas <b>${store.confirmed}</b></span><span>Pendientes <b>${store.pending}</b></span><span>Canceladas <b>${store.cancelled}</b></span></div>
 <p>Por fecha de reserva. Los importes corresponden a reservas confirmadas en euros. El valor incluye el saldo a abonar el día de la excursión.</p>${store.missing?`<p>Faltan importes en ${store.missing} reservas.</p>`:''}`);
}
function mapCard(ga){
 return card('map',ga.pending?null:ga,`<div class="rw-world"><svg viewBox="0 0 720 302" aria-label="Distribución de sesiones por país" role="img"></svg>
 <div class="rw-zoom"><button data-zoom="1" aria-label="Acercar mapa">+</button><button data-zoom="-1" aria-label="Alejar mapa">−</button><button data-zoom="0">Mundo</button></div></div>
 <div class="rw-location"><strong></strong><span></span></div>
 <div class="rw-countries">${ga.countries.map(([code,v])=>`<button data-iso="${esc(code)}"><span>${esc(country(code))}</span><b>${num(v)}</b></button>`).join('')}</div>`);
}
let geo;
async function drawMap(el,ga){
 const svg=el.querySelector('svg'), rows=new Map(ga.countries),peak=ga.countries[0]?.[1]||1;
 const buttons=el.querySelectorAll('[data-iso]');
 const total=ga.totals[0];
 let zoom=1,selected=ga.countries[0]?.[0]||'ES';
 function select(iso,pan=true){
  selected=iso;
  const count=rows.get(iso)||0;
  el.querySelector('.rw-location strong').textContent=country(iso);
  el.querySelector('.rw-location span').textContent=ga.pending?'Sin informe':num(count)+' sesiones · '+pct(count,total);
  for(const btn of buttons)btn.setAttribute('aria-pressed',String(btn.dataset.iso===iso));
  svg.querySelectorAll('path.selected').forEach(p=>p.classList.remove('selected'));
  if(/^[A-Z]{2}$/.test(iso))svg.querySelector('[data-code="'+iso+'"]')?.classList.add('selected');
  if(pan)focus();
 }
 function focus(){
   const [x,y]=geo?.countries?.find(c=>c.code===selected)?.center||[360,151];
   const w=720/zoom,h=302/zoom;
   svg.setAttribute('viewBox',[Math.max(0,Math.min(x-w/2,720-w)),Math.max(0,Math.min(y-h/2,302-h)),w,h].join(' '));
 }
 el.onclick=e=>{
  const btn=e.target.closest('button');
  if(btn?.dataset.iso)select(btn.dataset.iso);
  if(btn?.dataset.zoom){const d=Number(btn.dataset.zoom);zoom=d?Math.min(6,Math.max(1,zoom+d)):1;focus()}
  if(e.target.dataset.code)select(e.target.dataset.code);
 };
 svg.onpointerover=e=>{if(e.pointerType==='mouse'&&e.target.dataset.code)select(e.target.dataset.code,false)};
 select(selected);
 try{
  geo??=await fetch('/admin/world.json').then(r=>r.json());
  svg.innerHTML=geo.countries.map(({code,path})=>{
    const v=rows.get(code)||0;
    const colour=v?['#a8ddd6','#6dc1b8','#369e9a','#17747c','#0b4a57'][Math.floor(4*Math.pow(v/peak,.34))]:'#dce7e9';
    return `<path data-code="${esc(code)}" fill="${colour}" d="${esc(path)}"><title>${esc(country(code))}${ga.pending?'':' · '+num(v)}</title></path>`;
  }).join('');select(selected);
 }catch{el.querySelector('.rw-world').textContent='El mapa no se ha podido cargar. Consulta la lista por países.'}
}

function attachChart(el,key,data,index){
 const slider=el.querySelector('input'), point=el.querySelector('circle'), line=el.querySelector('line');
 const pts=el.querySelector('polyline').points;
 const titles=key==='google'?gMetrics:gaMetrics;
 function paint(){
  const n=Number(slider.value),row=data.days[n],p=pts.getItem(n);
  const value=key==='google'&&index===2?pct(row[1],row[2]):num(row[index+1]);
  const label=short(row[0])+' · '+titles[index]+' · '+value;
  point.setAttribute('cx',p.x);point.setAttribute('cy',p.y);
  line.setAttribute('x1',p.x);line.setAttribute('x2',p.x);
  slider.setAttribute('aria-valuetext',label);el.querySelector('output').textContent=label;
 }
 slider.oninput=paint;
 slider.onpointermove=e=>{if(e.pointerType!=='mouse')return;const rect=slider.getBoundingClientRect();slider.value=Math.round((e.clientX-rect.left)*Number(slider.max)/rect.width);paint()};
 paint();
}
function showPending(target){
 const pending={countries:[],totals:[],pending:true};
 const group=(key,metrics,links)=>card(key,null,
   '<div class="rw-sales">'+metrics.map(name=>'<div><small>'+name+'</small><b>—</b></div>').join('')+'</div>'+
   '<div class="rw-status">'+links.map(k=>'<span>'+labels[k]+'</span>').join('')+'</div>');
 target.innerHTML='<div class="rw-tools"><div><strong>excursionsticketsdirect.com</strong><small>Estadísticas del sitio</small></div></div>'+
  '<p class="rw-note"><strong>Pendiente del primer informe.</strong> Las cifras de tráfico, búsquedas y reservas aparecerán al recibir los datos. Debajo puedes consultar la actividad de esta copia.</p>'+
  '<div class="rw-grid">'+group('traffic',gaMetrics,['pages','channels','browsers','sources','devices'])+
  mapCard(pending)+group('google',gMetrics,['queries'])+
  group('store',['Valor de las reservas','Cobrado online','Confirmadas','Reserva media'],['top'])+'</div>';
 drawMap(target.querySelector('.rw-map'),pending);
}
export function mountReports(target,report,env){
 if(![7,28,90].every(n=>report?.periods?.[n]?.ga?.days?.length&&report.periods[n].g?.days?.length&&report.periods[n].store))return showPending(target);
 const prefKey='td-dashboard-v1';
 let pref={};
 try{pref=JSON.parse(localStorage.getItem(prefKey))||{}}catch{}
 let n=[7,28,90].includes(pref.n)?pref.n:28;
 let order=[...new Set([...(Array.isArray(pref.order)?pref.order:[]),...parts])].filter(k=>parts.includes(k));
 let hidden=new Set(Array.isArray(pref.hidden)?pref.hidden:['devices']);
 const selected={traffic:0,google:0};
 function save(){try{localStorage.setItem(prefKey,JSON.stringify({order,hidden:[...hidden],n}))}catch{}}
 function render(){
  const {ga,g,store}=report.periods[n];
  const stale=date(report.through)-date(ga.end)>3*86400000;
  const widgets={traffic:()=>chart('traffic',ga,selected.traffic),map:()=>mapCard(ga),google:()=>chart('google',g,selected.google),queries:()=>queries(g),store:()=>storeCard(store),top:()=>ranked('top',store.top,'Reservas confirmadas por excursión',store)};
  for(const [key,unit] of Object.entries({channels:'Sesiones por canal',sources:'Sesiones por fuente y medio',pages:'Páginas vistas',browsers:'Usuarios activos',devices:'Usuarios activos'}))widgets[key]=()=>ranked(key,ga[key],unit,ga);
  const created=new Date(report.created*1000).toLocaleString('es-ES',{timeZone:'Atlantic/Canary',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
  target.innerHTML=`<div class="rw-tools"><div><strong>excursionsticketsdirect.com</strong><small>Informe del ${created} · Hora canaria</small></div>
  <div class="rw-switch" aria-label="Periodo por fuente">${[7,28,90].map(days=>`<button data-period="${days}" aria-pressed="${n===days}">${days} días</button>`).join('')}</div>
  <button data-custom>Personalizar</button></div>
  ${stale?`<p class="rw-note"><strong>Tráfico histórico.</strong> Analytics no registra sesiones desde el ${short(ga.end)} de ${ga.end.slice(0,4)}. ${g.end===store.end?'Search Console y reservas incluyen datos hasta el '+short(g.end)+'.':'Consulta las fechas de cada informe.'}</p>`:''}
  <div class="rw-grid">${order.filter(k=>!hidden.has(k)).map(k=>widgets[k]()).join('')||'<p>Usa Personalizar para añadir gráficos.</p>'}</div>`;
  const cards=[...target.querySelectorAll('.rw-grid .rw')];
  cards.forEach((card,i)=>{
    const mate=cards[i%2?i-1:i+1];
    if(!mate)card.style.setProperty('--span',12);
    else if(i%2===0){
      const size=card.matches('.rw-traffic,.rw-google,.rw-store')?7:mate.matches('.rw-traffic,.rw-google,.rw-store')?5:6;
      card.style.setProperty('--span',size);mate.style.setProperty('--span',12-size);
    }
  });
  for(const key of ['traffic','google']){
   const section=target.querySelector('.rw-'+key);if(section)attachChart(section,key,key==='google'?g:ga,selected[key]);
  }
  const map=target.querySelector('.rw-map');if(map)drawMap(map,ga);
 }
 function customise(){
  const dlg=document.createElement('dialog');dlg.className='rw-dialog';
  dlg.innerHTML=`<form><header><h2>Personalizar el inicio</h2><p>Elige los gráficos y su orden en este navegador.</p></header><div class="rw-config">${order.map(key=>`<div><label><input type="checkbox" value="${key}" ${hidden.has(key)?'':'checked'}>${labels[key]}</label><button type="button" data-move="-1" aria-label="Subir ${labels[key]}">↑</button><button type="button" data-move="1" aria-label="Bajar ${labels[key]}">↓</button></div>`).join('')}</div><footer><button type="button" data-reset>Restablecer</button><button type="button" data-cancel>Cancelar</button><button class="primary">Guardar</button></footer></form>`;
  target.append(dlg);dlg.onclose=()=>dlg.remove();dlg.showModal();
  dlg.onclick=e=>{
   const btn=e.target.closest('button');if(!btn)return;
   if(btn.hasAttribute('data-cancel'))dlg.close();
   if(btn.hasAttribute('data-reset')){order=[...parts];hidden=new Set(['devices']);dlg.close();save();render()}
   if(btn.dataset.move){const row=btn.parentNode;if(btn.dataset.move==='1')row.nextElementSibling?.after(row);else row.previousElementSibling?.before(row);btn.focus()}
  };
  dlg.querySelector('form').onsubmit=e=>{e.preventDefault();const inputs=[...dlg.querySelectorAll('input')];order=inputs.map(i=>i.value);hidden=new Set(inputs.filter(i=>!i.checked).map(i=>i.value));dlg.close();save();render()};
 }
 target.onclick=e=>{
   const b=e.target.closest('button');if(!b||!target.contains(b))return;
   if(b.dataset.period){n=Number(b.dataset.period);save();render();target.querySelector('[data-period="'+n+'"]').focus({preventScroll:true})}
   if(b.dataset.curve){
    const key=b.dataset.curve,i=Number(b.dataset.index);selected[key]=i;
    const data=report.periods[n][key==='google'?'g':'ga'];
    const existing=target.querySelector('.rw-'+key),span=existing.style.getPropertyValue('--span');
    existing.outerHTML=chart(key,data,i);
    target.querySelector('.rw-'+key).style.setProperty('--span',span);
    attachChart(target.querySelector('.rw-'+key),key,data,i);
    target.querySelector('[data-curve="'+key+'"][data-index="'+i+'"]').focus({preventScroll:true});
   }
   if(b.hasAttribute('data-custom'))customise();
 };
 render();
}
