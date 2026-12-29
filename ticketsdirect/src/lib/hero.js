// Inlined immediately after the home hero, before the browser paints the first trip.
(() => {
  const hero = document.currentScript.previousElementSibling;
  const slides = [...hero.querySelectorAll(".experience")];
  const controls = hero.querySelector(".experience-controls");
  const rail = controls.querySelector(".experience-list");
  const buttons = [...rail.children];
  const key = "td_last_experience";
  let current = 0;
  let storage;
  for (const name of ["localStorage", "sessionStorage"]) {
    try {
      const previous = window[name].getItem(key);
      current = (slides.findIndex(s => s.dataset.slug === previous) + 1) % slides.length;
      window[name].setItem(key, slides[current].dataset.slug);
      storage = window[name];
      break;
    } catch { /* Private browsing may disable storage. */ }
  }
  if (!storage) current = ((history.state?.experience ?? -1) + 1) % slides.length;

  function show(index) {
    current = (index + slides.length) % slides.length;
    const active = slides[current];
    const image = active.querySelector("img");
    if (!image.hasAttribute("src")) image.src = active.dataset.src;
    slides.forEach((s, i) => {
      s.hidden = i !== current;
      buttons[i].setAttribute("aria-pressed", i === current);
    });
    try {
      if (storage) storage.setItem(key, active.dataset.slug);
      else history.replaceState({ ...history.state, experience: current }, "");
    } catch {}
    centreButton();
  }

  function centreButton() {
    const button = buttons[current];
    rail.scrollLeft = button.offsetLeft + (button.offsetWidth - rail.clientWidth) / 2;
  }
  controls.hidden = false;
  show(current);
  if ("ResizeObserver" in window) new ResizeObserver(centreButton).observe(rail);
  // Keep both floating actions clear of the selector on short screens.
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(([entry]) => {
      hero.classList.toggle("controls-at-edge", entry.intersectionRatio < 1 && entry.boundingClientRect.top > 0);
    }, { rootMargin: "0px 0px -132px 0px", threshold: [0, 1] });
    observer.observe(controls);
  }
  controls.addEventListener("click", e => {
    const button = e.target.closest("button");
    if (button) show(button.dataset.step ? current + Number(button.dataset.step) : buttons.indexOf(button));
  });
  rail.addEventListener("keydown", e => {
    const start = buttons.indexOf(e.target);
    const target = { ArrowRight: start + 1, ArrowLeft: start - 1, Home: 0, End: slides.length - 1 }[e.key];
    if (target === undefined) return;
    e.preventDefault();
    show(target);
    buttons[current].focus({ preventScroll: true });
  });

  // Let the browser handle vertical page scrolling and horizontal scrolling of the selector.
  const stage = hero.querySelector(".experience-stage");
  let start;
  stage.addEventListener("touchstart", e => {
    start = e.touches.length === 1 && !e.target.closest("a") ? e.touches[0] : null;
  }, { passive: true });
  stage.addEventListener("touchend", e => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > Math.max(50, Math.abs(dy) * 1.5)) show(current + (dx < 0 ? 1 : -1));
    start = null;
  }, { passive: true });
})();
