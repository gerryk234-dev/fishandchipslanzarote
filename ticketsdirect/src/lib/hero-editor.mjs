import {bookingForLanguage} from './catalog.mjs';
import {galleryPhotos} from './management.mjs';

const check=(ok,message)=>{if(!ok)throw Object.assign(Error(message),{safe:true})};
const caption=(value,max)=>value.length<=max?value:value.slice(0,max-1).replace(/\s+\S*$/,'')+'…';
const actions={es:'Ver excursión',en:'View tour',de:'Tour ansehen'};
function defaults(t,edits){
  const slide={slug:t.slug,colour:'#071d3b',focus:50};
  for(const [lang,action] of Object.entries(actions)){
    const title=t.name[lang]||t.name.en;
    const parts=[caption(title,18),caption(title,40),title,action,title,action];
    slide[lang]=parts.map((v,i)=>edits?.[lang+'.'+i]??v);
  }
  return slide;
}
const photo=({src,thumb,w,h,alt})=>({src,thumb:thumb||src,w,h,alt});

// The original slides already include translations edited through applyPages.
// Keep their artwork and copy available even after removal from the rotation.
export function heroCatalogue(C,originals){
  const {panel}=C;
  const originalsBySlug=new Map(originals.map(x=>[x.slug,x]));
  const library=new Map((panel.media||[]).map(x=>[x.src,photo(x)]));
  const options=new Map();
  for(const t of C.tours){
    const es=bookingForLanguage(t,'es');
    if(!t.price||!es.price||!es.hasEs)continue;
    const original=originalsBySlug.get(t.slug);
    const edits=panel.hero?.[t.slug];
    const pictures=new Map();
    if(original){
      const {src,width:w,height:h}=original;
      pictures.set(src,{src,w,h,thumb:src,alt:'Imagen original del hero'});
    }
    for(const image of galleryPhotos(t,panel))if(!pictures.has(image.src))pictures.set(image.src,photo(image));
    if(!pictures.size)continue;
    const selected=pictures.get(edits?.image)||library.get(edits?.image)||pictures.values().next().value;
    const copy=original||defaults(t,edits);
    const slide={...copy,src:selected.src,width:selected.w,height:selected.h};
    if(original&&original.src!==selected.src)slide.focus=50;
    options.set(t.slug,{slide,pictures,name:t.name.es,paused:!!panel.trip?.[t.slug]?.paused});
  }
  const order=panel.heroOrder??originals.map(x=>x.slug);
  const slides=order.map(slug=>options.get(slug)?.slide).filter(Boolean);
  // A later withdrawal of a fare should not break the rest of the site.
  if(!slides.length){
    const fallback=[...options.values()].find(x=>!x.paused);
    if(fallback)slides.push(fallback.slide);
  }
  return {slides,options,library};
}

export function heroEditor(catalogue){
  const {slides,options}=catalogue;
  return {
    slides:slides.map(({slug,src})=>({slug,src})),
    tours:[...options].map(([slug,{name,slide,pictures,paused}])=>({
      slug,name,paused,src:slide.src,images:[...pictures.values()]
    })).sort((a,b)=>a.name.localeCompare(b.name,'es'))
  };
}

// Accept identifiers only. Dimensions, captions, prices and links are resolved
// server-side, keeping the carousel independent of the detail gallery.
export function saveHero(panel,catalogue,rows){
  const {slides,options,library}=catalogue;
  check(Array.isArray(rows)&&rows.length&&rows.length<=options.size,'Selecciona al menos una excursión válida.');
  const seen=new Set();
  for(const row of rows){
    const item=options.get(row?.slug);
    check(item&&(!item.paused||slides.some(x=>x.slug===row.slug)),'Selecciona una excursión disponible con tarifa en español e inglés.');
    check(!seen.has(row.slug),'Cada excursión puede aparecer una sola vez en el carrusel.');
    check(item.pictures.has(row.src)||library.has(row.src),'Selecciona una imagen de la excursión o de Multimedia.');
    seen.add(row.slug);
  }
  panel.heroOrder=[...seen];
  const hero=panel.hero??={};
  for(const {slug,src} of rows)(hero[slug]??={}).image=src;
  return 'Portada · Carrusel de '+rows.length+' excursiones';
}
