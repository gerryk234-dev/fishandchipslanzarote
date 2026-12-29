// Pin coordinates refer to the 640 × 500 illustrated map. IDs are catalogue pick-up terms.
export const resortPins = {
  "costa-teguise": { x: 427, y: 288, picks: [4472, 4385, 4370] },
  "puerto-del-carmen": { x: 285, y: 365, picks: [4585, 4729, 4505] },
  "playa-blanca": { x: 134, y: 424, picks: [9171, 4440, 4542] },
};

export const otherAreas = [
  [233, "Arrecife", [4472, 4505, 4585]],
  [337, "Caleta de Famara", [4567]],
  [353, "Órzola", [5540]],
  [232, "Playa Honda", [4585, 4440, 4472]],
  [231, "Puerto Calero", [4505, 4585, 4440]],
  [340, "Uga", [4657]],
  [332, "Yaiza", [4440, 4472, 4505]],
];

// Original trip ID, gallery image and short titles. Prices and payment terms come from the selected language.
export const areaTrips = [
  [4472, 6, "La Graciosa by catamaran", "La Graciosa en catamarán", "La Graciosa per Katamaran"],
  [4385, 2, "Jameos del Agua & caves", "Jameos del Agua y cuevas", "Jameos del Agua & Höhlen"],
  [4370, 5, "Timanfaya Volcano Tour", "Volcanes de Timanfaya", "Timanfaya-Vulkantour"],
  [4585, 3, "Sunset catamaran & dolphins", "Catamarán al atardecer y delfines", "Sonnenuntergang und Delfine"],
  [4729, 4, "Rancho Texas Splash Park", "Parque Rancho Texas", "Rancho Texas Splash Park"],
  [4505, 0, "Lobos Island & dolphins", "Isla de Lobos y delfines", "Isla de Lobos und Delfine"],
  [9171, 3, "Papagayo mini cruise", "Minicrucero a Papagayo", "Minikreuzfahrt nach Papagayo"],
  [4440, 6, "A day in Fuerteventura", "Un día en Fuerteventura", "Ein Tag auf Fuerteventura"],
  [4542, 1, "Parascending", "Parascending", "Parasailing"],
  [4567, 0, "Surfing in Famara", "Surf en Famara", "Surfen in Famara"],
  [5540, 0, "Ferry to La Graciosa", "Ferri a La Graciosa", "Fähre nach La Graciosa"],
  [4657, 0, "LanzaXtreme Polaris tour", "Ruta en Polaris LanzaXtreme", "Polaris-Tour mit LanzaXtreme"],
].map(([id, image, en, es, de]) => ({ id, image, title: { en, es, de } }));

export const areaCopy = {
  en: {
    areas: "Pick-up areas", intro: "Choose your resort on the map or in the list.",
    map: "Illustrated map", count: "trips with pick-up", offices: "offices", trips: "Trips from",
    other: "I'm staying somewhere else", missing: "My area isn’t listed",
    help: "Ask us about pick-up near your accommodation.", ask: "Ask on WhatsApp",
    see: n => n === 1 ? "View trip" : `See all ${n} trips`,
    nearest: "Find my nearest office", local: "Local offices", use: "Use my location",
    note: "We’ll compare distances to all our offices on this device. Your location isn’t saved.",
    looking: "Finding the nearest office…", distance: "Nearest office by straight-line distance",
    failed: "Location unavailable. Choose an office below to see it on Google Maps.", close: "Close",
  },
  es: {
    areas: "Zonas de recogida", intro: "Elige tu zona en el mapa o en la lista.",
    map: "Mapa ilustrado", count: "excursiones con recogida", offices: "oficinas", trips: "Excursiones desde",
    other: "Me alojo en otro sitio", missing: "Mi zona no aparece",
    help: "Consúltanos si hay recogida cerca de tu alojamiento.", ask: "Preguntar por WhatsApp",
    see: n => n === 1 ? "Ver excursión" : `Ver las ${n} excursiones`,
    nearest: "Buscar la oficina más cercana", local: "Oficinas en la zona", use: "Usar mi ubicación",
    note: "Calculamos la distancia a todas las oficinas en tu dispositivo. No guardamos tu ubicación.",
    looking: "Buscando la oficina más cercana…", distance: "Oficina más cercana en línea recta",
    failed: "Ubicación no disponible. Elige una oficina de la lista para verla en Google Maps.", close: "Cerrar",
  },
  de: {
    areas: "Abholgebiete", intro: "Wähle deinen Urlaubsort auf der Karte oder in der Liste.",
    map: "Illustrierte Karte", count: "Ausflüge mit Abholung", offices: "Büros", trips: "Ausflüge ab",
    other: "Ich wohne woanders", missing: "Mein Ort fehlt",
    help: "Frag uns nach einer Abholung in der Nähe deiner Unterkunft.", ask: "Per WhatsApp fragen",
    see: n => n === 1 ? "Ausflug ansehen" : `Alle ${n} Ausflüge`,
    nearest: "Nächstes Büro finden", local: "Büros vor Ort", use: "Standort verwenden",
    note: "Die Entfernung zu allen Büros wird auf deinem Gerät berechnet. Dein Standort wird nicht gespeichert.",
    looking: "Nächstes Büro wird gesucht…", distance: "Nächstes Büro nach Luftlinie",
    failed: "Standort nicht verfügbar. Wähle ein Büro aus der Liste für Google Maps.", close: "Schließen",
  },
};
