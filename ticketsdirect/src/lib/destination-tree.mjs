// Editorial hierarchy. The imported parent IDs still describe the original
// archives. Changing a parent here never changes a trip's pickup or itinerary.
const islands={297:'lanzarote',290:'fuerteventura',296:'la-graciosa',321:'isla-de-lobos'};
const areas={
  229:[298,314],228:[299,523],337:[338,351,350],231:[342],230:[524,315],
  332:[303,309,318]
};
const assigned=new Map(Object.entries(areas).flatMap(([zone,ids])=>ids.map(id=>[id,+zone])));
const sort=list=>list.sort((a,b)=>a.label.localeCompare(b.label,'es'));
export function destinationTree(C,geo){
 const {panel,raw}=C;
 const cities=[],resorts=[],places=[];
 const town=id=>islands[id]||'lanzarote';
 const cityId=id=>(id.startsWith('wp')&&islands[id.slice(2)])||id;
 const name=x=>x.name?.es||x.name;
 const city=(id,label)=>cities.push({id,label:panel.cities?.[id]?.name||label,city:id});
 for(const [wp,id] of Object.entries(islands))city(id,geo?.index.get('wp'+wp)?.es||C.destTerm[wp].name.es);
 for(const n of geo?.list||[])if(n.kind==='city'||n.kind==='island'&&!islands[n.id.slice(2)])city(n.id,n.es);
 const defaults=cities.slice();
 for(const [id,x] of Object.entries(panel.cities||{}))if(!cities.some(c=>c.id===id))city(id,x.name);
 const addZone=(id,label,parent,extra={})=>{
   const edit=panel.resorts?.[id];
   const city=edit?.city||parent;
   resorts.push({id,label:edit?.zoneName||label,city,zone:id,...extra});
 };
 for(const term of raw.terms.location){
   const page=(C.areas||C.resorts).find(x=>x.wp===term.id);
   const node=geo?.list.find(n=>n.pickup===term.id);
   const id=page?.slug||term.slug;
   addZone(id,term.id===324?'General · '+cities.find(c=>c.id==='lanzarote').label:node?.es||term.name.es,'lanzarote',
      {wp:term.id,ref:node?.id,page});
 }
 function cityFor(n){
   return cityId(geo.chain(n.id).findLast(p=>['city','island'].includes(p.kind))?.id||'');
 }
 for(const n of geo?.list||[])if(n.kind==='zone'&&!n.pickup&&cityFor(n))addZone(n.id,n.es,cityFor(n),{ref:n.id});
 for(const [id,x] of Object.entries(panel.resorts||{}))if(x.zoneName&&!resorts.some(z=>z.id===id))addZone(id,x.zoneName,x.city);
 const general=id=>id==='lanzarote'?'lanzarote':'general-'+id;
 // Resolve every default zone before reading any destination override.
 for(const c of defaults)if(!resorts.some(z=>z.id===general(c.id)))addZone(general(c.id),'General · '+c.label,c.id);
 function addPlace(id,label,parent,zone,extra){
   zone=panel.places?.[id]?.zone||zone||general(parent);
   const area=resorts.find(z=>z.id===zone);
   if(!area)throw Error('Destino sin zona turística · '+id);
   places.push({id,label,city:area.city,zone,...extra});
 }
 for(const term of raw.terms.destination){
   const page=(C.placePages||C.places).find(x=>x.wp===term.id);
   const node=geo?.index.get('wp'+term.id);
   addPlace(page?.slug||term.slug,node?.es||name(page||term),town(term.parent||term.id),
     resorts.find(z=>z.wp&&z.wp===assigned.get(term.id))?.id,{wp:term.id,ref:node?.id,page});
 }
 for(const n of geo?.list||[]){
   if(!['poi','town'].includes(n.kind)||places.some(p=>p.ref===n.id)||!cityFor(n))continue;
   const zone=resorts.find(z=>z.ref===n.parent||z.city===cityFor(n)&&z.id===n.id);
   addPlace('node-'+n.id,n.es,cityFor(n),zone?.id,{ref:n.id});
 }
 for(const list of [cities,resorts,places]){
   if(new Set(list.map(x=>x.id)).size!==list.length||list.some(x=>!cities.some(c=>c.id===x.city)))throw Error('Revisa la jerarquía geográfica.');
   sort(list);
 }
 return {cities,resorts,places};
}
