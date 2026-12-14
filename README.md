# Sebastian Bismarck — Portfolio

Editorial, monochrome portfolio built with **Astro 7**, **Tailwind CSS 4**, **GSAP** and
**Lenis**. Every piece of copy is data-driven through Astro Content Collections, and all
media is local and replaceable.

> All identity, project, experience, certificate and technology data currently in
> `src/content` is placeholder content. Replace it before publishing.

## Commands

```bash
npm install       # install dependencies
npm run dev       # local dev server at http://localhost:4321
npm run build     # type-check + production build to dist/
npm run preview   # serve the production build
npm run media     # regenerate placeholder videos, posters, about image, OG image and CV
```

Requires Node 20+ (24+ recommended). `npm run media` additionally needs **FFmpeg** on the
`PATH`; it is only needed when regenerating the placeholder media.

## Structure

```text
public/
  projects/<slug>/demo.mp4      project demo (required)
  projects/<slug>/demo.webm     optional smaller source, preferred by browsers
  projects/<slug>/poster.jpg    poster shown before the video loads
  cv/cv.pdf                     downloadable CV
  og-image.jpg                  social preview (1200 x 630)
  favicon.svg
src/
  assets/profile/about.jpg      portrait (optimised by Astro)
  components/                   section and UI components
  content/                      all editable copy (JSON)
  content.config.ts             Zod schemas for every collection
  layouts/BaseLayout.astro      head, SEO, JSON-LD, nav, footer
  pages/index.astro             section order and page composition
  scripts/motion.ts             Lenis, GSAP intro, reveals, scroll progress
  styles/global.css             design tokens, base styles, utilities
scripts/generate-media.mjs      placeholder media generator
```

Section order is fixed in `src/pages/index.astro`:
Hero → About → Experience + Selected Projects → Certificates → Technologies → Contact → Footer.
The navbar is rendered by the layout and appears after ~80% of the hero.

## Replacing content

Edit the JSON files; components read from them and fail the build if a schema is violated.

| Collection | File(s) | Notes |
| --- | --- | --- |
| Profile (singleton) | `src/content/profile/profile.json` | Name, monogram, hero/about copy, email, socials, CV path |
| Terminal | `src/content/terminal/terminal.json` | Hero terminal demo scenes, interactive commands, fallback prose |
| Projects | `src/content/projects/*.json` | Title, summary, dates and media paths |
| Experience | `src/content/experience/*.json` | Role, company, dates, bullets |
| Leadership | `src/content/leadership/*.json` | Optional leadership block beside the timeline |
| Certificates | `src/content/certificates/*.json` | `verifyUrl` and `file` are optional |
| Technologies | `src/content/technologies/*.json` | One of six fixed categories, `usedIn` project titles |

### Replacing project videos

Each project card expects a real screen recording or short loop — static images are not
used for project media.

1. Put the files in `public/projects/<slug>/`:
   - `demo.webm` (optional, preferred)
   - `demo.mp4` (required fallback)
   - `poster.jpg` (first frame / cover, ~960 px wide)
2. Point the project JSON at them:

```json
{
  "video": "/projects/<slug>/demo.mp4",
  "webm": "/projects/<slug>/demo.webm",
  "poster": "/projects/<slug>/poster.jpg",
  "mediaAlt": "Screen recording of …"
}
```

Videos use `preload="none"` and are only fetched and played when the card approaches the
viewport; they pause when scrolled away, and respect `prefers-reduced-motion`. The play /
pause control remains available.

### Hero terminal

The hero's right panel is a floating terminal. Its auto-playing scenes, command responses,
mobile shortcuts and no-JS fallback prose all live in `src/content/terminal/terminal.json`.
The `certs` response is generated from `src/content/certificates/*.json`, and `contact`
reads the email, GitHub and LinkedIn values from `profile.json`. Keep education, stack and
certificate details in sync with the CV when you replace the placeholder content.

### Other assets

- `src/assets/profile/about.jpg` — portrait (any large JPEG; Astro generates responsive WebP).
- `public/og-image.jpg` — social sharing image, 1200 × 630.
- `public/cv/cv.pdf` — replace with the real CV; the path lives in `profile.json`.
- `public/favicon.svg` — monogram favicon.

Update `site` in `astro.config.mjs` to the production domain before deploying.

## Design system

Tokens live at the top of `src/styles/global.css` (`@theme`). The palette is intentionally
strict monochrome: paper, smoke, ink, graphite, stone, charcoal, chalk.

- Display: Cormorant Garamond · Sans: Inter · Mono: JetBrains Mono
  (self-hosted through Fontsource, no external font requests).
- No colour accents, gradients, emojis, glassmorphism, heavy blurred shadows, pill buttons
  or rounded corners.
- Sharp corners, hairline rules, generous editorial spacing.

## Accessibility and motion

- Semantic landmarks, a single `h1`, skip link, visible focus styles and real alt text.
- Technology Explorer is a real `tablist` with arrow-key navigation, `aria-selected`,
  roving `tabindex` and responsive tab layout.
- Mobile menu traps focus, closes on Escape and restores focus.
- The hero terminal pauses off-screen and when the tab is hidden. Its animated output is
  `aria-hidden`, the command field and mobile shortcut chips are keyboard accessible, and a
  visually hidden prose version carries the same presentation, education, certificate and
  contact information.
- Hero, reveals and terminal motion are enhanced with GSAP/Lenis; without JavaScript the page
  is fully readable (the terminal falls back to static prose) and the navbar remains
  available. `prefers-reduced-motion` disables smooth scrolling, floating, typing, autoplaying
  video and entrance animations.
- Content is ordered semantically so the page remains usable with CSS disabled.

## Verification

The finishing pass was checked at 360, 390, 768, 1024, 1280 and 1920 px:

- Lighthouse (mobile and desktop): **100 performance / 100 accessibility / 100 best
  practices / 100 SEO**.
- axe-core: 0 violations at 390 and 1280 px, with the mobile menu open and across every
  technology tab.
- No horizontal overflow, no console errors, correct active-nav behaviour and lazy video
  playback.
