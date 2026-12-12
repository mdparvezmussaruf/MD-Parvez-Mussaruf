import { PROJECTS } from "./projects-data.js";
import { validateRegistry, sortProjects } from "./filter-engine.js";
import { projectCard } from "./project-renderer.js";
import { formatNumber } from "./language.js";
import { observeReveals } from "./main.js";

const { projects } = validateRegistry(PROJECTS);

function render() {
  const host = document.getElementById("featured-projects");
  if (host) {
    host.replaceChildren(...sortProjects(projects.filter((p) => p.featured), "featured").map((p) => projectCard(p, { featured: true })));
  }
  // Counters are genuine: they are counted from the registry, never typed in by hand.
  const counts = {
    records: projects.length,
    repositories: projects.filter((p) => p.evidence.sourceCode).length,
    live: projects.filter((p) => p.evidence.liveDemo).length,
  };
  for (const [key, value] of Object.entries(counts)) {
    const node = document.querySelector(`[data-count="${key}"]`);
    if (node) node.textContent = formatNumber(value);
  }
  observeReveals();
}

render();
document.addEventListener("langchange", render);
