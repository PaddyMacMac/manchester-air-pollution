# frontend

The Manchester Air Pollution Tracker dashboard: React 19, Vite 8 and TypeScript 7, with React-Bootstrap on Bootstrap 5.3, Recharts 3, and Leaflet with OpenStreetMap for the sensor map.

![Sign-in page](../docs/screenshots/login.png)

## Scripts

| Command | What it does |
|---|---|
| `npm install` | Install dependencies (Node 22.12+; 24 recommended) |
| `npm run dev` | Vite dev server on <http://localhost:5173>, proxying `/api` to `http://localhost:8080` (override with `MTP_BACKEND_URL`) |
| `npm run build` | Type-check and build into `dist/` (Maven packages it into the Spring Boot jar) |
| `npm run build:demo` | The static version: a Vite build in `dist-demo/` (`index.html`, `favicon.svg`, `assets/`) running on bundled data with no backend, for cPanel or GitHub Pages (sign in with demo / demo) |
| `npm run preview:demo` | Serves `dist-demo/` on <http://localhost:4174> |
| `npm run package:website` | The static version as a standalone Vite project in `dist-website/manchester-air-pollution-website/`: source, unit tests, a GitHub Pages workflow, a README and a built `dist/` (see `scripts/package-website.mjs` and `website/`) |
| `npm run lint` | oxlint |
| `npm run typecheck` | `tsc -b` |
| `npm test` | Unit and component tests: Vitest (jsdom, Testing Library) |
| `npm run e2e:install` | Downloads Playwright's Chromium (once) |
| `npm run e2e` | End-to-end tests: builds the static version, serves it on port 4174 and drives it with Playwright |

## Structure

The code is layered: pure data and functions at the bottom, React views on top.

```text
src/
├── lib/                 pure logic, no React: health bands, colours, UK-time formatting, CSV parser,
│                        scales, statistics, label placement, Manchester landmarks
├── api/                 the DashboardApi port, its fetch adapter (httpApi), session, types
│   └── demo/            the in-browser adapter for the static version
├── hooks/               useQuery: loading state as data, for every request
├── components/          shared Bootstrap-based pieces: Panel, PageHeader, Icon, band key, feedback
├── filters/             the search and filter panel and the bar that follows the page: model
│                        (settings.ts), location search, panel, bar
├── dashboard/           summary model and tiles, chart cards, data hooks
│   └── charts/          sites over time (all together, or one), ranking, sensor map (Leaflet),
│                        hour-of-day grid, correlation
├── readings/            readings table, its column model, and the page
├── imports/             import model, file and URL forms, outcome, history
├── auth/                AuthProvider, login page (React 19 form actions)
├── layout/              navbar and footer
├── assets/              the pictures on the dashboard, sign-in and import pages, and the logo
└── styles/theme.css     the theme: Bootstrap variables, cards, charts and map
e2e/                     Playwright tests: sign-in, dashboard and map, readings and imports, phone and
                         laptop layouts, and the static build served from a sub-folder
```

Components come from React-Bootstrap wherever Bootstrap has one: `Navbar`, `Nav`, `Card`, `Form`,
`InputGroup`, `Dropdown`, `Button`, `ToggleButtonGroup`, `Badge`, `ProgressBar`, `Alert`, `Spinner`,
`Table`, `Row` and `Col`. The health levels are Bootstrap's `success`, `warning` and `danger` colours,
so badges, alerts, table cells and progress bars match the charts. `theme.css` sets Bootstrap's
variables and adds only what Bootstrap has no component for.

Unit tests (`*.test.ts`) sit next to the code they test, and component tests (`*.test.tsx`) render
components with Testing Library and check what a person sees: the search and filter panel, the
filter bar, the air-quality card, band legend, readings table, hour-of-day grid, navbar and footer. The end-to-end
tests run against the static version, so they need no backend; they refuse map tiles, so they never
depend on OpenStreetMap. `MTP_E2E_CHANNEL=chrome` runs them in an installed Chrome.

## Static version

`npm run build:demo` builds with `--mode demo` and `--base ./`. In demo mode `src/api/index.ts`
answers every request in the browser from the bundled sample month (`src/api/demo/month-readings.csv`), so the result in
`dist-demo/` is a static site: `index.html`, `favicon.svg` and `assets/`, linked with relative paths
so it works from any folder on any web host. Demo builds are one plain script (an IIFE with the CSS
inside, rather than ES modules; see `vite.config.ts`), because browsers refuse module scripts on a
page opened straight from disk: so `dist-demo/index.html` also works with a double-click.

`npm run package:website` copies this source into a standalone Vite project for the static site,
with its own `npm run dev` / `build` / `preview` (built with `--mode demo`), a GitHub Pages
workflow and the README in `website/`, then builds its `dist/`. See docs/TECHNICAL.md for
publishing on cPanel or GitHub Pages.

## Charts

The design follows a few fixed rules:

- **Colour means a health level, and nothing else:**
  - safe green, warning amber and high red mark values of pollutants the chosen guide grades
    (WHO 2021 or the UK DAQI, from `GET /api/health-guides`);
  - every level also shows its icon (check, triangle, octagon) and its name; the scatter plot uses a
    shape per level, and tables have a *Level* column;
  - variables without health levels use one blue, and say so in the legend;
  - the three status colours were checked for colour-blind separation (ΔE ≥ 9.8 between green and
    red for red–green colour blindness; see `src/lib/colors.ts`). Amber is light, so it is never the
    only cue.
- **Bands in context.** The site chart and the scatter plot tint the safe, warning and high
  bands behind the data and draw the limits as dashed lines; the ranking draws them across the bars.
  A limit far above the data is left out rather than squashing the chart.
- **Ten locations.** Never ten overlaid lines. *All sites* gives every site its own small chart on
  one shared scale (so heights compare), highest average first, each headed by its name, average
  and level, with the whole tile a button that opens the site. *One site* shows the site picked from
  a list on the chart, with its latest, average and highest reading next to the list. Both draw the
  average of all sites as a dashed line.
- **Long ranges stay readable.** The time interval starts on *Automatic*, which averages the readings
  to suit the date range (every reading up to two days, hourly up to ten, daily up to three months,
  weekly beyond), so a chart never crams hundreds of points into a few hundred pixels. The chart's
  subtitle names the interval.
- **Readability:**
  - bars start at zero;
  - axes use round, evenly spaced ticks;
  - gridlines are hairlines;
  - the site's line is 2.25 px with ringed markers in the colour of their level for up to 40
    points, and the line alone beyond that; a crowded scatter plot uses smaller, lighter marks;
  - labels are sparing, and end labels are dropped when they would collide.
- **Accessibility:**
  - every chart has a table view;
  - tooltips show values first and never hold information found nowhere else;
  - map markers can be reached with the keyboard and open their popup with Enter.
- **The sensor map** shows each sensor's latest reading by default, the current state, and switches
  to the period's average. Sensors are named first, then landmarks, each beside, above or below its
  marker so that no name covers another, a marker or the map's buttons at the current zoom; a name
  with no room is left out, and the marker still names itself when selected. On a phone the names
  are shortened (Rd, Gdns) and the landmarks go unnamed.
- **Loading:** while new data loads, the previous render stays on screen at reduced opacity instead
  of flashing a skeleton.

## API access

`src/api/index.ts` picks the implementation: `httpApi` normally, or the demo API in
`--mode demo` builds. The demo is loaded with a dynamic import, so production bundles exclude it.
The bearer token lives in `sessionStorage`; a 401 response signs the user out.
