// Shared by the static generator and the trip editor. Never accept arbitrary embed HTML.
const uploaded = /^\/assets\/img\/panel\/[a-f0-9]{36}\.(mp4|webm)$/;
const invalid = message => { throw Object.assign(new Error(message), {safe:true}); };
export function videoSource(input) {
  const hint = "Usa un enlace HTTPS de YouTube, Shorts, Vimeo o un archivo MP4 o WebM.";
  if (typeof input !== "string" || input.length > 1500 || /[\s<>"\\\x00-\x1f]/.test(input)) invalid(hint);
  if (uploaded.test(input)) return {kind:"file", url:input};
  let url;
  try { url = new URL(input); } catch { invalid(hint); }
  if (url.protocol !== "https:" || url.username || url.password || url.port) invalid(hint);
  const host = url.hostname.replace(/^(www\.|m\.)/, "");
  const path = url.pathname.replace(/\/$/, "");
  if (["youtube.com","youtu.be","youtube-nocookie.com"].includes(host)) {
    const id = host === "youtu.be" ? path.slice(1) : path === "/watch" ? url.searchParams.get("v") :
      path.match(/^\/(?:embed|shorts|live)\/([\w-]+)$/)?.[1];
    if (!id || !/^[\w-]{11}$/.test(id)) invalid(hint);
    return {kind:"youtube", id, url:"https://www.youtube.com/watch?v="+id,
      player:"https://www.youtube-nocookie.com/embed/"+id+"?autoplay=1&rel=0&playsinline=1"};
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const match = path.match(/^\/(?:video\/)?(\d{1,15})(?:\/([a-z0-9]{6,32}))?$/i);
    if (!match) invalid(hint);
    const hash = match[2] || url.searchParams.get("h");
    if (hash && !/^[a-z0-9]{6,32}$/i.test(hash)) invalid(hint);
    return {kind:"vimeo", url:"https://vimeo.com/"+match[1]+(hash?"/"+hash:""),
      player:"https://player.vimeo.com/video/"+match[1]+"?autoplay=1&dnt=1"+(hash?"&h="+hash:"")};
  }
  if (/\.(mp4|webm)$/i.test(url.pathname)) return {kind:"file",url:url.href};
  invalid(hint);
}

export function validateVideos(items) {
  if (!Array.isArray(items) || items.length > 12) invalid("Admite hasta 12 vídeos por excursión.");
  const seen = new Set();
  return items.map((item, index) => {
    const source = videoSource(item?.url);
    if (seen.has(source.url)) invalid("El vídeo "+(index+1)+" ya está en esta ficha.");
    seen.add(source.url);
    const record = {url:source.url, vertical:item.vertical === true};
    for (const lang of ["es","en","de"]) {
      const title = item[lang] ?? "";
      if (typeof title !== "string" || title.length > 110 || /[\x00-\x1f<>]/.test(title)) invalid("Revisa el título del vídeo "+(index+1)+".");
      record[lang] = title.trim();
    }
    return record;
  });
}

// An explicit empty list hides the inherited videos on this trip only.
export function tripVideos(t, panel, reels) {
  const saved = panel.trip?.[t.slug]?.videos ?? panel.newTrips?.[t.slug]?.videos;
  if (saved != null) return validateVideos(saved);
  const inherited = new Map();
  function add(url, vertical, title = {}) {
    let source;
    try { source = videoSource(url); } catch { return; } // Some imports only contain "watch?v=shorts".
    if (!inherited.has(source.url)) inherited.set(source.url,{url:source.url,vertical,...title});
  }
  for (const r of reels) if (r.tour === t.slug && r.platform === "youtube") add("https://youtu.be/"+r.id,true,r.title);
  if (t.video) add(t.video,false);
  return validateVideos([...inherited.values()]);
}

export function videoSection(lang, t, items, esc, icon) {
  if (!items.length) return "";
  const [heading,play,close,external,failed] = {
    es:["Vídeos de la excursión","Reproducir","Cerrar vídeo","Abrir vídeo","No se puede reproducir aquí. Prueba a abrir el vídeo."],
    en:["Trip videos","Play","Close video","Open video","Unable to play here. Try opening the video."],
    de:["Videos zum Ausflug","Abspielen","Video schließen","Video öffnen","Wiedergabe nicht möglich. Bitte öffne das Video."]
  }[lang];
  const cards = items.map((item,i) => {
    const source = videoSource(item.url);
    const poster = t.images[i % t.images.length];
    const label = item[lang] || (lang==="de" && item.en) || t.name[lang];
    const title = esc(label);
    const platform = {youtube:"YouTube",vimeo:"Vimeo",file:source.url.split("?")[0].split(".").pop().toUpperCase()}[source.kind];
    return `<button type="button" class="trip-video" aria-haspopup="dialog" aria-label="${play} ${i+1} · ${title}"
      data-video="${esc(source.url)}" data-player="${esc(source.player||"")}" data-vertical="${item.vertical}">
      ${poster?`<img loading="lazy" decoding="async" alt="" width="360" height="202" src="${esc(poster.thumb||poster.src)}">`:""}
      <span class="trip-video-play">${icon("play")}</span>
      <span class="trip-video-text"><small>${String(i+1).padStart(2,"0")} · ${esc(platform)}</small><strong>${title}</strong></span>
    </button>`;
  });
  return `<section class="trip-videos" aria-labelledby="trip-videos-title">
    <h2 id="trip-videos-title">${heading}</h2>
    <div class="trip-video-list">${cards.join("")}</div>
    <dialog class="trip-player" aria-labelledby="trip-video-title">
      <div class="trip-video-head"><strong id="trip-video-title"></strong><button type="button" aria-label="${close}" autofocus>×</button></div>
      <div class="trip-screen"></div><p role="status" hidden>${failed}</p>
      <a target="_blank" rel="noopener noreferrer">${external} ↗</a>
    </dialog>
  </section>`;
}
