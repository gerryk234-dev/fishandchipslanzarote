// Match the complete imported question and answer in each language independently.
// A revised source or a later edit in the panel must take precedence.
const corrections = [
  {ids:[4729,4745,4747],
    en:[[["Can we organize a taxi service to Rancho Texas, and how much would it cost?","Yes, we certainly can help customers book a taxi service upon request. The taxi cost depends on where you are staying:\nCustomers staying in Puerto del Carmen taxi costs are approximately 5€.\nCustomers staying in Playa Blanca taxi costs are approximately 40-50€.\nCustomers staying in Costa Teguise taxi costs are 20-30€."]],["Can you arrange a taxi to Rancho Texas and how much does it cost?","We can help you book a taxi on request. Ask the taxi company for an estimate from your accommodation to Rancho Texas before you travel."]],
    es:[[["¿Podemos organizar un servicio de taxi a Rancho Texas, y cuánto costaría?","Sí, podemos ayudar a los clientes que lo soliciten a reservar un servicio de taxi. El coste del taxi depende del lugar donde se aloje:\nLos clientes que se alojen en Puerto del Carmen el coste del taxi es de aproximadamente 5€.\nLos clientes que se alojen en Playa Blanca el coste del taxi es de aproximadamente 40-50€.\nLos clientes que se alojan en Costa Teguise el coste del taxi es de 20-30€."]],["¿Podéis ayudarme a pedir un taxi a Rancho Texas y cuánto cuesta?","Podemos ayudarte a pedir un taxi. Consulta con la compañía de taxis el precio estimado desde tu alojamiento hasta Rancho Texas antes de salir."]]},
  {ids:[4385,4469],
    en:[[["How long is the excursion?","This is a half-day tour that takes around 5 hours from the time of pick-up to the time of drop-off, bringing you back around 17:00 o’clock."]],["How long is the cave tour?","Allow about five hours for the tour. Check the pick-up and return times for your accommodation separately."]],
    es:[[["¿Cuánto dura la excursión?","Se trata de una excursión de medio día que dura unas 5 horas, desde la hora de recogida hasta la hora de regreso, y que le llevará de vuelta sobre las 17:00 horas."]],["¿Cuánto dura la excursión a las cuevas?","La visita dura unas cinco horas. Consulta por separado los horarios de recogida y regreso a tu alojamiento."]]},
  {ids:[4472,4484],
    en:[[["How long is the ferry to La Graciosa?","The ferry to La Graciosa takes around 35-40 minutes to reach as we slow down to let you enjoy the views of the North side of Lanzarote."]],["How long is the ferry crossing to La Graciosa on this tour?","The itinerary allows about 35 minutes for the ferry crossing to La Graciosa. This is separate from the catamaran cruise."]],
    es:[[["¿Cuánto dura el trayecto en ferry hasta La Graciosa?","El ferry a La Graciosa tarda unos 35-40 minutos en llegar, ya que reducimos la velocidad para que pueda disfrutar de las vistas de la cara norte de Lanzarote."]],["¿Cuánto dura el trayecto en ferry a La Graciosa en esta excursión?","El itinerario prevé unos 35 minutos de ferry hasta La Graciosa. La ruta en catamarán es una parte distinta de la excursión."]]},
  {ids:[4472,4484],
    en:[[["How long is the excursion?","The tour lasts around 7 hours from the time of pick-up to the time of drop-off, bringing you back around 16:00."]],["How much time should I allow for the whole trip?","Allow extra time for the journey to the port and back. Check your pick-up and return times before making plans for the evening."]],
    es:[[["¿Cuánto dura la excursión?","La excursión dura unas 7 horas, desde la hora de recogida hasta la hora de regreso, y le llevará de vuelta sobre las 16:00."]],["¿Cuánto tiempo debo reservar para toda la excursión?","Cuenta también con el traslado al puerto y la vuelta a tu alojamiento. Comprueba los horarios de recogida y regreso antes de hacer planes para la tarde."]]},
  {ids:[4472,4484,4486,4583],
    en:[[["What Water Activities are offered?","There are slides on the catamaran, mats, and inflatables on the sea, and kayaking. Bring your own snorkels as we aren’t allowed to offer you any due to Covid-19 restrictions."],["What Water Activities are offered?","There are slides on the catamaran, mats and inflatables on the sea, and Kayaking. Bring your own snorkels as we aren’t allowed to offer you any due to Covid19 restrictions."]],["What water activities are available on the catamaran trip?","There are slides, floating mats, inflatables and kayaks. If you plan to snorkel, bring your own snorkel."]],
    es:[[["¿Qué actividades acuáticas se ofrecen?","Hay toboganes en el catamarán, colchonetas e hinchables en el mar, y kayak. Traiga sus propios tubos, ya que no podemos ofrecérselos debido a las restricciones de Covid-19."],["¿Qué actividades acuáticas se ofrecen?","Hay toboganes en el catamarán, colchonetas e hinchables en el mar, y kayak. Traiga sus propios tubos, ya que no podemos ofrecérselos debido a las restricciones de Covid19."]],["¿Qué actividades acuáticas hay en la excursión en catamarán?","Hay toboganes, colchonetas, hinchables y kayaks. Si quieres hacer esnórquel, lleva tu propio tubo."]]},
  {ids:[4513,4527],
    en:[[["What sort of clothes do I need?","We recommend comfortable clothing, trainers, hats, sunglasses, beach towels, swimming costumes if you desire to swim, and a change of clothes."]],["What should I wear on the sunset cruise?","Wear comfortable clothes and trainers. Bring sunglasses and a hat for the sun. There is no swimming stop on this cruise."]],
    es:[[["¿Qué tipo de ropa necesito?","Recomendamos ropa cómoda, zapatillas de deporte, sombreros, gafas de sol, toallas de playa, bañador si desea nadar y una muda."]],["¿Qué ropa llevo al crucero al atardecer?","Lleva ropa cómoda, zapatillas, gafas de sol y sombrero. Este crucero no incluye parada para bañarse."]]},
  {ids:[4513,4527],
    en:[[["Am I allowed to bring food?","Yes, you can bring food, but we will offer a picnic lunch on this tour."]],["Can I bring my own food on the sunset cruise?","Yes, you can bring your own food. Pastries are served on board."]],
    es:[[["¿Puedo llevar comida?","Sí, puede traer comida, pero en esta excursión le ofreceremos un almuerzo tipo picnic."]],["¿Puedo llevar mi propia comida al crucero al atardecer?","Sí, puedes llevar comida. A bordo se sirve bollería."]]},
  {ids:[4513,4527],
    en:[[["How long is the excursion?","The tour lasts around 4 hours from the time of pickup to the time of dropoff, bringing you back around 16:00."]],["How much time should I allow for the sunset cruise with transfers?","The boat trip takes about two and a half hours. Allow extra time for transfers and check the pick-up and return times for your resort."]],
    es:[[["¿Cuánto dura la excursión?","La excursión dura unas 4 horas, desde la hora de recogida hasta la hora de regreso, y le llevará de vuelta sobre las 16:00."]],["¿Cuánto dura el crucero al atardecer con los traslados?","La navegación dura unas dos horas y media. Añade el tiempo de traslado y consulta los horarios de recogida y regreso de tu zona."]]},
  {ids:[4513,4527],
    en:[[["Are we guaranteed to see dolphins or whales?","We have very high chances as we have a team of very experienced sailors always looking out with their binoculars to spot any movement in the sea, and we guarantee an 80% chance to see dolphins and whales."]],["Are dolphin or whale sightings guaranteed?","No. The crew looks out for dolphins and whales, but sightings of wild animals cannot be guaranteed."]],
    es:[[["¿Está garantizado que veremos delfines o ballenas?","Tenemos muchas posibilidades, ya que contamos con un equipo de marineros muy experimentados que siempre están atentos con sus prismáticos para detectar cualquier movimiento en el mar, y garantizamos un 80% de posibilidades de ver delfines y ballenas."]],["¿Está garantizado ver delfines o ballenas?","No. La tripulación busca delfines y ballenas durante la travesía, pero son animales en libertad y no se puede garantizar el avistamiento."]]},
  {ids:[6096],
    en:[[["Can someone with reduced mobility do this tour ?","Yes, absolutely, we have special equipment for disabled and staff members that will push the wheelchair as we Sea Trek."]],["Can I take part in Sea Trek if I have limited mobility?","The team has adapted equipment. Contact the dive centre before booking to check what assistance is available for your needs."]],
    es:[[["¿Puede alguien con movilidad reducida hacer este recorrido?","Sí, por supuesto, tenemos equipos especiales para discapacitados y miembros del personal que empujarán la silla de ruedas mientras hacemos Sea Trek."]],["¿Puedo hacer Sea Trek si tengo movilidad reducida?","El equipo dispone de material adaptado. Antes de reservar, consulta con el centro de buceo qué asistencia puede ofrecerte según tus necesidades."]]},
  {ids:[6096],
    en:[[["Am i guaranteed to see anything?","Put simply, yes! The area is home to a wide range of fish of all shapes and sizes. Each day is unique, and we cannot guarantee what types of fish we will see, but you will always see a lot!"]],["What fish might I see during Sea Trek?","Several species of fish live in the area. What you see varies from day to day and sightings cannot be guaranteed."]],
    es:[[["¿Tengo garantías de ver algo?","En pocas palabras, ¡sí! La zona alberga una gran variedad de peces de todas las formas y tamaños. Cada día es único, y no podemos garantizar qué tipos de peces veremos, ¡pero siempre verás muchos!"]],["¿Qué peces puedo ver durante Sea Trek?","En la zona viven varias especies de peces. Lo que se ve cambia cada día y no se pueden garantizar avistamientos."]]},
  {ids:[6096],
    en:[[["I get claustrophobic and scared to go under water, what is the experiance like ?","This activity is very easy and confortable,  if you feel scared or claustrophobic you can always turn around and walk backwards, but most people that are nervous before the Sea Trek, they are fine once they find out how easy it is to breath and walk underwater."]],["What if I feel anxious about walking underwater?","Before booking, ask the dive centre to explain how the helmet works and what happens during the walk. Tell the instructor about any concerns before you enter the water."]],
    es:[[["Me da claustrofobia y miedo sumergirme en el agua, ¿cómo es la experiencia?","Esta actividad es muy fácil y cómoda, si sientes miedo o claustrofobia siempre puedes darte la vuelta y caminar hacia atrás, pero la mayoría de las personas que están nerviosas antes del Sea Trek, están bien una vez que descubren lo fácil que es respirar y caminar bajo el agua."]],["¿Qué hago si me preocupa caminar bajo el agua?","Antes de reservar, pide al centro de buceo que te explique cómo funciona el casco y en qué consiste el paseo. Comenta tus dudas con el instructor antes de entrar al agua."]]},
];
const shorterFerry = {
  en:["How long is the ferry to La Graciosa?","The ferry takes around 30-35 minutes to reach La Graciosa and back."],
  es:["¿Cuánto dura el trayecto en ferry hasta La Graciosa?","El ferry tarda unos 30-35 minutos en llegar a La Graciosa y volver."]
};
const same = (row, pair) => Array.isArray(row) && row[0]===pair[0] && row[1]===pair[1];

