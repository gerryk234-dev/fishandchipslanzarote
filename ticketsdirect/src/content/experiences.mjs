// Home page in rotation order. Each translation contains the selector, trip label,
// two headline lines, description and link text. Prices and URLs come from the catalogue.
const images = "/assets/img/hero/";
const uploads = "/wp-content/uploads/2026/";

export const experiences = [
  {
    slug: "wakeboard-lanzarote", src: images + "wakeboard.webp", width: 1600, height: 900, focus: 76, colour: "#071d3b",
    en: ["Adventure", "Wakeboarding", "Ride the", "Atlantic.", "First time on a board? Take turns with your crew and learn to ride the wake off Puerto del Carmen.", "Try wakeboarding"],
    es: ["Aventura", "Wakeboard", "Surca el", "Atlántico.", "¿Tu primera vez sobre la tabla? Aprende a deslizarte sobre la estela de la lancha por turnos con tus amigos en Puerto del Carmen.", "Probar el wakeboard"],
    de: ["Abenteuer", "Wakeboarden", "Rauf aufs", "Board.", "Zum ersten Mal auf dem Board? Wechselt euch vor Puerto del Carmen ab und lernt, auf der Heckwelle zu gleiten.", "Wakeboarden testen"],
  },
  {
    slug: "private-boat-trip-papagayo-beaches", src: images + "boat.webp", width: 1536, height: 1024, focus: 57, colour: "#043235",
    en: ["Family time", "Private boat trip", "Your family.", "Your own boat.", "Drop anchor in a sheltered cove. Swim, snorkel or simply relax on a private trip for up to six.", "See the private boat"],
    es: ["En familia", "Barco privado", "Tu familia.", "Vuestro barco.", "Fondead en una cala tranquila para nadar, hacer snorkel o descansar a bordo. El barco es solo para vosotros, hasta seis personas.", "Ver el barco privado"],
    de: ["Familienzeit", "Private Bootstour", "Eure Familie.", "Euer Boot.", "Ankert in einer geschützten Bucht. Schwimmt, schnorchelt oder entspannt an Bord. Das Boot gehört euch allein, für bis zu sechs Personen.", "Privatboot ansehen"],
  },
  {
    slug: "i-love-sunset-catamaran-cruise", src: images + "sunset.jpg", width: 990, height: 490, focus: 64, colour: "#30152b",
    en: ["For two", "Sunset catamaran", "A sunset", "for two.", "Step aboard with a welcome mojito and watch the last light fade over the Atlantic from the deck of a catamaran.", "Plan your sunset sail"],
    es: ["En pareja", "Catamarán al atardecer", "Una puesta", "de sol para dos.", "Brindad con un mojito de bienvenida y ved cómo se esconde el sol en el Atlántico desde la cubierta del catamarán.", "Ver el paseo al atardecer"],
    de: ["Zu zweit", "Katamaran am Abend", "Abendrot", "zu zweit.", "Stoßt an Deck mit einem Mojito an und schaut zu, wie die Sonne über dem Atlantik untergeht.", "Abendfahrt ansehen"],
  },
  {
    slug: "4-x-4-vip-tour", src: images + "island.jpg", width: 1920, height: 1084, focus: 63, colour: "#252331",
    en: ["Explore", "4×4 island tour", "Take the", "back roads.", "Follow volcanic tracks to tiny villages and look across the turquoise strait to La Graciosa on a guided 4×4 tour.", "Explore by 4×4"],
    es: ["Explorar", "Ruta en 4×4", "Por caminos", "de lava.", "Recorre pueblos y paisajes volcánicos en una ruta guiada en 4×4 con vistas a La Graciosa.", "Ver la ruta en 4×4"],
    de: ["Entdecken", "4×4-Inseltour", "Über Stock", "und Lava.", "Entdecke kleine Dörfer und Vulkanlandschaften auf einer geführten Geländewagentour mit Blick auf La Graciosa.", "Zur 4×4-Tour"],
  },
  {
    slug: "rancho-texas-animal-splash-park-entry", src: images + "park.jpg", width: 990, height: 490, focus: 44, colour: "#003042",
    en: ["With kids", "Rancho Texas", "Penguins first.", "Slides next.", "Meet the animals at Rancho Texas, then spend the afternoon cooling off in the splash park.", "See park tickets"],
    es: ["Con niños", "Rancho Texas", "Pingüinos y", "toboganes.", "Descubrid los animales de Rancho Texas por la mañana y refrescaos en las piscinas del parque por la tarde.", "Ver entradas al parque"],
    de: ["Mit Kindern", "Rancho Texas", "Erst Pinguine,", "dann Rutschen.", "Lernt die Tiere von Rancho Texas kennen und kühlt euch am Nachmittag im Wasserpark ab.", "Parktickets ansehen"],
  },
  {
    slug: "costa-teguise-off-road-buggy-tour-2-hours", src: uploads + "02/Why-choose-buggy-excursions-in-Lanzarote.webp", width: 1440, height: 600, focus: 68, colour: "#301b1a",
    en: ["Buggies", "Costa Teguise buggy tour", "Kick up", "some dust.", "Take a two-seater buggy up the dirt track to Las Nieves. Stop at the chapel for sweeping views over the island.", "See the buggy route"],
    es: ["Buggies", "Buggy desde Costa Teguise", "Aventura", "sobre ruedas.", "Sube en buggy biplaza por la pista de tierra hasta la ermita de Las Nieves. Arriba te espera una panorámica de la isla.", "Ver la ruta en buggy"],
    de: ["Buggys", "Buggytour ab Costa Teguise", "Ab auf", "die Piste.", "Fahrt im Zweisitzer über die Schotterpiste zur Kapelle Las Nieves und genießt den weiten Blick über die Insel.", "Buggytour ansehen"],
  },
  {
    slug: "half-day-volcanoes-tour-2", src: images + "volcano.jpg", width: 990, height: 490, focus: 56, colour: "#381b14",
    en: ["Volcanoes", "Timanfaya National Park", "Feel the", "volcanic heat.", "Watch steam shoot from the ground, then ride through the Fire Mountains on a half-day coach tour.", "Visit Timanfaya"],
    es: ["Volcanes", "Parque Nacional de Timanfaya", "La tierra", "aún arde.", "Mira cómo sale el vapor del suelo y recorre las Montañas del Fuego en autobús en una excursión de medio día.", "Visitar Timanfaya"],
    de: ["Vulkane", "Nationalpark Timanfaya", "Spür die", "Erdwärme.", "Sieh den Dampf aus dem Boden schießen und fahre auf einer Halbtagestour mit dem Bus durch die Feuerberge.", "Timanfaya besuchen"],
  },
  {
    slug: "la-graciosa-all-inclusive-catamaran-cruise", src: uploads + "04/La-Graciosa-Day-Trip-from-Lanzarote-Ferry-Catamaran-Guide-hero.webp", width: 1440, height: 529, focus: 65, colour: "#092b36",
    en: ["Island life", "La Graciosa catamaran", "Slow down on", "La Graciosa.", "Cross by ferry, wander the sandy streets of Caleta de Sebo and sail along the coast on an all-inclusive catamaran.", "Sail to La Graciosa"],
    es: ["Otra isla", "Catamarán en La Graciosa", "Sin prisas en", "La Graciosa.", "Cruza en ferry, pasea por las calles de arena de Caleta de Sebo y navega en catamarán con todo incluido.", "Descubrir La Graciosa"],
    de: ["Inselzeit", "Katamaran auf La Graciosa", "Auszeit auf", "La Graciosa.", "Setz mit der Fähre über, schlendere durch die Sandstraßen von Caleta de Sebo und genieße eine All-inclusive-Katamaranfahrt.", "La Graciosa entdecken"],
  },
  {
    slug: "jet-ski-lanzarote-20-minute-express-jet-ski-rental", src: images + "jetski.webp", width: 1235, height: 823, focus: 57, colour: "#102845",
    minutes: 20,
    en: ["Jet ski", "Jet ski hire", "Make a", "splash.", "Feel the spray as you skim across the Atlantic on a 20-minute jet ski ride off Puerto del Carmen.", "See jet ski hire"],
    es: ["Motos de agua", "Alquiler de moto de agua", "A toda", "velocidad.", "Siente el agua en la cara mientras recorres la costa de Puerto del Carmen en moto de agua durante 20 minutos.", "Ver motos de agua"],
    de: ["Jetski", "Jetski-Verleih", "Gib Gas auf", "dem Wasser.", "Spür die Gischt im Gesicht, wenn du 20 Minuten lang vor Puerto del Carmen über den Atlantik flitzt.", "Jetski mieten"],
  },
  {
    slug: "lanzarote-dolphins-whales-watching", src: images + "dolphins.jpg", width: 990, height: 490, focus: 52, colour: "#261829",
    en: ["Wildlife", "Dolphin & whale watching", "Spot a fin", "in the waves.", "Join the crew of the Biosfera Express to look for wild dolphins and whales off Lanzarote. Every sighting is a surprise.", "See the wildlife cruise"],
    es: ["Delfines", "Avistamiento de cetáceos", "Una aleta", "entre las olas.", "Sube al Biosfera Express para buscar delfines y ballenas en libertad junto a la tripulación. Cada salida es distinta.", "Ver la excursión"],
    de: ["Delfine", "Delfin- und Walbeobachtung", "Wer taucht", "da auf?", "Halte mit der Crew der Biosfera Express Ausschau nach wilden Delfinen und Walen. Jede Ausfahrt ist anders.", "Zur Bootstour"],
  },
  {
    slug: "paragliding-lanzarote", src: uploads + "04/Best-Excursions-in-Lanzarote-–-Top-Tours-and-Activities-in-Lanzarote.webp", width: 1440, height: 530, focus: 56, colour: "#43231c",
    en: ["Paragliding", "Paragliding in Lanzarote", "See it all", "from above.", "Take off with an instructor on a tandem flight and watch the volcanic landscape unfold beneath your feet.", "Discover paragliding"],
    es: ["Parapente", "Parapente en Lanzarote", "La isla", "a tus pies.", "Despega en parapente biplaza con un instructor y contempla el paisaje volcánico de Lanzarote desde el aire.", "Ver el vuelo"],
    de: ["Gleitschirm", "Gleitschirmflug auf Lanzarote", "Die Insel", "unter dir.", "Heb mit einem Fluglehrer im Tandem ab und sieh die Vulkanlandschaft von Lanzarote aus der Luft.", "Tandemflug ansehen"],
  },
  {
    slug: "mizu-fishing-lanzarote-5-hour-fishing-trip", src: images + "fishing.webp", width: 1536, height: 1024, focus: 52, colour: "#092138",
    en: ["Fishing", "Fishing from Puerto Calero", "Cast off", "with Mizu.", "Spend the morning fishing off the volcanic coast. The crew tailors the trip to the conditions and your experience.", "See the fishing trip"],
    es: ["Pesca", "Pesca desde Puerto Calero", "Caña en mano,", "mar abierto.", "Sal a pescar con Mizu frente a la costa volcánica. La tripulación adapta la jornada a tu experiencia y al estado del mar.", "Ver la salida de pesca"],
    de: ["Angeln", "Angeln ab Puerto Calero", "Leinen los", "mit Mizu.", "Angle vor der Vulkanküste. Die Crew passt die Tour an die Bedingungen auf See und deine Erfahrung an.", "Angeltour ansehen"],
  },
];
