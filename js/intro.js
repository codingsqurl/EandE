/*
  Home page only, before the first paint: the orb intro plays once a visit. If this tab has
  already seen it (js/motion.js notes it when it plays), mark the page so the CSS never shows
  the cover. It's a file of its own, not code in the page, because the site's security policy
  allows no scripts written into a page.
*/
try {
  if (window.sessionStorage.getItem("eande-intro-seen")) {
    document.documentElement.classList.add("intro-seen");
  }
} catch (e) {
  // Storage is off (a private window, say): the intro just plays.
}
