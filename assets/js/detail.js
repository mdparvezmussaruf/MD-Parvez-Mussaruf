/** Project detail page: project-details.html?id=<slug>. Works on direct visits and refreshes — no server routing. */
import { PROJECTS } from "./projects-data.js";
import { validateRegistry } from "./filter-engine.js";
import { relatedProjects } from "./recommendation-engine.js";
import { el, field, categoryTag, statusBadge, techTags, evidenceList, actions, media, detailHref, filterHref } from "./project-renderer.js";
import { tr, getLang } from "./language.js";
import { siteUrl, setMeta, setCanonical, setJsonLd, setNoIndex, projectSchema, breadcrumbSchema } from "./seo.js";

const { projects } = validateRegistry(PROJECTS);
const host = document.getElementById("project-detail");
const slug = new URLSearchParams(location.search).get("id") ?? "";
const project = projects.find((p) => p.slug === slug || p.id === slug);

function formatDate(iso) {
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat(getLang() === "bn" ? "bn-BD" : "en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(d);
}

function section(title, body, id) {
  return el("section", id ? { id } : {}, [el("h2", { text: title }), ...[].concat(body)]);
}

function notFound() {
  document.title = "Project not found — MD Parvez Mussaruf";
  setNoIndex();
  host.replaceChildren(el("div", { class: "wrap section" }, el("div", { class: "empty" }, [
    el("h1", { text: tr("Project record not found", "প্রজেক্ট রেকর্ড পাওয়া যায়নি"), style: "font-size:2rem" }),
    el("p", { class: "muted", text: tr("This link does not match any record in the registry.", "এই লিংকটি রেজিস্ট্রির কোনো রেকর্ডের সঙ্গে মেলে না।") }),
    el("a", { class: "btn", href: "projects.html", text: tr("Open the Evidence Lab", "এভিডেন্স ল্যাব খুলুন") }),
  ])));
}

function render() {
  if (!project) return notFound();
  const p = project;
  document.title = `${p.title} — ${tr("Project evidence", "প্রজেক্টের প্রমাণ")} | MD Parvez Mussaruf`;
  // Each project record is its own address for search engines and link previews.
  const url = siteUrl(`project-details.html?id=${encodeURIComponent(p.slug)}`);
  setMeta('meta[name="description"]', p.summary);
  setMeta('meta[property="og:title"]', `${p.title} | MD Parvez Mussaruf`);
  setMeta('meta[property="og:description"]', p.summary);
  setCanonical(url);
  setJsonLd("ld-project", projectSchema(p, url));
  setJsonLd("ld-crumbs", breadcrumbSchema([["Home", siteUrl("")], ["Projects", siteUrl("projects.html")], [p.title, url]]));

  const head = el("div", { class: "page-head" }, el("div", { class: "wrap" }, [
    el("nav", { "aria-label": tr("Breadcrumb", "ব্রেডক্রাম্ব") }, el("ol", { class: "crumbs" }, [
      el("li", {}, el("a", { href: "index.html", text: tr("Home", "হোম") })),
      el("li", {}, el("a", { href: "projects.html", text: tr("Evidence Lab", "এভিডেন্স ল্যাব") })),
      el("li", { "aria-current": "page", text: p.title }),
    ])),
    el("div", { class: "card-top", style: "justify-content:flex-start;gap:1rem" }, [categoryTag(p.category), statusBadge(p)]),
    el("h1", { text: p.title }),
    el("p", { class: "lead", text: field(p, "summary") }),
    actions(p, false),
  ]));

  const notes = field(p, "notes");
  const main = el("div", { class: "detail-main" }, [
    p.previewImage
      ? section(tr("Screenshot", "স্ক্রিনশট"), [
          el("a", { class: "shot", href: p.previewImage, "data-lightbox": true, "aria-label": `${tr("Enlarge preview of", "বড় করে দেখুন:")} ${p.title}` }, media(p, { eager: true })),
          el("p", { style: "font-size:.85rem;margin-top:.5rem", text: tr("Select the image to enlarge it.", "বড় করে দেখতে ছবিটি নির্বাচন করুন।") }),
        ], "screenshots")
      : null,
    section(tr("Objective", "উদ্দেশ্য"), el("p", { text: field(p, "objective") })),
    section(tr("Problem addressed", "যে সমস্যার সমাধান"), el("p", { text: field(p, "problem") })),
    section(tr("My contribution", "আমার অবদান"), el("p", { text: field(p, "contribution") })),
    section(tr("Implementation and technical decisions", "বাস্তবায়ন ও কারিগরি সিদ্ধান্ত"), el("p", { text: field(p, "implementation") })),
    section(tr("Key functionality", "মূল বৈশিষ্ট্য"), el("ul", { class: "bullets" }, field(p, "features").map((f) => el("li", { text: f })))),
    notes.length ? section(tr("Limits and honest notes", "সীমাবদ্ধতা ও স্পষ্ট নোট"), notes.map((n) => el("p", { class: "note", style: "margin-top:.6rem", text: n }))) : null,
  ]);

  const dates = [];
  const created = p.dateCreated && formatDate(p.dateCreated);
  const updated = p.dateUpdated && formatDate(p.dateUpdated);
  if (created) dates.push(el("dt", { text: tr("Repository created", "রিপোজিটরি তৈরি") }), el("dd", { text: created }));
  if (updated) dates.push(el("dt", { text: tr("Last update", "সর্বশেষ আপডেট") }), el("dd", { text: updated }));

  const side = el("aside", { class: "detail-side", "aria-label": tr("Project record", "প্রজেক্ট রেকর্ড") }, [
    el("div", { class: "panel" }, [el("h2", { text: tr("Evidence", "প্রমাণ") }), evidenceList(p, { all: true, stack: true })]),
    el("div", { class: "panel" }, [el("h2", { text: tr("Technologies", "প্রযুক্তি") }), techTags(p)]),
    el("div", { class: "panel" }, [
      el("h2", { text: tr("Skills demonstrated", "প্রদর্শিত দক্ষতা") }),
      el("ul", { class: "tags" }, p.skills.map((s) => el("li", {}, el("a", { class: "tag", href: filterHref({ skill: s }), text: s, "aria-label": `${tr("Show projects demonstrating", "এই দক্ষতার প্রজেক্ট দেখুন:")} ${s}` })))),
    ]),
    dates.length ? el("div", { class: "panel" }, [
      el("h2", { text: tr("Dates", "তারিখ") }), el("dl", { class: "facts" }, dates),
      el("p", { class: "muted", style: "font-size:.8rem;margin-top:.7rem", text: tr("Source: public GitHub repository data.", "উৎস: পাবলিক গিটহাব রিপোজিটরির তথ্য।") }),
    ]) : null,
  ]);

  const related = relatedProjects(p, projects, 3);
  const relatedBlock = related.length ? el("section", { class: "section" }, el("div", { class: "wrap" }, [
    el("div", { class: "section-head" }, [
      el("p", { class: "eyebrow", text: tr("Related evidence", "সম্পর্কিত প্রমাণ") }),
      el("h2", { text: tr("Related projects", "সম্পর্কিত প্রজেক্ট") }),
      el("p", { class: "muted", text: tr("Matched by shared technologies, skills and category — the reason is shown on each.", "অভিন্ন প্রযুক্তি, দক্ষতা ও ক্যাটাগরি দিয়ে মেলানো — প্রতিটির কারণ দেখানো আছে।") }),
    ]),
    el("div", { class: "related" }, related.map((r) => {
      const why = [];
      if (r.sharedTechnologies.length) why.push(`${tr("Shared technologies", "অভিন্ন প্রযুক্তি")}: ${r.sharedTechnologies.join(", ")}`);
      if (r.sharedSkills.length) why.push(`${tr("Shared skills", "অভিন্ন দক্ষতা")}: ${r.sharedSkills.join(", ")}`);
      if (r.sameCategory) why.push(tr("Same category", "একই ক্যাটাগরি"));
      return el("article", { class: "card" }, el("div", { class: "card-body" }, [
        el("div", { class: "card-top" }, [categoryTag(r.project.category), statusBadge(r.project)]),
        el("h3", {}, el("a", { class: "card-link", href: detailHref(r.project), text: r.project.title })),
        el("p", { text: field(r.project, "summary") }),
        el("p", { class: "why", text: why.join(" · ") }),
      ]));
    })),
  ])) : null;

  host.replaceChildren(head, el("div", { class: "section" }, el("div", { class: "wrap detail-grid" }, [main, side])), ...(relatedBlock ? [relatedBlock] : []));
}

render();
document.addEventListener("langchange", render);
