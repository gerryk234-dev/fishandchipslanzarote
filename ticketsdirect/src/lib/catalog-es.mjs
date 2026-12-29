// Spanish copy for gaps in the WordPress export. Native translations take precedence.
const overviews = {
  surfing: {
    description: "Clase de surf en Lanzarote con estiramientos y yoga en la playa. Incluye dos horas de clase, tabla, traje de neopreno y traslado.",
    html: `<p>Aprende a surfear en Lanzarote o perfecciona tu técnica con ayuda de un instructor. La actividad combina una sesión de preparación en tierra con dos horas de clase de surf.</p>
<h3>Preparación en la playa</h3>
<p>La primera parte de la jornada consiste en 20 minutos de estiramientos y yoga. Practicarás ejercicios de movilidad, equilibrio y concentración antes de entrar al agua.</p>
<h3>De la primera remada a la puesta en pie</h3>
<p>Si es tu primera clase, el instructor te enseñará a colocarte en la tabla, remar, reconocer cuándo coger una ola y mantener el equilibrio al levantarte. Si ya tienes experiencia, podrás trabajar tu postura y mejorar la técnica con indicaciones adaptadas a tu nivel.</p>
<h3>Material y traslado</h3>
<p>La actividad incluye la tabla, el traje de neopreno, agua y un aperitivo. También se incluye la recogida y el traslado desde el alojamiento.</p>`,
  },
  "trekking-famara-hills": {
    description: "Ruta guiada de senderismo desde Ye hasta el volcán de La Corona y los acantilados de Famara, con vistas a La Graciosa y al Atlántico.",
    html: `<p>El recorrido comienza en el pueblo de Ye, al norte de Lanzarote. Desde allí, el sendero sube entre viñedos cultivados sobre suelo volcánico hasta el cráter de La Corona.</p>
<h3>El volcán de La Corona y el malpaís</h3>
<p>Desde lo alto se distinguen los campos de lava que se extienden hacia la costa. En la vertiente oriental, el guía explica cómo se formó el tubo volcánico de 7,6 kilómetros y por qué parte de su recorrido se encuentra hoy bajo el mar.</p>
<h3>El risco de Famara y las vistas a La Graciosa</h3>
<p>La ruta continúa por la parte central del risco de Famara. Durante el descenso se abren las vistas al Atlántico, a las playas de La Graciosa y a las islas cercanas. Habrá tiempo para hacer fotos y descansar.</p>
<h3>Qué llevar a la caminata</h3>
<p>Usa ropa cómoda y calzado deportivo y lleva sombrero y gafas de sol. La excursión incluye agua, una barrita energética y fruta para la pausa en el camino.</p>`,
  },
};

const terms = new Map(Object.entries({
  "Free Cancellation": "Cancelación gratuita", "Time of Day": "Horario",
  "Insurance Coverage": "Seguro incluido", "Pick-up & drop-off Included": "Recogida y regreso incluidos",
  "Up to 24 hours before": "Hasta 24 horas antes", "Morning and Afternoon": "Mañana y tarde",
  "Yes": "Sí", "Morning": "Mañana", "Yes under conditions": "Sí, con condiciones",
  "Afternoon": "Tarde", "Night": "Noche", "From some areas": "Desde algunas zonas",
  "There is no transport available from Playa Blanca on Mondays or Wednesdays": "Los lunes y miércoles no hay transporte desde Playa Blanca.",
  "20-minute jet ski experience for 2 people: €60 extra.": "La experiencia de 20 minutos en moto de agua para dos personas tiene un suplemento de 60 €.",
}));

export function localiseSpanish(t) {
  const copy = overviews[t.slug];
  if (copy && !t.overview.es) {
    t.overview.es = copy.html;
    if (!t.seo.es?.description) t.seo.es = { ...t.seo.es, description: copy.description };
  }
  const translate = text => terms.get(text) ?? text;
  t.info.es = (t.info.es?.length ? t.info.es : t.info.en).map(pair => pair.map(translate));
  t.excludes.es = (t.excludes.es?.length ? t.excludes.es : t.excludes.en).map(translate);
}
