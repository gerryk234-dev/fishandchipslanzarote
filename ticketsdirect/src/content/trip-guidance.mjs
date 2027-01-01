// Links use catalogue identities so each installation keeps its own public routes.
import {bookingQuestions} from './booking-guides.mjs';
import {visitorQuestions} from './visitor-guides.mjs';
export const tripGuidance = {
  ...visitorQuestions,
  ...bookingQuestions,
  'sea-trekkin': {
    en: ['How does Sea Trek differ from a scuba dive?', 'After a briefing, you walk on the seabed wearing a Sea Trek helmet. Check the time in the water with the dive centre. Allow extra time for the equipment fitting and transfers. With a try dive, you learn to use scuba equipment instead.', 'Try scuba diving', 'See the seabed from a submarine'],
    es: ['¿En qué se diferencia Sea Trek de un bautismo de buceo?', 'Tras las explicaciones del instructor, caminas por el fondo con un casco Sea Trek. Consulta con el centro de buceo cuánto tiempo pasarás bajo el agua. Cuenta también con la preparación del equipo y los traslados. En el bautismo aprendes a usar el equipo de buceo con botella.', 'Bautismo de buceo', 'Ver el fondo desde un submarino'],
    related: ['try-dive','submarine-safari']
  },
  'caves-express': {
    en: ['Does Caves Express include both Green Caves and Jameos del Agua?', 'Yes. The five-hour route includes admission to Cueva de los Verdes (Green Caves) and Jameos del Agua. It also stops at Las Nieves viewpoint and passes through the palm valley at Haría. For a day that also includes Timanfaya, choose Lanzarote Highlights.', 'Both caves and Timanfaya', 'Explore the work of César Manrique'],
    es: ['¿Cuevas Express incluye las dos entradas?', 'Sí. La ruta de cinco horas incluye la entrada a la Cueva de los Verdes y a Jameos del Agua. También para en el mirador de las Nieves y pasa por el palmeral de Haría. Para añadir Timanfaya el mismo día, elige la excursión Lo más destacado de Lanzarote.', 'Las dos cuevas y Timanfaya', 'Ruta de César Manrique'],
    related: ['lanzarotes-highlights-tour','cesar-manrique-tour']
  },
  'rancho-texas-country-western-night': {
    en: ['Are the park and the evening show on the same day?', 'The package is arranged over two days. The first is for the animal displays and splash park at Rancho Texas. Return on the second evening for the barbecue, live country music and line dancing. If you have only one day free, you can book either part separately.', 'Daytime park admission', 'Evening show with barbecue'],
    es: ['¿La visita al parque y la cena son el mismo día?', 'El paquete se reparte en dos días. El primero es para las exhibiciones y la zona acuática de Rancho Texas. La segunda noche vuelves para la barbacoa, la música country en directo y el baile en línea. Si solo tienes un día libre puedes reservar cada parte por separado.', 'Entrada de día al parque', 'Espectáculo nocturno con barbacoa'],
    related: ['rancho-texas-animal-splash-park-entry','country-western-night']
  },
  'the-family-pack': {
    en: ['What does the family do on the second day?', 'After a day at Rancho Texas, the second outing is a short guided trip to Timanfaya. Admission to the national park is included. The optional camel ride costs extra. If the children would prefer another day in the water, the Aqualava package pairs two parks.', 'Rancho Texas and Aqualava', 'Short South volcano tour'],
    es: ['¿Qué hacemos el segundo día del pack familiar?', 'Después de visitar Rancho Texas, la segunda salida es una excursión corta con guía a Timanfaya. La entrada al parque nacional está incluida. El paseo opcional en camello se paga aparte. Si los niños prefieren otro día de agua, el combinado con Aqualava reúne dos parques.', 'Rancho Texas y Aqualava', 'Ruta corta por los volcanes del sur'],
    related: ['rancho-texas-aqualava','short-south-tour-volcano']
  },
  'south-tour': {
    en: ['What else will we see besides Timanfaya?', 'The southern route includes the green lagoon at El Golfo and a wine tasting in La Geria. Lunch and the optional camel ride are separate expenses. If you also want to visit Jameos del Agua in the north, compare the Grand Tour itinerary.', 'Grand Tour with Jameos del Agua', 'Half-day trip to Timanfaya'],
    es: ['¿Qué más se visita además de Timanfaya?', 'La ruta por el sur incluye el Charco de los Clicos en El Golfo y una cata en La Geria. El almuerzo y el paseo opcional en camello se pagan aparte. Si también quieres conocer Jameos del Agua en el norte, consulta el recorrido del Gran Tour.', 'Gran Tour con Jameos del Agua', 'Medio día en Timanfaya'],
    related: ['lanzarote-grand-tour','half-day-volcanoes-tour-2']
  },
  'boat-cruise-watersports': {
    en: ["What can our group do during the stop at Papagayo?","The four-hour cruise gives you a choice of kayaking, paddleboarding and snorkelling. The banana boat and Crazy Donut rides are for ages eight and up. If you prefer to stay aboard, you can have tapas and a drink on deck.","Cruise with a barbecue","Catamaran for up to 12 guests"],
    es: ["¿Qué podemos hacer durante la parada en Papagayo?","Durante el crucero de cuatro horas puedes elegir entre kayak, paddle surf y esnórquel. Para subir a la banana o al Crazy Donut hay que tener al menos ocho años. También puedes quedarte en cubierta para tomar algo y probar las tapas.","Crucero con barbacoa","Catamarán de hasta 12 personas"],
    related: ["chillout-cruise-playa-blanca","boat-cruise-watersports-2"]
  },
  '40-minute-jet-ski-tour-an-unforgettable-lanzarote-adventure': {
    en: ["Should two people book one jet ski or two?","The 40-minute tour is priced per jet ski. One booking for a single machine covers a driver and a passenger. If you both want to drive at the same time, select two machines and check the driver requirements for each person.","Try a 20-minute session","Three activities for two"],
    es: ["¿Para dos personas reservamos una moto de agua o dos?","El precio de la ruta de 40 minutos es por moto. En una pueden ir un conductor y un acompañante. Si los dos queréis conducir a la vez, seleccionad dos motos y comprobad que ambos cumplís los requisitos para conducir.","Probar la sesión de 20 minutos","Tres actividades para dos"],
    related: ["jet-ski-lanzarote-20-minute-express-jet-ski-rental","watersports-fun-pack"]
  },
  'rancho-texas-animal-splash-park-entry': {
    en: ["Which Rancho Texas ticket should I choose for an animal encounter?","Standard entry gives you access to the animal presentations and the splash park. For time in the water with the sea lions or a scheduled dolphin interaction, choose the ticket named after that experience. Both options also include park entry.","Swim with sea lions","Dolphin interaction"],
    es: ["¿Qué entrada de Rancho Texas necesito para interactuar con los animales?","La entrada general da acceso a las exhibiciones y a la zona acuática. Si quieres nadar con leones marinos o participar en la interacción con delfines, elige la entrada específica de esa experiencia. Ambas incluyen el acceso al parque.","Baño con leones marinos","Interacción con delfines"],
    related: ["rancho-texas-park-swim-with-sealions","rancho-texas-park-interaction-with-dolphins"]
  },
  'aqualava-playa-blanca': {
    en: ["How do I get to Aqualava if I am staying in Playa Blanca?","Make your own way to the park if you are already in Playa Blanca. The courtesy coach serves other resorts. Check the walking distance from your accommodation before deciding whether to take a taxi.","Water park in Costa Teguise","Two days at two parks"],
    es: ["¿Cómo llego a Aqualava si me alojo en Playa Blanca?","Si estás en Playa Blanca, ve directamente al parque. El autobús de cortesía recoge a los visitantes de otras zonas. Comprueba la distancia desde tu alojamiento para decidir si te conviene ir a pie o en taxi.","Parque acuático de Costa Teguise","Dos días en dos parques"],
    related: ["aquapark-costa-teguise","rancho-texas-aqualava"]
  },
  'jet-ski-lanzarote-20-minute-express-jet-ski-rental': {
    en: ["Do the 20 minutes include the safety briefing?","The ticket gives you 20 minutes on the water. Allow extra time to meet your instructor, put on your life jacket and learn the controls before the session. For twice as much riding time, compare the 40-minute tour.","40-minute jet ski tour","Jet ski and first scuba dive"],
    es: ["¿Los 20 minutos incluyen las explicaciones del instructor?","La reserva incluye 20 minutos en el agua. Cuenta con tiempo adicional para conocer al instructor, ponerte el chaleco y aprender a manejar la moto antes de salir. Si quieres el doble de tiempo en el agua, consulta la ruta de 40 minutos.","Ruta de 40 minutos","Moto de agua y bautismo de buceo"],
    related: ["40-minute-jet-ski-tour-an-unforgettable-lanzarote-adventure","try-dive-jetski"]
  },
  'aquapark-costa-teguise': {
    en: ["Is it worth booking the bus to Aquapark Costa Teguise?","If you are travelling from Puerto del Carmen or Playa Blanca, compare the extra transfer charge for your group with the cost of driving. The park has free parking. If you are staying in Costa Teguise, plan to arrive at the entrance independently.","Aqualava in Playa Blanca","Rancho Texas in Puerto del Carmen"],
    es: ["¿Me conviene reservar el autobús a Aquapark Costa Teguise?","Si sales de Puerto del Carmen o Playa Blanca, compara el suplemento de traslado de todo el grupo con el coste de ir en coche. El parque tiene aparcamiento gratuito. Si te alojas en Costa Teguise, organiza tu llegada directamente a la entrada.","Aqualava en Playa Blanca","Rancho Texas en Puerto del Carmen"],
    related: ["aqualava-playa-blanca","rancho-texas-animal-splash-park-entry"]
  },
  'lanzarote-grand-tour': {
    en: ["Which entrance fees are covered by the Grand Tour?","The tour includes admission to Timanfaya National Park and Jameos del Agua. Budget separately for lunch and the optional camel ride. Choose this route if you want to see the volcanic south and the caves in the north on the same day.","Spend a day in the south","Add a second day with César Manrique"],
    es: ["¿Qué entradas están incluidas en el Gran Tour?","La excursión incluye el acceso al Parque Nacional de Timanfaya y a Jameos del Agua. El almuerzo y el paseo opcional en camello se pagan aparte. Esta ruta permite combinar el sur volcánico y las cuevas del norte en un día.","Un día por el sur","Añadir un segundo día con César Manrique"],
    related: ["full-day-volcanoes","full-lanzarote-experience"]
  },
  'rancho-texas-park-swim-with-sealions': {
    en: ["Do I need a separate park ticket on the day of my sea lion swim?","Your swim ticket includes Rancho Texas entry. Leave time around the supervised pool session for the splash park and animal presentations. Anyone in your group who only wants to visit the park can compare standard admission.","Standard park entry","Compare the dolphin experience"],
    es: ["¿Necesito otra entrada al parque el día del baño con leones marinos?","El baño incluye la entrada a Rancho Texas. Deja tiempo antes o después de la sesión supervisada en la piscina para la zona acuática y las exhibiciones. Quien solo quiera visitar el parque puede consultar la entrada general.","Entrada general","Comparar la experiencia con delfines"],
    related: ["rancho-texas-animal-splash-park-entry","rancho-texas-park-interaction-with-dolphins"]
  },
  'rancho-texas-aqualava': {
    en: ["Can we fit both parks into a single day?","Plan for two outings. The first day is at Rancho Texas in Puerto del Carmen and the second at Aqualava in Playa Blanca. Check the meeting point for each visit separately as the parks are in different resorts.","See the Rancho Texas ticket","See the Aqualava ticket"],
    es: ["¿Se visitan los dos parques en el mismo día?","Reserva dos días. El primero se dedica a Rancho Texas en Puerto del Carmen y el segundo a Aqualava en Playa Blanca. Comprueba el punto de encuentro de cada visita porque los parques están en zonas distintas.","Ver la entrada de Rancho Texas","Ver la entrada de Aqualava"],
    related: ["rancho-texas-animal-splash-park-entry","aqualava-playa-blanca"]
  },
  'chillout-cruise-playa-blanca': {
    en: ["Where should I go to join the Chillout Cruise?","Go directly to Playa Blanca harbour using the meeting details on your ticket. You arrange your own transport to and from the harbour. The four-hour trip takes you to Papagayo Bay for water activities and a barbecue lunch.","Catamaran with pick-up","Papagayo water sports cruise"],
    es: ["¿Dónde embarco para el crucero Chillout?","Ve directamente al puerto de Playa Blanca siguiendo las indicaciones del billete. Organiza por tu cuenta tanto la ida al puerto como la vuelta. La salida de cuatro horas incluye actividades acuáticas en la bahía de Papagayo y una barbacoa.","Catamarán con recogida","Deportes acuáticos en Papagayo"],
    related: ["i-love-papagayo-catamaran-cruise","boat-cruise-watersports"]
  },
  'try-dive-jetski': {
    en: ["How much of this combination is spent on the jet ski?","The package includes 20 minutes on the jet ski alongside your introductory dive. You also have time for practice with the diving equipment. If you have other plans that day, allow for both activities and the journey back.","Just the jet ski","Just the introductory dive"],
    es: ["¿Cuánto tiempo dura la parte de moto de agua del pack?","Además del bautismo de buceo, tienes 20 minutos en moto de agua. También hay tiempo para practicar con el equipo de buceo. Si tienes otros planes ese día, cuenta con las dos actividades y el trayecto de vuelta.","Solo moto de agua","Solo bautismo de buceo"],
    related: ["jet-ski-lanzarote-20-minute-express-jet-ski-rental","try-dive"]
  },
  'i-love-papagayo-catamaran-cruise': {
    en: ["What should I plan for lunch on the I Love Papagayo cruise?","The crew serves freshly cooked tapas and dessert on the catamaran. Drinks from the open bar are included. If you would prefer a barbecue, compare the Chillout Cruise and check how you will get to its departure point.","Barbecue cruise from Playa Blanca","Small-group catamaran"],
    es: ["¿Qué comida sirven en el catamarán I Love Papagayo?","La tripulación sirve tapas recién hechas y postre a bordo. Las bebidas de la barra libre están incluidas. Si prefieres una barbacoa, compara el crucero Chillout y comprueba cómo llegar a su punto de salida.","Barbacoa desde Playa Blanca","Catamarán para grupos reducidos"],
    related: ["chillout-cruise-playa-blanca","boat-cruise-watersports-2"]
  },
  'watersports-fun-pack': {
    en: ["How is the time divided between the three rides for two?","The pack for two combines 25 minutes on a jet ski with 15 minutes on the Crazy Donut and 15 on the banana boat. For more time on the jet ski itself, compare the 40-minute ride before booking.","Longer jet ski ride","Jet ski and scuba diving"],
    es: ["¿Cómo se reparte el tiempo entre las tres actividades para dos?","El pack para dos combina 25 minutos de moto de agua, 15 en el Crazy Donut y otros 15 en la banana. Si prefieres pasar más tiempo en la moto, compara la ruta de 40 minutos antes de reservar.","Ruta más larga en moto","Moto de agua y buceo"],
    related: ["40-minute-jet-ski-tour-an-unforgettable-lanzarote-adventure","try-dive-jetski"]
  },
  'short-south-tour-volcano': {
    en: ["Can I see Timanfaya and La Geria in a morning?","The five-hour Short South Tour combines entry to Timanfaya with a short stop at the vineyards of La Geria. If you want to see the green lagoon at El Golfo as well, choose the longer volcano tour.","Add the lagoon at El Golfo","See the north and south"],
    es: ["¿Puedo visitar Timanfaya y La Geria en una mañana?","La ruta corta por el sur dura cinco horas y combina la entrada a Timanfaya con una breve parada en los viñedos de La Geria. Si también quieres ver el lago verde de El Golfo, elige la ruta larga de los volcanes.","Añadir el lago de El Golfo","Ver el norte y el sur"],
    related: ["full-day-volcanoes","lanzarote-grand-tour"]
  },
  'full-day-volcanoes': {
    en: ["What does the longer volcano tour add to a Timanfaya visit?","The seven-hour route takes you to the green lagoon at El Golfo as well as Timanfaya and the vineyards at La Geria. Allow extra money if you choose the tapas buffet or the optional camel ride.","Short morning tour","Timanfaya and Jameos del Agua"],
    es: ["¿Qué añade la ruta larga de los volcanes a la visita de Timanfaya?","El recorrido de siete horas incluye el lago verde de El Golfo, además de Timanfaya y los viñedos de La Geria. Reserva un importe adicional si te apetece el bufé de tapas o el paseo opcional en camello.","Ruta corta de mañana","Timanfaya y Jameos del Agua"],
    related: ["short-south-tour-volcano","lanzarote-grand-tour"]
  },
  'boat-cruise-watersports-2': {
    en: ["Is the jet ski included on the 12-person catamaran?","The four-hour cruise includes kayaks, paddleboards, snorkelling equipment, the banana boat and the Crazy Donut. A 20-minute jet ski ride for two carries a separate charge. Check availability before adding it to your day.","Compare the Papagayo cruise","Book a separate jet ski session"],
    es: ["¿La moto de agua está incluida en el catamarán de 12 plazas?","El crucero de cuatro horas incluye kayak, paddle surf, equipo de esnórquel, banana y Crazy Donut. La salida de 20 minutos en moto de agua para dos tiene un coste adicional. Consulta la disponibilidad si quieres añadirla.","Comparar el crucero a Papagayo","Reservar la moto por separado"],
    related: ["boat-cruise-watersports","jet-ski-lanzarote-20-minute-express-jet-ski-rental"]
  },
  'half-day-volcanoes-tour-2': {
    en: ["How do we explore the volcanic landscape inside Timanfaya?","On this half-day trip you see the geothermal demonstrations and travel through the volcanic landscape by coach. The camel ride is an optional extra at a separate stop. You can take the tour without booking the ride.","Full-day volcano route","Two guided days on Lanzarote"],
    es: ["¿Cómo recorremos el paisaje volcánico dentro de Timanfaya?","En esta excursión de medio día verás las demostraciones geotérmicas y recorrerás el paisaje volcánico en autobús. El paseo en camello se ofrece como extra en otra parada. Puedes hacer la excursión sin contratar ese paseo.","Ruta de volcanes de día completo","Dos días de visitas guiadas"],
    related: ["full-day-volcanoes","full-lanzarote-experience"]
  },
  'full-lanzarote-experience': {
    en: ["Which two tours make up the Full Lanzarote Experience?","Set aside one day for the Grand Tour, including Timanfaya, and another for the César Manrique route, which visits the Cactus Garden. Compare the individual itineraries below if you only have one free day.","Grand Tour itinerary","César Manrique itinerary"],
    es: ["¿Qué dos excursiones forman el pack Full Lanzarote Experience?","Dedica un día al Gran Tour, que incluye Timanfaya, y otro a la ruta de César Manrique, con visita al Jardín de Cactus. Si solo tienes un día libre, compara los dos recorridos por separado.","Recorrido del Gran Tour","Ruta de César Manrique"],
    related: ["lanzarote-grand-tour","cesar-manrique-tour"]
  },
  'rancho-texas-park-interaction-with-dolphins': {
    en: ["Is this a dolphin-watching boat trip or a visit to Rancho Texas?","The interaction takes place at Rancho Texas in Puerto del Carmen. Your ticket also includes the park presentations and splash area. If you only want to watch the presentations, compare standard park admission before booking.","Standard admission","Sea lion experience"],
    es: ["¿Es una salida en barco para ver delfines o una visita a Rancho Texas?","La interacción se realiza en Rancho Texas, en Puerto del Carmen. La entrada también incluye las exhibiciones y la zona acuática. Si solo quieres ver las exhibiciones, comprueba la entrada general antes de reservar.","Entrada general","Experiencia con leones marinos"],
    related: ["rancho-texas-animal-splash-park-entry","rancho-texas-park-swim-with-sealions"]
  },
  'country-western-night': {
    en: ["Can we book just the evening show and dinner?","This ticket covers the evening barbecue, drinks, live music and Western show. Transfers from Costa Teguise and Playa Blanca carry an extra charge per person. For a daytime park visit as well, compare the combined ticket.","Park and evening show","Daytime park visit"],
    es: ["¿Podemos reservar solo el espectáculo nocturno con cena?","Esta entrada cubre la barbacoa de la noche, las bebidas, la música en directo y el espectáculo del oeste. El transporte desde Costa Teguise y Playa Blanca tiene un suplemento por persona. Para visitar también el parque de día, compara la entrada combinada.","Parque y espectáculo nocturno","Visita diurna al parque"],
    related: ["rancho-texas-country-western-night","rancho-texas-animal-splash-park-entry"]
  }
};

export function tripAdvice(lang, trip, catalog, url, escape) {
  const guide=tripGuidance[trip.slug], copy=guide?.[lang];
  if (!copy) return {html:'',faq:[]};
  const [question,answer,...labels]=copy;
  const links=guide.related.flatMap((slug,i)=>{
    const target=catalog[slug];
    if(!target?.path?.[lang] || (lang==='es' && !target.hasEs))return [];
    return ['<a href="'+escape(url(lang,'tour',slug))+'">'+escape(labels[i])+'</a>'];
  });
  const html='<section class="trip-advice"><h2>'+escape(question)+'</h2><p>'+escape(answer)+'</p>'+
    (links.length?'<p class="pills">'+links.join('')+'</p>':'')+'</section>';
  return {html,faq:[[question,answer]]};
}
