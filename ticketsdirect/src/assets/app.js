(() => {
  const TD = window.TD || { lang: "en" };
  const ES = TD.lang === "es";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // ---- shared formatting + cart store (on-site booking) ----
  const locale = ES ? "es-ES" : TD.lang === "de" ? "de-DE" : "en-GB";
  const money = (n) => new Intl.NumberFormat(locale, { style: "currency", currency: "EUR", minimumFractionDigits: n % 1 ? 2 : 0 }).format(n);
  const fmtDate = (iso) => (iso ? new Date(`${iso}T12:00:00`).toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : "");
  const CART_KEY = "td_cart_v1";
  const cartRead = () => { try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch { return []; } };
  const cartWrite = (items) => { try { localStorage.setItem(CART_KEY, JSON.stringify(items)); } catch {} paintCartBadge(); };
  const cartUnits = (items = cartRead()) => items.reduce((n, it) => n + (it.pax || []).reduce((m, p) => m + p.qty, 0), 0);
  const baseTotal = (it) => (it.pax || []).reduce((s,p)=>s+Math.round(p.qty*p.price*100),0)/100;
  const itemTotal = (it) => baseTotal(it)+(it.extras||[]).reduce((s,x)=>s+x.price,0);
  const paintCartBadge = () => {
    const n = cartUnits();
    $$("[data-cart-count]").forEach((b) => { b.textContent = n; b.hidden = !n; });
  };

  // Avoid downloading every slide in the horizontal rails on first paint.
  const delayed = $$("img[data-near-src]");
  const reveal = img => {
    img.src = img.dataset.nearSrc;
    img.removeAttribute("data-near-src");
  };
  if (delayed.length && "IntersectionObserver" in window) {
    const near = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        near.unobserve(entry.target);
        reveal(entry.target);
      }
    }, {rootMargin: "380px 120px"});
    delayed.forEach(img => near.observe(img));
  } else delayed.forEach(reveal);

  // ---- installable app ----
  if ("serviceWorker" in navigator) {
    addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
  }
  let installEvent = null;
  const installBtns = () => $$("[data-install]");
  addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    installEvent = e;
    installBtns().forEach((b) => (b.hidden = false));
  });
  addEventListener("appinstalled", () => installBtns().forEach((b) => (b.hidden = true)));
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-install]");
    if (!b || !installEvent) return;
    installEvent.prompt();
    await installEvent.userChoice;
    installEvent = null;
    installBtns().forEach((x) => (x.hidden = true));
  });

  // ---- motion: reveal on scroll, counters, header shadow ----
  document.documentElement.classList.add("js");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const io = "IntersectionObserver" in window && !calm
    ? new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && (e.target.classList.add("in"), io.unobserve(e.target))), { rootMargin: "0px 0px -8% 0px" })
    : null;
  $$(".rv").forEach((el, i) => {
    el.style.transitionDelay = `${(i % 4) * 70}ms`;
    io ? io.observe(el) : el.classList.add("in");
  });
  const countUp = (el) => {
    const to = Number(el.dataset.count);
    const from = Number(el.dataset.from || 0);
    const t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / 1400);
      el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if (!calm && "IntersectionObserver" in window) {
    const co = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && (countUp(e.target), co.unobserve(e.target))));
    $$("[data-count]").forEach((el) => co.observe(el));
  }
  const head = $(".site-head");
  const backTop = $(".back-top");
  const syncScroll = () => {
    head?.classList.toggle("scrolled", scrollY > 10);
    const hide = scrollY < Math.min(360, innerHeight * 0.6);
    if (backTop && backTop.hidden !== hide) backTop.hidden = hide;
  };
  addEventListener("scroll", syncScroll, { passive: true });
  addEventListener("pageshow", syncScroll);
  addEventListener("resize", syncScroll);
  syncScroll();
  backTop?.addEventListener("click", () => {
    head?.querySelector(".logo")?.focus({ preventScroll: true });
    // The site's scroll-behavior respects the user's reduced-motion preference.
    window.scrollTo({ top: 0, left: 0 });
  });

  // ---- swipe rails ----
  $$("[data-rail]").forEach((r) => {
    const strip = $(".g-strip", r);
    const track = strip || $(".rail-track", r);
    const progress = $(".pick-progress", r);
    const filters = $(".film-filters", r);
    const pad = n => String(n).padStart(2, "0");
    const prev = $(".rail-btn.prev", r);
    const next = $(".rail-btn.next", r);
    const pageSize = () => {
      const step = track.firstElementChild.offsetWidth + parseFloat(getComputedStyle(track).columnGap);
      return { step, shown: Math.max(1, Math.round(track.clientWidth / step)) };
    };
    const sync = () => {
      // Measure against the whole row so the arrows never create their own overflow.
      if (strip) r.classList.toggle("has-overflow", strip.scrollWidth > r.clientWidth);
      const tolerance = strip ? 1 : 8;
      prev.disabled = track.scrollLeft < tolerance;
      next.disabled = track.scrollLeft + track.clientWidth > track.scrollWidth - tolerance;
      if (progress && track.clientWidth) {
        const total = track.childElementCount;
        const { step, shown } = pageSize();
        const first = next.disabled ? Math.max(1, total - shown + 1) : Math.round(track.scrollLeft / step) + 1;
        const last = Math.min(total, first + shown - 1);
        $("span", progress).textContent = first === last ? pad(first) : pad(first) + " – " + pad(last);
        $("i", progress).style.setProperty("--progress", last / total * 100 + "%");
      }
    };
    const by = (d) => {
      let distance = track.clientWidth * 0.85;
      if (strip && strip.children.length > 1) {
        distance = strip.children[1].offsetLeft - strip.children[0].offsetLeft;
      } else if (progress) {
        const { step, shown } = pageSize();
        distance = step * shown;
      }
      track.scrollBy({ left: d * distance, behavior: calm ? "auto" : "smooth" });
    };
    if (filters) {
      // Move the next group to the front once on load. Never change the row while a visitor watches.
      const cards = [...track.children];
      let start = Math.floor(Math.random() * cards.length);
      try {
        const previous = localStorage.getItem("td_first_reel");
        const index = cards.findIndex(card => $("[data-yt]", card).dataset.yt === previous);
        if (index >= 0) start = (index + 5) % cards.length;
        localStorage.setItem("td_first_reel", $("[data-yt]", cards[start]).dataset.yt);
      } catch { /* The random start also works with storage disabled. */ }
      const order = cards.slice(start).concat(cards.slice(0, start));
      track.replaceChildren(...order);
      track.scrollLeft = 0;
      for (const button of filters.children) {
        button.addEventListener("click", () => {
          const tag = button.dataset.filter;
          const visible = order.filter(card => tag === "all" || card.dataset.tags.split(" ").includes(tag));
          for (const option of filters.children) option.setAttribute("aria-pressed", String(option === button));
          track.replaceChildren(...visible);
          track.scrollLeft = 0;
          $("b", progress).textContent = pad(visible.length);
          sync();
        });
      }
    }
    prev.addEventListener("click", () => by(-1));
    next.addEventListener("click", () => by(1));
    track.addEventListener("scroll", sync, { passive: true });
    if (strip || progress) new ResizeObserver(sync).observe(r);
    sync();
  });

  // ---- excursion photos ----
  $$(".gallery, .popular-card").forEach(gallery => {
    const viewer = $(".g-viewer, .pick-viewer", gallery);
    if (!viewer) return;
    const cover = $(".g-cover", gallery);
    const preview = $("[data-preview]", gallery);
    const sources = preview ? [preview] : $$("[data-photo]", gallery);
    const main = sources[0];
    // Keep the original cover metadata even after its button displays a different photo.
    const photos = preview ? JSON.parse(preview.dataset.preview) : sources.map(button => ({
      src: button.dataset.photo, thumb: button.dataset.thumb,
      alt: $("img", button).alt, label: button.getAttribute("aria-label")
    }));
    const stage = $(".g-stage", viewer);
    const tray = $(".g-tray", viewer);
    let index = 0, mainIndex = 0, opener;
    const wrap = position => (position + photos.length) % photos.length;
    const renderPhoto = (target, photo) => {
      // Replace the previous slide immediately. A slow response cannot replace a newer photo.
      const img = new Image();
      if (target === main) img.className = "g-main";
      img.alt = photo.alt;
      img.draggable = false;
      target.replaceChildren(img);
      target.setAttribute("aria-busy", "true");
      const done = () => {
        if (target.firstChild === img) target.removeAttribute("aria-busy");
      };
      img.onload = done;
      img.onerror = () => {
        if (target.firstChild !== img) return;
        if (img.getAttribute("src") !== photo.thumb) {
          img.src = photo.thumb;
        } else {
          done();
          target.textContent = stage.dataset.error;
        }
      };
      img.src = photo.src;
    };
    const moveMain = delta => {
      mainIndex = wrap(mainIndex + delta);
      main.setAttribute("aria-label", photos[mainIndex].label);
      renderPhoto(main, photos[mainIndex]);
    };
    const show = position => {
      index = wrap(position);
      $(".g-count", viewer).textContent = `${index + 1} / ${photos.length}`;
      renderPhoto(stage, photos[index]);
      if (!tray) return;
      const active = tray.children[index];
      for (const thumb of tray.children) thumb.setAttribute("aria-current", String(thumb === active));
      tray.scrollLeft += active.getBoundingClientRect().left - tray.getBoundingClientRect().left
        - (tray.clientWidth - active.offsetWidth) / 2;
    };
    sources.forEach((source, i) => {
      source.addEventListener("click", () => {
        opener = source;
        if (tray && !tray.childElementCount) {
          photos.forEach((photo, n) => {
            const thumb = document.createElement("button");
            thumb.type = "button";
            thumb.setAttribute("aria-label", photo.label);
            const img = new Image();
            img.alt = "";
            img.src = photo.thumb;
            img.onerror = () => { thumb.textContent = String(n + 1); };
            thumb.append(img);
            thumb.addEventListener("click", () => show(n));
            tray.append(thumb);
          });
        }
        viewer.showModal();
        show(source === main ? mainIndex : i);
      });
    });
    $(".g-close", viewer).addEventListener("click", () => viewer.close());
    $(".g-prev", viewer)?.addEventListener("click", () => show(index - 1));
    $(".g-next", viewer)?.addEventListener("click", () => show(index + 1));
    const navigation = (container, surface, move) => {
      let start;
      container.addEventListener("keydown", e => {
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        move(e.key === "ArrowLeft" ? -1 : 1);
      });
      surface.addEventListener("touchstart", e => {
        start = e.touches.length === 1 ? e.touches[0] : null;
      }, { passive: true });
      // Keep horizontal flicks from consuming the next tap as a stop-scroll gesture.
      surface.addEventListener("touchmove", e => {
        if (!start || !e.cancelable) return;
        const dx = Math.abs(e.touches[0].clientX - start.clientX);
        const dy = Math.abs(e.touches[0].clientY - start.clientY);
        if (dx > 8 && dx > dy * 1.4) e.preventDefault();
      }, { passive: false });
      surface.addEventListener("touchcancel", () => { start = null; });
      surface.addEventListener("touchend", e => {
        if (!start) return;
        const dx = e.changedTouches[0].clientX - start.clientX;
        const dy = e.changedTouches[0].clientY - start.clientY;
        start = null;
        if (Math.abs(dx) <= 40 || Math.abs(dx) <= Math.abs(dy) * 1.4) return;
        // Suppress the tap after a swipe without blocking vertical page scroll or zoom.
        if (e.cancelable) e.preventDefault();
        move(dx < 0 ? 1 : -1);
      }, { passive: false });
    };
    if (photos.length > 1) {
      if (cover) {
        $(".prev", cover).addEventListener("click", () => moveMain(-1));
        $(".next", cover).addEventListener("click", () => moveMain(1));
        navigation(cover, cover, moveMain);
      }
      navigation(viewer, stage, delta => show(index + delta));
    }
    viewer.addEventListener("click", e => {
      if (e.target === viewer || e.target === stage) viewer.close();
    });
    viewer.addEventListener("close", () => {
      if (viewer.open) return;
      stage.replaceChildren();
      opener?.focus({ preventScroll: true });
    });
  });

  // Trip media is mounted only on a deliberate click. Closing releases the stream.
  const player = $(".trip-player");
  if (player) {
    const screen = $(".trip-screen", player), failure = $("p", player);
    let opener;
    $$(".trip-video").forEach(card => card.addEventListener("click", () => {
      opener = card;
      const title = $("strong", card).textContent;
      $("#trip-video-title", player).textContent = title;
      $("a", player).href = card.dataset.video;
      failure.hidden = true;
      player.classList.toggle("portrait", card.dataset.vertical === "true");
      const embed = card.dataset.player;
      const media = document.createElement(embed ? "iframe" : "video");
      media.title = title;
      if (embed) {
        media.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
        media.referrerPolicy = "strict-origin-when-cross-origin";
        media.allowFullscreen = true;
      } else {
        media.controls = true;
        media.playsInline = true;
        media.autoplay = true;
        media.onloadedmetadata = () => player.classList.toggle("portrait", media.videoHeight > media.videoWidth);
      }
      media.onerror = () => { failure.hidden = false; };
      screen.replaceChildren(media);
      player.showModal();
      media.src = embed || card.dataset.video;
    }));
    player.addEventListener("click", event => {
      if (event.target === player || event.target.closest("button")) player.close();
    });
    player.addEventListener("close", () => {
      if (player.open) return;
      const file = $("video", screen);
      if (file) {
        file.onerror = file.onloadedmetadata = null;
        file.pause();
        file.removeAttribute("src");
        file.load();
      }
      screen.replaceChildren();
      opener?.focus({preventScroll:true});
    });
  }

  // ---- reels: play YouTube in a lightbox; other platforms open in a new tab ----
  const dlg = $("#reel-dialog");
  if (dlg && dlg.showModal) {
    const frame = $(".reel-frame", dlg);
    document.addEventListener("click", (e) => {
      const a = e.target.closest(".reel[data-yt], .film-watch[data-yt]");
      if (!a) return;
      e.preventDefault();
      const f = document.createElement("iframe");
      f.referrerPolicy = "strict-origin-when-cross-origin";
      f.src = `https://www.youtube-nocookie.com/embed/${a.dataset.yt}?autoplay=1&rel=0&playsinline=1`;
      f.title = a.dataset.title || "Video";
      f.allow = "autoplay; encrypted-media; picture-in-picture";
      f.allowFullscreen = true;
      frame.replaceChildren(f);
      $("[data-out]", dlg).href = a.href;
      const detail = $(".film-detail", dlg);
      if (detail) {
        const offer = $(".film-copy", a.closest(".film-card")).cloneNode(true);
        $("h3", offer).id = "film-name";
        detail.replaceChildren(offer);
      } else {
        const book = $("[data-book]", dlg);
        book.hidden = !a.dataset.book;
        if (a.dataset.book) book.href = a.dataset.book;
      }
      dlg.showModal();
    });
    dlg.addEventListener("close", () => {
      if (!dlg.open) frame.replaceChildren();
    });
    dlg.addEventListener("click", e => {
      if (e.target === dlg || e.target.closest("[data-close], .film-buy a")) dlg.close();
    });
  }

  // ---- navigation ----
  const menuBtn = $(".menu-btn");
  const nav = $("#nav");
  if (head && nav && menuBtn) {
    const compact = matchMedia("(max-width: 1100px)");
    const buttons = $$(".dd > button", nav);
    let hoverTimer;
    const showPanel = (current) => {
      clearTimeout(hoverTimer);
      for (const button of buttons) {
        button.parentElement.classList.toggle("open", button === current);
        button.setAttribute("aria-expanded", button === current);
      }
    };
    const showMenu = (open) => {
      showPanel(null);
      nav.classList.toggle("open", open);
      menuBtn.setAttribute("aria-expanded", open);
      nav.scrollTop = 0;
    };
    menuBtn.addEventListener("click", () => showMenu(!nav.classList.contains("open")));
    for (const button of buttons) {
      button.addEventListener("click", () => {
        showPanel(button.getAttribute("aria-expanded") === "true" ? null : button);
        if (compact.matches && button.getBoundingClientRect().top < nav.getBoundingClientRect().top) {
          nav.scrollTop += button.getBoundingClientRect().top - nav.getBoundingClientRect().top;
        }
      });
      const dd = button.parentElement;
      dd.addEventListener("pointerenter", e => {
        if (compact.matches || e.pointerType !== "mouse") return;
        clearTimeout(hoverTimer);
        hoverTimer = setTimeout(() => showPanel(button), 140);
      });
      dd.addEventListener("pointerleave", e => {
        if (compact.matches || e.pointerType !== "mouse") return;
        clearTimeout(hoverTimer);
        if (!$(".dd-menu :focus", dd)) hoverTimer = setTimeout(() => showPanel(null), 200);
      });
    }
    const dismissOutside = e => {
      if (!nav.querySelector(".dd.open") && !nav.classList.contains("open")) return;
      if (!nav.contains(e.target) && !menuBtn.contains(e.target)) showMenu(false);
      // Collapsing an accordion on pointerdown would move the next link before its click.
      else if (!compact.matches && !e.target.closest(".dd.open")) showPanel(null);
    };
    document.addEventListener("pointerdown", dismissOutside);
    document.addEventListener("focusin", dismissOutside);
    document.addEventListener("keydown", e => {
      if (e.key !== "Escape") return;
      const active = $(".dd.open > button", nav);
      if (active) {
        showPanel(null);
        active.focus();
      } else if (nav.classList.contains("open")) {
        showMenu(false);
        menuBtn.focus();
      }
    });
    compact.addEventListener("change", () => showMenu(false));
  }

  const depositFor = (payment, total, travellers) => {
    if (!payment || !total) return 0;
    const cents = Math.round(total * 100);
    const amount = payment.type === "percent" ? cents * payment.value / 100
      : payment.value * 100 * (payment.type === "per-traveller" ? travellers : 1);
    return Math.min(cents, Math.round(amount)) / 100;
  };

  // ---- booking panel: per-package departures, travellers, total and deposit ----
  const bk = $(".bk");
  if (bk) {
    const t = JSON.parse(bk.dataset.i18n);
    const pkgSel = $('select[name="pkg"]', bk);
    const total = $(".bk-total", bk);
    const wa = $("[data-wa]", bk);
    let payment = JSON.parse(bk.dataset.payment || "null");
    const first = $(".bk-row", bk);
    if (first) window.tdMeasure?.("view_item", [{ id: bk.dataset.trip, name: bk.dataset.name,
      pkgName: $(".bk-pax", bk).dataset.name, pax: [{ label: first.dataset.label, price: first.dataset.original, qty: 1 }] }]);
    const addBtn = $("[data-book]", bk);
    const pkgIndex = () => (pkgSel ? Number(pkgSel.value) : 0);
    const paxBox = () => $(`.bk-pax[data-pkg="${pkgIndex()}"]`, bk);
    let chargePolicy = null;
    let avail = null;
    let packageChosen = false;
    bk.addEventListener("change", () => { packageChosen = true; }, true);
    bk.addEventListener("click", event => {
      if (event.target.closest("[data-day], .bk-step, [data-times]")) packageChosen = true;
    }, true);
    // Each date maps to the actual departures for the current package.
    const calendar = $("[data-calendar]", bk);
    const dateSummary = $("[data-date-summary]", bk);
    const times = $("[data-times]", bk);
    const copy = ES
      ? ["Mes anterior", "Mes siguiente", "Disponible", "No disponible", "Elige un horario"]
      : TD.lang === "de"
        ? ["Vorheriger Monat", "Nächster Monat", "Verfügbar", "Nicht verfügbar", "Uhrzeit wählen"]
        : ["Previous month", "Next month", "Available", "Unavailable", "Choose a time"];
    const byDay = new Map();
    const monthName = new Intl.DateTimeFormat(locale, {month:"long", year:"numeric"});
    const dayName = new Intl.DateTimeFormat(locale, {dateStyle:"full"});
    const weekday = new Intl.DateTimeFormat(locale, {weekday:"short"});
    const pad = n => String(n).padStart(2, "0");
    let months = [], monthIndex = 0, selectedDay = "", departure = null, today = "";

    const renderCalendar = () => {
      calendar.replaceChildren();
      if (!months.length) {
        calendar.textContent = t.noDates;
        return;
      }
      const month = months[monthIndex];
      const [year, number] = month.split("-").map(Number);
      const firstDay = new Date(year, number - 1, 1, 12);
      const count = new Date(year, number, 0).getDate();
      const offset = (firstDay.getDay() + 6) % 7;
      calendar.innerHTML = `<div class="cal-bar">
        <button type="button" data-month="-1" aria-label="${copy[0]}" ${monthIndex === 0 ? "disabled" : ""}></button>
        <strong aria-live="polite">${monthName.format(firstDay)}</strong>
        <button type="button" data-month="1" aria-label="${copy[1]}" ${monthIndex === months.length-1 ? "disabled" : ""}></button>
        </div><div class="cal-days"></div>
        <div class="cal-key"><span>${copy[2]}</span><span>${copy[3]}</span></div>`;
      const grid = $(".cal-days", calendar);
      for (let i=0; i<7; i++) {
        const label = document.createElement("span");
        label.textContent = weekday.format(new Date(2024, 0, i+1, 12)).replace(".", "").slice(0, 2);
        label.setAttribute("aria-hidden", "true");
        grid.append(label);
      }
      for (let n=1; n<=count; n++) {
        const iso = month + "-" + pad(n);
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = n;
        b.dataset.day = iso;
        b.disabled = !byDay.has(iso);
        b.setAttribute("aria-label", dayName.format(new Date(year, number-1, n, 12)));
        if (!b.disabled) b.setAttribute("aria-pressed", String(iso === selectedDay));
        if (today === iso) b.setAttribute("aria-current", "date");
        if (n === 1) b.style.gridColumnStart = offset + 1;
        b.tabIndex = -1;
        grid.append(b);
      }
      ($('[aria-pressed="true"]', grid) || $("button:enabled", grid)).tabIndex = 0;
    };

    const selectDay = iso => {
      const slots = byDay.get(iso) || [];
      selectedDay = iso;
      departure = slots.length === 1 ? slots[0] : null;
      dateSummary.textContent = departure?.label || fmtDate(iso);
      times.replaceChildren();
      times.hidden = slots.length < 2;
      if (!times.hidden) {
        const title = document.createElement("strong");
        title.textContent = copy[4];
        times.append(title);
        for (const slot of slots) {
          const b = document.createElement("button");
          b.type = "button";
          b.textContent = slot.start + (slot.end ? "–" + slot.end : "");
          b.setAttribute("aria-pressed", "false");
          b.onclick = () => {
            departure = slot;
            dateSummary.textContent = slot.label;
            for (const option of $$("button", times)) option.setAttribute("aria-pressed", String(option === b));
            update();
          };
          times.append(b);
        }
      }
      for (const b of $$("[data-day]:enabled",calendar)) {
        b.setAttribute("aria-pressed", String(b.dataset.day === iso));
        b.tabIndex = b.dataset.day === iso ? 0 : -1;
      }
      update();
    };
    calendar.onclick = e => {
      const b = e.target.closest("button:enabled");
      if (!b) return;
      if (b.dataset.month) {
        monthIndex += Number(b.dataset.month);
        selectDay("");
        renderCalendar();
        const next = $('[data-month="' + b.dataset.month + '"]', calendar);
        (next.disabled ? $("[data-day]:enabled", calendar) : next).focus({preventScroll:true});
      } else if (b.dataset.day !== selectedDay) selectDay(b.dataset.day);
    };
    calendar.onkeydown = e => {
      const current = e.target.dataset.day;
      if (!current) return;
      const arrows = {ArrowLeft:-1, ArrowRight:1, ArrowUp:-7, ArrowDown:7};
      const step = arrows[e.key];
      const buttons = $$("[data-day]:enabled", calendar);
      let target;
      if (step) {
        const goal = Number(current.slice(-2)) + step;
        target = (step < 0 ? [...buttons].reverse() : buttons).find(b => (Number(b.textContent)-goal)*step >= 0);
      } else if (e.key === "Home") target = buttons[0];
      else if (e.key === "End") target = buttons.at(-1);
      else return;
      e.preventDefault();
      if (target) {
        e.target.tabIndex = -1;
        target.tabIndex = 0;
        target.focus();
      }
    };

    bk.classList.add("ready");

    // Keep the entire widget reachable when it is taller than the viewport.
    const bookBox = bk.closest(".book-box");
    if (bookBox && window.ResizeObserver) {
      new ResizeObserver(() => {
        bookBox.style.setProperty("--booking-height", bookBox.offsetHeight + "px");
      }).observe(bookBox);
    }
    const help = $(".floating-actions");
    if (help) {
      const guardControls = () => {
        const rect = help.getBoundingClientRect();
        const booking = bk.getBoundingClientRect();
        help.toggleAttribute("data-overlap", rect.left < booking.right && rect.top < booking.bottom && rect.bottom > booking.top);
      };
      window.addEventListener("scroll", guardControls, { passive:true });
      window.addEventListener("resize", guardControls);
      if (window.ResizeObserver) new ResizeObserver(guardControls).observe(bk);
      guardControls();
    }

    const selectedPackage = box => box.dataset.transfer && $('[data-extra="transfer"]:checked',box) ? box.dataset.transfer : box.dataset.id;
    const fillDates = (keep = false) => {
      const month = keep ? months[monthIndex] : "";
      const previous = keep && selectedDay;
      const chosen = keep && departure;
      const focused = keep && calendar.contains(document.activeElement) ? document.activeElement.dataset.day : "";
      if (!avail) return;
      const fields = new Intl.DateTimeFormat("en-GB", { timeZone: avail.timezone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
      const local = Object.fromEntries(fields.map(({ type, value }) => [type, value]));
      const start = new Date(Date.UTC(+local.year, +local.month - 1, +local.day));
      const days = avail.cutoff?.unit === "days" ? Number(avail.cutoff.period) : 0;
      today = start.toISOString().slice(0, 10);
      start.setUTCDate(start.getUTCDate() + days);
      const earliest = start.toISOString().slice(0, 10);
      const now = `${local.hour}:${local.minute}`;
      // Use the very same cutoff, slot and capacity rules for the selector and calendar.
      function* availableSlots(box, id = selectedPackage(box)) {
        const dates = avail.packages.find(pkg => String(pkg.id) === id)?.dates || [];
        for (const day of dates) {
          if (day.date < earliest || day.seatsLeft === 0 || /closed|unavailable|sold.out|cancelled/i.test(day.status || "")) continue;
          for (const slot of day.times.length ? day.times : [{ start: null }]) {
            if (day.date === today && slot.start && slot.start <= now) continue;
            const seatsLeft = slot.seatsLeft ?? day.seatsLeft;
            if (seatsLeft === 0 || (seatsLeft != null && seatsLeft < Number(box.dataset.min))) continue;
            yield { day, slot, seatsLeft };
          }
        }
      }
      if (pkgSel) {
        const boxes = $$(".bk-pax", bk);
        const open = boxes.map(box => !availableSlots(box, box.dataset.id).next().done ||
          (!!box.dataset.transfer && !availableSlots(box, box.dataset.transfer).next().done));
        const firstOpen = open.indexOf(true);
        // Keep explicit selections during refresh, including a transfer or a sold-out date.
        if (!packageChosen && !open[pkgIndex()] && firstOpen >= 0) pkgSel.value = String(firstOpen);
        for (const option of pkgSel.options) {
          const unavailable = firstOpen >= 0 && !open[Number(option.value)] && !option.selected;
          option.disabled = option.hidden = unavailable;
        }
        // If all options are unavailable they remain useful for WhatsApp enquiries.
        pkgSel.closest(".bk-field").hidden = [...pkgSel.options].filter(o => !o.hidden).length === 1;
      }
      byDay.clear();
      for (const { day, slot, seatsLeft } of availableSlots(paxBox())) {
        const label = new Date(day.date + "T12:00:00").toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short", year: "numeric" });
        const text = slot.start ? label + " · " + slot.start + (slot.end ? "–" + slot.end : "") : label;
        if (!byDay.has(day.date)) byDay.set(day.date, []);
        byDay.get(day.date).push({ ...day, label:text, remaining: slot.remaining ?? day.remaining, start: slot.start, end: slot.end, seatsLeft });
      }
      months = [...new Set([...byDay.keys()].map(date => date.slice(0,7)))].sort();
      monthIndex = Math.max(0, months.indexOf(month));
      const slots = byDay.get(previous);
      const match = chosen && slots?.find(slot => slot.start === chosen.start);
      selectDay(slots && (!chosen || match) ? previous : "");
      if (match && slots.length > 1) $$("button", times)[slots.indexOf(match)].click();
      renderCalendar();
      if (focused) ($('[data-day="' + focused + '"]:enabled', calendar) || $("[data-day]:enabled", calendar))?.focus({preventScroll:true});
      if (previous && !selectedDay) dateSummary.textContent = t.soldOut;
    };

    const quote = () => {
      const box = paxBox();
      const rows = $$(".bk-row", box).map((row) => {
        const { category, label, original, min, required, groups } = row.dataset;
        const qty = Number($("output", row).textContent) || 0;
        const fare = departure?.prices.find((entry) => String(entry.id) === category);
        const bands = fare?.groups ?? JSON.parse(groups);
        const band = bands?.find((entry) => qty >= Number(entry.from || 1) && (!entry.to || qty <= Number(entry.to)));
        const price = Number(band?.price ?? fare?.price ?? original);
        $("b", row).textContent = money(price);
        return { category, label, qty, price, seatsLeft: departure?.remaining?.[category] ?? fare?.seatsLeft, belowMin: (qty > 0 || required === "1") && qty < Number(min) };
      });
      const units = rows.reduce((sum, row) => sum + row.qty, 0);
      const base = rows.reduce((sum, row) => sum + Math.round(row.qty * row.price * 100), 0) / 100;
      const extras=[];
      for(const check of $$('[data-extra]',box)){
        const prices=JSON.parse(check.dataset.prices);
        const cents=prices?rows.reduce((s,r)=>s+r.qty*Math.round((prices[r.category]||0)*100),0):Math.round(Number(check.value)*100);
        const price=cents/100;
        check.closest('label').querySelector('b').textContent=(price?'+ ':'')+money(price);
        if(check.checked)extras.push({byRate:!!prices,key:check.dataset.extra,label:check.dataset.label,qty:1,price});
      }
      const total=base+extras.reduce((s,x)=>s+x.price,0);
      const over = units > (departure?.seatsLeft ?? Infinity) || rows.some((row) => row.qty > (row.seatsLeft ?? Infinity));
      const belowMin = !base || units < Number(box.dataset.min) || rows.some((row) => row.belowMin);
      const pax = rows.filter((row) => row.qty > 0).map(({ category, label, qty, price }) => ({ category, label, qty, price }));
      return { departure, box, units, total, base, extras, over, belowMin, pax };
    };

    const update = () => {
      $$(".bk-pax", bk).forEach((b, i) => (b.hidden = i !== pkgIndex()));
      const { departure, box, units, total: sum, base, extras, over, belowMin, pax } = quote();
      if (departure) {
        const left = ES ? "Plazas libres" : TD.lang === "de" ? "Freie Plätze" : "Places left";
        dateSummary.textContent = departure.label + (departure.seatsLeft == null ? "" : " · " + left + " " + departure.seatsLeft);
      }
      const amount = chargePolicy === "deposit" ? depositFor(payment, base, units) : 0;
      total.textContent = units ? `${t.total}: ${money(sum)}${amount ? ` · ${t.depositToday}: ${money(amount)} · ${money(sum - amount)} ${t.onDay}` : ""}` : "";
      if (addBtn) {
        const disabled = !departure || !units || over || belowMin;
        addBtn.classList.toggle("disabled", disabled);
        addBtn.setAttribute("aria-disabled", String(disabled));
        addBtn.title = over ? t.soldOut : belowMin ? t.min : !departure ? (selectedDay ? copy[4] : byDay.size ? t.pickFirst : t.noDates) : "";
      }
      const date = departure ? departure.label : "";
      const opt = box.dataset.name;
      const name = bk.dataset.name;
      const parts = [...pax,...extras].map((row) => `${row.qty} × ${row.label}`).join(", ");
      const msg = ES
        ? `¡Hola! Quiero consultar la reserva de "${name}"${date ? ` el ${date}` : ""}${opt ? ` (${opt})` : ""}${parts ? `: ${parts}` : ""}.`
        : `Hi! I'd like to enquire about booking "${name}"${date ? ` on ${date}` : ""}${opt ? ` (${opt})` : ""}${parts ? `: ${parts}` : ""}.`;
      wa.href = `https://wa.me/${TD.wa}?text=${encodeURIComponent(msg)}`;
    };

    // Add to booking → cart (localStorage) → booking page.
    addBtn?.addEventListener("click", (e) => {
      e.preventDefault();
      const { departure, box, units, over, belowMin, pax, extras } = quote();
      if (!departure || !units) return toast(selectedDay ? copy[4] : byDay.size ? t.pickFirst : t.noDates);
      if (over) return toast(t.soldOut);
      if (belowMin) return toast(t.min);
      const item = {
        id: bk.dataset.trip, slug: bk.dataset.slug, name: bk.dataset.name, url: bk.dataset.url,
        unit: bk.dataset.unit || "", payment, pkgId: selectedPackage(box), pkgName: box.dataset.name, extras,
        date: departure.date, time: departure.start, dateLabel: departure.label, pax,
      };
      const cart = cartRead();
      cart.push({ ...item, addedAt: Date.now() });
      cartWrite(cart);
      window.tdMeasure?.("add_to_cart", [item]);
      toast(t.added);
      location.href = TD.book;
    });

    bk.addEventListener("click", (e) => {
      const b = e.target.closest(".bk-step button");
      if (!b) return;
      const out = $("output", b.parentElement);
      const maximum = Number(b.closest(".bk-row").dataset.max);
      out.textContent = Math.max(0, Math.min(maximum, (Number(out.textContent) || 0) + Number(b.dataset.d)));
      update();
    });
    bk.addEventListener("change",event=>{
      if(!event.target.matches('[data-extra]'))return;
      if(event.target.dataset.extra==='transfer'&&paxBox().dataset.transfer)fillDates(true);
      update();
    });
    pkgSel?.addEventListener("change", () => {
      fillDates();
      update();
    });
    let refreshing = false, previousSchedule = "", updatedAt = 0;
    async function refreshSchedule() {
      if (refreshing) return;
      refreshing = true;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      try {
        const response = await fetch("/api/book.php?trip=" + encodeURIComponent(bk.dataset.trip), {cache:"no-store", signal:controller.signal});
        if (!response.ok) throw Error("schedule");
        const data = await response.json();
        if (String(data.id) !== bk.dataset.trip || !Array.isArray(data.packages)) throw Error("schedule");
        const signature = JSON.stringify(data);
        const now = Date.now();
        if (signature === previousSchedule && Math.floor(updatedAt/60000) === Math.floor(now/60000)) return;
        const keep = !!avail;
        avail = data;
        chargePolicy = data.charge || "deposit";
        payment = data.payment;
        for (const box of $$(".bk-pax", bk)) {
          const pkg = data.packages.find(p => String(p.id) === box.dataset.id);
          for (const row of $$(".bk-row", box)) {
            const fare = pkg?.categories?.find(c => String(c.id) === row.dataset.category);
            if (fare?.price != null) row.dataset.original = fare.price;
          }
        }
        fillDates(keep);
        previousSchedule = signature;
        updatedAt = now;
      } catch {
        // A static export does not know about reservations and must never reopen a closed departure.
        avail = null;
        previousSchedule = "";
        months = [];
        byDay.clear();
        selectDay("");
        const retry = document.createElement("button");
        retry.type = "button";
        retry.textContent = ES ? "Reintentar" : TD.lang === "de" ? "Erneut versuchen" : "Try again";
        retry.onclick = () => { calendar.textContent = t.checking; refreshSchedule(); };
        calendar.replaceChildren(ES ? "No se pudieron consultar las plazas. " : TD.lang === "de" ? "Verfügbarkeit konnte nicht geprüft werden. " : "Unable to check availability. ", retry);
      } finally {
        clearTimeout(timeout);
        refreshing = false;
      }
    }
    refreshSchedule();
    window.addEventListener("pageshow", e => { if (e.persisted) refreshSchedule(); });
    document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshSchedule(); });
    setInterval(() => { if (!document.hidden && selectedDay) refreshSchedule(); }, 60000);
    update();
  }

  // ---- video: load YouTube only when asked (keeps pages fast) ----
  $$(".yt").forEach((b) =>
    b.addEventListener("click", () => {
      const f = document.createElement("iframe");
      f.src = `https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1&rel=0`;
      f.title = b.getAttribute("aria-label") || "Video";
      f.allow = "accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture";
      f.allowFullscreen = true;
      f.className = "yt-frame";
      b.replaceWith(f);
    }),
  );

  // ---- toast ----
  let toastEl;
  const toast = (msg) => {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "td-toast";
      toastEl.setAttribute("role", "status");
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => toastEl.classList.remove("show"), 2600);
  };

  paintCartBadge();


  // A payment is an attempt, not a reservation. Only the server can confirm it.
  (async () => {
    const mount = $("#cart-app");
    if (!mount) return;
    const C = TD.cart, body = $(".co-body", mount), steps = $(".co-steps", mount);
    const emptyHtml = body.innerHTML;
    const e2 = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
    const tr = (en,es,de) => TD.lang === "de" ? de : ES ? es : en;
    const T = {
      title:tr("Payment method","Método de pago","Zahlungsart"),
      card:tr("Credit or debit card","Tarjeta de crédito o débito","Kredit- oder Debitkarte"),
      pay:tr("Pay now","Pagar ahora","Jetzt zahlen"), paid:tr("Paid online","Pagado online","Online bezahlt"),
      full:tr("Full amount","Importe completo","Gesamtbetrag"),
      cancel:tr("Cancel payment","Cancelar pago","Zahlung abbrechen"),
      cancelled:tr("Payment cancelled or expired. No booking was created.","Pago cancelado o caducado. No se ha creado ninguna reserva.","Zahlung abgebrochen oder abgelaufen. Keine Buchung erstellt."),
      test:tr("Test mode · No real charge or booking","Pruebas · Sin cargos ni reservas reales","Testmodus · Keine echte Zahlung oder Buchung"),
      demo:tr("Simulate payment","Simular pago","Zahlung simulieren"),
      done:tr("Test booking confirmed","Reserva de prueba confirmada","Testbuchung bestätigt"),
      wait:tr("Verifying payment…","Verificando pago…","Zahlung wird geprüft…"),
      resume:tr("Resume payment","Continuar el pago","Zahlung fortsetzen"),
      retry:tr("Check payment","Comprobar el pago","Zahlung prüfen"),
      problem:tr("We cannot verify your payment yet. Check its status before paying again.","Todavía no podemos verificar el pago. Comprueba su estado antes de volver a pagar.","Zahlung noch nicht bestätigt. Bitte vor einer erneuten Zahlung den Status prüfen."),
      invalid:tr("Check prices, dates and availability. No new payment was started.","Revisa los precios, fechas y plazas. No se ha iniciado un pago nuevo.","Überprüfe Preise, Termine und Plätze. Keine neue Zahlung gestartet."),
      notReady:tr("Online payment is unavailable right now.","El pago online no está disponible en este momento.","Online-Zahlungen sind derzeit nicht verfügbar."),
      review:tr("Payment needs review. Keep this reference and do not pay again.","El pago requiere revisión. Guarda esta referencia y no vuelvas a pagar.","Zahlung wird überprüft. Bitte nicht erneut bezahlen."),
      unavailable:tr("No confirmed allocation for this departure. Choose another date.","Esta salida no tiene cupo confirmado. Elige otra fecha.","Kein bestätigtes Kontingent. Bitte wähle einen anderen Termin."),
      readOnly:tr("Please allow browser storage to continue.","Permite el almacenamiento del navegador para continuar.","Bitte aktiviere den Browserspeicher.")
    };
    const storage="td_payment_v1";
    const current=()=>{try{return JSON.parse(localStorage.getItem(storage))}catch{return null}};
    const forget=()=>{try{localStorage.removeItem(storage)}catch{}};
    const setStep=n=>{steps.hidden=!n;$$("li",steps).forEach(li=>li.classList.toggle("on",Number(li.dataset.step)<=n))};
    const total=items=>items.reduce((sum,it)=>sum+Math.round(itemTotal(it)*100),0);
    const advance=items=>items.reduce((sum,it)=>sum+Math.round(depositFor(it.payment,baseTotal(it),it.pax.reduce((n,r)=>n+r.qty,0))*100),0);
    const euro=n=>money(n/100);
    const cartId=it=>[it.id,it.pkgId,it.date,it.time,it.addedAt].join("|");
    let customer={}, settings, charge, gateway, busy=false, attempt=current(), timer;
    function due(items){return advance(items)}
    async function call(data){
      const response=await fetch("/api/book.php",data?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data),cache:"no-store"}:{cache:"no-store"});
      const result=await response.json();
      if(!response.ok)throw Object.assign(Error(result.error),{status:response.status});
      return result;
    }
    const warn=text=>text?`<p class="pay-warning" role="status">${e2(text)}</p>`:"";
    function summary(items){
      const amount=due(items);
      return `<div class="row"><span>${e2(C.total)}</span><b>${euro(total(items))}</b></div>
        <div class="row"><span>${T.pay}</span><b>${euro(amount)}</b></div>
        <div class="row muted"><span>${e2(C.balance)}</span><span>${euro(total(items)-amount)}</span></div>`;
    }
    // Each optional service is billed once for this excursion, even across cart lines.
    function bookingItems(){
      const seen=new Set();
      return cartRead().map(it=>({...it,extras:(it.extras||[]).filter(extra=>{
        if(extra.byRate)return true;
        const key=it.slug+'|'+extra.key;
        if(seen.has(key))return false;
        seen.add(key);return true;
      })}));
    }
    function renderCart(message=""){
      const items=bookingItems();
      if(!items.length){setStep(0);body.innerHTML=warn(message)+emptyHtml;return}
      setStep(1);
      const ready=!!settings&&Object.keys(settings.methods).length>0;
      body.innerHTML=warn(message)+`<div class="co-grid"><ul class="co-items">${items.map((it,i)=>`<li>
        <div class="ci-main"><a href="${e2(it.url)}"><strong>${e2(it.name)}</strong></a><span class="ci-pkg">${e2(it.pkgName)}</span>
        <p class="ci-meta">${e2(C.when)}: ${e2(it.dateLabel)}</p>
        <ul class="ci-pax">${[...it.pax,...(it.extras||[])].map(p=>`<li>${e2(p.qty)} × ${e2(p.label)} <b>${money(p.qty*p.price)}</b></li>`).join("")}</ul></div>
        <div class="ci-side"><b>${money(itemTotal(it))}</b><button type="button" class="link" data-remove="${i}">${e2(C.remove)}</button></div></li>`).join("")}</ul>
        <aside class="co-sum"><h2>${e2(C.summary)}</h2>${summary(items)}
        ${ready?`<button class="btn block" data-go-details>${e2(C.continue)}</button><p class="co-note">${e2(C.payNote)}</p>`:warn(T.notReady)}
        ${ready&&settings.methods[gateway]!=="live"?warn(T.test):""}</aside></div>`;
    }
    function renderDetails(){
      const items=bookingItems();if(!items.length)return renderCart();
      setStep(2);
      if(settings.preview)customer={name:tr("Test traveller","Viajero de prueba","Testreisender"),email:"demo@example.invalid",phone:"000000000"};
      const inputs=[["name","name"],["phone","tel"],["email","email"],["hotel","off"],["pickup","off"]];

      body.innerHTML=`<form class="co-details pay-details">
        <div><h2>${e2(C.details)}</h2><div class="co-grid2">
        ${inputs.map(([name,auto],i)=>`<label class="${i===4?"full":""}"><span>${e2(C[name])}${i<3?" *":""}</span><input name="${name}" type="${name==="email"?"email":name==="phone"?"tel":"text"}" ${i<3?"required":""} autocomplete="${auto}" maxlength="${[160,60,190,190,190][i]}" value="${e2(customer[name])}" placeholder="${name==="hotel"?e2(C.hotelPh):""}"></label>`).join("")}
        <label class="full"><span>${e2(C.notes)}</span><textarea name="notes" rows="3" maxlength="2000" placeholder="${e2(C.notesPh)}">${e2(customer.notes)}</textarea></label>
        </div><button type="button" class="link pay-back" data-back>← ${e2(C.backToCart)}</button></div>
        <aside class="co-sum"><h2>${T.title}</h2>

        <div data-summary>${summary(items)}</div><div class="pay-methods">
        ${Object.keys(settings.methods).map(k=>`<label><input type="radio" name="gateway" value="${k}" ${gateway===k?"checked":""}><span>${k==="stripe"?T.card:"PayPal"}</span><b class="${k}">${k==="stripe"?"stripe":"PayPal"}</b></label>`).join("")}</div>
        <div data-test></div><button type="submit" class="btn block"></button><p class="co-note">${e2(C.payNote)}</p></aside></form>`;
      if(settings.preview){
        const form=$("form.pay-details",body);
        form.autocomplete="off";
        for(const field of form.querySelectorAll(".co-grid2 input,textarea"))field.readOnly=true;
        form.querySelector(".co-grid2").insertAdjacentHTML("beforebegin",warn(tr("Demo with sample details. No personal data needed.","Demostración con datos ficticios. No necesitas introducir datos personales.","Demo mit Beispieldaten. Keine persönlichen Angaben erforderlich.")));
      }
      const update=()=>{
        gateway=$("[name=gateway]:checked",body).value;
        const mode=settings.methods[gateway];
        $("[data-test]",body).innerHTML=mode==="live"?"":warn(T.test);
        $("[data-summary]",body).innerHTML=summary(items);
        $("button[type=submit]",body).textContent=(mode==="demo"?T.demo:C.place)+" · "+euro(due(items));
      };
      $("form",body).onchange=update;update();
    }
    function paid(p){
      if(p.mode==="live"&&p.state==="paid")window.tdPurchase?.(p);
      setStep(3);clearTimeout(timer);
      if(attempt){
        const ids=new Set(attempt.ids);
        cartWrite(cartRead().filter(it=>!ids.has(cartId(it))));
        if(current()?.token===attempt.token)forget();
        attempt=null;
      }
      body.innerHTML=`<div class="co-done"><div class="co-tick">✓</div>
        <h2>${e2(p.mode==="live"?C.okTitle:T.done)}</h2>
        <p class="co-ref">${e2(C.ref)}: <b>${e2(p.reference)}</b></p>
        ${p.mode!=="live"?warn(T.test):""}
        <div class="pay-receipt">${p.items.map(it=>`<p><strong>${e2(it.name)}</strong><br>${e2(it.dateLabel)} · ${e2(it.pkgName)}<br>${[...it.pax,...(it.extras||[])].map(r=>e2(r.qty+" × "+r.label)).join(" · ")}</p>`).join("")}
        <p>${p.gateway==="stripe"?"Stripe":"PayPal"} · ${p.mode==="demo"?T.demo:T.paid} <b>${euro(p.amount)}</b><br>${e2(C.balance)} <b>${euro(p.total-p.amount)}</b></p></div>
        <div class="co-cta"><button type="button" class="btn" data-print>${e2(C.download)}</button><a class="btn ghost" href="${e2(TD.book)}">${e2(C.newBooking)}</a></div></div>`;
    }
    function pending(p,err=""){
      const demo=p?.mode==="demo",review=p?.state==="review";
      body.innerHTML=`<div class="co-done"><h2>${e2(review?T.review:demo?T.test:err||T.problem)}</h2>
      ${p?`<p>${e2(p.reference)} · ${p.gateway==="stripe"?"Stripe":"PayPal"} · ${euro(p.amount)}</p>`:""}
      ${review?"":`<div class="co-cta">${demo?`<button class="btn" data-demo>${T.demo}</button>`:`<button class="btn" data-check>${T.retry}</button>`}
      ${p?.url?`<a class="btn" rel="noreferrer" href="${e2(p.url)}">${T.resume}</a>`:""}
      ${!p||["open","creating"].includes(p.state)?`<button class="btn ghost" data-cancel>${T.cancel}</button>`:""}</div>`}</div>`;
    }
    async function perform(action,extra={},poll=0){
      if(busy||!attempt)return;
      busy=true;clearTimeout(timer);
      const submit=$("button[type=submit]",body);if(submit)submit.disabled=true;
      body.innerHTML=`<p class="pay-warning" role="status">${T.wait}</p>`;
      try{
        const p=await call({action,attempt:attempt.token,...extra});
        if(p.state==="paid")return paid(p);
        if(["cancelled","expired","failed"].includes(p.state)){forget();attempt=null;return renderCart(T.cancelled)}
        if(action==="start"&&p.url){location.assign(p.url);return}
        pending(p);
        if(poll>0&&["open","capturing"].includes(p.state)&&p.mode!=="demo")timer=setTimeout(()=>perform("status",{},poll-1),2500);
      }catch(err){
        if(err.status===404||action==="start"&&err.status===422&&err.message!=="attempt_used"){
          forget();attempt=null;return renderCart(err.message==="allocation_required"?T.unavailable:T.invalid);
        }
        pending(null,T.problem);
      }finally{busy=false}
    }
    body.addEventListener("click",ev=>{
      const b=ev.target.closest("button");if(!b||busy)return;
      if(b.hasAttribute("data-remove")){const list=cartRead();list.splice(Number(b.dataset.remove),1);cartWrite(list);renderCart()}
      if(b.hasAttribute("data-go-details")){window.tdMeasure?.("begin_checkout",bookingItems());renderDetails()}
      if(b.hasAttribute("data-back")){customer=Object.fromEntries(new FormData($("form",body)));renderCart()}
      if(b.hasAttribute("data-check"))perform("status",{},2);
      if(b.hasAttribute("data-demo"))perform("simulate");
      if(b.hasAttribute("data-cancel"))perform("cancel");
      if(b.hasAttribute("data-print"))window.print();
    });
    body.addEventListener("submit",async ev=>{
      ev.preventDefault();if(busy)return;
      const form=new FormData(ev.target);
      customer=Object.fromEntries(["name","email","phone","pickup","notes","hotel"].map(k=>[k,String(form.get(k)||"").trim()]));
      if(!customer.name||!customer.email||!customer.phone)return toast(C.required);
      const items=bookingItems();if(!items.length)return renderCart();
      if(current()){attempt=current();return perform("status")}
      const token=Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,"0")).join("");
      attempt={token,ids:items.map(cartId)};
      try{localStorage.setItem(storage,JSON.stringify(attempt))}catch{attempt=null;return toast(T.readOnly)}
      const data={items,lang:TD.lang,customer:settings.preview?undefined:customer,currency:"EUR",charge,gateway,mode:settings.methods[gateway],total:total(items)/100,deposit:advance(items)/100,amount:due(items)};
      await perform("start",data);
    });
    try{settings=await call();gateway=Object.keys(settings.methods)[0];charge="deposit"}
    catch{settings=null}
    const back=new URLSearchParams(location.search);
    if(back.has("order"))history.replaceState(null,"",location.pathname);
    if(attempt)await perform(back.get("result")==="cancel"?"cancel":"status",{returnOrder:back.get("order")||""},3);
    else renderCart(back.has("order")?T.problem:"");
    window.addEventListener("pageshow",e=>{if(e.persisted){attempt=current();if(attempt)perform("status");else renderCart()}});
  })();

  // ---- assistant ----
  const chat = $("#td-chat");
  const fab = $("#td-chat-open");
  if (!chat || !fab) return;
  const log = $(".chat-log", chat);
  const form = $(".chat-form", chat);
  const input = $("input", form);
  const convo = [];
  let catalog = null;
  let aiAvailable = true;

  const store = {
    get() {
      try { return JSON.parse(sessionStorage.getItem("td_chat") || "[]"); } catch { return []; }
    },
    set(v) {
      try { sessionStorage.setItem("td_chat", JSON.stringify(v.slice(-20))); } catch {}
    },
  };

  const openChat = () => {
    chat.hidden = false;
    fab.hidden = true;
    input.focus();
    if (!catalog) fetch(TD.data).then((r) => r.json()).then((d) => (catalog = d)).catch(() => {});
  };
  fab.addEventListener("click", openChat);
  $(".chat-x", chat).addEventListener("click", () => {
    chat.hidden = true;
    fab.hidden = false;
  });

  const addMsg = (who, text) => {
    const div = document.createElement("div");
    div.className = `msg ${who}`;
    div.textContent = text;
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
    return div;
  };
  const addCards = (slugs) => {
    if (!catalog || !slugs?.length) return;
    const box = document.createElement("div");
    box.className = "msg-cards";
    for (const s of slugs) {
      const t = catalog.tours.find((x) => x.slug === s);
      if (!t) continue;
      const a = document.createElement("a");
      a.className = "mini";
      a.href = t.url;
      a.innerHTML = `<span></span><strong></strong>`;
      a.querySelector("span").textContent = t.name;
      const small = document.createElement("small");
      small.textContent = `${t.duration} · ${t.catName}`;
      a.querySelector("span").appendChild(small);
      a.querySelector("strong").textContent = `${ES ? "Desde" : "From"} ${t.priceLabel}`;
      box.appendChild(a);
    }
    log.appendChild(box);
    log.scrollTop = log.scrollHeight;
  };

  // Restore the conversation within this browser tab.
  for (const m of store.get()) {
    convo.push(m);
    addMsg(m.role === "user" ? "user" : "bot", m.content);
  }

  async function askAI() {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 30000);
    try {
      const r = await fetch(TD.api, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ lang: TD.lang, messages: convo.slice(-12) }),
        signal: ctrl.signal,
      });
      if (!r.ok) throw new Error(String(r.status));
      return await r.json();
    } finally {
      clearTimeout(timer);
    }
  }

  // Instant local recommender: works offline and when the AI endpoint isn't deployed.
  function localAnswer(text) {
    const q = text.toLowerCase();
    const rules = [
      [/barco|boat|catamar|crucero(?! ?ist)|cruise(?! ?(ship|passenger))|sail|velero|dolphin|delf/, { cat: "boat-trips" }],
      [/buggy|off.?road|todoterreno|polaris|can.?am/, { cat: "buggy-tours" }],
      [/bus|autob|coach|volcan|timanfaya|cave|cueva|jameos|grand tour|highlight/, { cat: "bus-tours" }],
      [/jet ?ski|moto de agua|parasail|parascend|water ?sport|acu[aá]tic|banana|donut/, { cat: "water-sports" }],
      [/submarin|dive|buceo|bautismo|snorkel/, { cat: "underwater" }],
      [/rancho|texas|water ?park|aqualava|aquapark|parque acu|sea ?lion|le[oó]n marino/, { cat: "parks" }],
      [/night|show|dinner|cena|noche|espect[aá]culo|drag|western/, { cat: "nightlife" }],
      [/private|privad|charter|alquiler de barco|boat hire/, { cat: "private" }],
      [/whale|ballena/, { cat: "boat-trips" }],
      [/fuerteventura|corralejo|ferry/, { cat: "ferries-islands" }],
      [/pack|deal|discount|descuento|oferta|ahorr|save/, { tag: "pack" }],
      [/kid|child|family|famil|niñ|bebe|beb[eé]|toddler/, { tag: "family" }],
      [/couple|romantic|pareja|rom[aá]ntic|honeymoon|luna de miel/, { tag: "couples" }],
      [/wind|rain|viento|lluvia|cancel/, { tag: "rainy-day" }],
      [/adrenal|adventure|aventura|extreme/, { tag: "adventure" }],
      [/graciosa/, { place: 296 }],
      [/lobos/, { place: 321 }],
      [/market|mercadillo|teguise market/, { place: 317 }],
      [/timanfaya|volcan/, { place: 319 }],
      [/papagayo/, { place: 314 }],
    ];
    const want = { cats: new Set(), tags: new Set(), places: new Set() };
    for (const [re, v] of rules) if (re.test(q)) {
      if (v.cat) want.cats.add(v.cat);
      if (v.tag) want.tags.add(v.tag);
      if (v.place) want.places.add(v.place);
    }
    const m = q.match(/(?:under|below|less than|max|menos de|hasta|por debajo de)?\s*€?\s*(\d{2,3})\s*(?:€|eur|euros?)?/);
    const max = m && /under|below|less|max|menos|hasta|debajo|€|eur/.test(q) ? Number(m[1]) : null;
    const resort = catalog?.resorts.find((r) => q.includes(r.name.toLowerCase()));
    const cruise = /cruise (ship|passenger)|crucerist|vengo en crucero|on a cruise|cruise port|en crucero/.test(q);

    const tours = catalog?.tours || [];
    const scored = tours
      .filter((t) => !max || t.price <= max)
      .map((t) => {
        let s = 0;
        if (t.cats.some((c) => want.cats.has(c))) s += 3;
        for (const tag of want.tags) if (t.tags.includes(tag)) s += 2;
        for (const p of want.places) if (t.destinations.includes(p)) s += 4;
        if (resort?.picks.includes(t.slug)) s += 1.5;
        if (resort && !t.resorts.includes(resort.slug)) s -= 2;
        if (cruise && t.hours && t.hours <= 5 && t.cat === "bus-tours") s += 4;
        return [s, t];
      })
      .sort((a, b) => b[0] - a[0] || a[1].price - b[1].price);
    const anyMatch = scored.length && scored[0][0] > 0;
    const top = (anyMatch ? scored.filter(([s]) => s > 0) : scored.filter(([, t]) => tours.indexOf(t) < 3)).slice(0, 3).map(([, t]) => t.slug);

    let reply;
    if (!tours.length) reply = ES ? "Ahora mismo no puedo cargar el catálogo. Escríbenos por WhatsApp y te ayudamos al momento." : "I can't load the catalogue right now. Message us on WhatsApp and we'll help you straight away.";
    else if (cruise) reply = ES ? "Para una escala de crucero recomendamos excursiones de medio día (unas 5 horas). Dinos tu hora de embarque por WhatsApp y confirmamos que encaja:" : "For a cruise stop we recommend half-day tours (about 5 hours). Send us your all-aboard time on WhatsApp and we'll confirm it fits:";
    else if (anyMatch) reply = ES ? `Estas son mis recomendaciones${max ? ` por menos de ${max} €` : ""}${resort ? ` si te alojas en ${resort.name}` : ""}:` : `Here are my top picks${max ? ` under €${max}` : ""}${resort ? ` for guests staying in ${resort.name}` : ""}:`;
    else reply = ES ? "Estas son las tres excursiones más populares. Cuéntame con quién viajas o qué te apetece y afino la recomendación:" : "These are our three most popular excursions. Tell me who you're travelling with or what you fancy and I'll narrow it down:";
    if (resort) reply += ES ? `\n\nTenemos oficina en ${resort.name} por si prefieres reservar en persona.` : `\n\nWe also have an office in ${resort.name} if you'd rather book in person.`;
    return { reply, tours: top };
  }

  async function send(text) {
    text = text.trim();
    if (!text) return;
    addMsg("user", text);
    convo.push({ role: "user", content: text });
    input.value = "";
    const typing = addMsg("bot typing", ES ? "Escribiendo…" : "Typing…");
    if (!catalog) {
      try { catalog = await (await fetch(TD.data)).json(); } catch {}
    }
    let res = null;
    if (aiAvailable) {
      try {
        res = await askAI();
      } catch {
        aiAvailable = false; // endpoint missing or failing: use the local recommender for the rest of the visit
      }
    }
    if (!res?.reply) res = localAnswer(text);
    typing.remove();
    addMsg("bot", res.reply);
    addCards(res.tours);
    if (res.handoff) {
      const a = document.createElement("a");
      a.className = "btn wa small";
      a.href = `https://wa.me/${TD.wa}`;
      a.target = "_blank";
      a.rel = "noopener";
      a.textContent = ES ? "Continuar por WhatsApp" : "Continue on WhatsApp";
      log.appendChild(a);
    }
    convo.push({ role: "assistant", content: res.reply });
    store.set(convo);
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    send(input.value);
  });
  $$(".chat-chips button", chat).forEach((b) => b.addEventListener("click", () => send(b.textContent)));
})();

// Discount banner: remember dismissal per code, so a new code shows again.
(function () {
  var bar = document.querySelector(".promo-bar");
  if (!bar) return;
  var key = "td_promo_" + (bar.getAttribute("data-promo") || "");
  try { if (localStorage.getItem(key)) bar.hidden = true; } catch (e) {}
  var x = bar.querySelector("[data-promo-x]");
  if (x) x.addEventListener("click", function () { bar.hidden = true; try { localStorage.setItem(key, "1"); } catch (e) {} });
})();
