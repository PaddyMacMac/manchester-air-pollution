<h1><img src="frontend/public/favicon.svg" alt="" width="64" height="64" align="middle"> Manchester Air Pollution Tracker</h1>

Air-quality and traffic dashboard for ten sites in Manchester and Salford. The Java 25/Spring Boot
backend serves a React and TypeScript frontend and stores readings in PostgreSQL.

**Live preview:** https://paddymacmac.github.io/manchester-air-pollution/

![The Manchester Air Pollution Tracker dashboard](docs/screenshots/dashboard-preview.png)

## Run on Windows

Install JDK 25 or newer, then run `start.bat`. It builds the app on first launch, starts it at
<http://localhost:8080>, and opens the browser. The app includes PostgreSQL and sample readings;
the sample sign-in is `demo` / `demo`. Change the default credentials before exposing the app to a
network.

Run `start.bat rebuild` after changing the code. Press **Ctrl+C** in its window to stop the app.

## Project notes

- The sample month is generated for demonstration; only the final day's readings come from the
  supplied export. See [data/README.md](data/README.md).
- The frontend and its commands are documented in [frontend/README.md](frontend/README.md).
- Database scripts are documented in [database/README.md](database/README.md).
- Architecture, configuration, API and test details: [docs/TECHNICAL.md](docs/TECHNICAL.md).
