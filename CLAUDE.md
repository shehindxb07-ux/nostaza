# Nostaza Restaurant — Project Notes

A single-page editorial restaurant site for **Nostaza Restaurant**, a Malabari Kerala
restaurant in Gargash Building, Al Warqa 1, Dubai. Hand-coded as a static site —
no framework, no build step, no `package.json`. Drop the folder onto any static host
(Netlify Drop, Vercel, GitHub Pages, an FTP) and it works.

## Files

```
nostaza/
├── index.html        single page, all sections
├── styles.css        full design system, ~1400 lines
├── script.js         all interactivity (no libs)
├── CLAUDE.md         this file
└── assets/
    ├── logo.svg                       brand mark (fork/knife/spoon, inline-color via currentColor)
    ├── hero.mp4                       ~16 MB cinemagraph used as the scroll-reveal hero background
    ├── gallery-01.jpg..gallery-05.jpg AI-generated editorial food photos
    └── menu-01.png..menu-08.png       printed-menu pages rendered from the source PDF at 2× (1900×1361)
```

`hero.mp4` is large. If load time matters, transcode to a paired `.webm` + `.mp4`
and update the `<source>` in the hero.

## Tech & conventions

- **Vanilla** HTML5 / CSS3 / ES2019+ vanilla JS. No React, no Tailwind, no TypeScript,
  no build pipeline. Any "shadcn" / "Next.js" / "Tailwind" component the user pastes
  will need adaptation, not direct integration.
- **Fonts:** Google Fonts — `Fraunces` (variable serif, `opsz` + `SOFT` axes) for display
  and `Inter` for body. Loaded via `<link>` in `<head>`.
- **No external CSS libraries.** All styling is in `styles.css`.
- **Single IIFE** in `script.js`. Modules are scoped inside it.

## Design system

```
Palette (defined as :root vars in styles.css)
  --paper        #f6f0e2   cream paper base
  --paper-warm   #efe6d2   warmer cream (alt sections)
  --paper-cool   #f9f4e8   lifted cream (cards)
  --forest       #1d3a2c   primary brand green
  --forest-deep  #0e1f15   menu reader band
  --emerald      #2d8659   accent / italic em / hover
  --spice        #c4823a   star ratings, "Coast" / "House" tags
  --ink          #1a1f1c   primary text
  --line         #d9cfb5   hairline borders

Type
  Display (serif):  Fraunces, weight 360, italic for <em>
  Body (sans):      Inter
  Wordmark:         Fraunces uppercase, letter-spacing 0.34em

Motion vars
  --ease       cubic-bezier(0.16, 1, 0.3, 1)  signature ease
  --ease-soft  cubic-bezier(0.4, 0, 0.2, 1)
  --dur        720ms      base
  --dur-fast   240ms      micro-interactions

Layout
  --gutter  clamp(20px, 5vw, 64px)
  --max     1320px
```

## Page structure (top → bottom)

| # | Section | Notes |
|---|---|---|
| — | `.scroll-progress` | thin emerald progress bar across top of viewport |
| — | `.nav` (fixed) | `is-scrolled` toggles cream blur background, `is-light` flips colour over the dark video |
| 1 | `.reveal-hero` | scroll-reveal video. `clip-path` opens 25→0% / 75→100% over 1500px of scroll. NOSTAZA wordmark + italic *Restaurant* subtitle, eyebrow with rule, boxed CTA + underline link, bottom-left + bottom-right corner labels |
| 2 | `.intro` | rating chip + CTAs + Hours/Cuisine/Delivery strip |
| 3 | `.brand` | utensil icon → NOSTAZA wordmark → "Restaurant" subtitle → fusion tagline. Letter-by-letter rise on viewport entry |
| 4 | `.story` | drop cap + 3 paragraphs |
| 5 | `.menu` (bento) | 6 dishes in a 3-col asymmetric grid (feature + wide + dark variants) |
| 6 | `.gallery` | 5 photos in a 3-col 2-row editorial grid, lead spans 2 rows. Captions fade in on hover |
| 7 | `.fullmenu` (dark band) | magazine-style page viewer for 8 PDF pages (`.reader`). Prev/Next, thumb strip, lightbox |
| 8 | `.reviews` | pull-quote heading, stat pill, 3 sample review cards |
| 9 | `.visit` | info + Google Maps embed + Call/WhatsApp/Talabat/Directions pills |
| — | `.footer` | logo, line, copyright + Official site link |
| — | `.lightbox` | full-screen menu-page viewer, ESC/swipe/arrow keys |

Section breaks use a **letterpress ornament** (`✦` flanked by tapered rules) — implemented
via `::before` / `::after` on `.menu`, `.gallery`, `.reviews`, `.visit`. Don't use stark
`border-top` hairlines for new sections; reuse the ornament pattern.

## JS modules (all inside the `script.js` IIFE)

