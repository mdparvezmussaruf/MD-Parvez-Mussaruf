# MD Parvez Mussaruf — Professional Evidence Platform

A static portfolio built with **HTML5, CSS3 and vanilla JavaScript** (ES modules, no framework, no build step, no dependencies). Made for GitHub Pages at `https://mdparvezmussaruf.github.io/myPortfolio/`.

Principle: every claim points to evidence, every project is a structured record, every link leads somewhere real.

## Pages

| File | Purpose |
|---|---|
| `index.html` | Introduction, evidence ledger, two career tracks, featured projects |
| `projects.html` | **The Evidence Lab** — search, filters, sorting, card and list layouts |
| `project-details.html?id=<slug>` | One project record: objective, contribution, implementation, evidence, related projects |
| `experience.html` | Career timeline and education |
| `skills.html` | Skills explorer, each skill linked to the projects that show it |
| `dashboard.html` | MIS demonstration dashboard (synthetic data, SVG charts) |
| `about.html`, `resume.html`, `contact.html`, `404.html` | Profile, web CV (print to PDF), contact links, not-found page |

## Code map

```text
assets/css/style.css            design tokens, light and dark themes, all components
assets/js/projects-data.js      PROJECT REGISTRY — the single source of truth (+ categories, skills)
assets/js/search-engine.js      relevance-scored search (rules documented at the top of the file)
assets/js/filter-engine.js      registry validation, combined filters, sorting, URL state
assets/js/recommendation-engine.js   weighted related-project similarity
assets/js/project-renderer.js   builds cards, rows, tags and evidence links (textContent only)
assets/js/lab.js / detail.js / home.js / skills.js / dashboard.js   page controllers
assets/js/main.js               header, footer, theme and language switches, menu, lightbox
assets/js/language.js           EN / BN support
assets/js/theme.js              applies saved theme and language before first paint
tests/                          Node tests for search, filters and recommendations
```

## Everyday edits

**Add or change a project** — edit only `assets/js/projects-data.js`. Copy an existing record, give it a unique `id` and `slug`, and fill both the English fields and the `bn` block. Use `null` for links that do not exist and set the matching `evidence` flag to `false`. The gallery, search, filters, detail page, skills explorer and recommendations update on their own. Add the new detail URL to `sitemap.xml`.

**Change text on a page** — English is in the HTML; the Bangla sits beside it in `data-bn="…"`. Elements with `data-bn` must contain text only.

**Shareable filtered views** — the Evidence Lab keeps its state in the address:
`projects.html?q=excel&cat=…&tech=JavaScript&skill=…&status=…&ev=sourceCode,liveDemo&featured=1&sort=alpha&view=list`

## How the algorithms work

- **Search** (`search-engine.js`): exact title +100, title contains query +60, exact technology +40; then per query word the best of technology 28, title 26, category 16, skill 14, keyword 10, description 6 (prefix 75%, one-typo match 60%). Every word must match. Ties: featured → evidence count → registry order. Tie-breakers never add to the score.
- **Filters** (`filter-engine.js`): all active filters must match; a category matches a project's main or secondary categories; evidence filters must all be present. Undated projects sort last in "Recently updated".
- **Related projects** (`recommendation-engine.js`): `technology overlap × 0.45 + skill overlap × 0.30 + category match × 0.15 + keyword overlap × 0.10`, overlaps as Jaccard scores. The page shows the shared technologies, skills and category as the reason.
- **Safety**: `validateRegistry()` drops duplicate ids, removes any URL that is not `https://` or a relative path, and never lets an evidence flag claim a missing link. Registry text is inserted with `textContent`.

## Run and test locally

ES modules need a web server (opening the files with `file://` will not work):

```bash
python -m http.server 8000      # then open http://localhost:8000
node --test tests/search-tests.js tests/filter-tests.js tests/recommendation-tests.js
```

The tests use fixed data in `tests/fixtures.js`; each test name states the expected ranking or filtering result.

## Deploy to GitHub Pages

Nothing here deploys by itself. Keep a copy of the current site first.

1. In a new branch of `myPortfolio`, replace the old files with the contents of this folder (all paths are relative, so the `/myPortfolio/` sub-path works).
2. Check it locally, then merge into `main`.
3. Either keep **Settings → Pages → Deploy from a branch** (simplest; `.nojekyll` is included), or switch the source to **GitHub Actions** to use `.github/workflows/deploy.yml`, which runs the tests before publishing.
4. If the site moves to another address, update the canonical and `og:url` links in each page's `<head>`, `sitemap.xml` and `robots.txt`.

## Evidence integrity

- Project facts were read from the public repositories; repository dates come from GitHub.
- The dashboard uses synthetic data generated from a fixed seed and is labelled as such.
- No employer data, phone numbers, home address or referee details are published.
- Statuses: Completed, Demonstration, Prototype, Learning Project, In Development. "Production" is not used anywhere.

## Getting found on Google

The pages already carry titles, descriptions, a share image, a sitemap and structured data. Google only learns about the site after these steps, which need your own Google account:

1. Upload the site to GitHub and wait until `https://mdparvezmussaruf.github.io/myPortfolio/` opens.
2. Open Google Search Console, add a **URL prefix** property for that address and choose the **HTML file** verification method. Put the downloaded `google….html` file in this folder next to `index.html` and upload it.
3. In Search Console → Sitemaps, submit `https://mdparvezmussaruf.github.io/myPortfolio/sitemap.xml`.
4. In URL Inspection, paste the home address and choose **Request indexing**.
5. Add the portfolio address to your LinkedIn profile and your GitHub profile "Website" field: links from those profiles are how Google connects the site to your name.

Note: `robots.txt` in this folder is only read by crawlers when the site sits at the top of a domain. On `github.io/myPortfolio/` it is ignored, which is harmless: everything is allowed by default.

## The About-page bio

The short bio on `about.html` was drafted with AI from `projects-data.js` and the CV facts, then checked by hand. It is plain text in the HTML (English, with Bangla in `data-bn`); edit it there.
