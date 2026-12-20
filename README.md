# Soumik.N — Portfolio

The full portfolio as a plain static website: HTML, CSS and JavaScript, with no build step and no framework.

## What's inside

```
index.html            Home page (intro, work grid, 3D journey, footer)
sconto.html           Sconto hub (KYS, Scoins, Design System, Brand Discovery)
assets/               Home and hub images
fonts/                Home page fonts
js/                   Lenis smooth scroll + three.js (for the 3D journey)
work/
  kys/                Sconto KYS case study
  scoins/             Sconto Scoins case study
  design-system/      Sconto Design System case study
  brand-discovery/    Sconto Brand Discovery case study
  yukin/              Yukin case study
  grocery-pal/        Grocery Pal case study
  finrow/             Finrow case study
  ai-workflow/        How I design with AI
```

Each case study folder is self-contained: its own `index.html`, `fonts/`, `img/` and any videos. The pages link to each other with relative links, so the site works under any domain.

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
