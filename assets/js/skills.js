import { PROJECTS, SKILL_GROUPS } from "./projects-data.js";
import { validateRegistry } from "./filter-engine.js";
import { el, detailHref, filterHref } from "./project-renderer.js";
import { tr, formatNumber } from "./language.js";

const { projects } = validateRegistry(PROJECTS);

const LEVELS = {
  work: ["Used at work", "কর্মক্ষেত্রে ব্যবহৃত"],
  project: ["Shown in projects", "প্রজেক্টে প্রদর্শিত"],
  learning: ["Learning", "শিখছি"],
};

function render() {
  const host = document.getElementById("skills-explorer");
  if (!host) return;
  host.replaceChildren(...SKILL_GROUPS.map((group) => {
    const rows = group.skills.map((skill) => {
      const matches = projects.filter((p) => (skill.tech ? p.technologies : p.skills).includes(skill.name));
      const links = el("div", { class: "links" });
      if (matches.length) {
        const all = filterHref(skill.tech ? { technology: skill.name } : { skill: skill.name });
        links.append(el("a", { href: all, text: `${tr("All", "সব")} ${formatNumber(matches.length)} →`, "aria-label": `${tr("Show all projects for", "সব প্রজেক্ট দেখুন:")} ${tr(skill.name, skill.bn)}` }));
        for (const p of matches.slice(0, 3)) links.append(el("a", { href: detailHref(p), text: p.title }));
      } else {
        links.append(el("span", { class: "muted", text: skill.level === "work"
          ? tr("Workplace practice — confidential, no public evidence", "কর্মক্ষেত্রের কাজ — গোপনীয়, পাবলিক প্রমাণ নেই")
          : tr("No public project yet", "এখনো কোনো পাবলিক প্রজেক্ট নেই") }));
      }
      const [en, bn] = LEVELS[skill.level];
      return el("li", { class: "skill" }, [
        el("strong", { text: tr(skill.name, skill.bn) }),
        el("span", { class: "lvl", dataset: { level: skill.level }, text: tr(en, bn) }),
        links,
      ]);
    });
    return el("section", { "data-reveal": true, class: "in" }, [
      el("h2", { text: tr(group.title, group.bn), style: "margin-bottom:1.2rem" }),
      el("ul", { class: "skill-list" }, rows),
    ]);
  }));
}

render();
document.addEventListener("langchange", render);
