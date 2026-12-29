const number = (value) => {
  if (value === "" || value == null) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
};

export function depositPolicy(trip, globalDeposit) {
  const rule = trip.partial_payment;
  if (!rule || !rule.use || rule.use === "none" || rule.use === "no") return null;
  if (rule.use === "global") {
    if (!globalDeposit) throw new Error(`Missing verified WordPress global deposit for trip ${trip.id}`);
    return globalDeposit.enabled ? { type: globalDeposit.type, value: globalDeposit.value, fullPayment: globalDeposit.fullPayment } : null;
  }
  const types = { percent: "percent", amount: "per-traveller", amount_per_booking: "per-booking" };
  const type = types[rule.payment_type];
  if (rule.use !== "custom" || !type) {
    throw new Error(`Unknown deposit policy for trip ${trip.id}`);
  }
  const value = number(rule.payment_type === "percent" ? rule.percentage : rule.amount);
  return value == null ? null : { type, value, fullPayment: trip.full_payment_enable === true };
}

const clockTime = (value) => String(value ?? "").match(/(?:^|[T\s])(\d{1,2}:\d{2})(?::\d{2})?(?:$|[Z+\s-])/)?.[1].padStart(5, "0") || null;

export function importDepartures(raw, packages) {
  if (!Array.isArray(raw)) throw new Error("Unexpected WordPress departure response");
  const byPackage = new Map(raw.map((entry) => [entry.package?.id, entry]));
  return packages.map((pkg) => {
    const dates = Object.entries(byPackage.get(pkg.id)?.dates || {})
      .filter(([date]) => /^\d{4}-\d{2}-\d{2}$/.test(date))
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, data]) => ({
        date,
        ...(data.status ? { status: data.status } : {}),
        capacity: number(data.capacity ?? data.seats),
        seatsLeft: number(data.seats_left ?? data.seats),
        times: Object.values(data.times || {}).map((slot) => ({
          start: clockTime(typeof slot === "string" ? slot : slot.from ?? slot.start ?? slot.time),
          end: clockTime(slot.to ?? slot.end),
          capacity: number(slot.capacity ?? slot.seats),
          seatsLeft: number(slot.seats_left ?? slot.seats),
        })).filter((slot) => slot.start),
        prices: (data.pricing || []).map((p) => ({
          id: p.id,
          price: number(p.price),
          seatsLeft: number(p.seats_left),
          ...(p.has_group_pricing ? { groups: p.group_pricing } : {}),
        })).filter((p) => p.price != null),
      }));
    return { id: pkg.id, dates };
  });
}

export function localiseDepartures(master, sourcePackage, translatedPackage, categoryLinks) {
  const datePrice = (fare) => {
    const category = translatedPackage.traveler_categories.find((entry) => entry.id === (categoryLinks[fare.id] || fare.id));
    if (!category) return null;
    const source = sourcePackage.traveler_categories.find((entry) => entry.id === fare.id);
    const activePrice = (entry) => number(entry?.has_sale && entry.sale_price !== "" ? entry.sale_price : entry?.price);
    const base = activePrice(source);
    const localPrice = activePrice(category);
    if (localPrice == null || (fare.price !== base && base !== localPrice)) return null;
    return { id: category.id, price: fare.price === base ? localPrice : fare.price, seatsLeft: fare.seatsLeft };
  };
  return {
    id: translatedPackage.id,
    schedulePackage: master.id,
    dates: master.dates.flatMap((day) => {
      const prices = day.prices.map(datePrice);
      // If a translated price cannot be reconciled, leave the date for staff to confirm.
      return prices.some((price) => price === null) ? [] : [{ ...day, prices }];
    }),
  };
}
