// Exact imported EN/ES pairs and their editorial replacements. Applied before panel edits.
const splitPickup = [
  {en:[["Where and what time will i get picked up?","We have Tours that start from Playa Blanca, Puerto del Carmen and Costa Teguise, we can also pick up in Arrecife,  Playa Honda and Yaiza."],["Which resorts have pick-up points?","We pick up in Playa Blanca, Puerto del Carmen, Costa Teguise, Arrecife, Playa Honda and Yaiza."]],
   es:[["¿Dónde y a qué hora me recogerán?","Tenemos Tours que salen desde Playa Blanca, Puerto del Carmen y Costa Teguise, también podemos recoger en Arrecife, Playa Honda y Yaiza."],["¿En qué localidades hay recogida?","Hay recogida en Playa Blanca, Puerto del Carmen, Costa Teguise, Arrecife, Playa Honda y Yaiza."]]},
  {en:[["Pick up points are in hotels or the next door resort.","Pick up starts at 08:30 in every resort, tell us where you’re staying and we will send you the exact collection time  with GPS indication if your hotel doesn’t have pick up."],["When and where will I be picked up?","Pick-up starts at 08:30. Tell us where you are staying and we will send you the exact time and directions to the meeting point at or near your hotel."]],
   es:[["Los puntos de recogida están en los hoteles o en el complejo turístico de al lado.","La recogida comienza a las 08:30 en todos los complejos, dinos dónde te alojas y te enviaremos la hora exacta de recogida con indicación GPS si tu hotel no dispone de recogida."],["¿A qué hora y dónde me recogerán?","La recogida comienza a las 08:30. Indícanos dónde te alojas y te enviaremos la hora exacta y las indicaciones para llegar al punto de encuentro en tu hotel o cerca de él."]]},
];
const updates = new Map([
  [4165,splitPickup], [4434,splitPickup], [4466,splitPickup],
  [4390, [
    {en:[["How long is the excursion?","The tour lasts around 7 hours from the time of pickup to the time of dropoff, bringing you back around 16:00 o’clock."],["How long should I allow including transfers?","Allow approximately seven hours including transfers. The return is planned for around 16:00. Check the time for your accommodation."]],
     es:[["¿Cuánto dura la excursión?","La excursión dura unas 7 horas desde la hora de recogida hasta la hora de regreso, que se producirá en torno a las 16:00 horas."],["¿Cuánto tiempo necesito con los traslados?","Calcula unas siete horas con los traslados. El regreso está previsto sobre las 16:00. Comprueba el horario de tu alojamiento."]]},
  ]],
  [4451, [
    {en:[["How long is the excursion?","The tour lasts around 7 hours from the time of pickup to the time of drop off, bringing you back around 17:00 o'clock."],["What time does the Manrique tour return?","The planned return is around 17:00. Check your pick-up and return times for your accommodation and date."]],
     es:[["¿Cuánto dura la excursión?","La excursión dura unas 7 horas, desde la hora de recogida hasta la hora de regreso, y le llevará de vuelta sobre las 17:00 horas."],["¿A qué hora regresa la excursión de Manrique?","El regreso está previsto sobre las 17:00. Comprueba los horarios de recogida y regreso de tu alojamiento para la fecha elegida."]]},
  ]],
  [4542, [
    {en:[["How much does a taxi cost?","This depends on where you’re staying:\nCustomers staying in Playa Blanca can do the activity in Playa Blanca, and the taxi service cost is approximately 5€.\nCustomers staying in Puerto del Carmen can do the activity in Puerto del Carmen, and the taxi costs are approximately 58€.\nCustomers staying in Costa Teguise have to go to Puerto del Carmen, taxi costs are approximately 20-30€.\nNOTE that the maximum amount of people a taxi can hold is 8 passengers."],["What does a taxi to the starting point cost?","Confirm your departure harbour first. Ask the taxi company for an estimate from your accommodation to Playa Blanca or Puerto del Carmen."]],
     es:[["¿Cuánto cuesta un taxi?","Depende de dónde te alojes:\nLos clientes alojados en Playa Blanca pueden realizar la actividad en Playa Blanca, y el coste del servicio de taxi es de aproximadamente 5€.\nLos clientes alojados en Puerto del Carmen pueden realizar la actividad en Puerto del Carmen, y el coste del taxi es de aproximadamente 58€.\nLos clientes alojados en Costa Teguise tienen que ir a Puerto del Carmen, el coste del taxi es de aproximadamente 20-30€.\nTENGA EN CUENTA que el número máximo de personas que puede llevar un taxi es de 8 pasajeros."],["¿Cuánto cuesta un taxi hasta el punto de salida?","Confirma primero el puerto de salida. Pide a la compañía de taxis una estimación desde tu alojamiento hasta Playa Blanca o Puerto del Carmen."]]},
  ]],
  [4651, [
    {en:[["What is the minimum age to do Parascending?","There is no minimum age for this activity although children have to weigh minimum 20 kg and have the parents consent."],["Can children join the tandem paragliding flight?","The operator specifies a minimum weight of 20 kg and parental consent. Check eligibility with the instructor before booking."]],
     es:[["¿Cuál es la edad mínima para hacer Parascending?","No hay edad mínima para esta actividad, aunque los niños deben pesar un mínimo de 20 kg y contar con el consentimiento de los padres."],["¿Pueden los niños volar en parapente biplaza?","El operador indica un peso mínimo de 20 kg y exige autorización de los padres. Confirma la participación con el instructor antes de reservar."]]},
  ]],
  [4671, [
    {en:[["How long is the dive?","The dive is approximately 35 50 minutes long."],["How long is the submarine dive?","Allow about 45 minutes for the dive itself. Confirm the timing of your departure with the operator."]],
     es:[["¿Cuánto dura la inmersión?","La inmersión dura aproximadamente 35 50 minutos."],["¿Cuánto dura la inmersión en submarino?","Calcula unos 45 minutos de inmersión. Confirma con el operador el horario de tu salida."]]},
    {en:[["Are children allowed on this trip?","Yes, children starting from 2 years old are allowed to join us."],["Can children join the submarine trip?","The operator admits children aged two and over. The child fare shown here starts at age three. Contact us before booking for a two-year-old to confirm the ticket needed."]],
     es:[["¿Se admiten niños en este viaje?","Sí, se admiten niños a partir de 2 años."],["¿Pueden subir niños al submarino?","El operador admite niños a partir de dos años. La tarifa infantil de esta ficha empieza a los tres. Si el niño tiene dos años, consulta antes de reservar qué billete necesita."]]},
    {en:[["How long is the excursion?","The tour lasts approximately 45 to 50 minutes, and around 3 hours from the time of pickup to dropoff time."],["How much time should I allow for the submarine trip with transfers?","Allow around three hours from pick-up to drop-off. The submarine trip including boarding takes around an hour."]],
     es:[["¿Cuánto dura la excursión?","El recorrido dura aproximadamente entre 45 y 50 minutos, y unas 3 horas desde la recogida hasta la bajada."],["¿Cuánto tiempo necesito para la excursión en submarino con traslados?","Calcula unas tres horas entre la recogida y el regreso. La salida en submarino, incluido el embarque, dura alrededor de una hora."]]},
    {en:[["Are we guaranteed to see anything?","Put simply, yes! The area is home to a wide range of fish of all shapes and sizes. Each day is unique, and we cannot guarantee what types we will see, but you will always see a lot!"],["What marine life might I see?","Many fish species live in the area. What you see varies from day to day and sightings cannot be guaranteed."]],
     es:[["¿Tenemos garantías de ver algo?","En pocas palabras, ¡sí! La zona alberga una gran variedad de peces de todas las formas y tamaños. Cada día es único, y no podemos garantizar qué tipos veremos, ¡pero siempre verá muchos!"],["¿Qué fauna marina puedo ver?","En la zona viven distintas especies de peces. Lo que se ve cambia cada día y no se pueden garantizar avistamientos."]]},
    {en:[["I get ear infections, is it recommended for me to go on the submarine?","The inside of the submarine is maintained at normal atmospheric conditions, and so it feels no different from being on the surface. Therefore, even at the bottom of the ocean, your ears will NOT be affected."],["What should I check if I have ear problems?","The cabin stays at surface pressure. If you have ear problems, ask your doctor whether this trip is suitable for you before booking."]],
     es:[["Tengo otitis, ¿es recomendable que suba al submarino?","El interior del submarino se mantiene en condiciones atmosféricas normales, por lo que la sensación no difiere de la de estar en la superficie. Por lo tanto, incluso en el fondo del océano, sus oídos NO se verán afectados."],["¿Qué debo consultar si tengo problemas de oído?","La cabina mantiene la presión de la superficie. Si tienes molestias de oído, consulta con tu médico antes de reservar si la actividad es adecuada para ti."]]},
    {en:[["Can pregnant women go on the submarine?","Yes, it’s perfectly safe for pregnant women to go on our submarine for the same reason as above."],["What should I check before a submarine trip during pregnancy?","Ask the operator about participation requirements and discuss your individual circumstances with your healthcare professional before booking."]],
     es:[["¿Pueden subir al submarino las mujeres embarazadas?","Sí, es perfectamente seguro para las mujeres embarazadas ir en nuestro submarino por la misma razón anterior."],["¿Qué debo consultar antes de viajar en submarino durante el embarazo?","Consulta las condiciones de participación con el operador y comenta tu caso con tu profesional sanitario antes de reservar."]]},
    {en:[["Will I get seasick?","Being on a submarine is very different from being on a boat. There is no rocking motion as the submarine sits below the waves, and so people who get seasick on a boat will not do so on our submarine."],["How does the submarine move underwater?","Below the waves the motion is different from a boat on the surface. Each passenger may experience the movement differently."]],
     es:[["¿Me marearé?","Estar en un submarino es muy diferente de estar en un barco. No hay movimiento de balanceo porque el submarino se encuentra bajo las olas, por lo que las personas que se marean en un barco no lo harán en nuestro submarino."],["¿Cómo se percibe el movimiento del submarino?","Bajo las olas el movimiento es distinto al de un barco en la superficie. Cada pasajero puede percibirlo de manera diferente."]]},
  ]],
  [4677, [
    {en:[["Do I need to be a strong swimmer to dive?","No, diving is not the same as swimming; if you can kick with your legs, it is more than enough."],["Do I need to be able to swim for this introductory dive?","Yes. This activity requires you to be able to swim. Check the swimming requirements with the dive centre before booking."]],
     es:[["¿Necesito ser un buen nadador para bucear?","No, bucear no es lo mismo que nadar; si puedes dar patadas con las piernas, es más que suficiente."],["¿Necesito saber nadar para hacer este bautismo de buceo?","Sí. Para esta actividad es necesario saber nadar. Confirma con el centro de buceo qué nivel de natación se requiere antes de reservar."]]},
  ]],
  [4694, [
    {en:[["How long is the trekking?","The hike lasts for approximately 2 hours, and we cover 8 km at a moderate pace."],["How far do we walk on the Famara hike?","The walking section covers about 9 km in roughly two hours. Allow around two and a half hours for the route, plus your transfers."]],
     es:[["¿Cuánto dura el trekking?","La caminata dura aproximadamente 2 horas y recorremos 8 km a un ritmo moderado."],["¿Qué distancia se recorre en la caminata de Famara?","El tramo a pie cubre unos 9 km en aproximadamente dos horas. Calcula unas dos horas y media para la ruta, más los traslados."]]},
  ]],
  [4756, [
    {en:[["Where are the pickups?","We pick up in Playa Blanca & Puerto del Carmen, select your hotel and we will send you the time and indications to your nearest pickup in case your hotel doesn’t have a pickup outside. NOTE that our transfer service is an additional cost of 7€ per person."],["Where can I get a transfer to Aquapark Costa Teguise?","Tell us where you are staying in Playa Blanca or Puerto del Carmen. We will check the service for your date and confirm the pick-up point and time."]],
     es:[["¿Dónde están las camionetas?","Recogemos en Playa Blanca y Puerto del Carmen, seleccione su hotel y le enviaremos la hora y las indicaciones para su recogida más cercana en caso de que su hotel no tenga recogida fuera. Tenga en cuenta que nuestro servicio de traslado tiene un coste adicional de 7€ por persona."],["¿Dónde puedo coger el traslado a Aquapark Costa Teguise?","Indícanos dónde te alojas en Playa Blanca o Puerto del Carmen. Comprobaremos el servicio para tu fecha y te confirmaremos la parada y el horario."]]},
    {en:[["Does the 7€ transfer cost include a return?","Yes, the cost is for a return service."],["How much is the transfer and does it include the return journey?","Ask us to confirm the price per person and the return service for your date before booking."]],
     es:[["¿El coste del traslado de 7 euros incluye la vuelta?","Sí, el coste corresponde a un servicio de devolución."],["¿Cuánto cuesta el traslado e incluye la vuelta?","Antes de reservar, consúltanos el precio por persona y si el traslado incluye el regreso para tu fecha."]]},
  ]],
  [9171, [
    {en:[["Where and what time is the departure?","This trip departs from Playa Blanca Port, departure times are 11:00 AM to 13:30 PM."],["Where and when does the catamaran depart?","The catamaran leaves from Playa Blanca harbour. Check the departure time on your ticket for the date selected."]],
     es:[["¿Dónde y a qué hora es la salida?","Este viaje sale del Puerto de Playa Blanca, los horarios de salida son de 11:00 a 13:30."],["¿Desde dónde y a qué hora sale el catamarán?","El catamarán sale del puerto de Playa Blanca. Consulta en tu billete la hora de salida de la fecha elegida."]]},
    {en:[["Yes, when the boat is anchored.","Yes, absolutely there's essy access ramp to hop on board our Catamaran."],["Is there a boarding ramp?","Yes, the catamaran has a boarding ramp."]],
     es:[["Sí, cuando el barco está anclado.","Sí, por supuesto que hay una rampa de acceso fácil para subir a bordo de nuestro catamarán."],["¿Hay rampa para embarcar?","Sí, el catamarán dispone de una rampa de acceso."]]},
  ]],
  [10715, [
    {en:[["Do I need a licence or any prior experience to rent a jet ski in Lanzarote?","Not at all. No licence or previous experience is required to join our jet ski session. Our instructors will provide a full safety briefing before you head out, and they'll be on hand throughout your session to offer guidance and support. It's genuinely beginner-friendly."],["Can I join the supervised jet ski session as a beginner?","Beginners receive a briefing and support from the instructors. Confirm the driver requirements for this supervised session before booking."]],
     es:[["¿Necesito licencia o experiencia previa para alquilar una moto acuática en Lanzarote?","En absoluto. No se necesita licencia ni experiencia previa para participar en nuestra sesión de moto acuática. Nuestros instructores te darán una sesión informativa completa sobre seguridad antes de que salgas, y estarán a tu disposición durante toda la sesión para ofrecerte orientación y apoyo. Es realmente apto para principiantes."],["¿Puedo participar si nunca he conducido una moto de agua?","Los instructores ofrecen una explicación inicial y supervisan la actividad. Antes de reservar, confirma los requisitos para conducir en esta sesión."]]},
    {en:[["What is the minimum age for jet skiing in Lanzarote?","Participants must meet our minimum age requirement to ride solo. Younger riders may be able to ride as a passenger with an adult, depending on weight and safety requirements. Please contact us directly if you're booking for younger family members and we'll advise you on the best options."],["What are the age requirements for this jet ski session?","The operator lists a minimum age of 18 for drivers. If travelling with children, confirm passenger age, weight and accompaniment requirements before booking."]],
     es:[["¿Cuál es la edad mínima para practicar moto acuática en Lanzarote?","Los participantes deben cumplir nuestro requisito de edad mínima para montar solos. Los jinetes más jóvenes pueden ir como pasajeros con un adulto, dependiendo del peso y de los requisitos de seguridad. Ponte en contacto con nosotros directamente si reservas para miembros más jóvenes de la familia y te aconsejaremos sobre las mejores opciones."],["¿Qué edades se admiten en esta actividad de moto de agua?","La ficha del operador indica un mínimo de 18 años para conducir. Si viajas con menores, confirma antes de reservar los requisitos de edad, peso y acompañamiento para pasajeros."]]},
    {en:[["Is jet skiing in Lanzarote safe?","Absolutely. Safety is our absolute top priority. All sessions are fully supervised by qualified instructors, all riders are provided with life jackets and safety equipment, and a thorough briefing is provided before every session. Our jet skis are modern, regularly maintained, and meet all safety standards."],["How is the jet ski session supervised?","Instructors provide a briefing, life jackets and safety equipment and supervise the session."]],
     es:[["¿Es segura la moto acuática en Lanzarote?","Absolutamente. La seguridad es nuestra máxima prioridad. Todas las sesiones están totalmente supervisadas por instructores cualificados, todos los pilotos disponen de chalecos salvavidas y equipo de seguridad, y antes de cada sesión se ofrece una sesión informativa exhaustiva. Nuestras motos acuáticas son modernas, se mantienen con regularidad y cumplen todas las normas de seguridad."],["¿Cómo se supervisa la actividad en moto de agua?","Los instructores explican el funcionamiento antes de empezar, facilitan chalecos salvavidas y material de seguridad y supervisan la actividad."]]},
  ]],
  [13573, [
    {en:[["What is the child fare?","The organizer lists €50 for children under 12. Please check with us in advance if travelling with a very young child."],["How much is the child fare?","The child fare is €50. Check with us before booking for a very young child or if you are unsure which age band applies."]],
     es:[["¿Cuál es la tarifa infantil?","El organizador indica 50 € para menores de 12 años. Si viajas con un niño muy pequeño, consulta las condiciones antes de reservar."],["¿Cuánto cuesta la tarifa infantil?","La tarifa infantil es de 50 €. Si viajas con un niño pequeño o tienes dudas sobre la franja de edad, consúltanos antes de reservar."]]},
  ]],
]);

