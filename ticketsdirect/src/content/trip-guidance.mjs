// Links use catalogue identities so each installation keeps its own public routes.
export const tripGuidance = {
  'sea-trekkin': {
    en: ['How does Sea Trek differ from a scuba dive?', 'After a briefing, you walk on the seabed wearing a Sea Trek helmet. The underwater walk lasts about 45 minutes. Allow extra time for the equipment fitting and transfers. With a try dive, you learn to use scuba equipment instead.', 'Try scuba diving', 'See the seabed from a submarine'],
    es: ['¿En qué se diferencia Sea Trek de un bautismo de buceo?', 'Tras las explicaciones del instructor, caminas por el fondo con un casco Sea Trek. El paseo bajo el agua dura unos 45 minutos. Cuenta también con la preparación del equipo y los traslados. En el bautismo aprendes a usar el equipo de buceo con botella.', 'Bautismo de buceo', 'Ver el fondo desde un submarino'],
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
