// Shared migration-redirect logic. Used by:
//   - build.mjs        → writes dist/.htaccess (Apache/cPanel 301s + SEO hygiene)
//   - scripts/redirect-map.mjs → writes vercel.json + docs/migration/redirect-map.csv
// One source of truth so the two hosting targets never drift.

// Build the [from, to, rule] rows from the old WordPress URLs.
// `exists(path)` must return true if that path is a real page in the current build.
export function buildRedirectRows({ oldPaths, catBy, exists, BOOK }) {
  const cat = (slug, es) => catBy[slug].path[es ? "es" : "en"] || catBy[slug].path.en;
  const L = (es, en, esPath) => (es ? esPath : en);
  const tours = (es) => L(es, "/trip/", "/es/trip/");
  const guides = (es) => L(es, "/guides/", "/es/guias/");
  const dest = (es, en, esPath) => L(es, `/destinations/${en}/`, `/es/destinations/${esPath}/`);

  // Keyword rules, tried in order on the path without its language prefix. First match wins.
  const RULES = [
    // Old checkout / cart / booking-form pages → the new on-site booking cart.
    [/^\/(checkout|pedido|excursions-tickets-direct-cart|excursiones-entradas-direct-cart|formulario-e-ticket|selection-of-the-departure-date-of-the-second-tour|seleccion-de-la-fecha-de-salida-del-segundo-viaje)\//, "checkout → booking", (p, es) => L(es, "/book/", "/es/reservar/")],
    // Legal pages now live on the new site at the SAME slugs, so they resolve directly (no redirect
    // needed — exists() skips them). No legal rule here: a missing variant should 404, never loop.
    [/^\/(contact-us|pongase-en-contacto-con)\//, "page", (p, es) => L(es, "/contact/", "/es/contacto/")],
    [/^\/(about|quienes-somos)\//, "page", (p, es) => L(es, "/about/", "/es/sobre-nosotros/")],
    [/^\/travellers-information\//, "page", (p, es) => L(es, "/faq/", "/es/preguntas-frecuentes/")],
    [/^\/(private-tours-and-events|visitas-y-eventos-privados)\//, "page", (p, es) => cat("private", es)],
    [/^\/lanzarote-excursions\/fuerteventura-delights?-day-trip\//, "old trip", () => "/trip/fuerteventura-delight/"],
    [/^\/trip\/private-boat-trip-papagayo-beaches-from-puerto-del-carmen\//, "old trip", (p, es) => cat("private", es)],
    [/^\/trip\/mini-crucero-de-catamaran-de-playa-blanca-a-playa-papagayo\//, "old trip", () => "/es/trip/mini-crucero-en-catamaran-de-playa-blanca-a-playa-papagayo/"],
    [/^\/location\/(lanzarote(-es)?\/)?(costa-teguise)(-es)?\//, "resort", (p, es) => L(es, "/excursions-from/costa-teguise/", "/es/excursiones-desde/costa-teguise/")],
    [/^\/location\/(lanzarote(-es)?\/)?(playa-blanca)(-es)?\//, "resort", (p, es) => L(es, "/excursions-from/playa-blanca/", "/es/excursiones-desde/playa-blanca/")],
    [/^\/location\/(lanzarote(-es)?\/)?(puerto-del-carmen)(-es)?\//, "resort", (p, es) => L(es, "/excursions-from/puerto-del-carmen/", "/es/excursiones-desde/puerto-del-carmen/")],
    [/^\/location\/(lanzarote(-es)?\/)?puerto-calero(-es)?\//, "place", (p, es) => dest(es, "lanzarote/puerto-calero", "lanzarote-es/puerto-calero-es")],
    [/^\/location\/(lanzarote(-es)?\/)?caleta-de-famara(-es)?\//, "place", (p, es) => dest(es, "lanzarote/caleta-de-famara", "lanzarote-es/caleta-de-famara-es")],
    [/^\/location\//, "archive", (p, es) => tours(es)],
    [/^\/(activities|category)\/.*(buggies|buggy|4x4|adventure|aventura)/, "archive", (p, es) => cat("buggy-tours", es)],
    [/^\/(activities|category)\/.*(watersports|water-sports|acuaticas|jet-ski|moto-acuatica)/, "archive", (p, es) => cat("water-sports", es)],
    [/^\/(activities|category)\/.*(private|privadas)/, "archive", (p, es) => cat("private", es)],
    [/^\/(activities|category)\/.*(nightlife|nocturnas)/, "archive", (p, es) => cat("nightlife", es)],
    [/^\/(activities|category)\/.*(bus-tour|autobus|guided-tours|visitas-guiadas)/, "archive", (p, es) => cat("bus-tours", es)],
    [/^\/(activities|category)\/.*(ferries|ferrys)/, "archive", (p, es) => cat("ferries-islands", es)],
    [/^\/(activities|category)\/.*(boat-trips|viajes-en-barco)/, "archive", (p, es) => cat("boat-trips", es)],
    [/^\/(activities|category)\/.*(offers|ofertas)/, "archive", (p, es) => cat("special-packs", es)],
    [/^\/(activities|category)\/.*graciosa/, "archive", (p, es) => dest(es, "la-graciosa", "la-graciosa-es")],
    [/^\/(activities|category)\/.*fuerteventura/, "archive", (p, es) => dest(es, "fuerteventura", "fuerteventura-es")],
    [/^\/(activities|category)\/.*papagayo/, "archive", (p, es) => dest(es, "lanzarote/papagayo-beaches-2", "lanzarote-es/papagayo-playa")],
    [/^\/(activities|category)\/.*(family|familia)/, "archive", (p, es) => `${guides(es)}lanzarote-excursions-with-kids/`],
    [/^\/category\//, "archive", (p, es) => guides(es)],
    [/^\/(activities|actividades|tour_duration|tour_language|trip-difficulty|trip-types|tipos-de-viaje|all-tours|tour-listing|lista-de-visitas)\//, "archive", (p, es) => tours(es)],
    [/^\/trip\/page\/\d+\//, "archive", (p, es) => tours(es)],
    [/^\/(destination|destino)\//, "archive", (p, es) => L(es, "/destinations/", "/es/destinations/")],
    [/^\/destinations\/(lanzarote(-es)?\/)?page\/\d+\//, "archive", (p, es) => L(es, "/destinations/lanzarote/", "/es/destinations/lanzarote-es/")],
    [/^\/destinations\/(.*\/)?(papagayo-beaches-2|papagayo-playa)\//, "place", (p, es) => dest(es, "lanzarote/papagayo-beaches-2", "lanzarote-es/papagayo-playa")],
    [/^\/destinations\/costa-teguise\//, "place", (p, es) => dest(es, "lanzarote/costa-teguise", "lanzarote-es/costa-teguise")],
    [/^\/destinations\/(.*\/)?dunas-corralejo\//, "place", (p, es) => dest(es, "fuerteventura/sand-dunes", "fuerteventura-es/dunas-de-corralejo")],
    [/^\/destinations\/(lanzarote(-es)?\/)?(haria-1000-palm-trees-lanzarote-es)\//, "place", (p, es) => dest(es, "lanzarote/haria-1000-palm-trees-lanzarote-es", "lanzarote-es/haria")],
    [/^\/destinations\/(lanzarote(-es)?\/)?(lagomar-museum)(-es)?\//, "place", (p, es) => dest(es, "lanzarote/lagomar-museum", "lanzarote-es/lagomar-museum-es")],
    [/^\/destinations\/(lanzarote(-es)?\/)?la-geria(-es)?\//, "place", (p, es) => dest(es, "la-geria-2", "la-geria-es")],
    [/^\/destinations\/(lanzarote(-es)?\/)?los-hervideros-hotsprings(-es)?\//, "place", (p, es) => dest(es, "lanzarote/los-hervideros-hotsprings", "lanzarote-es/los-hervideros-hotsprings-es")],
    [/^\/(blog|author|post)\//, "blog", (p, es) => guides(es)],
    [/^\/papagayo-beaches.*(visit|attraction)/i, "blog variant", () => "/papagayo-beaches-lanzarote-how-to-visit-best-tours-boat-trips/"],
    [/^\/jet-ski-lanzarote-best-prices-routes/, "blog variant", () => "/jet-ski-lanzarote-best-tours-prices-routes-everything-you-need-to-know-2026-guide/"],
    [/^\/la-graciosa-day-trip-an-is-it-worth-it\//, "blog variant", () => "/la-graciosa-day-trip-from-lanzarote-is-it-worth-it/"],
    [/^\/excursion-de-un-dia-a-la-lanzarote-merece-la-pena\//, "blog variant", () => "/es/excursion-de-un-dia-a-la-graciosa-desde-lanzarote-merece-la-pena/"],
    [/graciosa|un-dia-a-la-lanzarote/, "blog topic", (p, es) => dest(es, "la-graciosa", "la-graciosa-es")],
    [/buggy/, "blog topic", (p, es) => cat("buggy-tours", es)],
    [/timanfaya|volcan/, "blog topic", (p, es) => dest(es, "lanzarote/timanfaya-volcano-national-park", "lanzarote-es/volcan-timanfaya-parque-nacional")],
    [/jet-ski/, "blog topic", (p, es) => cat("water-sports", es)],
    [/papagayo/, "blog topic", (p, es) => dest(es, "lanzarote/papagayo-beaches-2", "lanzarote-es/papagayo-playa")],
    [/barco|boat-trips/, "blog topic", (p, es) => cat("boat-trips", es)],
    [/things-to-do|cosas-que-hacer|best-excursions|mejores-excursiones|lanzarote-guide/, "blog topic", (p, es) => `${guides(es)}best-excursions-in-lanzarote/`],
  ];

  const rows = [];
  const unmatched = [];
  for (const { path: p, liveTo } of oldPaths) {
    // Windows resolves this historical spelling as a file, Linux needs a redirect.
    if (p.endsWith("/") && p !== p.toLowerCase() && exists(p.toLowerCase())) {
      rows.push([p, p.toLowerCase(), "case variant"]);
      continue;
    }
    if (exists(p)) continue;
    if (liveTo && exists(liveTo)) { rows.push([p, liveTo, p.startsWith("/wp-content/") ? "image" : "direct mapping"]); continue; }
    const es = p.startsWith("/es/");
    const bare = es ? p.slice(3) : p;
    const parent = p.replace(/page\/\d+\/$/, "");
    if (parent !== p && exists(parent)) { rows.push([p, parent, "pagination"]); continue; }
    if (bare.startsWith("/location/")) {
      const place = bare.replace(/page\/\d+\/$/, "").split("/").at(-2).replace(/-es$/, "");
      const target = es ? `/es/location/lanzarote-es/${place}-es/` : `/location/lanzarote/${place}/`;
      if (exists(target)) { rows.push([p, target, "location"]); continue; }
    }
    const rule = RULES.find(([re]) => re.test(bare));
    if (!rule) { unmatched.push(p); continue; }
    rows.push([p, rule[2](p, es), rule[1]]);
  }
  return { rows, unmatched };
}

// Render a full Apache .htaccess: SEO hygiene + the 301 redirects.
export function toHtaccess({ rows, BOOK, canonicalHost = "excursionsticketsdirect.com", buildId = "", preview = false }) {
  const esc = (s) => s.replace(/[.^$+?()[\]{}|\\]/g, "\\$&"); // escape regex metachars in source paths
  const wpHost = BOOK.replace(/^https?:\/\//, "");
  const lines = [];
  lines.push(`# Generated by build.mjs${buildId ? ` (build ${buildId})` : ""} — do not edit by hand.`);
  lines.push(`# 301 migration redirects + SEO hygiene for the Tickets Direct static site on Apache/cPanel.`);
  lines.push("");
  lines.push("Options -Indexes");
  lines.push("DirectoryIndex index.html");
  lines.push("");
  lines.push("<IfModule mod_rewrite.c>");
  lines.push("RewriteEngine On");
  lines.push("");
  // Map known paths before protocol and hostname to avoid multi-hop redirects.
  // Preview rules must never send a test visitor to the sales site.
  const origin = preview ? "" : `https://${canonicalHost}`;
  lines.push(`  # --- ${rows.length} migration 301s (old URL -> new page) ---`);
  for (const [from, to] of rows) {
    const src = "^" + esc(decodeURIComponent(from.slice(1))) + (from.endsWith("/") ? "?" : "") + "$";
    // A case-insensitive filesystem can normalise the source before per-directory
    // rewriting. Inspect the literal request for historical mixed-case slugs.
    if (!preview && from.endsWith("/") && from !== from.toLowerCase() && from.toLowerCase() === to) {
      lines.push(`  RewriteCond %{THE_REQUEST} \\s${esc(from)}?(?:\\?|\\s)`);
      lines.push(`  RewriteRule ^ ${origin}${to} [R=301,L,NE]`);
    }
    lines.push(`  RewriteRule "${src}" "${origin}${to}" [R=301,L,NE]`);
  }

  if (!preview) {
    if (wpHost && wpHost !== canonicalHost) {
      lines.push(`  RewriteRule ^(?:es/)?wp-content/(.*)$ ${BOOK}/wp-content/$1 [R=301,L]`);
    }
    // Only canonicalise existing static pages, never form submissions or the
    // internal DirectoryIndex lookup. Apache retains the original query string.
    lines.push("  RewriteCond %{REQUEST_METHOD} ^(?:GET|HEAD)$");
    lines.push("  RewriteCond %{THE_REQUEST} \\s/[^?\\s]*index\\.html(?:\\?|\\s)");
    lines.push("  RewriteCond %{REQUEST_FILENAME} -f");
    lines.push(`  RewriteRule ^((?:[a-zA-Z0-9_-]+/)*)index\\.html$ ${origin}/$1 [R=301,L,NE]`);
    lines.push("  RewriteCond %{REQUEST_METHOD} ^(?:GET|HEAD)$");
    lines.push("  RewriteCond %{REQUEST_FILENAME}/index.html -f");
    lines.push(`  RewriteRule ^([a-zA-Z0-9_-]+(?:/[a-zA-Z0-9_-]+)*)$ ${origin}/$1/ [R=301,L,NE]`);
    lines.push("  RewriteCond %{HTTPS} !=on [OR]");
    lines.push(`  RewriteCond %{HTTP_HOST} !^${esc(canonicalHost)}$ [NC]`);
    lines.push(`  RewriteRule ^ ${origin}%{REQUEST_URI} [R=301,L]`);
  }
  lines.push("</IfModule>");
  lines.push("");
  lines.push("# --- Custom error page ---");
  lines.push("ErrorDocument 404 /404.html");
  lines.push("");
  lines.push("# --- Protect sensitive files ---");
  lines.push("<FilesMatch \"(^\\.|^config\\.php$|\\.sql$|\\.mjs$|\\.md$)\">");
  lines.push("  Require all denied");
  lines.push("</FilesMatch>");
  lines.push("");
  lines.push("# --- Compression ---");
  lines.push("<IfModule mod_filter.c>");
  lines.push("<IfModule mod_deflate.c>");
  lines.push("  AddOutputFilterByType DEFLATE text/html text/css text/plain text/xml application/javascript application/json image/svg+xml");
  lines.push("</IfModule>");
  lines.push("</IfModule>");
  lines.push("");
  lines.push("# --- Caching (static assets long, HTML short) ---");
  lines.push("<IfModule mod_expires.c>");
  lines.push("  ExpiresActive On");
  lines.push("  ExpiresByType text/css \"access plus 1 year\"");
  lines.push("  ExpiresByType application/javascript \"access plus 1 year\"");
  lines.push("  ExpiresByType image/webp \"access plus 1 year\"");
  lines.push("  ExpiresByType image/jpeg \"access plus 1 year\"");
  lines.push("  ExpiresByType image/png \"access plus 1 year\"");
  lines.push("  ExpiresByType image/svg+xml \"access plus 1 year\"");
  lines.push("  ExpiresByType text/html \"access plus 10 minutes\"");
  lines.push("</IfModule>");
  lines.push("");
  return lines.join("\n");
}
