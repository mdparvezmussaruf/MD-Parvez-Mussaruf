/* Runs before the page paints: applies the saved theme and language so nothing flashes. */
(function () {
  var root = document.documentElement;
  root.classList.add("js");
  var theme = null;
  var lang = null;
  try { theme = localStorage.getItem("pm-theme"); lang = sessionStorage.getItem("pm-lang"); } catch (e) { /* storage unavailable */ }
  if (theme !== "light" && theme !== "dark") {
    theme = window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  }
  root.setAttribute("data-theme", theme);
  if (lang === "bn") root.lang = "bn";
})();
