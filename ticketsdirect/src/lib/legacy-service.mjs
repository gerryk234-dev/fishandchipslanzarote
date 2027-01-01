// The customer link carries its credential in the fragment, never in the request URL.
// These pages deliberately omit analytics, the chat widget and third-party assets.
export const services = [
  ['/formulario-e-ticket/', 'en', 'tickets'],
  ['/es/formulario-e-ticket/', 'es', 'tickets'],
  ['/selection-of-the-departure-date-of-the-second-tour/', 'en', 'dates'],
  ['/es/seleccion-de-la-fecha-de-salida-del-segundo-viaje/', 'es', 'dates'],
];

export function servicePage([path, lang, kind], origin, contact, version) {
  const es = lang === 'es', dates = kind === 'dates';
  const t = (en, spanish) => es ? spanish : en;
  const title = dates ? t('Choose your second excursion date', 'Elige la fecha de tu segunda excursión')
    : t('Help with a previous e-ticket', 'Recuperar un e-ticket anterior');
  const help = dates
    ? t('Open the private link from Tickets Direct or paste the code sent by our team. If your original email has no code, contact us with your booking reference.',
        'Abre el enlace privado de Tickets Direct o pega el código que te ha dado el equipo. Si tu correo antiguo no tiene código, contacta con nosotros e indica la referencia de la reserva.')
    : t('Need a copy of your ticket? Contact us with your booking reference and the excursion date. Our team will check your details before providing a copy.',
        'Para solicitar una copia, indica a nuestro equipo la referencia de reserva y la fecha de la excursión. Comprobaremos tus datos antes de facilitarte el billete.');
  return `<!doctype html>
<html lang="${lang}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'">
<title>${title} | Tickets Direct</title>
<meta name="description" content="${help}">
<link rel="canonical" href="${origin}${path}"><meta property="og:url" content="${origin}${path}">
<link rel="stylesheet" href="/assets/previous-bookings.css?v=${version}">
${dates ? `<script defer src="/assets/second-trip.js?v=${version}"></script>` : ''}
</head><body><main>
<a class="brand" href="${es?'/es/':'/'}"><img width="48" height="48" src="/assets/brand/logo-round-96.webp" alt="">Tickets Direct</a>
<section><h1>${title}</h1>
<p id="intro">${help}</p>
${dates ? `<div id="entry">
<label for="code">${t('Private code','Código privado')}</label>
<input id="code" autocomplete="off" type="password" maxlength="64">
<button type="button" disabled id="open">${t('See available dates','Consultar fechas')}</button>
<noscript>${t('Enable JavaScript or contact our team.', 'Activa JavaScript o contacta con el equipo.')}</noscript></div>
<p role="status" id="notice"></p>
<div id="choices" hidden><h2 id="tour"></h2><p id="first"></p>
<label for="date">${t('Second excursion','Segunda excursión')}</label>
<select id="date"></select>
<p>${t('Your choice is a request. Wait for confirmation from the agency. There is no charge here.', 'Tu elección es una solicitud. Espera la confirmación de la agencia. Aquí no se realiza ningún cobro.')}</p>
<button type="button" id="send">${t('Request this date','Solicitar esta fecha')}</button></div>` : ''}
<p><a class="${dates?'':'button'}" href="${contact}">${t('Contact Tickets Direct','Contactar con Tickets Direct')}</a></p>
${dates ? '' : `<hr><small>${t('Staff only','Solo personal autorizado')}</small><br><a href="/admin/?legacy">${t('Sign in to the ticket archive','Entrar al archivo de e-tickets')}</a>`}
</section></main></body></html>`;
}
