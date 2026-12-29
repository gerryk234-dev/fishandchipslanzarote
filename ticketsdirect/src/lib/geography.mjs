// WordPress EN + ES, 2026-12-29. IDs refer to the EN master, never to a price or a package.
// Keep the import untouched. An explicit assignment (or removal) in the panel wins.
const extraAreas = {
  // Published FAQs explicitly identify the additional collection towns.
  6888:[233], 4370:[232,233,332], 4381:[232,233,332], 4385:[232,233,332],
  4469:[232,233,332], 4756:[229,230], 5277:[332], 5624:[332], 5761:[232,233,332],
  5780:[228,229,230,232,233,332], 5793:[229,230,232,332], 5789:[231,232,233],
  // Activity bases, without a promise of hotel collection. Paragliding depends on wind.
  5864:[229,230], 4651:[324],
  // Additional term assigned in WPML Spanish.
  4729:[324]
};
const extraPlaces = {
  // Itineraries, stops, parks and watersports bases. Do not infer a visit from a hotel pickup.
  13667:[350], 13675:[350], 13671:[350], 13663:[350], 4707:[350], 13642:[350],
  13589:[342], 13573:[314], 13528:[350], 10763:[313], 6888:[312], 4370:[306], 4381:[306],
  6060:[297], 6096:[523], 4513:[524], 4529:[524], 4527:[524], 4542:[524],
  4567:[351], 4585:[524], 4587:[524], 4605:[524,314], 4627:[316,351,318],
  4644:[341], 4651:[297], 4657:[341], 4677:[297], 4718:[342], 4729:[297,524],
  4745:[524], 4747:[524], 4756:[523], 4767:[524], 4787:[297],
  5627:[292], 5624:[292], 5761:[304,312], 5769:[297], 5766:[311], 5780:[524],
  5793:[524], 5789:[306,524], 5864:[524], 5978:[314], 5971:[524], 6021:[312], 6033:[524], 6039:[524]
};
// The explicit boarding instructions override old hotel-transfer tags in the import.
const portOnly = { 4718:231, 4572:229 };
export function applyGeography(raw,panel){
  const areas=raw.terms.location;
  const places=raw.terms.destination;
  for(const term of areas)if(term.id===353)term.name={en:'Órzola',es:'Órzola'};
  for(const trip of raw.trips){
    const changes=panel.trip?.[trip.slug]||{};
    const fresh=panel.newTrips?.[trip.slug]||{};
    const assign=(field,terms,extra)=>{
      const ids=new Set([...trip[field],...(extra[trip.id]||[])]);
      for(const {id} of terms){
        const key=field+'.'+id;
        const selected=changes[key]??fresh[key];
        if(selected===true)ids.add(id);
        if(selected===false)ids.delete(id);
      }
      trip[field]=[...ids];
    };
    if(portOnly[trip.id])trip.pickups=[portOnly[trip.id]];
    if(trip.id===4572){
      for(const l of ['en','es'])for(const pair of trip.info[l]||[]){
        if(/pick.up|recogida/i.test(pair[0]))pair[1]='No';
      }
    }
    assign('pickups',areas,extraAreas);
    assign('destinations',places,extraPlaces);
  }
  for(const d of places)d.count=raw.trips.filter(t=>includesDestination(t,d,places)).length;
}
export function includesDestination(t,d,terms){
  return t.destinations.some(id=>id===d.id||terms.some(x=>x.id===id&&x.parent===d.id));
}
export function completeSections(terms,featured){
  const byId=new Map(featured.map(x=>[x.wp,x]));
  return terms.map(t=>{
    if(byId.has(t.id))return byId.get(t.id);
    const zone=!!zoneText[t.id],name=t.id===353?'Órzola':t.name.es;
    const h1=zone?{es:'Excursiones desde '+name,en:'Excursions from '+name,de:'Ausflüge ab '+name}:{};
    const intro=zone?{es:zoneText[t.id][0],en:zoneText[t.id][1],de:'Prüfe vor der Buchung den Treffpunkt und die Transferbedingungen für deinen Ausflug ab '+name+'.'}:{};
    const meta=zone?{es:h1.es+'. '+intro.es,en:h1.en+'. '+intro.en}:{};
    return {wp:t.id,slug:t.slug,name:t.id===353?{en:name,es:name}:t.name,h1,meta,intro,archive:true};
  });
}

const zoneText={
  324:['Elige una excursión en Lanzarote y comprueba desde qué zonas sale y dónde se reúne el grupo.','Choose a Lanzarote trip and check departure areas and meeting points in its itinerary.'],
  233:['Si te alojas en Arrecife, comprueba el punto de encuentro de cada ruta antes de reservar.','Staying in Arrecife? Check the meeting point for each route before booking.'],
  337:['Consulta las actividades en Caleta de Famara y revisa dónde empieza la sesión en la playa.','Explore activities in Caleta de Famara and check where your beach session starts.'],
  353:['Consulta las salidas desde el puerto de Órzola hacia La Graciosa y revisa la hora de embarque.','Check departures from Órzola harbour to La Graciosa and the boarding time for your ferry.'],
  232:['Revisa las salidas para Playa Honda. Algunas rutas utilizan un punto de encuentro cercano a tu alojamiento.','Check departures for Playa Honda. Some tours use a meeting point near your accommodation.'],
  231:['En Puerto Calero hay actividades con embarque directo y excursiones con recogida. Revisa las condiciones de tu salida.','Some Puerto Calero trips board at the marina and others offer transfers. Check the arrangements for your trip.'],
  340:['Compara las rutas disponibles desde Uga y comprueba el punto de encuentro que indica cada excursión.','Compare routes from Uga and check the meeting point listed for each trip.'],
  332:['Si te alojas en Yaiza, revisa qué rutas tienen salida o recogida en la zona y en qué días operan.','Staying in Yaiza? See which trips depart or collect in the area and check the available days.']
};
