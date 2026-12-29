// Compact the existing public calendars by grouping dates with the same departure times.
// Keep dates with no specified hour distinct from dates without departures.
function calendar(packages) {
  const days = new Map();
  for (const pkg of packages) for (const day of pkg.dates) {
    if (day.seatsLeft === 0 || /closed|unavailable|sold.out|cancelled/i.test(day.status || "")) continue;
    const slots = day.times.filter(t => t.seatsLeft !== 0).map(t => t.start);
    if (day.times.length && !slots.length) continue;
    if (!days.has(day.date)) days.set(day.date, new Set());
    for (const time of slots.length ? slots : [""]) days.get(day.date).add(time);
  }
  const spans = [];
  for (const date of [...days.keys()].sort()) {
    const n = Date.parse(date) / 86400000;
    const times = [...days.get(date)].sort().join(",");
    const last = spans.at(-1);
    if (last && last[1] + 1 === n && last[2] === times) last[1] = n;
    else spans.push([n, n, times]);
  }
  return spans;
}

export function searchIndex({ trips, catalogue, url, summary, availabilityFor, searchTree }) {
  const { resorts, destTerm, locTerm } = catalogue;
  const langs = ["en", "es"];
  const terms = (ids, byId) => ids.flatMap(id => langs.map(l => byId[id]?.name[l])).filter(Boolean);
  return {
    picks: Object.fromEntries(resorts.map(r => [r.slug, r.picks])),
    trips: trips.map(t => ({
      ...searchTree.classify(t),
      slug: t.slug, name: [t.name.en, t.name.es], code: t.bookingRules.code, id: t.id, child: !!t.child,
      link: ["en", "es", "de"].map(l => url(l, "tour", t.slug)), image: t.images[0]?.thumb,
      price: t.price, unit: t.unit, hours: t.hours, minAge: t.minAge,
      tags: t.tags, cats: t.cats, resorts: t.resorts, languages: t.languages,
      destinations: [...new Set(t.destinations.flatMap(id=>[id,destTerm[id]?.parent]).filter(Boolean))],
      places: [...new Set(terms(t.destinations, destTerm))].join(" "),
      pickups: [...new Set([...terms(t.pickups, locTerm), ...t.pickupPoints.map(p => p.name?.en || p.name)])].join(" "),
      details: langs.flatMap(l => [summary(l, t), ...t.itinerary[l].map(i => i.title), ...t.includes[l]]).join(" ").replace(/<[^>]+>/g, " "),
      cutoff: t.bookingRules.cutoff?.period || 0,
      days: calendar(availabilityFor(t).packages),
    })),
  };
}
