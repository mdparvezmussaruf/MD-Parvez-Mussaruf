/**
 * EN / BN language support.
 * Static text: write English in the HTML and put the Bangla beside it:
 *   <p data-bn="বাংলা লেখা">English text</p>
 *   (attributes: data-bn-label → aria-label, data-bn-placeholder → placeholder, data-bn-alt → alt)
 * Text created by JavaScript uses tr("English", "বাংলা") and re-renders on the "langchange" event.
 * The choice lasts for the browsing session.
 */
const ATTRS = [["aria-label", "bnLabel", "enLabel"], ["placeholder", "bnPlaceholder", "enPlaceholder"], ["alt", "bnAlt", "enAlt"]];

export function getLang() {
  return document.documentElement.lang === "bn" ? "bn" : "en";
}

export function tr(en, bn) {
  return getLang() === "bn" && bn ? bn : en;
}

export function formatNumber(value, options) {
  return new Intl.NumberFormat(getLang() === "bn" ? "bn-BD" : "en-GB", options).format(value);
}

export function applyLang(root = document) {
  const bn = getLang() === "bn";
  root.querySelectorAll("[data-bn]").forEach((el) => {
    if (el.dataset.en === undefined) el.dataset.en = el.textContent;
    el.textContent = bn ? el.dataset.bn : el.dataset.en;
  });
  for (const [attr, bnKey, enKey] of ATTRS) {
    const selector = `[data-${bnKey.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase())}]`;
    root.querySelectorAll(selector).forEach((el) => {
      if (el.dataset[enKey] === undefined) el.dataset[enKey] = el.getAttribute(attr) ?? "";
      el.setAttribute(attr, bn ? el.dataset[bnKey] : el.dataset[enKey]);
    });
  }
}

export function setLang(lang) {
  const next = lang === "bn" ? "bn" : "en";
  document.documentElement.lang = next;
  try { sessionStorage.setItem("pm-lang", next); } catch { /* storage unavailable */ }
  applyLang();
  document.dispatchEvent(new CustomEvent("langchange", { detail: next }));
}
