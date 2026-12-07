# Manchester Air Pollution Tracker: static website

How clean is the air at Manchester's roadsides? This dashboard follows air pollution and traffic at
10 roadside sites across Manchester and Salford and grades every reading **safe**, **warning** or
**high** against the WHO 2021 guidelines or the UK Daily Air Quality Index.

This is the static version: the whole app runs in the browser on a month of sample readings, with no
server or database, so it can be hosted anywhere that serves files, such as GitHub Pages or cPanel.

**Live preview:** https://github.com/PaddyMacMac/manchester-air-pollution

![The dashboard](screenshots/dashboard.png)

## Try it

- **Straight away:** open `dist/index.html` (double-click it). The site is already built.
- **Sign in** with the sample account, already filled in: username `demo`, password `demo`.
  Nothing you do is saved: imports and changes last until you reload the page.
- The sample month is dated afresh on every visit, so it always ends within the past day.

## Run and build it yourself

You need [Node.js](https://nodejs.org) 22.12 or newer. In this folder:

| Command | What it does |
|---|---|
| `npm install` | Installs the libraries (once) |
| `npm run dev` | Runs the site at http://localhost:5173, reloading as you edit |
| `npm run build` | Type-checks and builds the site into `dist/` |
| `npm run preview` | Serves `dist/` at http://localhost:4173, to check the build |
| `npm test` | Runs the unit and component tests (Vitest) |
| `npm run lint` | Checks the code (oxlint) |

The build is `index.html`, `favicon.svg` and an `assets/` folder, linked with relative paths, so it
works from any folder of any host. It is one plain script (not JavaScript modules), so it also works
when `index.html` is opened straight from disk.

## Put it online

**GitHub Pages:** push this folder to a GitHub repository, then in the repository's
*Settings > Pages > Build and deployment*, set *Source* to **GitHub Actions**. The workflow in
`.github/workflows/deploy.yml` tests, builds and publishes the site on every push to `main` (or run
it from the *Actions* tab). The site appears at `https://<your-name>.github.io/<repository>/`.

**cPanel or any web host:** upload the *contents* of `dist/` (not the folder itself) into
`public_html/`, or into a sub-folder such as `public_html/air-quality/` for
`https://your-site/air-quality/`. Run `npm run build` first if you changed anything.

## What is in it

```
index.html            the page Vite builds from
public/favicon.svg    the logo, also the browser-tab icon
src/
  api/demo/           the in-browser stand-in for the server, and the sample month (CSV)
  auth/               sign-in
  dashboard/          the dashboard: its sections, cards and charts (Recharts, Leaflet map)
  filters/            search and filter: the panel, the bar that follows the page, their settings
  imports/ readings/  the Import data and Readings pages
  components/ layout/ shared pieces: navbar, footer, logo, icons, panels
  lib/                formatting, UK time, scales, statistics, health levels, map labels
  styles/theme.css    the look: Bootstrap 5 with the app's colours and glossy cards
dist/                 the built site, ready to upload
vite.config.ts        build settings: the static version is built with --mode demo
```

Built with React 19, TypeScript, Vite, React-Bootstrap, Recharts and Leaflet. The full app, with a
Spring Boot server and PostgreSQL that keep imports, shares this source; this folder is the part
that runs on its own.

## The data

AQMesh pods measure air quality and weather, and VivaCity sensors count traffic, at each site. The
sample is a cleaned month of readings (7,120 rows). Map tiles come from OpenStreetMap; offline, the
sensors still show on a plain grid.
