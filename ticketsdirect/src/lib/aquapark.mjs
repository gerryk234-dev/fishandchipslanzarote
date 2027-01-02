// Reviewed 2027-01-01. The park still lists its last season on
// https://aquaparklanzarote.es/ and has no 2027 dates for full-day item 369843.
// WordPress generates a rolling daily schedule even in winter. Keep the
// imported data intact and allow only confirmed dates or panel additions.
import {seasonText} from './aquapark-season.mjs';
export const aquaparkId = 4756;
export const pending = {
  es: 'El parque aún no ha confirmado las fechas de 2027. Escríbenos por WhatsApp para consultar tu visita.',
  en: 'The park has yet to confirm its 2027 dates. Message us on WhatsApp to check your visit.',
  de: 'Der Park hat seine Öffnungstage für 2027 noch nicht bestätigt. Fragen Sie uns per WhatsApp nach Ihrem Wunschtermin.'
};

const schedule = {
  es: 'Como referencia, en 2026 el parque abrió del 29 de marzo al 8 de noviembre, de 10:00 a 17:00. Del 6 de abril al 31 de mayo cerraba los martes y miércoles. El resto de la temporada abría a diario.',
  en: 'In 2026 the park opened from 29 March to 8 November, from 10:00 to 17:00. It closed on Tuesdays and Wednesdays from 6 April to 31 May and opened daily for the rest of the season.',
  de: '2026 war der Park vom 29. März bis zum 8. November von 10:00 bis 17:00 Uhr geöffnet. Vom 6. April bis zum 31. Mai war dienstags und mittwochs geschlossen, in der übrigen Saison war der Park täglich geöffnet.'
};

export function describeAquapark(trip, season) {
  trip.overview.en = trip.overview.en.replace(/<p>Aquapark Costa Teguise is open from April to November[^<]*<\/p>/, '');
  trip.overview.es = trip.overview.es.replace(/ <strong>Abierto de abril a noviembre<\/strong>\s*/, '');
  const labels = {
    es: 'Consulta el calendario de 2027 antes de planificar tu visita.',
    en: 'Check the 2027 calendar before planning your visit.',
    de: 'Prüfen Sie vor Ihrem Besuch den Öffnungskalender für 2027.'
  };
  for (const lang of ['es','en','de']) {
    const description=season ? seasonText(season,lang) : schedule[lang];
    const current=(trip.overview[lang] || '').replace('<p>'+schedule[lang]+'</p>','');
    trip.overview[lang]=current.includes(description) ? current : current+'<p>'+description+'</p>';
  }
  for (const lang of ['en','es']) {
    const tab = trip.details[lang].customTabs[0];
    tab.title = lang === 'es' ? 'Información adicional' : 'Additional information';
    tab.html = tab.html.replace(/^<ul>.*?(?=<li>(?:Duration|Duración):)/s, '<ul><li>' + labels[lang] + '</li>');
  }
  trip.details.de = { ...trip.details.en, customTabs: [{
    title: 'Weitere Informationen',
    html: '<ul><li>' + labels.de + '</li><li>Ganztagesticket für sieben Stunden.</li><li>Die Abholung beginnt ab 09:30 Uhr. Die genaue Abholzeit hängt von Ihrer Unterkunft ab.</li><li>Treffpunkte in Costa Teguise, Puerto del Carmen und Playa Blanca.</li></ul>'
  }] };
  // This package description is shared by the English and German widgets.
  const general = trip.price.packages.find(pkg => pkg.id === 4757);
  if (general) general.description = general.description.replace(/^IMPORTANT!:[^\n]*\n/, '');
}

// Presentation only. Keep the editor data and the booking packages intact.
export function pendingParkCopy(trip, lang) {
  const details = trip.details[lang];
  const note = {
    en: 'Ask us to confirm the admission price, transfer cost and pickup time for your visit.',
    es: 'Consúltanos el precio de la entrada, el coste del traslado y la hora de recogida para tu visita.',
    de: 'Fragen Sie uns nach dem Eintrittspreis, den Transferkosten und der Abholzeit für Ihren Besuch.'
  }[lang];
  const oldTransfer = text => /transport|transfer|traslado/i.test(text) && /(?:\b7\s*(?:€|euros)|€\s*7\b)/i.test(text);
  const withoutPrice = field => ({ ...field, [lang]: field[lang].filter(line => !oldTransfer(line)) });
  return {
    ...trip, includes: withoutPrice(trip.includes), excludes: withoutPrice(trip.excludes),
    faqs: { ...trip.faqs, [lang]: trip.faqs[lang].filter(row => !oldTransfer(row.join(' '))) },
    details: { ...trip.details, [lang]: {
      ...details,
      extras: Object.values(details.extras || {}).filter(item => item.id !== 10926),
      customTabs: (details.customTabs || []).map(tab => ({ ...tab,
        html: tab.html.replace(/<li>[^<]*09:30[^<]*<\/li>/, '<li>' + note + '</li>')
      }))
    }}
  };
}