export function reviewTourCopy(trip) {
  const relevant=corrections.filter(rule=>rule.ids.includes(trip.id));
  for (const lang of ['en','es']) {
    const rows=trip.faqs?.[lang];
    if (!Array.isArray(rows)) continue;
    for (const rule of relevant) {
      const [originals,replacement]=rule[lang];
      const index=rows.findIndex(row=>originals.some(pair=>same(row,pair)));
      if (index<0) continue;
      rows[index]=[...replacement];
      // Drop the second crossing time only when both imported versions are present.
      if (originals[0][0]===shorterFerry[lang][0]) {
        const duplicate=rows.findIndex(row=>same(row,shorterFerry[lang]));
        if (duplicate>=0) rows.splice(duplicate,1);
      }
    }
  }

  const hasTab=text=>trip.details?.en?.customTabs?.some(tab=>tab.html?.includes(text));
  const hasAnswer=text=>trip.faqs?.en?.some(row=>row[1]?.includes(text));
  const twoHours=trip.hours===2 && trip.duration?.period===2 && trip.duration.unit==='hours' && !trip.duration.minutes;
  // Use matching itinerary and FAQ evidence only for the imported display duration.
  if (trip.id===4466 && twoHours && hasTab('Start time: 9:00 AM</li><li>End time: 16:00 PM</li><li>Duration: Full-day, 7 hours') && hasAnswer('The tour lasts around 7 hours from the time of pick-up')) {
    trip.hours=7;
    trip.duration={period:7,unit:'hours',minutes:0};
  }
  if (trip.id===4484 && trip.hours===5 && hasTab('Start time: 11:00 AM</li><li>End time: 16:00 PM</li><li>Duration: Full-day 6 hours')) {
    for (const lang of ['en','es']) {
      const stale=lang==='es'?'<li>Duración: Jornada completa 6 horas</li>':'<li>Duration: Full-day 6 hours</li>';
      for (const tab of trip.details[lang]?.customTabs||[]) if (tab.html) tab.html=tab.html.replace(stale,'');
    }
  }
  if ([4513,4527].includes(trip.id)) {
    if (twoHours && hasTab('Start time: 18:00 PM</li><li>End time: 20:30 PM</li><li>Duration: Halfday 2.5 hours') && hasAnswer('We are on board for approximately 2.5 hours from start to finish.')) {
      trip.hours=2.5;
      trip.duration={period:2,unit:'hours',minutes:30};
    }
    for (const lang of ['en','es']) {
      const old=lang==='es'?'80% de garantía para encontrar Delfines y Ballenas.':'80% guarantee to find Dolphins & Whales.';
      const index=trip.includes?.[lang]?.indexOf(old);
      if (index>=0) trip.includes[lang][index]=lang==='es'?'Búsqueda de delfines y ballenas sin garantía de avistamiento.':'Dolphin and whale watching. Sightings are not guaranteed.';
    }
  }

  // A 24-hour time after noon already specifies the afternoon.
  const clock=text=>text.replace(/\b(1[3-9]|2[0-3]):([0-5]\d) PM\b/g,'$1:$2');
  for (const lang of ['en','es']) {
    for (const tab of trip.details?.[lang]?.customTabs||[]) if (typeof tab.html==='string') tab.html=clock(tab.html);
    const highlights=trip.details?.[lang]?.highlights;
    if (Array.isArray(highlights)) trip.details[lang].highlights=highlights.map(item=>typeof item==='string'?clock(item):item);
    for (const row of trip.faqs?.[lang]||[]) if (Array.isArray(row) && typeof row[1]==='string') row[1]=clock(row[1]);
    if (Array.isArray(trip.includes?.[lang])) trip.includes[lang]=trip.includes[lang].map(item=>typeof item==='string'?clock(item):item);
  }
}
