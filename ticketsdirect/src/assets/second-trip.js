(() => {
  const el=id=>document.getElementById(id);
  const es=document.documentElement.lang==='es', t=(en,spa)=>es?spa:en;
  let key=location.hash.slice(1), busy=false;
  history.replaceState(null,'',location.pathname);
  const format=s=>new Intl.DateTimeFormat(es?'es-ES':'en-GB',{dateStyle:'full',timeZone:'UTC'}).format(new Date(s+'T12:00:00Z'));
  const unavailable=t('This link is invalid or has expired. Ask the team for a new one.', 'El enlace no es válido o ha caducado. Pide uno nuevo al equipo.');
  async function load(date=null){
    if(busy)return;
    if(!/^[a-f0-9]{64}$/.test(key)){el('notice').textContent=unavailable;return}
    busy=true;
    el('open').disabled=el('send').disabled=true;
    el('notice').textContent=t('Checking…','Consultando…');
    try{
      const response=await fetch('/admin/?secondTrip',{method:'POST',credentials:'omit',cache:'no-store',redirect:'error',
        headers:{'Content-Type':'application/json'},body:JSON.stringify({key,date})});
      if(!response.ok){
        if(response.status===404){el('entry').hidden=false;el('choices').hidden=true;el('intro').hidden=false;el('notice').textContent=unavailable;return}
        if(response.status===409){el('notice').textContent=t('This date is unavailable. Reopen your link to check the latest options.', 'Esa fecha no está disponible. Abre de nuevo el enlace para consultar las opciones.');return}
        throw Error();
      }
      const result=await response.json();
      el('entry').hidden=el('intro').hidden=true;
      el('code').value='';
      const demo=result.demo?t('Simulation only. ','Solo simulación. '):'';
      if(result.selected){
        el('choices').hidden=true;
        el('notice').textContent=demo+t('Date requested for ','Fecha solicitada para ')+result.tour[es?1:0]+' · '+format(result.selected)+'. '+
          t('Pending agency confirmation.','Pendiente de confirmación de la agencia.');
        return;
      }
      el('notice').textContent=demo;
      el('tour').textContent=result.tour[es?1:0];
      el('first').textContent=t('First excursion · ','Primera excursión · ')+format(result.first);
      const select=el('date');
      select.replaceChildren(new Option(t('Choose a date','Elige una fecha'),''));
      for(const day of result.dates)select.add(new Option(format(day),day));
      el('choices').hidden=false;
    }catch{
      el('notice').textContent=t('We could not verify the request. Reopen the link or contact us.', 'No hemos podido comprobar la solicitud. Abre el enlace de nuevo o contacta con el equipo.');
    }finally{busy=false;el('open').disabled=el('send').disabled=false}
  }
  el('open').disabled=false;
  el('open').onclick=()=>{key=el('code').value.trim();load()};
  el('send').onclick=()=>{
    if(!el('date').value){el('date').focus();el('notice').textContent=t('Select a date first.','Elige primero una fecha.');return}
    load(el('date').value)
  };
  if(key)load();
})();