// Match both parts of the imported entry. Never replace a revised answer or
// assume that the Spanish rows have the same ordering as the English rows.
export function reviewImportedQuestions(trip) {
  const changes = updates.get(trip.id);
  if (!changes) return;
  for (const lang of ['en','es']) {
    const rows = trip.faqs?.[lang];
    if (!Array.isArray(rows)) continue;
    for (const entry of changes) {
      const [[question,answer],replacement] = entry[lang];
      const index = rows.findIndex(row=>Array.isArray(row) && row[0]===question && row[1]===answer);
      if (index!==-1) rows[index]=[...replacement];
    }
  }

  // Submarine Safaris, Lanzarote FAQ, "Can children join?" (2+).
  // The local child fare starts at 3. Do not assign a fare for age 2.
  if (trip.id===4671) {
    replaceTab(trip,'en','<li>Minimum age 8 (when accompanied), and from the age of 16 you may travel unaccompanied.</li>',
      '<li>Minimum age for the submarine trip is two years. Contact us before booking for a two-year-old.</li>');
    replaceTab(trip,'es','<li>Edad mínima: 8 años (si va acompañado); a partir de los 16 años puede ir sin acompañante.</li>',
      '<li>La edad mínima para el submarino es de dos años. Si el niño tiene dos años, consúltanos antes de reservar.</li>');
  }
  if (trip.id===4651) {
    // Use the two selectable package labels, not the broken imported ranges.
    const options = trip.price?.packages?.flatMap(p=>p.categories?.map(c=>(c.label||'').toLowerCase())||[])||[];
    if (options.includes('30 min') && options.includes('45 min')) {
      replaceTab(trip,'en','<li>Basic Flight 2030 Minutes</li><li>Thermal Flight 4045 Minutes</li>',
        '<li>Choose the 30 or 45 minute option when booking. Confirm flight time with the instructor.</li>');
      replaceTab(trip,'es','<li>Vuelo básico 2030 minutos</li><li>Vuelo térmico 4045 minutos</li>',
        '<li>Elige la opción de 30 o 45 minutos al reservar. Confirma la duración del vuelo con el instructor.</li>');
    }
  }
  if (trip.id===9171) {
    replaceTab(trip,'en','<li>Departure times: 11:00 AM or 13:00 PM</li><li>End time: 13:30 PM or 15:30 PM</li>',
      '<li>Check the departure and return times on your ticket.</li>');
    replaceTab(trip,'es','<li>Horario de salida: 11:00 AM o 13:00 PM</li><li>Hora de finalización: 13:30 PM o 15:30 PM</li>',
      '<li>Consulta los horarios de salida y regreso en tu billete.</li>');
  }
}

function replaceTab(trip,lang,source,text) {
  for (const tab of trip.details?.[lang]?.customTabs||[]) {
    if (typeof tab.html==='string') tab.html=tab.html.replace(source,text);
  }
}
