/** Shared page shell: header, footer, theme and language switches, mobile menu, reveals, image lightbox. */
import { applyLang, getLang, setLang, tr } from "./language.js";

const NAV = [
  ["index.html", "Home", "হোম"],
  ["projects.html", "Evidence Lab", "এভিডেন্স ল্যাব"],
  ["experience.html", "Experience", "অভিজ্ঞতা"],
  ["skills.html", "Skills", "দক্ষতা"],
  ["dashboard.html", "Dashboard", "ড্যাশবোর্ড"],
  ["about.html", "About", "পরিচিতি"],
  ["resume.html", "Resume", "জীবনবৃত্তান্ত"],
  ["contact.html", "Contact", "যোগাযোগ"],
];

export const LINKS = {
  email: "mdparvezmussaruf@gmail.com",
  linkedin: "https://bd.linkedin.com/in/mdparvezmussaruf",
  github: "https://github.com/mdparvezmussaruf",
};

const MARK = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M4 4h44l12 12v44H4z" fill="none" stroke="currentColor" stroke-width="3" opacity=".5"/><path d="M16 46V18h10a8 8 0 0 1 0 16h-10" fill="none" stroke="var(--accent)" stroke-width="5"/><path d="M36 46V26l6 9 6-9v20" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="bevel"/></svg>';
const SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5"/></svg>';
const MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/></svg>';

function currentPage() {
  const file = location.pathname.split("/").pop() || "index.html";
  return file === "project-details.html" ? "projects.html" : file;
}

function renderHeader() {
  const host = document.getElementById("site-header");
  if (!host) return;
  const page = currentPage();
  const items = NAV.map(([href, en, bn]) => `<li><a href="${href}"${href === page ? ' aria-current="page"' : ""} data-bn="${bn}">${en}</a></li>`).join("");
  host.innerHTML = `
    <a class="skip" href="#main" data-bn="মূল কনটেন্টে যান">Skip to main content</a>
    <header class="site-header">
      <div class="wrap bar">
        <div class="brand-wrap" id="brand-wrap">
          <a class="brand" href="index.html" aria-label="MD Parvez Mussaruf — home" data-bn-label="মো. পারভেজ মোশাররফ — হোম">${MARK}<span data-bn="পারভেজ মোশাররফ">Parvez Mussaruf</span></a>
          <div class="brand-photo"><figure>
            <img src="assets/images/parvez-mussaruf.webp" width="225" height="225" decoding="async" alt="Portrait of MD Parvez Mussaruf" data-bn-alt="মো. পারভেজ মোশাররফের প্রতিকৃতি">
            <figcaption><strong data-bn="মো. পারভেজ মোশাররফ">MD Parvez Mussaruf</strong><span data-bn="এমআইএস অফিসার">MIS Officer</span></figcaption>
          </figure></div>
        </div>
        <nav class="site-nav" id="site-nav" aria-label="Main" data-bn-label="প্রধান মেনু"><ul>${items}</ul></nav>
        <div class="tools">
          <button type="button" class="tool-btn" id="lang-toggle"></button>
          <button type="button" class="tool-btn" id="theme-toggle"></button>
          <button type="button" class="tool-btn nav-toggle" id="nav-toggle" aria-controls="site-nav" aria-expanded="false" aria-label="Menu" data-bn-label="মেনু"><span class="burger" aria-hidden="true"></span></button>
        </div>
      </div>
    </header>`;

  const nav = host.querySelector("#site-nav");
  const navToggle = host.querySelector("#nav-toggle");
  navToggle.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", String(open));
  });
  const closeNav = () => {
    nav.classList.remove("open");
    navToggle.setAttribute("aria-expanded", "false");
  };
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("open")) {
      closeNav();
      navToggle.focus();
    }
  });
  // A tap anywhere outside the open menu closes it.
  document.addEventListener("pointerdown", (e) => {
    if (nav.classList.contains("open") && !nav.contains(e.target) && !navToggle.contains(e.target)) closeNav();
  });

  initBrandPhoto(host.querySelector("#brand-wrap"));

  const langBtn = host.querySelector("#lang-toggle");
  const themeBtn = host.querySelector("#theme-toggle");
  const syncButtons = () => {
    const bn = getLang() === "bn";
    langBtn.textContent = bn ? "EN" : "বাংলা";
    langBtn.setAttribute("aria-label", bn ? "Switch to English" : "বাংলায় দেখুন (Switch to Bangla)");
    langBtn.lang = bn ? "en" : "bn";
    const dark = document.documentElement.dataset.theme !== "light";
    themeBtn.innerHTML = dark ? SUN : MOON;
    themeBtn.setAttribute("aria-label", dark ? tr("Switch to light theme", "লাইট থিমে যান") : tr("Switch to dark theme", "ডার্ক থিমে যান"));
  };
  langBtn.addEventListener("click", () => setLang(getLang() === "bn" ? "en" : "bn"));
  themeBtn.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("pm-theme", next); } catch { /* storage unavailable */ }
    syncButtons();
    document.dispatchEvent(new CustomEvent("themechange", { detail: next }));
  });
  document.addEventListener("langchange", syncButtons);
  syncButtons();
}

