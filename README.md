# Anvee Interiors

Website for **Anvee Interiors**, Anjali Zala's interior design studio in Vadodara. Built with React, Vite and three.js.

The logo is an arched doorway, so the home page opens on a front door and walks you through a 3D house whose rooms are modelled on real Anvee projects, while the light moves from morning to evening. Every project photo has a depth map, so you can look into it as if through a window. The palette (limewash, linen, travertine, oak and walnut) is sampled from the studio's own project photos and lives at the top of `src/styles/base.css`.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/, every page prerendered to HTML
npm run preview  # serves dist/ the way the host does, at http://127.0.0.1:4173
npm run lint
```

Vercel needs no settings beyond the defaults (`npm run build`, output `dist`).

## Change the content

| What | Where |
| --- | --- |
| Phone, email, address, social links, FAQs, testimonials, numbers | `src/data/site.js` |
| Projects and photo captions | `src/data/projects.js` |
| Service pages | `src/data/services.js` |
| Page titles, descriptions, structured data | `src/seo/meta.js` |
| Wall paints, chair fabrics and times of day in the 3D house | `src/three/looks.js` |

Empty values in `site.js` (street address, PIN code, Google Maps link, social profiles) are simply not shown. Fill them in when you have them; they also go into the structured data that Google reads.

### Add a project

1. Put the original photos in `project photos/<type>/<name>/` and add one line for the folder in `scripts/prepare-photos.mjs`.
2. Run `npm run photos`. It writes the web sizes to `public/projects/` and records each photo's size and colour.
3. Copy an existing entry in `src/data/projects.js` and edit it. The project then appears on its category page, in the sitemap and in the search metadata. To give it a window on the home page, add its slug to `ROWS` in `src/home/Work.jsx`.

New photos work without a depth map: the 3D effect falls back to a generic room shape. Depth maps for the current photos are in `public/depth/` (made with Depth Anything, Apache 2.0).

## Search

- `npm run build` renders all pages to static HTML and writes `sitemap.xml`, `robots.txt` and a real `404.html`.
- Search tags, the sitemap and link previews use `https://anveeinterior.com`. If the site ever moves, change `SITE_URL` in `src/data/site.js` or set `VITE_SITE_URL` in the host's build settings.
- Google Search Console: the verification code is `googleVerification` in `src/data/site.js` (or set `GOOGLE_SITE_VERIFICATION` in the build settings).

## How it is put together

```
src/
  data/     content: site.js, projects.js, services.js
  home/     home page sections, and director.js, which connects scrolling to the 3D house
  pages/    projects, project, services, service, consultation, 404
  three/    the 3D house: house.js (engine), shaders.js, rig.js (camera), planLines.js, looks.js
  gl/       depth.js, the 3D photos
  seo/      meta.js
  ui/       header, footer, doorways, page transitions, photo viewer
tools/house/  Blender scripts that model the house and bake its light (only needed to change the 3D model)
```

The light in the 3D house is path traced ahead of time for four times of day and stored in `public/house/`, so it runs on ordinary phones. Visitors who prefer reduced motion, are saving data or have no WebGL get the same story as pictures.
