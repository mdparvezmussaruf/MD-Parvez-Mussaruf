/**
 * PROJECT RENDERER — builds every project view from the registry.
 * All registry text is inserted with textContent (never innerHTML), and every URL has
 * already passed validateRegistry(), so data can never inject markup or scripts.
 */
import { CATEGORIES, EVIDENCE_TYPES, STATUS_BN } from "./projects-data.js";
import { isExternal, toQuery } from "./filter-engine.js";
import { getLang, tr } from "./language.js";

export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;
    if (key === "class") node.className = value;
    else if (key === "text") node.textContent = value;
    else if (key === "dataset") Object.assign(node.dataset, value);
    else node.setAttribute(key, value === true ? "" : value);
  }
  for (const child of [].concat(children)) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child);
  }
  return node;
}

/** Localised text field of a project. */
export function field(project, key) {
  if (getLang() === "bn" && project.bn && project.bn[key] !== undefined) return project.bn[key];
  return project[key];
}

export const categoryLabel = (name) => tr(name, CATEGORIES.find((c) => c.name === name)?.bn);
export const statusLabel = (status) => tr(status, STATUS_BN[status]);
export const detailHref = (project) => `project-details.html?id=${encodeURIComponent(project.slug)}`;
export const filterHref = (filters) => `projects.html${toQuery(filters)}`;

function hostOf(url) {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; }
}

/** A link that says where it goes. External links open in a new tab with safe rel attributes. */
export function linkTo(url, label, { className = "", showHost = false, title = "" } = {}) {
  const external = isExternal(url);
  const host = external ? hostOf(url) : "";
  const a = el("a", { href: url, class: className });
  a.append(label + (external ? " ↗" : " →"));
  if (showHost && host) a.append(" ", el("small", { text: host }));
  if (external) {
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.setAttribute("aria-label", `${label}${title ? `: ${title}` : ""} — ${host} (${tr("opens in a new tab", "নতুন ট্যাবে খুলবে")})`);
  } else if (title) {
    a.setAttribute("aria-label", `${label}: ${title}`);
  }
  return a;
}

export function categoryTag(name) {
  return el("a", { class: "tag tag--cat", href: filterHref({ category: name }), "data-filter": true, text: categoryLabel(name),
    "aria-label": `${tr("Show projects in category", "এই ক্যাটাগরির প্রজেক্ট দেখুন")}: ${categoryLabel(name)}` });
}

export function techTags(project) {
  return el("ul", { class: "tags", "aria-label": tr("Technologies", "প্রযুক্তি") }, project.technologies.map((tech) =>
    el("li", {}, el("a", { class: "tag", href: filterHref({ technology: tech }), "data-filter": true, text: tech,
      "aria-label": `${tr("Show projects using", "এই প্রযুক্তির প্রজেক্ট দেখুন")}: ${tech}` }))));
}

export function statusBadge(project) {
  return el("span", { class: "status", dataset: { status: project.status }, text: statusLabel(project.status) });
}

/** Where each kind of evidence can be inspected. null = nowhere to send the visitor. */
export function evidenceDestination(project, key) {
  if (!project.evidence[key]) return null;
  return {
    sourceCode: project.repositoryUrl,
    liveDemo: project.liveUrl,
    screenshots: `${detailHref(project)}#screenshots`,
    documentation: project.documentationUrl,
    caseStudy: project.caseStudyUrl,
  }[key];
}

/** Evidence indicators. `all: true` also lists what is missing, so gaps are visible. */
export function evidenceList(project, { all = false, stack = false } = {}) {
  const items = [];
  for (const type of EVIDENCE_TYPES) {
    const url = evidenceDestination(project, type.key);
    if (url) {
      const label = all ? tr(type.en, type.bn) : tr(type.short, type.shortBn);
      const a = el("a", { href: url, text: label });
      if (isExternal(url)) {
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.setAttribute("aria-label", `${label}: ${project.title} — ${hostOf(url)} (${tr("opens in a new tab", "নতুন ট্যাবে খুলবে")})`);
      } else {
        a.setAttribute("aria-label", `${label}: ${project.title}`);
      }
      items.push(el("li", {}, a));
    } else if (all) {
      items.push(el("li", { class: "missing" }, el("span", { text: `${tr(type.short, type.shortBn)} — ${tr("not available", "নেই")}` })));
    }
  }
  return el("ul", { class: `evidence${stack ? " evidence--stack" : ""}`, "aria-label": tr("Evidence", "প্রমাণ") }, items);
}

export function media(project, { eager = false } = {}) {
  if (project.previewImage) {
    return el("img", {
      src: project.previewImage, width: 1280, height: 800, alt: `${tr("Preview of", "প্রিভিউ:")} ${project.title}`,
      loading: eager ? "eager" : "lazy", decoding: "async",
    });
  }
  return el("div", { class: "media-fallback" }, el("div", {}, [
    el("strong", { text: project.technologies.slice(0, 2).join(" + ") }),
    tr("No preview image — see the repository", "প্রিভিউ ছবি নেই — রিপোজিটরি দেখুন"),
  ]));
}

export function actions(project, small = true) {
  const size = small ? " btn--sm" : "";
  const row = el("div", { class: small ? "card-actions" : "btn-row" });
  if (project.liveUrl) {
    const label = isExternal(project.liveUrl) ? tr("Live demo", "লাইভ ডেমো") : tr("Open dashboard", "ড্যাশবোর্ড খুলুন");
    row.append(linkTo(project.liveUrl, label, { className: `btn${size}`, title: project.title, showHost: !small }));
  }
  if (project.repositoryUrl) {
    row.append(linkTo(project.repositoryUrl, tr("Repository", "রিপোজিটরি"), { className: `btn btn--ghost${size}`, title: project.title, showHost: !small }));
  }
  return row;
}

/** Gallery card. One stretched primary link (the title) + separate secondary actions — no nested links. */
export function projectCard(project, { featured = false, heading = "h3" } = {}) {
  const title = el("a", { class: "card-link", href: detailHref(project), text: project.title });
  return el("article", { class: `card${featured ? " card--featured" : ""} fade-in` }, [
    el("div", { class: "card-media" }, media(project, { eager: featured })),
    el("div", { class: "card-body" }, [
      el("div", { class: "card-top" }, [categoryTag(project.category), statusBadge(project)]),
      el(heading, {}, title),
      el("p", { text: field(project, "summary") }),
      featured ? el("p", {}, [el("strong", { text: tr("My role: ", "আমার ভূমিকা: ") }), field(project, "contribution")]) : null,
      techTags(project),
      evidenceList(project),
      actions(project),
    ]),
  ]);
}

/** Compact list row. */
export function projectRow(project) {
  return el("article", { class: "row fade-in" }, [
    el("div", {}, [
      el("h3", {}, el("a", { class: "card-link", href: detailHref(project), text: project.title })),
      el("div", { class: "meta" }, [categoryTag(project.category), statusBadge(project)]),
    ]),
    el("div", {}, [el("p", { class: "muted", text: field(project, "summary") }), techTags(project)]),
    actions(project),
  ]);
}
