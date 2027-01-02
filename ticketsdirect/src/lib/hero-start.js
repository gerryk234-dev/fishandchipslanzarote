// Select once in the head so the browser can fetch the actual first photo before parsing the carousel.
(() => {
  const script = document.currentScript;
  const slides = JSON.parse(script.dataset.slides);
  if (!slides.length) return;
  const key = "td_last_experience";
  let current = 0;
  let storage;
  for (const name of ["localStorage", "sessionStorage"]) {
    try {
      const previous = window[name].getItem(key);
      current = (slides.findIndex(s => s[0] === previous) + 1) % slides.length;
      window[name].setItem(key, slides[current][0]);
      storage = window[name];
      break;
    } catch { /* Private browsing may disable storage. */ }
  }
  if (!storage) current = ((history.state?.experience ?? -1) + 1) % slides.length;

  if (!slides[current]) current = 0;
  script.selection = { current, storage, key };
  const hint = document.createElement("link");
  hint.rel = "preload";
  hint.as = "image";
  hint.fetchPriority = "high";
  hint.href = slides[current][1];
  document.head.append(hint);
})();
