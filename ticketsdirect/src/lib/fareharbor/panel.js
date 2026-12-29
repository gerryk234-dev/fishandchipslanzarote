export function mountFareHarbor(root,{api,esc,icon,choices,money,fmt,db,notify}) {
  const $=s=>root.querySelector(s);
  const trips=db.trips.filter(t=>t.packages?.some(p=>!p.name.startsWith('ES · '))).sort((a,b)=>a.name.localeCompare(b.name,'es'));
  const tripFor=id=>trips.find(t=>Number(t.id)===Number(id));
  const pkgFor=l=>tripFor(l.trip)?.packages.find(p=>Number(p.id)===l.pkg);
  const euros=c=>money(c/100);
  const clock=t=>t?new Date(t*1000).toLocaleString('es-ES',{timeZone:'Atlantic/Canary',day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}):'Sin actualizar';
  const date=s=>fmt(s.slice(0,10),{weekday:'short',day:'numeric',month:'short'})+' · '+s.slice(-5);
  const badge=(s,warn=false)=>`<span class="tag ${warn?'pending':'open'}">${esc(s)}</span>`;
  const btn=(name,action,id='',cls='')=>`<button type="button" class="${cls}" data-fh="${action}" data-id="${esc(id)}">${name}</button>`;
  const tabs={links:'Vinculaciones',test:'Salidas y pruebas',orders:'Reservas de prueba',log:'Actividad'};
  const days=['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'];
  const states={confirmed:'Confirmada',cancelled:'Cancelada',rejected:'Rechazada',reversed:'Anulada'};
  let data,deferred,tab='links',selected='',slot='',busy=false,timer,adults=1,children=0,gateway='Stripe',scenario='normal',outcome=null,nonce='';
  const active=()=>Object.values(data.links).filter(l=>l.active);
  function optLinks(){
    return active().map(l=>[l.id,l.title+' · '+(pkgFor(l)?.name||l.pkg)+' · #'+l.item]);
  }
  function booking(){
    if(!active().length)return `<p>Activa primero una vinculación.</p>`;
    const l=active().find(x=>x.id===selected)||active()[0];
    selected=l.id;
    const slots=Object.entries(data.cache[selected]||{});
    const pick=slots.find(([k])=>k===slot)||slots.find(([,d])=>d.available)||slots[0];
    if(!pick)return '<p>No hay salidas sincronizadas para esta modalidad.</p>';
    slot=pick[0];
    const d=pick[1];
    const result=outcome?`<div class="fh-result ${outcome.ok?'':'fh-bad'}" role="status"><strong>${esc(outcome.message)}</strong><p>${esc(outcome.ref)} · ${btn('Ver reservas','orders','','plain')}</p></div>`:'';
    return `${result}<div class="fh-grid"><section>
      <h2>Consultar disponibilidad</h2>
      <label>Excursión y modalidad<select id="fh-link">${choices(optLinks(),selected)}</select></label>
      <label>Salida · hora de Canarias<select id="fh-slot">${choices(slots.map(([key,row])=>[key,date(key)+' · '+(row.available?row.available+' libres':'Agotada')]),slot)}</select></label>
      <div class="fh-fares"><div>Adulto<b>${euros(d.adult)}</b></div><div>Niño<b>${euros(d.child)}</b></div><div>Libres<b>${d.available} / ${l.capacity}</b></div></div>
      <p>${d.booked} reservadas aquí · ${d.other} vendidas en otro canal</p>
      ${d.other?btn('Deshacer venta externa','release'):''}
      <p>${esc(data.providers[l.supplier])} · Producto ${l.item} · Recargo ${l.markup} %</p>
      <p>Tarifas ficticias por persona. Se comprueban de nuevo el precio y las plazas al reservar.</p>
    </section>
    <form id="fh-book"><h2>Probar una reserva</h2>
      <div class="fh-cols"><label>Adultos<input type="number" min="1" max="100" required name="adults" value="${adults}"></label>
      <label>Niños<input type="number" min="0" max="100" required name="children" value="${children}"></label></div>
      <label>Pasarela simulada<select name="gateway">${choices([['Stripe','Stripe'],['PayPal','PayPal']],gateway)}</select></label>
      <label>Escenario<select name="scenario">${choices([['normal','Reserva normal'],['race','Otro canal vende las últimas plazas'],['decline','El cobro falla tras reservar']],scenario)}</select></label>
      <p class="fh-total">Total de prueba <strong id="fh-total">${euros(adults*d.adult+children*d.child)}</strong></p>
      <button class="primary" type="submit" ${!d.available||data.offline?'disabled':''}>${d.available?'Simular reserva':'Salida agotada'}</button>
    </form></div>`;
  }
  function list(){
    return `<div class="fh-bar"><h2>Excursiones vinculadas</h2><div>${btn('Añadir proveedor','provider')}${btn('Vincular excursión','new','','primary')}</div></div>
      ${Object.values(data.links).map(l=>{
        const match=pkgFor(l),t=tripFor(l.trip);
        const first=Object.entries(data.cache[l.id]||{}).find(([,s])=>s.available>0);
        return `<div class="fh-row"><div class="fh-product">${t?.photo?`<img alt="" src="${esc(t.photo)}">`:''}<div><b>${esc(t?.name||l.title)}</b><p>${esc(match?.name||'Modalidad no disponible')} · ${esc(data.providers[l.supplier])} · #${l.item}</p></div></div>
        <div>${badge(!l.active?'En pausa':data.offline?'Sin conexión':first?'Disponible':'Agotada',!l.active||!first||data.offline)}
        <p>${l.days.map(d=>days[d-1]).join(' · ')}<br>${l.hours.join(' · ')}</p></div>
        <div>${first?`<b>${first[1].available} / ${l.capacity} libres · ${euros(first[1].adult)}</b><p>${date(first[0])}</p>`:'Sin próxima salida'}</div>
        <div class="fh-tools">${l.active?btn('Probar','test',l.id):''}${btn('Editar','edit',l.id)}${btn(l.active?'Pausar':'Activar','toggle',l.id,'plain')}</div></div>`;
      }).join('')}
      <details class="fh-more"><summary>Proveedores y acceso a la API</summary>
      ${Object.entries(data.providers).map(([k,v])=>`<p><b>${esc(v)}</b> · ${esc(k)}</p>`).join('')}
      <p>Para conectar el servicio real hará falta la autorización de FareHarbor y de los operadores, las credenciales de prueba y la validación del acceso. No introduzcas credenciales aquí.</p></details>`;
  }
  function form(l){
    if(tab==='provider')return `<form id="fh-provider"><h2>Añadir proveedor de prueba</h2>
      <p>Utiliza datos ficticios. El identificador se usará al vincular sus productos.</p>
      <label>Nombre<input name="name" maxlength="70" required placeholder="Operador de ejemplo"></label>
      <label>Identificador corto<input name="code" maxlength="60" required pattern="[a-zA-Z][a-zA-Z0-9_\\-]*" placeholder="operador-demo"></label>
      <div class="fh-buttons"><button class="primary">Añadir proveedor</button>${btn('Cancelar','links')}</div></form>`;
    const trip=tripFor(l?.trip)||trips[0];
    const field=(title,key,value,min,max,step=1)=>`<label>${title}<input type="number" name="${key}" value="${value}" min="${min}" max="${max}" step="${step}" required></label>`;
    return `<form id="fh-save"><h2>${l?'Editar vinculación':'Vincular excursión'}</h2><p>Configura el calendario ficticio del proveedor y su tarifa base. El recargo solo se aplica a la simulación.</p>
      <div class="fh-cols"><label>Excursión<select name="trip" ${l?'disabled':''}>${choices(trips.map(t=>[t.id,t.name]),trip.id)}</select></label>
      <label>Modalidad<select name="pkg" ${l?'disabled':''}>${choices(packages(trip),l?.pkg)}</select></label>
      <label>Proveedor de prueba<select name="supplier">${choices(Object.entries(data.providers),l?.supplier)}</select></label>
      ${field('ID del producto simulado','item',l?.item??'',1,999999999)}
      ${field('Adulto (€)','adult',l?l.adult/100:trip.price||50,0.01,100000,0.01)}
      ${field('Niño (€)','child',l?l.child/100:25,0,100000,0.01)}
      ${field('Recargo sobre tarifa (%)','markup',l?.markup??0,0,100)}
      ${field('Plazas por salida','capacity',l?.capacity??12,1,5000)}
      </div>
      <fieldset><legend>Días de salida</legend>${days.map((d,i)=>`<label><input type="checkbox" name="days" value="${i+1}" ${!l||l.days.includes(i+1)?'checked':''}> ${d}</label>`).join('')}</fieldset>
      <label>Horarios de Canarias separados por comas<input name="hours" required value="${l?.hours.join(', ')||'09:00, 14:30'}"></label>
      <div class="fh-buttons"><button type="submit" class="primary">Guardar vinculación</button>${btn('Cancelar','links')}</div></form>`;
  }
  const packages=t=>t.packages.filter(p=>!p.name.startsWith('ES · ')).map(p=>[p.id,p.name+' · '+p.id]);
  function orders(){
    return `<h2>Reservas de prueba</h2><p>Estas operaciones no generan ventas, correos ni e-tickets.</p>`+
      (data.orders.map(o=>`<div class="fh-row"><div><b>${esc(o.title)}</b><p>${date(o.slot)} · ${o.adults+o.children} personas</p>
       <small>${o.ref} · ${clock(o.created)}</small></div>
       <div>${badge(states[o.state],o.state!=='confirmed')}<p>${esc(o.locator||'Sin localizador')}</p></div>
       <div><b>${euros(o.total)} · ${o.gateway}</b><p>${esc(o.payment)}</p></div>
       <div>${o.state==='confirmed'?btn('Cancelar y devolver','cancel',o.ref):esc(o.message)}</div></div>`).join('')||'<p>Aún no hay reservas. Elige una salida en «Salidas y pruebas».</p>');
  }
  function draw(){
    const links=active().length;
    const body=tab==='links'?list():tab==='orders'?orders():tab==='test'?booking():tab==='log'?
      `<h2>Últimas operaciones</h2>${data.events.map(e=>`<p class="fh-event"><time>${clock(e.time)}</time>${e.issue?badge('Incidencia',true):''} ${esc(e.text)}</p>`).join('')}`:form(tab==='edit'?data.links[selected]:null);
    root.innerHTML=`<div class="heading"><div><h1>FareHarbor</h1><p>Integraciones · ${links} de ${Object.keys(data.links).length} vinculaciones activas</p></div>
      ${btn(icon('RefreshCw')+' Sincronizar ahora','sync')}</div>
      <div class="fh-banner"><div><strong>Simulación · Sin conexión a la API real</strong>
      <p>Precios, horarios, cupos y pagos de prueba. La web y sus reservas no se modifican.</p></div>
      ${btn(data.offline?'Restablecer conexión':'Simular caída','offline')}</div>
      <div class="fh-status"><div>${badge(data.offline?'Sin respuesta':data.auto?'Cada 5 minutos':'Manual',data.offline||!data.auto)} Última sincronización · ${clock(data.sync)}
      <p>Próximos 14 días desde mañana · Hora de Canarias. Actualización mientras esta sección esté abierta y al volver.</p></div>${btn(data.auto?'Pausar actualización':'Activar actualización','auto','','plain')}</div>
      ${data.offline?'<p class="fh-result fh-bad" role="alert">Datos anteriores. Las reservas están bloqueadas hasta recuperar la conexión.</p>':''}
      <div class="fh-nav">${Object.entries(tabs).map(([key,title])=>`<button type="button" data-fh="${key}" aria-pressed="${key===tab}">${title}</button>`).join('')}</div>
      <div class="card fh-card"><div class="fh-error" role="alert"></div>${body}</div>`;
    if(data.offline)root.querySelectorAll('[data-fh=new],[data-fh=edit],[data-fh=toggle],[data-fh=cancel],[data-fh=release]').forEach(b=>b.disabled=true);
    if(['edit','new','provider'].includes(tab))root.querySelectorAll('[data-fh=sync],[data-fh=offline],[data-fh=auto]').forEach(b=>b.disabled=true);
    if(tab==='test')nonce=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
  }
  function error(e){
    if(!root.isConnected)return;
    const box=$('.fh-error');
    if(box){box.textContent=e.message;box.scrollIntoView({block:'nearest'});}
    else root.textContent=e.message;
  }
  async function send(op,values={},after,background=false){
    if(busy||!root.isConnected)return;
    busy=true;
    try{
      const latest=await api('fareharbor',{op,...values});
      if(!root.isConnected)return;
      if(background&&['edit','new','provider','test'].includes(tab)){
        deferred=latest;
        // Keep the displayed quote stable until the customer explicitly revalidates it.
        if(tab==='test'&&latest.sync!==data.sync)notify('Cupos actualizados. La prueba volverá a validar el precio y las plazas.');
        return;
      }
      data=latest;deferred=null;
      if(after)tab=after;
      outcome=data.result;
      if(op==='save')selected=data.selected;
      draw();
      if(op==='book')$('.fh-result')?.scrollIntoView({block:'nearest'});
      if(op==='sync')notify(data.offline?'Sin respuesta del proveedor simulado':'Sincronización completada');
      if(op==='cancel')notify('Reserva cancelada y devolución simulada');
    }catch(e){error(e)}
    finally{busy=false}
  }
  root.onclick=e=>{
    const b=e.target.closest('[data-fh]');
    if(!b||busy)return;
    const {fh:k,id}=b.dataset;
    if(k==='sync')return send('sync');
    if(k==='auto'||k==='offline')return send(k,{value:!data[k]});
    if(k==='toggle')return send(k,{id,rev:data.links[id].rev,value:!data.links[id].active});
    if(k==='release')return send(k,{id:selected,slot});
    if(k==='cancel'){
      if(confirm('¿Cancelar esta reserva de prueba y simular la devolución íntegra?'))send(k,{ref:id});
      return;
    }
    if(id)selected=id;
    if(k==='test'){slot='';scenario='normal';adults=1;children=0;}
    if(deferred){data=deferred;deferred=null;}
    tab=k;outcome=null;draw();
    $('.fh-nav').scrollIntoView({block:'nearest'});
  };
  root.onchange=e=>{
    const f=e.target;
    if(f.name==='trip'){
      const t=tripFor(f.value);
      f.form.elements.pkg.innerHTML=choices(packages(t));
      f.form.elements.adult.value=t.price||50;
    }
    if(f.id==='fh-link'||f.id==='fh-slot'){
      if(f.id==='fh-link'){selected=f.value;slot=''}else slot=f.value;
      outcome=null;draw();
    }
  };
  root.oninput=e=>{
    if(e.target.form?.id!=='fh-book')return;
    const f=e.target.form.elements;
    adults=Number(f.adults.value);children=Number(f.children.value);scenario=f.scenario.value;gateway=f.gateway.value;
    const d=data.cache[selected][slot];
    $('#fh-total').textContent=euros(adults*d.adult+children*d.child);
  };
  root.onsubmit=e=>{
    e.preventDefault();
    const f=e.target,fields=f.elements,v=new FormData(f);
    if(f.id==='fh-provider')return send('provider',{name:v.get('name'),code:v.get('code')},'links');
    if(f.id==='fh-save')return send('save',{
      trip:+fields.trip.value,pkg:+fields.pkg.value,supplier:fields.supplier.value,item:+v.get('item'),
      rev:tab==='edit'?data.links[selected].rev:0,adult:Math.round(+fields.adult.value*100),child:Math.round(+fields.child.value*100),
      capacity:+fields.capacity.value,markup:+fields.markup.value,days:v.getAll('days').map(Number),hours:fields.hours.value.split(',').map(h=>h.trim())
    },'links');
    if(f.id==='fh-book'){
      const d=data.cache[selected][slot];
      send('book',{id:selected,supplier:data.links[selected].supplier,item:data.links[selected].item,slot,nonce,adults,children,scenario,gateway,total:adults*d.adult+children*d.child});
    }
  };
  const poll=()=>{if(!document.hidden&&root.isConnected&&data?.auto)send('view',{},null,true)};
  timer=setInterval(poll,300000);
  document.addEventListener('visibilitychange',poll);
  send('view');
  return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',poll)};
}
