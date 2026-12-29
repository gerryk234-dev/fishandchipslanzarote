import {destinationTree} from './destination-tree.mjs';

// The same editorial parents drive the HTML options and the searchable index.
// Service areas remain a separate, stricter pickup filter.
export function finderTree(C,geo){
  const tree=destinationTree(C,geo);
  const cityByArea=new Map(tree.resorts.map(a=>[a.id,a.city]));
  const key=p=>String(p.wp||p.ref);
  const names={
    es:['Ciudad','Todas las ciudades','Zona turística','Todas las zonas','Destino','Todos los destinos','Sin zonas','Sin destinos'],
    en:['City','All cities','Tourist area','All areas','Destination','All destinations','No areas','No destinations'],
    de:['Stadt','Alle Städte','Urlaubsgebiet','Alle Gebiete','Reiseziel','Alle Reiseziele','Keine Gebiete','Keine Reiseziele']
  };
  function fields(lang,esc){
    const labels=names[lang];
    const label=p=>{
      if(!p.zone||lang==='es')return p.label;
      if(p.label.startsWith('General · '))return p.label.replace('General · ',lang==='de'?'Allgemein · ':'General · ');
      const node=geo?.index.get(p.ref);
      const term=(tree.resorts.includes(p)?C.locTerm:C.destTerm)[p.wp];
      return node?.[lang]||node?.en||term?.name[lang]||term?.name.en||p.label;
    };
    function select(name,list,title,all,empty=''){
      const place=name==='destination';
      const opts=[...list].sort((a,b)=>label(a).localeCompare(label(b),lang)).map(p=>{
        const city=name!=='city'?' data-city="'+esc(p.city)+'"':'';
        const area=place?' data-area="'+esc(p.zone)+'"':'';
        const value=place?key(p):p.id;
        return '<option value="'+esc(value)+'"'+city+area+'>'+esc(label(p))+'</option>';
      });
      return '<label><span>'+title+'</span><select name="'+name+'" data-filter="'+name+'" data-empty="'+empty+'"><option value="">'+all+'</option>'+opts.join('')+'</select></label>';
    }
    return select('city',tree.cities,labels[0],labels[1])+
      select('area',tree.resorts,labels[2],labels[3],labels[6])+
      select('destination',tree.places,labels[4],labels[5],labels[7]);
  }
  function classify(t){
    const visited=tree.places.filter(p=>geo?t.geo.ids.includes(p.ref):t.destinations.includes(p.wp));
    const service=tree.resorts.filter(z=>geo?t.geo.zones.includes(z.ref):t.pickups.includes(z.wp));
    const areas=[...new Set([...service.map(z=>z.id),...visited.map(p=>p.zone)])];
    const cities=new Set(areas.map(z=>cityByArea.get(z)));
    if(geo)for(const city of tree.cities)if(t.geo.ids.includes(city.id))cities.add(city.id);
    return {areas,cities:[...cities],visits:visited.map(key)};
  }
  return {fields,classify};
}
