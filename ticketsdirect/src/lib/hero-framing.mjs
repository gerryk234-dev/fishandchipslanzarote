// Bind the crop to the actual photo, not to the position in the rotation.
const keyFor=(scope,slide)=>JSON.stringify([scope,slide.slug,slide.src]);
const devices=['desktop','mobile'];
const check=(ok,message)=>{if(!ok)throw Object.assign(Error(message),{safe:true})};
const inRange=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const valid=p=>p&&inRange(p.x,0,100)&&inRange(p.y,0,100)&&inRange(p.zoom,100,250);
const same=(a,b)=>a.x===b.x&&a.y===b.y&&a.zoom===b.zoom;

export function frameEditor(panel,scope,slide){
  check(slide,'Esta foto ya no está en la portada. Actualiza el panel.');
  // Match the existing hero CSS at 1440 × 900 and 390 × 844.
  const narrow=['mizu-fishing-lanzarote-5-hour-fishing-trip','paragliding-lanzarote'].includes(slide.slug);
  const x=slide.focus??50;
  const defaults={
    desktop:{x,y:slide.slug==='private-boat-trip-papagayo-beaches'?91:50,zoom:100},
    mobile:{x,y:50,zoom:100}
  };
  const saved=panel.heroFrames?.[keyFor(scope,slide)];
  const values=Object.fromEntries(devices.map(d=>[d,{...(valid(saved?.[d])?saved[d]:defaults[d])}]));
  const sizes={desktop:[Math.min(slide.width,narrow?1440*.72:1440),513],mobile:[390,214.5]};
  return {src:slide.src,defaults,values,sizes};
}

export function saveFrame(panel,scope,slide,changes){
  const {defaults}=frameEditor(panel,scope,slide);
  check(changes?.src===slide.src,'La imagen ha cambiado. Actualiza la portada antes de editar el encuadre.');
  const saved={};
  for(const device of devices){
    const value=changes[device];
    check(valid(value),'Revisa la posición y el zoom de ambos encuadres.');
    const {x,y,zoom}=value;
    if(!same(value,defaults[device]))saved[device]={x,y,zoom};
  }
  const key=keyFor(scope,slide);
  if(Object.keys(saved).length)(panel.heroFrames??={})[key]=saved;
  else if(panel.heroFrames)delete panel.heroFrames[key];
  return 'Encuadre de portada · '+slide.es[1];
}

// Output only numeric values. Unedited photos retain all existing responsive rules.
// Matching object-position and transform-origin keeps the photo inside the crop.
export function frameStyles(panel,scope,slides){
  if(!panel.heroFrames)return '';
  const css=[];
  slides.forEach((slide,i)=>{
    const saved=panel.heroFrames[keyFor(scope,slide)];
    for(const device of devices){
      const p=saved?.[device];
      if(!valid(p))continue;
      const pos=p.x+'% '+p.y+'%';
      const selector='#experience-'+i+' .experience-media';
      const query=device==='mobile'?'(max-width:800px)':'not all and (max-width:800px)';
      css.push('@media '+query+'{'+selector+'{overflow:hidden}'+selector+' img{object-position:'+pos+';transform-origin:'+pos+';transform:scale('+p.zoom/100+')}}');
    }
  });
  return css.length?'<style>'+css.join('')+'</style>':'';
}
