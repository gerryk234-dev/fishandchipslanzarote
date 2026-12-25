// Selected Shorts, keyed by video ID so a change in view counts cannot change the matching trip.
// The image index and horizontal focal point refer to the linked trip's gallery.
export const featuredReels = [
  ["VNqP8z5m2Rg", 0, 48, "adventure sea", "Jet ski in Costa Teguise", "Moto de agua en Costa Teguise", "Jetski in Costa Teguise"],
  ["Wj3aWVsE5LY", 3, 48, "sea", "Sunset catamaran cruise", "Catamarán al atardecer", "Sonnenuntergang auf dem Katamaran"],
  ["qc9N36s26GM", 1, 38, "adventure family", "Family buggy adventure", "Aventura en buggy en familia", "Buggytour für Familien"],
  ["SDSKpvP4LOE", 1, 49, "adventure sea", "First scuba dive", "Bautismo de buceo", "Schnuppertauchen"],
  ["PYYx7w01AUE", 6, 66, "family sea islands", "La Graciosa by catamaran", "La Graciosa en catamarán", "La Graciosa per Katamaran"],
  ["J38_zHFjczc", 1, 40, "family islands", "Timanfaya volcano tour", "Volcanes de Timanfaya", "Timanfaya-Vulkantour"],
  ["O43fCWBD7-U", 4, 58, "family", "Rancho Texas Splash Park", "Parque Rancho Texas", "Rancho Texas Splash Park"],
  ["b1h5v6Ybx_c", 3, 53, "sea family", "Papagayo by catamaran", "Papagayo en catamarán", "Papagayo per Katamaran"],
  ["IW5yQ_btNpM", 2, 52, "islands", "Jameos del Agua & caves", "Jameos del Agua y cuevas", "Jameos del Agua & Höhlen"],
  ["BKQUge0k4Lg", 0, 60, "sea adventure", "Underwater sea trek", "Paseo submarino", "Spaziergang unter Wasser"],
  ["P9yDByct0m4", 6, 50, "islands", "A day in Fuerteventura", "Un día en Fuerteventura", "Ein Tag auf Fuerteventura"],
  ["Rd826sm6gg0", 1, 44, "adventure sea", "Cruise & water sports", "Crucero y deportes acuáticos", "Bootstour & Wassersport"],
  ["rkhHJo7mDlw", 0, 52, "islands family", "Fire Mountains in half a day", "Medio día en las Montañas del Fuego", "Halbtagestour zu den Feuerbergen"],
  ["k9qI_rPiAfQ", 4, 43, "sea family", "Dolphin & whale watching", "Delfines y ballenas", "Delfine und Wale beobachten"],
].map(([id, image, focus, tags, en, es, de]) => ({ id, image, focus, tags, title: { en, es, de } }));

export const reelLabels = {
  en: {
    categories: { all: "All reels", adventure: "Adventure", sea: "At sea", family: "Family", islands: "Island tours" },
    more: "All {n} reels", watch: "Watch reel", prev: "Previous reels", next: "Next reels", close: "Close video",
    dates: "Check dates", adult: "per adult", deposit: "Deposit", later: "on the day",
  },
  es: {
    categories: { all: "Todos", adventure: "Aventura", sea: "En el mar", family: "En familia", islands: "Por las islas" },
    more: "Ver los {n} vídeos", watch: "Ver vídeo", prev: "Vídeos anteriores", next: "Vídeos siguientes", close: "Cerrar vídeo",
    dates: "Ver fechas", adult: "por adulto", deposit: "Depósito", later: "el día de la excursión",
  },
  de: {
    categories: { all: "Alle Reels", adventure: "Abenteuer", sea: "Auf See", family: "Familie", islands: "Inseltouren" },
    more: "Alle {n} Reels", watch: "Video ansehen", prev: "Vorherige Videos", next: "Nächste Videos", close: "Video schließen",
    dates: "Termine", adult: "pro Erwachsenem", deposit: "Anzahlung", later: "am Ausflugstag",
  },
};
