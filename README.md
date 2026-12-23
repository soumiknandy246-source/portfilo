# Soumik.N — Portfolio

The full portfolio as a plain static website: HTML, CSS and JavaScript, with no build step and no framework.

## What's inside

```
index.html            Home: name and contact rail, stacked project cards, opening loader
projects.html         All projects, with filters
about.html            About me
sconto.html           Sconto hub (KYS, Scoins, Brands, Sconto Core)
css/                  site.css (home, projects, about, hub) and case.css (case studies)
js/                   site.js (cards, loader, looping videos) and case.js (case study players)
fonts/                Self-hosted fonts
img/                  Shared images
work/
  kys/                Sconto KYS case study
  scoins/             Sconto Scoins case study
  brand-discovery/    Sconto Brands case study
  design-system/      Sconto Core (design system) case study
  yukin/              Yukin case study
  grocery-pal/        Grocery Pal case study
  finrow/, ai-workflow/   Redirects to projects.html (these case studies were removed)
```

Each case study folder has its own `index.html`, `parts.css`, images and videos. Pages link to each other with relative links, so the site works under any domain.

## Run it on your computer

Open a terminal in this folder and start any local web server, for example:

```
npx serve .
```

or

```
python3 -m http.server 8000
```

Then open http://localhost:8000 (or the address `serve` prints).

Double-clicking `index.html` won't work fully. Browsers block the 3D journey script and some fonts on `file://` pages, so use a server.

## Put it online

It's a static site, so any static host works:

- **Netlify:** drag this folder onto https://app.netlify.com/drop
- **Vercel:** `npx vercel` in this folder
- **GitHub Pages:** push the folder to a repo and turn on Pages for the main branch

## Editing

- All styles and scripts live inside each page's `index.html` (in `<style>` and `<script>` tags).
- Home page links (LinkedIn, Behance, Resume) are in the `LINKS` object near the bottom of `index.html`. `behance` is still empty. Paste your Behance URL there and the Old projects card links to it.
- The 3D journey stacks (companies, heights, colours) are in the `JOURNEY` list inside the module script near the end of `index.html`.

## Files missing from this download

- `work/design-system/fonts/clash-grotesk.woff2` is missing on the live page too, not just in this download. The page falls back to another font until you add it.
