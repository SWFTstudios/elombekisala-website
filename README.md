# elombekisala.com

Portfolio and résumé site for Elombe Kisala. Plain static HTML, generated from data and committed, so any static host (Cloudflare Pages, root as output, no build command) can serve it.

## Edit content

| What | Where |
| --- | --- |
| Case studies (all of `/work/`) | `src/build/data/projects.mjs` |
| Build-log commit highlights | `src/build/data/commits.json` |
| Toolkit, experience, testimonials, process, contact links | `src/build/data/site.mjs` |
| Services (12 services in 4 groups, incl. Payload CMS) | `src/build/data/services.mjs` |
| Animated work previews (SVG) | `src/build/data/art.mjs` |
| Service detail pages, blog posts, privacy, terms | `src/content/pages/*.html` (blog list: `content/posts.json`) |
| Styles | `assets/css/site.css` |
| Interactions and motion | `assets/js/site.js` |
| The garden (`/#garden`): works in progress, their previews and when they were last watered | `GARDEN` in `assets/js/dream/data.js`, pictures in `assets/garden/wip/` |
| Dream world on the homepage: words, dates and links of every dream | `assets/js/dream/data.js` |
| Dream models, one function per dream | `assets/js/dream/scenes.js` (built with the helpers in `kit.js`) |
| Dream journey, camera, clicks and timeline | `assets/js/dream/app.js` |
| Dream sky, clouds and camera effects | `assets/js/dream/lens.js` |
| Service film shots: one per service, plus the folding street at the top of the services page | scenes in `src/worlds/scenes.py`, light and materials in `src/worlds/studio.py`. Render with `python src/worlds/render.py <scene> <folder> 31 1280 640 10` (Blender's `bpy`), then `src/worlds/encode.sh <folder> <scene>` writes `assets/films/`. Playback is `assets/js/films.js`; names and descriptions are `fig` and `world` in `services.mjs` |
| The way in: asleep, the eye opens, down the shaft, out into the live world | film in `assets/dream/fall-*`, timing and the opening onto the 3D world in `src/build/arrive.js`, the shaft in `src/worlds/tunnel.py`, joined by `src/worlds/opening/encode.sh` |
| Elombe's figure in the 3D world | `assets/js/dream/figure.js` (sculpted from the About photo), posed by `person()` in `kit.js` |
| Dream styles, and the dream look on the other pages | `assets/css/dream.css` |
| Pictures of the dreams (`<dream>-dusk.webp`, `<dream>-dawn.webp`) | `assets/dream/` |
| Project images | `assets/work/<slug>/` (`cover.webp`, `cover-sm.webp`, gallery shots) |

Then run:

```sh
npm run build   # regenerates every page, sitemap.xml and llms.txt
npm run dev     # build + serve at http://localhost:8080
```

### Add a case study

1. Add images to `assets/work/<slug>/`: `cover.webp` (about 2000px wide), `cover-sm.webp` (960px) and any gallery shots.
2. Add an entry to `projects` in `src/build/data/projects.mjs` (the field list is at the top of the file). Give it `featured: n` to show it in the homepage stack.
3. Optional: add highlights for the build log to `commits.json` under the same slug.
4. Give it a dream: an entry in `DREAMS` (`assets/js/dream/data.js`, with the case study's `slug`), a model of the same name in `scenes.js`, and two stills in `assets/dream/`. The build prints a warning for any project without one, and its case study then shows the plain header.
5. `npm run build` and commit the generated HTML.

## How it's built

- **The dream:** the homepage opens as a 3D world built with three.js. A sleeping figure, a fall into their mind, then 19 floating islands (one per project) joined by neurons that carry the real git branches. A slider winds the world back to 2023, and the last scene holds the contact form. Motion blur follows a 180° shutter at 24 fps (1/48 s). Every place has an address, such as `/#kiosk`, `/#time` and `/#talk`.
- **Simple version:** the same homepage without 3D. Visitors get it when they pick "Simple version" (remembered in localStorage as `ek-view`), when JavaScript is off, or when the browser has no WebGL 2. Its content is in the page either way, so search engines read it.
- **Speed:** phones get lighter models, and the world lowers its resolution and effects by itself when frames come slowly. With reduced motion there is no fall, no camera flight and no blur.
- **`/?studio`:** exposes the scene as `window.__scene` for tests and for rendering stills.
- **Themes:** light and dark, following the system setting until the visitor uses the header toggle (saved in localStorage, circular reveal via the View Transitions API).
- **Type:** Satoshi at a light display weight with bold-italic emphasis, and JetBrains Mono for `// labels`, self-hosted in `fonts/`.
- **Selected work:** a code-editor section with one tab ("file") per project. On desktop it pins and scrolling opens the next file; on phones the tabs are tappable.
- **Line art:** each service has an SVG drawing that draws itself in on scroll (`[data-draw]`).
- **Motion:** GSAP 3.13 with ScrollTrigger and SplitText, plus Lenis smooth scroll, self-hosted in `assets/vendor/` (GSAP standard license). Line-by-line text reveals, page-transition curtain, stacked project cards, a cursor-following project preview, magnetic buttons and a velocity-reactive marquee.
- **Theme:** the dream's own sky. Dark is dusk above the clouds on deep teal; light is morning.
- **Garden:** a small island in the dream where projects that aren't ready to show grow as plants, with a figure going round to water them. Picking a plant opens a short preview. The simple version lists the same projects. A new entry in `GARDEN` also needs a plant in `garden()` in `scenes.js`, in the same order. When a project is ready, remove it from `GARDEN` and add its case study and dream. The old `/garden/` address leads here.
- **three.js** r180 is self-hosted in `assets/vendor/three/` (MIT).
- **Accessibility:** everything is visible without JavaScript. Motion is skipped for `prefers-reduced-motion`, focus states are visible, and there's a skip link.
- **Contact form:** posts to FormSubmit (`formsubmit.co`) for elombekisala@gmail.com. The first submission sends an activation email to that inbox, which must be confirmed once.
- **Résumé:** `/about/` has a print stylesheet, and its "Save résumé as PDF" button opens the print dialog.

Legacy Webflow pages (`admin/`, `styleguide/`, `401.html`, `core-home-contact.html`) still use the old `css/` and `js/` files and were left as they were.
