// Offline only. Generate a standalone block for review, never edit an active .htaccess.
import fs from "node:fs";
import assert from "node:assert/strict";
const read = f => fs.readFileSync(f, "utf8");
const root = read("dist/index.html");
assert(root.includes('name="robots" content="index, follow') && root.includes('rel="canonical" href="https://excursionsticketsdirect.com/"') && root.includes('/assets/consent.js?'), "Use a production build, never a preview");
const directory = ".cache/continuity";
fs.mkdirSync(directory, { recursive: true });
const old = JSON.parse(read("src/data/migration/old-urls.json")).paths.map(x => x.path);
const services = old.filter(p => /^\/(es\/)?(my-account(-2)?|mi-cuenta(-afiliados)?|affiliate-[a-z-]+|acceso-de-afiliados|afiliarse|lost-password(-affiliates)?|thank-you|enquiry-thank-you-page|lista-de-deseos|wishlist|gsim-europe-clients|clientes-de-gsim-europa|checkout|pedido|excursions-tickets-direct-cart|excursiones-entradas-direct-cart|formulario-e-ticket|selection-of-the-departure-date-of-the-second-tour|seleccion-de-la-fecha-de-salida-del-segundo-viaje)\/$/.test(p));
services.push("/checkout-new/", "/es/pago-nuevo/");
assert(services.length >= 26 && services.every(p=>/^\/[a-z0-9/-]+\/$/.test(p)));
const redirects = read("dist/.htaccess").split(/\r?\n/).filter(s=>s.startsWith('  RewriteRule "^') && !/ "\/(es\/reservar|book)\/"/.test(s));
assert(redirects.length > 300);
const routes = [...redirects,
  'RewriteRule "^api/book\\.php$" "_td-release/api/book.php" [END]',
  'RewriteCond %{DOCUMENT_ROOT}/_td-release/$1 -f',
  'RewriteRule "^((?:assets|data|wp-content/uploads)/.+\\.(?:png|webp|avif|gif|jpe?g|svg|ico|css|js|json|woff2?|mp4)|robots\\.txt|sitemap\\.xml|manifest-[a-z]+\\.webmanifest|sw\\.js|llms(?:-full)?\\.txt|404\\.html)$" "_td-release/$1" [END]',
  'RewriteCond %{DOCUMENT_ROOT}/_td-release/$1/index.html -f',
  'RewriteRule "^([^/].*[^/])$" "/$1/" [R=301,L]',
  'RewriteCond %{DOCUMENT_ROOT}/_td-release/$1index.html -f',
  'RewriteRule "^((?:[^/]+/)*)$" "_td-release/$1index.html" [END]',
];
const skip = "[S=" + routes.filter(s=>s.trim().startsWith("RewriteRule")).length + "]";
const block = [
  "# BEGIN Tickets Direct continuity",
  "RewriteEngine On",
  'RewriteRule "^_td-release(?:/|$)" - [R=404,L,NC]',
  'RewriteCond %{HTTP_HOST} !^excursionsticketsdirect\\.com$ [NC,OR]',
  'RewriteCond %{HTTPS} !=on',
  'RewriteRule ^ https://excursionsticketsdirect.com%{REQUEST_URI} [R=301,L,NE]',
  // Only public catalogue search parameters may bypass WordPress on these three URLs.
  'RewriteCond %{REQUEST_METHOD} ^(GET|HEAD)$',
  'RewriteCond %{QUERY_STRING} ^(?:(?:q|resort|cat|tag|max|utm_[a-z0-9_]+|gclid|fbclid)=[^&]*&?)+$ [NC]',
  'RewriteRule "^((?:es/|de/)?trip/)$" "_td-release/$1index.html" [END]',
  'RewriteCond %{REQUEST_URI} !^/api/book\\.php$',
  'RewriteCond %{REQUEST_METHOD} !^(GET|HEAD)$ [OR]',
  'RewriteCond %{QUERY_STRING} !(^$|^(?:(?:utm_[a-z0-9_]+|gclid|fbclid|msclkid|gbraid|wbraid|v|ref_src)=[^&]*&?)+$) [NC,OR]',
  'RewriteCond %{REQUEST_URI} ^/(?:' + services.map(p=>p.slice(1,-1)).join("|") + ')(?:/|$) [NC,OR]',
  'RewriteCond %{REQUEST_URI} ^/(?:wp-admin|wp-json|wp-login\\.php|wp-cron\\.php|index\\.php)(?:/|$) [NC]',
  'RewriteRule ^ - ' + skip,
  ...routes,
  "# END Tickets Direct continuity", ""
];
fs.writeFileSync(directory + "/before-wordpress.conf", block.join("\n"));
fs.writeFileSync(directory + "/services.json", JSON.stringify(services, null, 2));
console.log({ wordpress: services.length, redirects: redirects.length, file: directory + "/before-wordpress.conf" });