1. **Force-top on load** — disables `history.scrollRestoration`, strips any `#section` hash, and `scrollTo(0,0)` twice.
2. **`splitWords`** — wraps each word of `.heading`, `.story__heading`, `.reviews__quote` in `<span class="word"><span class="word__inner">…</span></span>`, sets `--i` for the stagger delay, adds `.has-words`. Preserves whitespace and inline tags (`<em>`).
3. **Reveal IntersectionObserver** — adds `.is-in` to anything matching `.reveal, .brand, .has-words`.
4. **Smooth scroll** for `a[href^="#"]`.
5. **Scroll-driven hero** — updates `--cp-s`, `--cp-e`, `--bg-scale` on `.reveal-hero__sticky` as the page scrolls through the runway. `--bg-scale` 1.7 → 1.0; clip-path opens. Mobile breakpoint at 720px uses 12%/88% insets, desktop uses 25%/75%.
6. **Nav `is-light` toggle** — applied while user is over `.reveal-hero`, removed past it.
7. **Number ticker** — `[data-count]` elements lerp from 0 → `data-count` over 1.4s on viewport entry. Used on the two `4.5` rating values.
8. **Magnetic CTAs** — `mousemove` on `.pill--solid`, `.rh-cta--box`, `.nav__cta` sets `--mag-x` / `--mag-y` for cursor follow, capped at 8px, smoothed via `requestAnimationFrame`. `(pointer: fine)` only.
9. **Gallery slideshow** — kept for compatibility but the gallery is now a static grid in HTML; the JS no-ops if `.gallery__slide` isn't present.
10. **Menu reader + lightbox** — page-fade transitions, thumb strip with `scrollIntoView({inline:"center"})`, touch swipe, ESC/arrow keys, focus restore.

All animation respects `prefers-reduced-motion: reduce`.

## Accessibility

- Semantic landmarks throughout (`<header>`, `<main>`, `<section>` with `aria-labelledby`, `<nav>`, `<aside>`, `<footer>`)
- `aria-label` on icon-only buttons and the wordmark (`<h1 aria-label="Nostaza">`)
- `aria-hidden="true"` on decorative SVGs, dividers, ornaments
- `lang="ml"` was added/removed for the Malayalam line; keep `lang` correct if you re-add multilingual text
- Lightbox: `role="dialog"`, `aria-modal="true"`, focus moves to close on open, restores on close, body scroll locks
- Menu reader: `role="region"`, page `aria-hidden` toggles in sync with active state
- Focus rings: `2px solid var(--emerald)` with `4px` offset on `:focus-visible`

## Conventions to follow when extending

- **Don't** introduce a CSS framework or a build step.
- **Don't** add JS dependencies unless they're a CDN one-liner; this site has zero `node_modules` and that's the point.
- **Do** use the existing `--ease`, `--dur`, `--paper`, `--forest`, `--emerald` design tokens.
- **Do** use `clamp()` for type sizes and gutter, not hard pixel values.
- **Do** wrap new sections with `border-top: 0`, `position: relative`, and reuse the `::before`/`::after` ornament pattern from `.menu`.
- **Do** add `.reveal` (or `.has-words` if it's a heading) to anything that should fade in on scroll. The observer picks it up automatically.
- **Don't** auto-rotate or auto-play anything decorative — the cinemagraph is the only auto-play. Slideshow auto-advance was removed.

## Real restaurant data (sources of truth)

- **Address:** Gargash Building, Al Warqa 1, Dubai, UAE
- **Phones:** `058 687 9655` (`+971 58 687 9655`) and `04 551 9655` (`+971 4 551 9655`)
- **Hours:** Daily 6:00 AM – 2:00 AM
- **Google rating:** 4.5 ★ from 319 reviews
- **Instagram:** `https://www.instagram.com/nostaza_restaurant/?hl=en`
- **Zomato:** `https://www.zomato.com/dubai/nostaza-restaurant-al-warqa`
- **Talabat:** `https://www.talabat.com/uae/nostaza-restaurant`
- **Official existing site:** `https://nostazarestaurant.wezaads.com/`

## Sample / placeholder content to swap before going live

- The **three review cards** in `.reviews__cards` are illustrative placeholders (Aisha · May 2026, Faisal · April 2026, Priya · March 2026). Replace with actual approved Google reviews — get reviewer consent or use first-name-only attribution.
- The **AI-generated gallery photos** (`gallery-01.jpg`…`gallery-05.jpg`) hold up but eventually want real product photography commissioned for the restaurant.
- The **hero MP4** is a Topaz-upscaled ElevenLabs-generated cinemagraph — fine as a hero, but real footage from the restaurant kitchen would be even better.

## Known issues / TODO

- `hero.mp4` is 16 MB. Generate a paired `.webm` (~4 MB) and update the `<source>` block to ship it as the first option; keep the `.mp4` as the fallback.
- Old non-referenced CSS for the gallery slideshow (`.gallery__viewport`, `.gallery__slide`, `.gallery__caption`, `.gallery__controls`, `.gallery__dot`, `.gallery__btn`) is still in `styles.css` — about 100 lines of dead code. Harmless but bloat. Strip when convenient.
- The gallery slideshow JS in `script.js` no-ops because the HTML is a static grid now; remove that block at the same time as the dead CSS.

## Things NOT to do (learned the hard way over this build)

- **Don't replace the brand name with editorial flourishes.** "Nostaza Restaurant" is the real brand. Earlier iterations tried "Cascade & Coal", "& Kerala", "Malabar Coast" — all walked back. Keep it as-is.
- **Don't reproduce the printed-menu pages as HTML lists** — the magazine-style reader showing the source PDF pages is the intended pattern.
- **Don't add a QR code to the visit section** — Instagram, WhatsApp, Talabat, and the Official site link in the footer already cover discovery.
- **Don't auto-rotate the photo grid.** It was a slideshow; the editorial grid is the upgrade.
- **Don't introduce a backend or booking system** unless explicitly asked. CTAs go to `tel:` / `wa.me/` / `talabat.com` — that's the intended pattern.
