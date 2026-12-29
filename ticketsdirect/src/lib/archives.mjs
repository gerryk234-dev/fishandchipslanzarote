// WordPress taxonomy IDs belong to the English master. Use the paired public URLs.
export function archives(raw) {
  const group = (field, id, en, es, title, titulo, description) => ({
    field, id, path: { en, es }, name: { en: title, es: titulo }, description,
    ids: new Set(raw.trips.filter(t => {
      if(field !== "duration") return (t.taxonomies[field] ?? t[field]).includes(id);
      // The public bands share their boundary values. Use the actual duration
      // after catalogue edits, not a stale imported duration term.
      const h=t.hours;
      if(!Number.isFinite(h) || h<=0 || h>24 || t.duration?.unit==="days") return false;
      return id===327 ? h<=1 : id===325 ? h>=1 && h<=4 : id===326 && h>=4;
    }).map(t => t.id)),
  });
  const result = raw.terms.activities.map(t => group("activities", t.id, t.path.en, t.path.es,
    t.name.en.replace("Sightseing", "Sightseeing").replace("Actvities", "Activities"),
    t.id === 282 ? "Excursiones de medio día" : t.name.es, t.description));
  for (const t of raw.terms.location) {
    const es = "/es/location/lanzarote-es/" + (t.id === 324 ? "" : t.slug + "-es/");
    const area = group("pickups", t.id, t.path.en, es, "Excursions from " + t.name.en, "Excursiones desde " + t.name.es);
    // The island archive also includes tours assigned only to a child pickup area.
    const children = raw.terms.location.filter(loc => loc.parent === t.id).map(loc => loc.id);
    for (const trip of raw.trips) if (trip.pickups.some(id => children.includes(id))) area.ids.add(trip.id);
    result.push(area);
  }
  for (const [field, base, id, en, es, title, titulo] of [
    ["duration", "tour_duration", 325, "1-to-4-hours-tour", "1-4-horas", "Tours lasting 1 to 4 hours", "Excursiones de 1 a 4 horas"],
    ["duration", "tour_duration", 326, "4-hours-to-full-day-tour", "4-horas-a-dia-completo", "Tours from 4 hours to a full day", "Excursiones de 4 horas a un día completo"],
    ["duration", "tour_duration", 327, "up-to-1-hour", "hasta-1-hora", "Activities up to one hour", "Actividades de hasta una hora"],
    ["difficulty", "trip-difficulty", 257, "easy", "facil", "Easy excursions", "Excursiones fáciles"],
    ["difficulty", "trip-difficulty", 258, "medium", "media", "Moderate difficulty tours", "Excursiones de dificultad media"],
    ["difficulty", "trip-difficulty", 336, "easy-adrenalin", "facil-adrenalina", "Easy adventure activities", "Actividades fáciles con adrenalina"],
    ["languages", "tour_language", 328, "english", "ingles", "Tours in English", "Excursiones en inglés"],
    ["languages", "tour_language", 329, "spanish", "espanol", "Tours in Spanish", "Excursiones en español"],
    ["languages", "tour_language", 330, "german", "aleman", "Tours in German", "Excursiones en alemán"],
    ["languages", "tour_language", 331, "french", "frances", "Tours in French", "Excursiones en francés"],
  ]) result.push(group(field, id, "/" + base + "/" + en + "/", "/es/" + base + "/" + es + "/", title, titulo));
  return result;
}
