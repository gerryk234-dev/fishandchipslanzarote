// The same matcher powers the homepage preview and the full catalogue.
const fold = value => String(value ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const words = text => fold(text).replace(/[^a-z0-9]+/g, " ").trim();
const aliases = [
  "dolphin dolphins delfin delfines delfine delphine dolphuns", "whale whales ballena ballenas wale",
  "boat boats barco barcos barca barcas barco boot bootsfahrt bootstour", "cruise cruises crucero cruceros sailing navegar",
  "catamaran catamaranes catamarans katamaran", "yacht yachts yate yates velero segelboot",
  "ferry ferries ferri ferris transbordador fahre", "sunset sunsets atardecer atardeceres ocaso sonnenuntergang",
  "buggy buggies buggys bugui buguis todoterreno", "jetski jetskis jetsking", "kayak kayaks piragua",
  "volcano volcan volcanes volcanoes volcanos vulkan vulkane", "cave caves cueva cuevas hohle hohlen",
  "trekking trek senderismo caminar caminata hiking hike wandern wanderung", "surf surfing surfen",
  "diving dive dives bucear buceo submarinismo tauchen", "snorkel snorkelling snorkeling schnorcheln",
  "submarine submarino submarinos uboot", "parasailing parascending paravelismo", "paragliding parapente",
  "fishing pescar pesca angeln", "market markets mercadillo mercadillos mercado markt", "camel camels camello camellos dromedario kamel",
  "aquapark waterpark waterparks acuatico acuaticos wasserpark", "park parks parque parques",
  "bus buses autobus autocar guagua coach bustour", "private privada privado privadas privados privat charter",
  "night noche nocturna nocturno abend", "show espectaculo espectaculos shows", "dinner cena cenar abendessen",
  "wine wines vino vinos bodega bodegas winery wein", "lunch comida almuerzo comer mittagessen",
  "beach beaches playa playas strand", "island isla islas insel", "ticket tickets entrada entradas eintritt",
  "family families familia familias familiar familiares nino nina ninos ninas peques bebe babies kids kid child children kinder kind familie familien",
  "couple couples pareja parejas romantico romantica romantic romantisch", "adventure aventura aventuras adrenalina abenteuer",
  "pack packs combo combos combinada combinado paquetes paquete", "wildlife fauna animales animals tiere",
  "offers ofertas oferta descuento descuentos deals", "rainy lluvia llueve viento rain windy regen wind",
  "pickup recogida recoger recogen transporte traslados transfer transfers abholung", "cheap cheapest barato baratos barata baratas economico economicas economica economicos affordable budget gunstig gunstige",
  "south sur suden", "north norte norden", "museum museo", "garden jardin", "lagoon lago laguna",
  "seater seats plazas plaza asientos sitzer sitze", "swim nadar swimming bano schwimmen",
  "family hijos hijas hijo hija infant toddlers toddler", "underwater submarina submarinas",
  "dolphin cetaceos", "sunset sundowner", "bus autobuses", "rainy raining rainyday",
  "beginner beginners principiante principiantes iniciacion bautismo anfanger",
  "lunch comidas almuerzos", "pickup recogidas", "offers discounts",
];
const synonym = new Map(aliases.flatMap(group => group.split(" ").map(w => [w, group.split(" ")[0]])));
// Conversational words are ignored only after multi-word expressions have been parsed.
const ignore = new Set((
  "a al el en por para la las un una unos unas lo los que de del con y o e desde hasta hay hacer queremos quiero " +
  "ver ir me nos mi se pueda puedo podemos busco buscar gustaria recomienda recomiendas recomendais mejores mejor " +
  "buenos bonitas bonita algo donde como cuanto cuesta vale precio precios somos dos personas adultos adulto " +
  "sobre cerca dias dia excursion excursiones actividad actividades paseo ruta rutas viajes viaje visita visitar " +
  "salidas salida hotel reserva reservar incluye incluida incluido incluidas incluidos elige tengo tienen tiene " +
  "avistar avistamiento salir i we and or an at on to from in for the this is are can you my us want would like " +
  "looking with including included book where how much price prices best top tours tour excursions do see watching " +
  "watch trip trips things experience experiences activity activities day days ride visit around some adults " +
  "people near please find showme go ich wir die der das ein eine von ab mit fur und oder nach ausflug ausfluge " +
  "suche suchen mochte auf am im zu lanzarote what there which shall could must somewhere going good fun myself " +
  "your very cuando quieres gustan quisieramos tenemos podria podrias recomiendame vienes favor necesito recomendacion " +
  "apetece salga saliendo queria grupo guia guide guided per persona person si montar paseos buenas tambien buscando " +
  "acerca durante hacerlo divertido divertidas pasarlo buen nuestra nuestro vamos buscamos viajo disfrutar alguno " +
  "saber llegar mirar puede conocer debo cost when riding possible if taking suggestions recommend travel leaving " +
  "departing sightseeing este esta estas proximo proxima mis nuestros quisiera deseo alguna algun opciones opcion " +
  "planes plan cosas menos propuestas zonas zona pueden llevamos pasar disponible disponibles disponibilidad " +
  "available availability next suggest our rides any take wurde gerne einen bei den zum einer vom"
).split(" "));

const phrases = text => text
  .replace(/\bfuerte ventura\b/g,"fuerteventura")
  .replace(/\b(nadar con delfines|swim(?:ming)? with dolphins|mit delfinen schwimmen)\b/g,"dolphin interaction")
  .replace(/\b(interaccion|interactuar|interact)\b/g,"interaction")
  .replace(/\b(todo incluido|all inclusive)\b/g,"allinclusive")
  .replace(/\b(en caso de lluvia|raining|lluvioso|lluviosa|regentag)\b/g,"rainy")
  .replace(/\b(?:para|for|fur) \d+\b/g," ")
  .replace(/\b(puesta de sol|puesta del sol|caida del sol|sun set)\b/g, "sunset")
  .replace(/\b(motos? (?:de |del )?(?:agua|mar)|motos? acuaticas?|jet skis?)\b/g, "jetski")
  .replace(/\b(medio dia|media jornada|half day|halbtags)\b/g, "halfday")
  .replace(/\b(dia (?:entero|completo)|jornada completa|todo el dia|full day|all day|ganztags)\b/g, "fullday")
  .replace(/\b(water parks?|parques? acuaticos?)\b/g, "aquapark")
  .replace(/\b(deportes acuaticos|deportes de agua|water sports|watersports|wassersport)\b/g, "watersport")
  .replace(/\b(luna de miel|honeymoon)\b/g, "couple")
  .replace(/\b(pick up|hotel pickup)\b/g, "pickup")
  .replace(/\b(puerto (?:del )?carmen|pdc)\b/g, "puertodelcarmen")
  .replace(/\b(playa blanca|playablanca)\b/g, "playablanca")
  .replace(/\bcosta teguise\b/g, "costateguise")
  .replace(/\bpuerto calero\b/g, "puertocalero")
  .replace(/\b(off road|offroad)\b/g, "buggy")
  .replace(/\b(u boot|sub marine)\b/g, "submarine")
  .replace(/\b(sea lions?|(?:leon(?:es)?|lobos?) marinos?)\b/g, "sealion")
  .replace(/\b(?:montanas? del fuego|fire mountains?)\b/g, "timanfaya")
  .replace(/\b(?:del|de) los verdes\b/g, "verdes");
const tokens = s => phrases(words(s)).split(" ").filter(w => w && !ignore.has(w)).map(w => synonym.get(w) || w);
const weekdays = ["domingo domingos sunday sundays sonntag","lunes monday mondays montag","martes tuesday tuesdays dienstag","miercoles wednesday wednesdays mittwoch","jueves thursday thursdays donnerstag","viernes friday fridays freitag","sabado sabados saturday saturdays samstag"];
const months = ["enero january januar","febrero february februar","marzo march marz","abril april","mayo may mai","junio june juni","julio july juli","agosto august","septiembre september","octubre october oktober","noviembre november","diciembre december dezember"];
const monthKey = months.flatMap((m,i) => m.split(" ").map(x => [x,i+1]));
const datePattern = new RegExp("\\b(?:(\\d{1,2}) (?:de )?)?(" + monthKey.map(([m])=>m).join("|") + ")(?: (\\d{1,2})(?:st|nd|rd|th)?)?(?: (?:de )?(20\\d\\d))?\\b","g");
const dayNumber = (y,m,d) => {
  const ms = Date.UTC(y,m-1,d);
  return new Date(ms).getUTCDate() === d && m >= 1 && m <= 12 ? ms/86400000 : -1;
};
function calendarFilters(q, now) {
  const parts = new Intl.DateTimeFormat("en-GB",{timeZone:"Atlantic/Canary",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(now);
  const local = Object.fromEntries(parts.map(p=>[p.type,+p.value]));
  const today = dayNumber(local.year,local.month,local.day);
  let when, month, year, hour, period, days = [];
  function setDate(d,m,y) {
    when = dayNumber(+y || local.year,+m,+d);
    if (!y && when >= 0 && when < today) when = dayNumber(local.year+1,+m,+d);
    return " ";
  }
  q = q.replace(/\b(20\d\d)-(\d\d)-(\d\d)\b/g,(_,y,m,d)=>setDate(d,m,y))
    .replace(/\b(\d{1,2})[/-](\d{1,2})(?:[/-](20\d\d))?\b/g,(_,d,m,y)=>setDate(d,m,y))
    .replace(datePattern,(_,d,m,after,y)=>{
      month = monthKey.find(([v])=>v===m)[1]; year=+y;
      return d || after ? setDate(d||after,month,y) : " ";
    })
    .replace(/\b(por la manana|de manana|morning|vormittag|por la tarde|tarde|afternoon|nachmittag)\b/g,(_,p)=>{period=/tarde|afternoon|nachmittag/.test(p)?1:0;return " "})
    .replace(/\b(pasado manana|manana|hoy|today|tomorrow|heute|morgen)\b/g,(_,d)=>{when=today+(/hoy|today|heute/.test(d)?0:d==="pasado manana"?2:1);return " "})
    .replace(/\b(?:a las |at |um )?(\d{1,2}):(\d\d)\s*(am|pm|h|uhr)?\b/g,(_,h,m,mer)=>{hour=(mer==="pm"||mer==="am"?+h%12+(mer==="pm"?12:0):+h)*60+(+m);return " "})
    .replace(/\b(fin de semana|weekend|wochenende)\b/g,()=>{days=[0,6];return " "});
  weekdays.forEach((g,i)=>{q=q.replace(new RegExp("\\b("+g.replaceAll(" ","|")+")\\b","g"),()=>{days.push(i);return " "})});
  if (when==null && !month && !days.length && period==null && hour==null) return {q};
  const match = t => {
    for(const [first,last,times] of t.days) {
      for(let d=Math.max(first,today+t.cutoff,when??0);d<=Math.min(last,when??last);d++) {
        if(days.length && !days.includes((d+4)%7)) continue;
        if(month) {
          const date=new Date(d*86400000);
          if(date.getUTCMonth()+1!==month || (year && year!==date.getUTCFullYear())) continue;
        }
        for(const slot of times.split(",")) {
          if(!slot && (period!=null || hour!=null)) continue;
          const minutes=slot ? +slot.slice(0,2)*60 + +slot.slice(3) : null;
          if(minutes!=null && d===today && minutes<=local.hour*60+local.minute) continue;
          if(hour!=null && minutes!==hour || period!=null && Number(minutes>=720)!==period) continue;
          return {date:new Date(d*86400000).toISOString().slice(0,10),time:slot};
        }
      }
    }
  };
  return {q,match};
}

function interpret(input, now) {
  const tests = [];
  let cheap=false;
  const origin=fold(input).match(/\b(?:desde|from|recogida en|pickup in|pick up in|ab|von)\s+(playa blanca|costa teguise|puerto del carmen|pdc|arrecife|playa honda|puerto calero|yaiza|uga|orzola|caleta de famara)\b/);
  if(origin){
    const resort=origin[1]==="pdc"?"puerto-del-carmen":origin[1].replaceAll(" ","-");
    tests.push(t=>t.resorts.includes(resort));
  }
  const calendar=calendarFilters(fold(input).replace(/(\d),(\d)/g,"$1.$2")
    .replace(/\b(\d+)\s*[- ](hour|minute|hora|minuto)\b/g,"$1 $2")
    .replace(/\b(\d{1,2})\s*(am|pm)\b/g,(a,h,mer,offset,s)=>s[offset-1]===":"?a:h+":00"+mer)
    .replace(/\b(?:a las|at|um) (\d{1,2})(?:\s*h(?:oras?)?)?\b(?!:)/g,"$1:00")
    .replace(/\b(dos|two|zwei|tres|three|drei|cuatro|four|vier|seis|six|sechs|una|one|eine) (?=horas?|hours?|plazas?|seater|stunden?|sitze)/g,
      (_,n)=>["","una one eine","dos two zwei","tres three drei","cuatro four vier","","seis six sechs"].findIndex(a=>a.split(" ").includes(n))+" "),now);
  let q=calendar.q.replace(/\b(?:entre|between|zwischen)\s*€?\s*(\d+(?:\.\d+)?)\s*(?:€|euros?)?\s*(?:y|and|und)\s*€?\s*(\d+(?:\.\d+)?)\s*(?:€|euros?)?/g,(_,a,b)=>{
    tests.push(t=>t.price!=null && t.price>=+a && t.price<=+b);return " ";
  });
  const compare=(op,v,n)=>/^(mas de|over|more than|>|uber)$/.test(op)?v>n:/^(desde|min|minimo|at least|>=|ab)$/.test(op)?v>=n:/^(menos de|under|below|less than|<|unter)$/.test(op)?v<n:v<=n;
  q=q.replace(/(?:(menos de|mas de|hasta|como maximo|maximo|max|under|below|less than|more than|over|up to|unter|bis|uber|[<>]=?)\s*)?(\d+(?:\.\d+)?)\s*(horas?|hours?|hrs?|h|stunden?|minutos?|minutes?|mins?)\b/g,(_,op,n,u)=>{
    const target=Math.round(+n*(u.startsWith("min")?1:60));
    tests.push(t=>t.hours!=null && (op?compare(op,Math.round(t.hours*60),target):Math.round(t.hours*60)===target));return " ";
  }).replace(/(?:(menos de|por debajo de|mas de|hasta|desde|como maximo|maximo|max|minimo|min|under|below|less than|more than|over|up to|at least|unter|bis|uber|ab|[<>]=?)\s*)?(€\s*)?(\d+(?:\.\d+)?)(?:\s*(€|euros?\b|eur\b))?/g,(all,op,p,n,s)=>{
    if(!op&&!p&&!s)return all;
    tests.push(t=>t.price!=null && compare(op,t.price,+n));return " ";
  }).replace(/\b(\d+)\s*(?:anos|years? old|jahre)\b/g,(_,age)=>{tests.push(t=>!t.minAge||t.minAge<=+age);return " family "})
    .replace(/\b(\d+)\s*[- ]?(?:seaters?|plazas?|asientos?|sitzer|sitze)\b/g,(_,seats)=>{tests.push(t=>t.seats===+seats);return " "})
    .replace(/\b\d+\s+(adultos?|adults?|personas|people|ninos?|ninas?|kids|children)\b/g," $1 ")
    .replace(/\b(?:en |in |auf |guia |guide )?(espanol|castellano|spanish|spanisch|ingles|english|englisch|aleman|german|deutsch|frances|french|franzosisch|italiano|italian)\b/g,(_,l)=>{
      const language=["Spanish","English","German","French","Italian"][["espanol castellano spanish spanisch","ingles english englisch","aleman german deutsch","frances french franzosisch","italiano italian"].findIndex(x=>x.split(" ").includes(l))];
      tests.push(t=>t.languages.includes(language));return " ";
    });
  const wanted=[],excluded=[];
  let negative=false;
  for(const key of tokens(q)) {
    if(["sin","without","ohne","no"].includes(key)){negative=true;continue}
    if(key==="cheap"){cheap=true;continue}
    (negative?excluded:wanted).push(key);
    negative=false;
  }
  return {wanted:[...new Set(wanted)],excluded,tests,cheap,calendar:calendar.match};
}

// Bound spelling correction to one edit or an adjacent transposition for short words.
function distance(a,b,limit){
  if(Math.abs(a.length-b.length)>limit)return limit+1;
  let previous=Array.from({length:b.length+1},(_,i)=>i),older;
  for(let i=1;i<=a.length;i++){
    const row=[i];
    for(let j=1;j<=b.length;j++){
      row[j]=Math.min(previous[j]+1,row[j-1]+1,previous[j-1]+Number(a[i-1]!==b[j-1]));
      if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])row[j]=Math.min(row[j],older[j-2]+1);
    }
    older=previous; previous=row;
  }
  return previous[b.length];
}


export function createFinder({trips,picks={}}) {
  const dictionary=new Set([...synonym.keys(),"playablanca","puertodelcarmen","costateguise","puertocalero"]);
  const entries=trips.map(t=>{
    const rank=new Map();
    const add=(keys,weight)=>{for(const k of keys)rank.set(k,Math.max(rank.get(k)||0,weight))};
    const titles=t.name.map(words);
    const seats=Number(titles.join(" ").match(/\b(\d+) (?:seater|plazas?)\b/)?.[1]);
    add(tokens(t.name.join(" ")),12);
    add(tokens(t.places),9);
    add(tokens(t.code),12);
    for(const key of rank.keys())dictionary.add(key);
    add(t.tags.map(x=>({"half-day":"halfday","full-day":"fullday","rainy-day":"rainy",couples:"couple",nightlife:"night","island-hop":"island"}[x]||x)),7);
    add(t.cats.map(x=>({"boat-trips":"boat","bus-tours":"bus","buggy-lanzarote":"buggy","water-sports":"watersport",parks:"park","special-packs":"pack",underwater:"underwater",nightlife:"night",private:"private"}[x])).filter(Boolean),8);
    if(rank.has("catamaran")||rank.has("yacht")||rank.has("cruise"))add(["boat"],8);
    if(rank.has("aquapark")||rank.has("aqualava"))add(["aquapark"],8);
    if(rank.has("sunset"))add(["couple"],5);
    if(t.child)add(["family"],5);
    if(rank.has("ferry"))add(["boat"],5);
    add(tokens(t.pickups),6);
    if(t.resorts.length)add(["pickup"],6);
    add(tokens(t.details).filter(x=>!["private","family","pickup","halfday","fullday","couple","offers","pack","rainy"].includes(x)),2);
    return {...t,seats,rank,titles};
  });
  const vocabulary=[...dictionary].filter(w=>w.length>=4);
  const known=new Set(entries.flatMap(t=>[...t.rank.keys()]));
  function term(key,corrections) {
    if(known.has(key)||key.length<4||key.length>24||/\d/.test(key))return key;
    if(vocabulary.some(s=>s.startsWith(key)))return key;
    let limit=key.length>7?2:1, best;
    for(const s of vocabulary) {
      const d=distance(key,s,limit);
      if(d<=limit){best=s;limit=d-1;if(d===1)break}
    }
    if(!best)return key;
    corrections.add(best);
    return synonym.get(best)||best;
  }
  const score=(t,w)=>{
    if(t.rank.has(w))return t.rank.get(w);
    if(w.length<2||/^\d+$/.test(w)||known.has(w))return 0;
    for(const k of t.rank.keys())if(k.startsWith(w))return t.rank.get(k)-1;
    for(const [a,k] of synonym)if(a.startsWith(w)&&t.rank.has(k))return t.rank.get(k)-1;
    return 0;
  };
  return function search(input="",state={},now=new Date()){
    const q=input.trim().slice(0,160);
    const pool=entries.filter(t=>(!state.tag||t.tags.includes(state.tag))&&(!state.cat||t.cats.includes(state.cat))&&
      (!state.city||t.cities?.includes(state.city))&&(!state.area||t.areas?.includes(state.area))&&
      (!state.destination||(state.city||state.area?t.visits?.includes(String(state.destination)):t.destinations.includes(+state.destination)))&&
      (!state.resort||t.resorts.includes(state.resort))&&(!state.max||(t.price!=null&&t.price<=+state.max)));
    const full=words(q);
    const exact=pool.filter(t=>full&&(t.titles.includes(full)||words(t.code)===full||words(t.slug)===full||String(t.id)===full));
    exact.sort((a,b)=>Number(full==="wte "+b.id)-Number(full==="wte "+a.id));
    if(exact.length)return {hits:exact,corrections:[]};
    const alternatives=q.split(/\s+(?:o|or|oder)\s+/i);
    if(alternatives.length>1){
      const sets=alternatives.map(part=>search(part,state,now));
      const unique=new Map(sets.flatMap(s=>s.hits.map(t=>[t.slug,t])));
      return {hits:[...unique.values()],corrections:[...new Set(sets.flatMap(s=>s.corrections))]};
    }
    const fixes=new Set();
    const query=interpret(q,now);
    const keys=query.wanted.map(k=>term(k,fixes));
    const hits=[];
    for(const t of pool) {
      if(!query.tests.every(f=>f(t)) || query.excluded.some(k=>score(t,k)>0))continue;
      const slot=query.calendar?.(t);
      if(query.calendar&&!slot)continue;
      const values=keys.map(k=>score(t,k));
      if(values.includes(0))continue;
      let relevance=values.reduce((sum,n)=>sum+n,0);
      if(full && t.titles.some(v=>v.includes(full)))relevance+=5;
      if(keys.length && !keys.includes("pack") && t.tags.includes("pack"))relevance-=6;
      if(keys.includes("family") && t.tags.includes("family"))relevance+=6;
      if(keys.includes("dolphin") && !keys.includes("park") && t.cats.includes("parks"))relevance-=4;
      if(picks[state.resort]?.includes(t.slug))relevance+=1;
      hits.push({...t,relevance,slot});
    }
    hits.sort((a,b)=>(query.cheap ? (a.price??Infinity)-(b.price??Infinity):0)||b.relevance-a.relevance);
    return {hits,corrections:hits.length?[...fixes]:[]};
  };
}


const copy = {
  es: { examples:["Delfines al atardecer","Timanfaya en español","Buggy de 4 plazas","Barco desde Playa Blanca","Menos de 50 €"], try:"Prueba estas búsquedas", all:"Ver resultados", more:"Ver todas", from:"Desde", ask:"Consultar", match:"Coincidencias con", loading:"Buscando…", error:"No se han podido cargar las sugerencias.", retry:"Reintentar", none:"Sin coincidencias. Prueba otro término o quita un filtro.", slot:"Salida", unit:["por persona","por grupo","por vehículo","para 2 personas","por barco"] },
  en: { examples:["Dolphins at sunset","Timanfaya in English","4-seater buggy","Boat from Playa Blanca","Under €50"], try:"Try a search", all:"View results", more:"See all", from:"From", ask:"On request", match:"Matches for", loading:"Searching…", error:"Couldn't load suggestions.", retry:"Retry", none:"No matches. Try another word or remove a filter.", slot:"Departure", unit:["per person","per group","per vehicle","for 2 people","per boat"] },
  de: { examples:["Delfine bei Sonnenuntergang","Timanfaya auf Deutsch","Buggy 4 Sitze","Boot ab Playa Blanca","Unter 50 €"], try:"Suchvorschläge", all:"Ergebnisse anzeigen", more:"Alle anzeigen", from:"Ab", ask:"Auf Anfrage", match:"Treffer für", loading:"Suche läuft…", error:"Vorschläge konnten nicht geladen werden.", retry:"Erneut versuchen", none:"Keine Treffer. Versuche ein anderes Wort oder entferne einen Filter.", slot:"Abfahrt", unit:["pro Person","pro Gruppe","pro Fahrzeug","für 2 Personen","pro Boot"] },
};

function mount(form) {
  const lang=document.documentElement.lang.split("-")[0], L=copy[lang]||copy.en;
  const listing=document.querySelector("#filters"), q=form.elements.q;
  const money=n=>new Intl.NumberFormat(lang==="en"?"en-IE":lang,{style:"currency",currency:"EUR",minimumFractionDigits:n%1?2:0}).format(n);
  const fields=[...form.querySelectorAll("select")], toggle=form.querySelector(".finder-toggle"), options=form.querySelector("#finder-options");
  const status=form.querySelector(".finder-status"), list=form.querySelector("#finder-list"), panel=form.querySelector(".finder-panel");
  const all=form.querySelector(".finder-all"), counter=listing?.querySelector(".count"), reset=listing?.querySelector(".finder-reset");
  const chips=[...document.querySelectorAll("#filters .chips button")], grid=document.querySelector("#results .cards");
  const cards=new Map([...document.querySelectorAll("#results .card")].map(c=>[c.dataset.slug,c]));
  const params=new URLSearchParams(location.search);
  // Keep the full set outside the selects. Removing unrelated options also
  // works in mobile pickers that ignore hidden attributes on option elements.
  const {city,area,destination}=form.elements;
  const areas=Array.from(area?.options||[]), destinations=Array.from(destination?.options||[]);
  function restrict(select,source,match){
    const value=select.value;
    const items=source.slice(1).filter(o=>match(o.dataset));
    select.replaceChildren(...(items.length?[source[0],...items]:[new Option(select.dataset.empty,"")]));
    select.disabled=!items.length;
    select.value=items.some(o=>o.value===value)?value:"";
  }
  function cascade(){
    if(!city||!area||!destination)return;
    restrict(area,areas,d=>!city.value||d.city===city.value);
    restrict(destination,destinations,d=>(!city.value||d.city===city.value)&&(!area.value||d.area===area.value));
  }
  city?.addEventListener("change",()=>{area.value="";destination.value="";cascade()});
  area?.addEventListener("change",()=>{destination.value="";cascade()});
  form.addEventListener("reset",()=>queueMicrotask(cascade));
  window.addEventListener("pageshow",e=>{if(e.persisted){cascade();if(listing)render();else paintFilters()}});

  let tag="", active=-1, search, pending, timer, open=false;
  const node=(name,cls,value="")=>{const el=document.createElement(name);el.className=cls;el.textContent=value;return el};
  const text=q.placeholder;
  const resize=()=>{q.placeholder=q.clientWidth<410?q.dataset.short:text};
  resize();
  if("ResizeObserver" in window)new ResizeObserver(resize).observe(q);
  const filters=()=>Object.fromEntries([["tag",tag],...fields.map(f=>[f.name,f.value])]);
  const paintFilters=()=>{
    const n=fields.filter(f=>f.value).length;
    const badge=toggle.querySelector("b");
    badge.hidden=!n;badge.textContent=n;
    chips.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.value===tag)));
    if(reset)reset.hidden=!(tag||n||q.value);
  };
  const showOptions=show=>{options.hidden=!show;toggle.setAttribute("aria-expanded",String(show))};
  const url=()=>{
    const u=new URL(form.action);
    if(listing)for(const [k,v] of params)if(/^(utm_\w+|gclid|fbclid)$/.test(k))u.searchParams.set(k,v);
    for(const [k,v] of Object.entries({q:q.value.trim(),...filters()}))if(v)u.searchParams.set(k,v);
    return u.pathname+u.search;
  };
  function close(){
    if(!panel)return;
    open=false;active=-1;panel.hidden=true;
    q.setAttribute("aria-expanded","false");q.removeAttribute("aria-activedescendant");
  }
  function makeRoom(){
    if(!open || !panel || panel.hidden)return;
    const height=window.visualViewport?.height || innerHeight;
    const top=form.getBoundingClientRect().top;
    const head=document.querySelector(".site-head").getBoundingClientRect().bottom+12;
    const move=Math.min(top-head,top+form.offsetHeight+Math.min(height*.42+92,482)-height);
    if(move>1)window.scrollBy({top:move,behavior:"instant"});
    list.style.maxHeight=Math.max(94,Math.min(394,height-form.getBoundingClientRect().bottom-78))+"px";
  }
  function display(){
    if(!panel||!open)return;
    active=-1;q.removeAttribute("aria-activedescendant");
    q.setAttribute("aria-expanded","true");panel.hidden=false;list.replaceChildren();list.scrollTop=0;
    requestAnimationFrame(makeRoom);
  }
  function message(value){
    status.textContent=value;
    if(listing)counter.querySelector("small").textContent=value;
    else if(open)list.append(node("div","finder-note",value));
  }
  const slotLabel=slot=>slot?L.slot+" · "+new Date(slot.date+"T12:00:00").toLocaleDateString(lang,{weekday:"short",day:"numeric",month:"short"})+(slot.time?" · "+slot.time:""):"";
  function preview({hits,corrections}){
    if(!open)return;
    display();
    const empty=!q.value.trim()&&!fields.some(f=>f.value);
    all.hidden=false;
    all.textContent=(empty||!hits.length?L.more:L.all+" ("+hits.length+")")+"  →";
    if(empty||!hits.length){
      message(empty?L.try:L.none);
      for(const value of L.examples){
        const btn=node("button","finder-example",value);
        btn.type="button";btn.onclick=()=>{q.value=value;q.focus({preventScroll:true});render()};
        list.append(btn);
      }
      return;
    }
    if(corrections.length)message(L.match+" "+corrections.join(", "));
    status.textContent=all.textContent;
    for(const t of hits.slice(0,6)){
      const link=node("a","finder-item");
      link.id="finder-"+t.slug;link.href=t.link[lang==="es"?1:lang==="de"?2:0];
      link.setAttribute("role","option");link.setAttribute("aria-selected","false");
      const image=node("img","");image.alt="";image.width=56;image.height=48;
      if(t.image)image.src=t.image;
      const title=node("span","finder-name",t.name[lang==="es"?1:0]);
      const amount=node("span","finder-price",t.price==null?L.ask:L.from+" "+money(t.price));
      const unit=L.unit[["per-person","per-group","per-vehicle","per-2-person","per-ship"].indexOf(t.unit)];
      if(unit && t.price!=null)amount.append(node("small","",unit));
      if(t.slot)title.append(node("small","",slotLabel(t.slot)));
      link.append(image,title,amount);
      list.append(link);
    }
  }
  function results({hits,corrections}) {
    const found=new Set(hits.map(t=>t.slug));
    cards.forEach((card,slug)=>{card.hidden=!found.has(slug)});
    for(const hit of hits){
      const card=cards.get(hit.slug);
      if(!card)continue;
      card.querySelector(".finder-date")?.remove();
      if(hit.slot)card.querySelector(".card-body").append(node("p","finder-date",slotLabel(hit.slot)));
      grid.append(card);
    }
    counter.querySelector("span").textContent=hits.length;
    counter.querySelector("small").textContent=corrections.length?L.match+" "+corrections.join(", "):"";
    document.querySelector("#results .empty").hidden=hits.length>0;
    history.replaceState(null,"",url());
  }
  function render(){
    clearTimeout(timer);
    paintFilters();
    if(!search){
      if(pending)return;
      display();
      if(all)all.hidden=true;
      message(L.loading);
      pending=fetch(form.dataset.index).then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>{
        search=createFinder(data);
        render();
      }).catch(()=>{
        pending=null;
        if(!listing&&!open)return;
        display();message(L.error);
        const retry=node("button","finder-example",L.retry);
        retry.type="button";retry.onclick=()=>{retry.remove();render()};
        (listing?counter.querySelector("small"):list).append(retry);
      });
      return;
    }
    const result=search(q.value,filters());
    if(listing)results(result);else preview(result);
  }
  toggle.onclick=()=>{
    close();showOptions(options.hidden);
  };
  fields.forEach(field=>field.onchange=()=>{
    paintFilters();
    if(listing)render();
    else if(q.value.trim()){open=true;render()}
  });
  form.onsubmit=e=>{
    e.preventDefault();
    if(listing){
      render();q.blur();
      listing.scrollIntoView({block:"start",behavior:"instant"});
    }else if(active>=0 && !panel.hidden)list.children[active]?.click();
    else location.assign(url());
  };
  q.addEventListener("input",()=>{
    if(!listing){open=true;active=-1;q.removeAttribute("aria-activedescendant");all.hidden=true}
    clearTimeout(timer);timer=setTimeout(render,85);
  });
  if(listing){
    q.value=(params.get("q")||"").slice(0,160);
    for(const f of fields)if([...f.options].some(o=>o.value===params.get(f.name)))f.value=params.get(f.name);
    cascade();
    for(const b of chips){
      if(b.dataset.value===params.get("tag"))tag=b.dataset.value;
      b.onclick=()=>{tag=b.dataset.value;render()};
    }
    reset.onclick=()=>{form.reset();cascade();q.value="";tag="";showOptions(false);render()};
    if(fields.some(f=>f.value))showOptions(true);
    render();
  } else {
    window.visualViewport?.addEventListener("resize",makeRoom);
    all.onclick=()=>{
      active=-1;
      if(!list.querySelector("a")){form.reset();q.value=""}
    };
    q.addEventListener("focus",()=>{open=true;render()});
    q.addEventListener("click",()=>{if(!open){open=true;render()}});
    document.addEventListener("pointerdown",e=>{if(!form.contains(e.target))close()});
    form.addEventListener("focusout",e=>{if(e.relatedTarget&&!form.contains(e.relatedTarget))close()});
    form.addEventListener("keydown",e=>{
      if(e.key==="Escape"){e.preventDefault();close();showOptions(false);return}
      if(e.target!==q||!["ArrowDown","ArrowUp"].includes(e.key))return;
      e.preventDefault();
      if(!open || all.hidden){open=true;render()}
      const links=[...list.querySelectorAll("a")];
      if(!links.length)return;
      let i=links.findIndex(a=>a.getAttribute("aria-selected")==="true");
      i=i<0?(e.key==="ArrowDown"?0:links.length-1):(i+(e.key==="ArrowDown"?1:-1)+links.length)%links.length;
      links.forEach((a,n)=>a.setAttribute("aria-selected",String(i===n)));
      active=[...list.children].indexOf(links[i]);
      q.setAttribute("aria-activedescendant",links[i].id);links[i].scrollIntoView({block:"nearest",behavior:"instant"});
    });
  }
}
if(typeof document!=="undefined")document.querySelectorAll(".finder").forEach(mount);
