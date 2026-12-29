// Home page pick-up areas. Only the chosen catalogue ID lives in this tab's session.
(() => {
  const section = document.querySelector("#pickup-areas");
  if (!section) return;
  const buttons = [...section.querySelectorAll("[data-area]")];
  const choices = [...section.querySelectorAll("[data-area-link]")];
  const extra = section.querySelector(".area-other select");
  const results = section.querySelector("#area-results");
  const heading = results.querySelector("h3");
  const grid = results.querySelector(".area-cards");
  const cards = new Map([...grid.children].map(card => [card.dataset.pick, card]));
  // Recalculate the exclusion area when the back-to-top button appears.
  const chat = document.querySelector(".floating-actions");
  if (chat && "IntersectionObserver" in window) {
    let observer;
    const watchControls = () => {
      observer?.disconnect();
      const { top, left } = chat.getBoundingClientRect();
      const overlapping = new Set();
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) overlapping.add(entry.target);
          else overlapping.delete(entry.target);
        }
        section.classList.toggle("controls-at-edge", overlapping.size > 0);
      }, { rootMargin: `-${Math.max(0, top - 4)}px 0px 0px -${Math.max(0, left - 4)}px` });
      for (const card of cards.values()) observer.observe(card.querySelector(".area-book"));
      section.querySelectorAll(".area-actions, .area-other").forEach(el => observer.observe(el));
    };
    watchControls();
    window.addEventListener("resize", watchControls);
    if ("ResizeObserver" in window) new ResizeObserver(watchControls).observe(chat);
  }
  const key = "td_pickup_area";
  let selected;

  function selectArea(id, remember = false) {
    const current = choices.find(a => a.dataset.areaLink === id) || choices[0];
    selected = current.dataset.areaLink;
    for (const button of buttons) button.setAttribute("aria-pressed", String(button.dataset.area === selected));
    for (const link of choices) link.hidden = link !== current;
    extra.value = buttons.some(b => b.dataset.area === selected) ? "" : selected;
    const picks = current.dataset.picks?.split(" ") || [];
    heading.hidden = !picks.length;
    heading.querySelector("span").textContent = current.dataset.name || "";
    grid.hidden = !picks.length;
    grid.replaceChildren(...picks.map(id => {
      const card = cards.get(id);
      card.hidden = false;
      return card;
    }));
    results.querySelector(".area-help").hidden = picks.length > 1;
    if (remember) {
      try { sessionStorage.setItem(key, selected); } catch { /* Storage is optional. */ }
    }
  }

  function restore() {
    let saved;
    try { saved = sessionStorage.getItem(key); } catch { /* Keep the default. */ }
    selectArea(saved || selected);
  }
  restore();
  window.addEventListener("pageshow", event => { if (event.persisted) restore(); });
  for (const b of buttons) b.addEventListener("click", () => selectArea(b.dataset.area, true));
  extra.addEventListener("change", () => selectArea(extra.value, true));

  const dialog = section.querySelector(".area-dialog");
  if (!dialog.showModal) return;
  const areas = dialog.querySelector("select");
  const offices = [...dialog.querySelectorAll("[data-office]")];
  const locate = dialog.querySelector(".locate-office");
  const result = dialog.querySelector(".office-result");
  const messages = JSON.parse(dialog.dataset.messages);
  let request = 0;
  function showOffices() {
    for (const office of offices) office.hidden = areas.value !== "" && office.dataset.office !== areas.value;
  }
  function clearLocation() {
    request++;
    locate.disabled = false;
    result.replaceChildren();
  }
  section.querySelector(".area-locate").addEventListener("click", event => {
    event.preventDefault();
    areas.value = offices.some(o => o.dataset.office === selected) ? selected : areas.options[0].value;
    showOffices();
    dialog.showModal();
    dialog.scrollTop = 0;
  });
  areas.addEventListener("change", () => { clearLocation(); showOffices(); });
  dialog.querySelector(".office-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener("close", clearLocation);

  // Great-circle distance in km. Keep the visitor's coordinates inside the callback.
  function distance(coords, office) {
    const rad = Math.PI / 180;
    const [lat, lon] = office.dataset.coords.split(",").map(Number);
    const a = Math.sin((lat - coords.latitude) * rad / 2) ** 2 +
      Math.cos(coords.latitude * rad) * Math.cos(lat * rad) * Math.sin((lon - coords.longitude) * rad / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(Math.min(1, a)));
  }
  locate.addEventListener("click", () => {
    const token = ++request;
    showOffices();
    const fail = () => {
      if (token !== request) return;
      result.textContent = messages.failed;
      locate.disabled = false;
    };
    if (!navigator.geolocation) return fail();
    locate.disabled = true;
    result.textContent = messages.looking;
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      if (token !== request || !dialog.open) return;
      const [nearest] = offices.map(office => ({ office, km: distance(coords, office) })).sort((a, b) => a.km - b.km);
      const metres = nearest.km < 1;
      const formatted = new Intl.NumberFormat(document.documentElement.lang, {
        style: "unit", unit: metres ? "meter" : "kilometer", maximumFractionDigits: metres ? 0 : 1,
      }).format(metres ? nearest.km * 1000 : nearest.km);
      areas.value = nearest.office.dataset.office;
      showOffices();
      const link = nearest.office.cloneNode(true);
      link.removeAttribute("data-office");
      link.removeAttribute("data-coords");
      nearest.office.hidden = true;
      result.replaceChildren(messages.closest + " · " + formatted, link);
      locate.disabled = false;
    }, fail, { timeout: 10000, maximumAge: 60000 });
  });
})();
