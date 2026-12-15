/**
 * Search-engine metadata that depends on the project registry.
 * Static pages carry their own tags in the HTML; this fills in the pages that are built from
 * projects-data.js, so project facts are never copied into the HTML by hand.
 */

/** Absolute public address of a file in this site, derived from the page's canonical link. */
export function siteUrl(path = "") {
  const canonical = document.querySelector('link[rel="canonical"]');
  const base = new URL(".", canonical?.href || location.href);
  return new URL(path, base).href;
}

export function setMeta(selector, content) {
  document.querySelector(selector)?.setAttribute("content", content);
}

export function setCanonical(href) {
  document.querySelector('link[rel="canonical"]')?.setAttribute("href", href);
  setMeta('meta[property="og:url"]', href);
}

/** Adds or replaces one structured-data block. textContent keeps registry text from becoming markup. */
export function setJsonLd(id, data) {
  let node = document.getElementById(id);
  if (!node) {
    node = document.createElement("script");
    node.type = "application/ld+json";
    node.id = id;
    document.head.append(node);
  }
  node.textContent = JSON.stringify(data);
}

export function setNoIndex() {
  let node = document.querySelector('meta[name="robots"]');
  if (!node) {
    node = document.createElement("meta");
    node.name = "robots";
    document.head.append(node);
  }
  node.content = "noindex, follow";
}

const AUTHOR = { "@type": "Person", name: "MD Parvez Mussaruf", url: siteUrl("") };

/** Structured data for one project record. Only fields that exist in the registry are emitted. */
export function projectSchema(p, url) {
  const data = {
    "@context": "https://schema.org",
    "@type": p.repositoryUrl ? "SoftwareSourceCode" : "CreativeWork",
    name: p.title,
    description: p.summary,
    url,
    author: AUTHOR,
    keywords: [...p.technologies, ...p.skills].join(", "),
    creativeWorkStatus: p.status,
  };
  if (p.repositoryUrl) data.codeRepository = p.repositoryUrl;
  if (p.previewImage) data.image = siteUrl(p.previewImage);
  if (p.dateCreated) data.dateCreated = p.dateCreated;
  if (p.dateUpdated) data.dateModified = p.dateUpdated;
  return data;
}

export function breadcrumbSchema(items) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })),
  };
}

export function projectListSchema(projects, hrefOf) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Projects by MD Parvez Mussaruf",
    numberOfItems: projects.length,
    itemListElement: projects.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.title, url: siteUrl(hrefOf(p)) })),
  };
}
