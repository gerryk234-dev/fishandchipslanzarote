// Only production HTML references this script. No tracking on copies or previews.
(() => {
  if (location.origin !== "https://excursionsticketsdirect.com") return;
  const id = "G-11KDLYN214";
  // Keep the CMP's automatic advertising updates separate. Only the explicit
  // analytics choice below may enable measurement on this site.
  window.cookieYesLayer = [];
  window.ckySettings = { ...window.ckySettings, dataLayerName: "cookieYesLayer" };
  const layer = window.dataLayer = window.dataLayer || [];
  const gtag = window.gtag = function () { layer.push(arguments); };
  const denied = { analytics_storage: "denied", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" };
  gtag("consent", "default", denied);
  gtag("set", { allow_google_signals: false, allow_ad_personalization_signals: false,
    page_location: location.origin + location.pathname, page_referrer: document.referrer.split(/[?#]/)[0] });
  let active = false;
  let loaded = false;
  let view;
  window.tdMeasure = (event, cart) => {
    if (!active) {
      if (event === "view_item") view = cart;
      return;
    }
    const items = cart.flatMap(t => [...t.pax,...(t.extras||[])].map(p => ({
      item_id: String(t.id), item_name: t.name, item_variant: [t.pkgName, p.label].filter(Boolean).join(" / "),
      price: Number(p.price), quantity: Number(p.qty)
    })));
    const value = items.reduce((sum, p) => sum + Math.round(p.quantity * p.price * 100), 0) / 100;
    const ecommerce = { currency: "EUR", value, items };
    // Only view_item and begin_checkout have triggers in the current GTM container.
    if (event === "generate_lead" || event === "add_to_cart") {
      gtag("event", event, { ...ecommerce, send_to: id });
    } else if (event === "view_item" || event === "begin_checkout") {
      layer.push({ ecommerce: null });
      layer.push({ event, ecommerce, activity: cart[0].name, destination: "Lanzarote", package: cart[0].pkgName });
    }
  };
  // GA4 attributes the purchase through the session channel. Never send buyer details.
  const sent=new Set();
  window.tdPurchase = p => {
    if(!active||p.mode!=="live"||p.state!=="paid"||!p.reference||sent.has(p.reference))return;
    const value=Number(p.total);
    if(!Number.isFinite(value)||value<=0||!Array.isArray(p.items))return;
    const items=p.items.map(it=>({item_name:it.name,item_variant:it.pkgName,quantity:1}));
    sent.add(p.reference);
    gtag("event","purchase",{send_to:id,transaction_id:p.reference,currency:"EUR",value,items});
  };
  function update() {
    const consent = window.getCkyConsent?.();
    const allowed = consent?.isUserActionCompleted === true && consent.categories?.analytics === true;
    window["ga-disable-" + id] = !allowed;
    active = allowed;
    gtag("consent", "update", { ...denied, analytics_storage: allowed ? "granted" : "denied" });
    if (!allowed) {
      for (const pair of document.cookie.split(";")) {
        const name = pair.split("=")[0].trim();
        if (/^_ga(?:_|$)|^_gid$|^_gat(?:_|$)/.test(name)) {
          for (const domain of ["", "; Domain=" + location.hostname]) document.cookie = name + "=; Path=/; Max-Age=0" + domain;
        }
      }
      return;
    }
    if (!loaded) {
      loaded = true;
      layer.push({ ga4MeasurementId: id });
      layer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      const tag = document.createElement("script");
      tag.async = true;
      tag.src = "https://www.googletagmanager.com/gtm.js?id=GTM-KCNK6ZPH";
      document.head.append(tag);
    }
    if (view) { window.tdMeasure("view_item", view); view = null; }
  }
  // The installed banner emits cookieyes_banner_load on returning visits.
  document.addEventListener("cookieyes_banner_load", update);
  document.addEventListener("cookieyes_banner_loaded", update);
  document.addEventListener("cookieyes_consent_update", () => setTimeout(update, 0));
  const banner = document.createElement("script");
  banner.id = "cookieyes";
  banner.src = "https://cdn-cookieyes.com/client_data/a17b77d326da02a160ac1ab6/script.js";
  document.head.append(banner);
})();
