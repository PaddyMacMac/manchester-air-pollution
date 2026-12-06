# Frontend

React and TypeScript dashboard built with Vite. Node.js 22.12 or newer is required; the CI workflow
uses Node 24.

Run these commands from this directory:

| Command | Purpose |
|---|---|
| `npm ci` | Install the locked dependencies |
| `npm run dev` | Start the development server at <http://localhost:5173>; the backend should run at port 8080 |
| `npm run build` | Type-check and build the app for the Java backend |
| `npm run lint` | Lint the frontend |
| `npm run typecheck` | Run the TypeScript checks |
| `npm test` | Run unit and component tests |
| `npm run e2e:install` | Install Playwright's Chromium browser |
| `npm run e2e` | Run browser end-to-end tests |
| `npm run build:demo` | Build the standalone browser demo into `dist-demo/` |
| `npm run preview:demo` | Preview the demo at <http://localhost:4174> |

The demo uses bundled sample data and does not require the backend. The sample month contains
generated demonstration readings; see [data/README.md](../data/README.md).