/**
 * Profile photo under the brand. Hover and keyboard focus are pure CSS; this adds the touch
 * alternative (first tap shows the photo, second tap follows the link) and Escape to dismiss.
 */
function initBrandPhoto(wrap) {
  if (!wrap) return;
  const brand = wrap.querySelector(".brand");
  let lastPointer = "";
  brand.addEventListener("pointerdown", (e) => { lastPointer = e.pointerType; });
  brand.addEventListener("click", (e) => {
    const touch = lastPointer === "touch";
    lastPointer = "";
    if (!touch || wrap.classList.contains("open")) return;
    e.preventDefault();
    wrap.classList.remove("dismissed");
    wrap.classList.add("open");
  });
  document.addEventListener("pointerdown", (e) => {
    if (!wrap.contains(e.target)) wrap.classList.remove("open");
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    wrap.classList.remove("open");
    wrap.classList.add("dismissed");
  });
  const restore = () => wrap.classList.remove("dismissed");
  wrap.addEventListener("mouseleave", restore);
  wrap.addEventListener("focusout", restore);
}

function renderFooter() {
  const host = document.getElementById("site-footer");
  if (!host) return;
  host.innerHTML = `
    <footer class="site-footer">
      <div class="wrap">
        <div>
          <p><strong data-bn="মো. পারভেজ মোশাররফ">MD Parvez Mussaruf</strong> — <span data-bn="এমআইএস অফিসার · ডেটা ও রিপোর্টিং অ্যানালিস্ট · ওয়েব ডেভেলপার">MIS Officer · Data &amp; Reporting Analyst · Web Developer</span></p>
          <p data-bn="প্রজেক্টের তথ্য পাবলিক রিপোজিটরি থেকে নেওয়া। ড্যাশবোর্ডের সংখ্যাগুলো কৃত্রিম ডেমোনস্ট্রেশন ডেটা।">Project facts come from the public repositories. Dashboard figures are synthetic demonstration data.</p>
        </div>
        <ul>
          <li><a href="mailto:${LINKS.email}" data-bn="ইমেইল">Email</a></li>
          <li><a href="${LINKS.linkedin}" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a></li>
          <li><a href="${LINKS.github}" target="_blank" rel="noopener noreferrer">GitHub ↗</a></li>
        </ul>
      </div>
    </footer>`;
}

export function observeReveals(root = document) {
  const items = root.querySelectorAll("[data-reveal]:not(.in)");
  if (!("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("in"));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add("in");
        io.unobserve(entry.target);
      }
    }
  }, { rootMargin: "0px 0px -8% 0px" });
  items.forEach((el) => io.observe(el));
}

/** Any <a data-lightbox href="image"> opens enlarged in a dialog; without JavaScript it simply opens the image. */
function initLightbox() {
  let dialog;
  document.addEventListener("click", (event) => {
    const link = event.target.closest?.("a[data-lightbox]");
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
    if (typeof HTMLDialogElement === "undefined") return;
    event.preventDefault();
    if (!dialog) {
      dialog = document.createElement("dialog");
      dialog.className = "lightbox";
      const form = document.createElement("form");
      form.method = "dialog";
      const caption = document.createElement("span");
      const close = document.createElement("button");
      close.className = "btn btn--ghost btn--sm";
      form.append(caption, close);
      const img = document.createElement("img");
      dialog.append(form, img);
      dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
      document.body.append(dialog);
    }
    const img = dialog.querySelector("img");
    img.src = link.getAttribute("href");
    img.alt = link.querySelector("img")?.alt ?? "";
    dialog.querySelector("span").textContent = img.alt;
    dialog.querySelector("button").textContent = tr("Close", "বন্ধ করুন");
    dialog.showModal();
  });
}

renderHeader();
renderFooter();
applyLang();
observeReveals();
initLightbox();
