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
  const itemTotal = (it) => (it.pax || []).reduce((s, p) => s + p.qty * p.price, 0);
  const paintCartBadge = () => {
    const n = cartUnits();
    $$("[data-cart-count]").forEach((b) => { b.textContent = n; b.hidden = !n; });
  };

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
  addEventListener("scroll", () => head?.classList.toggle("scrolled", scrollY > 10), { passive: true });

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
    const amount = payment.type === "percent" ? total * payment.value / 100
      : payment.type === "per-traveller" ? payment.value * travellers : payment.value;
    return Math.round(Math.min(total, amount) * 100) / 100;
  };

  // ---- booking panel: per-package departures, travellers, total and deposit ----
  const bk = $(".bk");
  if (bk) {
    const t = JSON.parse(bk.dataset.i18n);
    const pkgSel = $('select[name="pkg"]', bk);
    const dateSel = $('select[name="date"]', bk);
    const total = $(".bk-total", bk);
    const wa = $("[data-wa]", bk);
    const payment = JSON.parse(bk.dataset.payment || "null");
    const first = $(".bk-row", bk);
    if (first) window.tdMeasure?.("view_item", [{ id: bk.dataset.trip, name: bk.dataset.name,
      pkgName: $(".bk-pax", bk).dataset.name, pax: [{ label: first.dataset.label, price: first.dataset.original, qty: 1 }] }]);
    const addBtn = $("[data-book]", bk);
    const pkgIndex = () => (pkgSel ? Number(pkgSel.value) : 0);
    const paxBox = () => $(`.bk-pax[data-pkg="${pkgIndex()}"]`, bk);
    let avail = null;
    let departures = new Map();
    bk.classList.add("ready");

    const fillDates = () => {
      if (!avail) return;
      const pkgId = paxBox()?.dataset.id;
      const dates = avail.packages.find((pkg) => String(pkg.id) === pkgId)?.dates || [];
      const fields = new Intl.DateTimeFormat("en-GB", { timeZone: avail.timezone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
      const local = Object.fromEntries(fields.map(({ type, value }) => [type, value]));
      const start = new Date(Date.UTC(+local.year, +local.month - 1, +local.day));
      const days = avail.cutoff?.unit === "days" ? Number(avail.cutoff.period) : 0;
      const today = start.toISOString().slice(0, 10);
      start.setUTCDate(start.getUTCDate() + days);
      const earliest = start.toISOString().slice(0, 10);
      const now = `${local.hour}:${local.minute}`;
      departures = new Map();
      dateSel.replaceChildren();
      for (const day of dates) {
        if (day.date < earliest || day.seatsLeft === 0 || /closed|unavailable|sold.out|cancelled/i.test(day.status || "")) continue;
        const label = new Date(`${day.date}T12:00:00`).toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short", year: "numeric" });
        const slots = day.times.length ? day.times : [{ start: null, end: null, seatsLeft: null }];
        for (const slot of slots) {
          if (slot.seatsLeft === 0 || (day.date === today && slot.start && slot.start <= now)) continue;
          const value = slot.start ? `${day.date}T${slot.start}` : day.date;
          const text = slot.start ? `${label} · ${slot.start}${slot.end ? `–${slot.end}` : ""}` : label;
          departures.set(value, { ...day, start: slot.start, end: slot.end, seatsLeft: slot.seatsLeft ?? day.seatsLeft });
          dateSel.add(new Option(text, value));
        }
      }
      dateSel.prepend(new Option(departures.size ? t.pickDate : t.noDates, "", true, true));
      dateSel.disabled = !departures.size;
    };

    const quote = () => {
      const departure = departures.get(dateSel.value);
      const box = paxBox();
      const rows = $$(".bk-row", box).map((row) => {
        const { category, label, original, min, required, groups } = row.dataset;
        const qty = Number($("output", row).textContent) || 0;
        const fare = departure?.prices.find((entry) => String(entry.id) === category);
        const bands = fare?.groups ?? JSON.parse(groups);
        const band = bands?.find((entry) => qty >= Number(entry.from || 1) && (!entry.to || qty <= Number(entry.to)));
        const price = Number(band?.price ?? fare?.price ?? original);
        $("b", row).textContent = money(price);
        return { category, label, qty, price, seatsLeft: fare?.seatsLeft, belowMin: (qty > 0 || required === "1") && qty < Number(min) };
      });
      const units = rows.reduce((sum, row) => sum + row.qty, 0);
      const total = rows.reduce((sum, row) => sum + Math.round(row.qty * row.price * 100), 0) / 100;
      const over = units > (departure?.seatsLeft ?? Infinity) || rows.some((row) => row.qty > (row.seatsLeft ?? Infinity));
      const belowMin = units < Number(box.dataset.min) || rows.some((row) => row.belowMin);
      const pax = rows.filter((row) => row.qty > 0).map(({ category, label, qty, price }) => ({ category, label, qty, price }));
      return { departure, box, units, total, over, belowMin, pax };
    };

    const update = () => {
      $$(".bk-pax", bk).forEach((b, i) => (b.hidden = i !== pkgIndex()));
      const { departure, box, units, total: sum, over, belowMin, pax } = quote();
      const amount = depositFor(payment, sum, units);
      total.textContent = units ? `${t.total}: ${money(sum)}${amount ? ` · ${t.depositToday}: ${money(amount)} · ${money(sum - amount)} ${t.onDay}` : ""}` : "";
      if (addBtn) {
        const disabled = !departure || !units || over || belowMin;
        addBtn.classList.toggle("disabled", disabled);
        addBtn.setAttribute("aria-disabled", String(disabled));
        addBtn.title = over ? t.soldOut : belowMin ? t.min : !departure ? (dateSel.disabled ? t.noDates : t.pickFirst) : "";
      }
      const date = departure ? dateSel.selectedOptions[0].textContent : "";
      const opt = box.dataset.name;
      const name = bk.dataset.name;
      const parts = pax.map((row) => `${row.qty} × ${row.label}`).join(", ");
      const msg = ES
        ? `¡Hola! Quiero consultar la reserva de "${name}"${date ? ` el ${date}` : ""}${opt ? ` (${opt})` : ""}${parts ? `: ${parts}` : ""}.`
        : `Hi! I'd like to enquire about booking "${name}"${date ? ` on ${date}` : ""}${opt ? ` (${opt})` : ""}${parts ? `: ${parts}` : ""}.`;
      wa.href = `https://wa.me/${TD.wa}?text=${encodeURIComponent(msg)}`;
    };

    // Add to booking → cart (localStorage) → booking page.
    addBtn?.addEventListener("click", (e) => {
      e.preventDefault();
      const { departure, box, units, over, belowMin, pax } = quote();
      if (!departure || !units) return toast(dateSel.disabled ? t.noDates : t.pickFirst);
      if (over) return toast(t.soldOut);
      if (belowMin) return toast(t.min);
      const item = {
        id: bk.dataset.trip, slug: bk.dataset.slug, name: bk.dataset.name, url: bk.dataset.url,
        unit: bk.dataset.unit || "", payment, pkgId: box.dataset.id, pkgName: box.dataset.name,
        date: departure.date, time: departure.start, dateLabel: dateSel.selectedOptions[0].textContent, pax,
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
    pkgSel?.addEventListener("change", () => {
      fillDates();
      update();
    });
    dateSel.addEventListener("change", update);
    fetch(`${TD.avail || "/data/availability/"}${bk.dataset.trip}.json`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d) => {
        avail = d;
        fillDates();
        update();
      })
      .catch(() => {
        dateSel.replaceChildren(new Option(t.noDates, ""));
        update();
      });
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

  // ---- booking cart + checkout (on-site, request-and-confirm) ----
  (() => {
    const mount = $("#cart-app");
    if (!mount) return;
    const C = TD.cart || {};
    const wa = mount.dataset.wa || TD.wa;
    const body = $(".co-body", mount);
    const stepsEl = $(".co-steps", mount);
    const emptyHtml = body.innerHTML; // server-rendered empty state (keeps the correct tours link)
    const e2 = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    let customer = {};
    let lastBooking = null;

    const depositOf = (it) => depositFor(it.payment ?? { type: "percent", value: Number(it.deposit) || 0 }, itemTotal(it), it.pax.reduce((sum, row) => sum + row.qty, 0));
    const grand = (items) => items.reduce((s, it) => s + itemTotal(it), 0);
    const depositSum = (items) => items.reduce((s, it) => s + depositOf(it), 0);
    const setStep = (n) => { if (stepsEl) { stepsEl.hidden = false; $$("li", stepsEl).forEach((li) => li.classList.toggle("on", Number(li.dataset.step) <= n)); } };
    const makeRef = () => { const d = new Date(), p = (n) => String(n).padStart(2, "0"); return `TD-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`; };

    const bookingText = (items, ref) => {
      const head = ES ? `Reserva ${ref}` : TD.lang === "de" ? `Buchung ${ref}` : `Booking ${ref}`;
      const lines = items.map((it) => {
        const pax = it.pax.map((p) => `${p.qty}×${p.label} (${money(p.price)})`).join(", ");
        return `• ${it.name}${it.pkgName ? ` [${it.pkgName}]` : ""}\n  ${C.when}: ${it.dateLabel || "—"}\n  ${C.travellers}: ${pax}\n  ${C.total}: ${money(itemTotal(it))}`;
      }).join("\n");
      const out = [head, lines, `${C.total}: ${money(grand(items))} · ${C.depositNow}: ${money(depositSum(items))}`, `${C.lead}: ${customer.name} · ${customer.phone} · ${customer.email}`];
      if (customer.hotel) out.push(`${C.hotel}: ${customer.hotel}`);
      if (customer.pickup) out.push(`${C.pickup}: ${customer.pickup}`);
      if (customer.notes) out.push(`${C.notes} ${customer.notes}`);
      return out.join("\n");
    };

    const renderCart = () => {
      const items = cartRead();
      if (!items.length) { body.innerHTML = emptyHtml; if (stepsEl) stepsEl.hidden = true; return; }
      setStep(1);
      body.innerHTML = `<div class="co-grid">
        <ul class="co-items">${items.map((it, i) => `<li>
          <div class="ci-main"><a href="${e2(it.url)}"><strong>${e2(it.name)}</strong></a>${it.pkgName ? `<span class="ci-pkg">${e2(it.pkgName)}</span>` : ""}
            <p class="ci-meta">${e2(C.when)}: ${e2(it.dateLabel || "—")}</p>
            <ul class="ci-pax">${it.pax.map((p) => `<li>${p.qty} × ${e2(p.label)} <b>${money(p.qty * p.price)}</b></li>`).join("")}</ul></div>
          <div class="ci-side"><b>${money(itemTotal(it))}</b><button type="button" class="link" data-remove="${i}">${e2(C.remove)}</button></div></li>`).join("")}</ul>
        <aside class="co-sum"><h2>${e2(C.summary)}</h2>
          <div class="row"><span>${e2(C.total)}</span><b>${money(grand(items))}</b></div>
          <div class="row"><span>${e2(C.depositNow)}</span><b>${money(depositSum(items))}</b></div>
          <div class="row muted"><span>${e2(C.balance)}</span><span>${money(grand(items) - depositSum(items))}</span></div>
          <button type="button" class="btn block" data-go-details>${e2(C.continue)}</button>
          <p class="co-note">${e2(C.payNote)}</p></aside></div>`;
    };

    const renderDetails = () => {
      const items = cartRead();
      if (!items.length) return renderCart();
      setStep(2);
      body.innerHTML = `<form class="co-details" novalidate>
        <div class="co-grid2">
          <label><span>${e2(C.name)} *</span><input name="name" required autocomplete="name" value="${e2(customer.name || "")}"></label>
          <label><span>${e2(C.phone)} *</span><input name="phone" required autocomplete="tel" inputmode="tel" value="${e2(customer.phone || "")}"></label>
          <label><span>${e2(C.email)} *</span><input name="email" type="email" required autocomplete="email" value="${e2(customer.email || "")}"></label>
          <label><span>${e2(C.hotel)}</span><input name="hotel" placeholder="${e2(C.hotelPh)}" value="${e2(customer.hotel || "")}"></label>
          <label class="full"><span>${e2(C.pickup)}</span><input name="pickup" value="${e2(customer.pickup || "")}"></label>
          <label class="full"><span>${e2(C.notes)}</span><textarea name="notes" rows="3" placeholder="${e2(C.notesPh)}">${e2(customer.notes || "")}</textarea></label>
        </div>
        <div class="co-actions"><button type="button" class="btn ghost" data-back>${e2(C.backToCart)}</button><button type="submit" class="btn">${e2(C.place)}</button></div>
        <p class="co-note">${e2(C.payNote)}</p></form>`;
    };

    const renderDone = (ref, items) => {
      setStep(3);
      const text = bookingText(items, ref);
      const subject = ES ? `Reserva ${ref}` : TD.lang === "de" ? `Buchung ${ref}` : `Booking ${ref}`;
      const waHref = `https://wa.me/${wa}?text=${encodeURIComponent(text)}`;
      const mailHref = `mailto:${TD.email || ""}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
      body.innerHTML = `<div class="co-done"><div class="co-tick" aria-hidden="true">✓</div>
        <h2>${e2(C.okTitle)}</h2><p class="co-ref">${e2(C.ref)}: <b>${e2(ref)}</b></p><p class="lead">${e2(C.okLead)}</p>
        <p class="co-cta"><button type="button" class="btn wa" data-send-wa>${e2(C.waSend)}</button><button type="button" class="btn ghost" data-send-mail>${e2(C.emailSend)}</button><button type="button" class="btn ghost" data-download>${e2(C.download)}</button></p>
        <p><a class="link" data-new href="${TD.book}">${e2(C.newBooking)}</a></p></div>`;
      // Avoid exposing customer details in links collected by automatic outbound click tracking.
      $("[data-send-wa]", body).onclick = () => window.open(waHref, "_blank", "noopener,noreferrer");
      $("[data-send-mail]", body).onclick = () => { location.href = mailHref; };
    };

    body.addEventListener("click", (e) => {
      const rm = e.target.closest("[data-remove]");
      if (rm) { const c = cartRead(); c.splice(Number(rm.dataset.remove), 1); cartWrite(c); renderCart(); return; }
      if (e.target.closest("[data-go-details]")) {
        const items = cartRead();
        if (items.length) window.tdMeasure?.("begin_checkout", items);
        return renderDetails();
      }
      if (e.target.closest("[data-back]")) return renderCart();
      if (e.target.closest("[data-new]")) { renderCart(); return; }
      if (e.target.closest("[data-download]") && lastBooking) {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([JSON.stringify(lastBooking, null, 2)], { type: "application/json" }));
        a.download = `${lastBooking.ref}.json`;
        a.click();
      }
    });

    body.addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target;
      customer = { name: f.name.value.trim(), phone: f.phone.value.trim(), email: f.email.value.trim(), hotel: f.hotel.value.trim(), pickup: f.pickup.value.trim(), notes: f.notes.value.trim() };
      if (!customer.name || !customer.phone || !customer.email) return toast(C.required);
      if (!f.reportValidity()) return;
      const items = cartRead();
      if (!items.length) return renderCart();
      let ref = makeRef();
      const booking = { ref, lang: TD.lang, createdAt: new Date().toISOString(), customer, items, total: grand(items), deposit: depositSum(items), currency: "EUR" };
      // Save to the server (booking database + automatic emails). If the backend isn't
      // deployed/reachable, fall back silently to the WhatsApp/email/JSON hand-off below.
      const sendBtn = f.querySelector('button[type="submit"]');
      if (sendBtn) sendBtn.disabled = true;
      try {
        const r = await fetch("/api/book.php", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(booking) });
        if (r.status === 422) {
          if (sendBtn) sendBtn.disabled = false;
          toast(ES ? "Revisa los datos, la fecha y el precio de la excursión." : TD.lang === "de" ? "Bitte prüfe Angaben, Datum und Preis." : "Check your details, date and current excursion price.");
          return renderCart();
        }
        if (r.ok) { const d = await r.json(); if (d && d.ok && d.reference) { ref = d.reference; booking.ref = ref; booking.saved = true; } }
      } catch (_) { /* backend not available yet — keep client reference + manual hand-off */ }
      lastBooking = booking;
      if (booking.saved) {
        cartWrite([]);
        window.tdMeasure?.("generate_lead", items);
      }
      renderDone(ref, items);
      if (!booking.saved) {
        $(".co-tick", body).remove();
        $("h2", body).textContent = ES ? "Envío sin confirmar" : TD.lang === "de" ? "Versand nicht bestätigt" : "Submission not confirmed";
        $(".lead", body).textContent = ES ? "Contacta por WhatsApp o correo con esta referencia para comprobar la solicitud. No se ha realizado ningún cobro." : TD.lang === "de" ? "Bitte prüfe deine Anfrage mit dieser Referenz per WhatsApp oder E-Mail. Es wurde nichts abgebucht." : "Check your request by WhatsApp or email using this reference. No payment has been taken.";
      }
      mount.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    renderCart();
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
