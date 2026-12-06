<img src="frontend/public/favicon.svg" alt="" width="88" height="88">

# Manchester Air Pollution Tracker

A dashboard of air quality (AQMesh pods) and traffic (VivaCity sensors) at ten Manchester roadside
sites, with every pollutant graded safe, warning or high.

![The Manchester Air Pollution Tracker dashboard](docs/screenshots/dashboard.png)

## Run it (Windows 11)

Double-click **`start.bat`**. That's all.

It uses the JDK 25 you already have, wherever it is: `JAVA_HOME`, the `PATH`, Program Files or the
JDKs IntelliJ downloads. If you also have a newer JDK, such as 26, it still picks 25, the version the
project is built and tested with, and says which one it is using. The first run builds the app, which
takes a few minutes; later runs start in seconds. There's no database, Docker, Node or settings to
install. Your browser opens <http://localhost:8080> when the app is ready.

**Sign in with the sample account: `demo` / `demo`** (it's also shown under the sign-in form)

The app comes with a month of sample readings, dated so that it ends on the day you first start the
app. The database is built into the app and keeps your data between runs, the sample month included;
to load the month again, ending today, start again with an empty database (see below). The
browser-only version dates the month afresh on every visit.

| To… | Do this |
|---|---|
| Stop the app | Press **Ctrl+C** in the `start.bat` window |
| Run it after changing the code | `start.bat rebuild` |
| Start again with an empty database, and the sample month ending today | Stop the app and delete the folder `%USERPROFILE%\.manchester_air_pollution` (this also deletes anything you imported) |

## IntelliJ IDEA

**File → Open…** and choose this folder. Set the project SDK to JDK 25 (**File → Project
Structure**), choosing 25 even if you also have 26. Run `start.bat` once so the dashboard gets built, then use the **Run app** button in the
toolbar instead of the script.

## Set up GitHub Actions (CI)

The project comes with a ready-made pipeline, `.github/workflows/ci.yml`. On every push to `main` and
every pull request, GitHub builds the app and runs all of its tests on GitHub's own machines:

- **Backend:** builds the Java with JDK 25, runs the unit and integration tests against a PostgreSQL
  database, then runs the SQL script tests.
- **Frontend:** lint, type check, unit tests, the browser tests in Chromium, and a production build.

To set it up, once:

1. Install Git with `winget install Git.Git`, then open a new PowerShell window.
2. On [github.com](https://github.com), create a new repository (**+** → **New repository**). Leave it
   empty: no README, `.gitignore` or licence.
3. In PowerShell, in this folder (the one with `start.bat`), run these, using your own details and
   the repository's address:
   ```powershell
   git config --global user.name "Your Name"
   git config --global user.email "you@example.com"
   git init -b main
   git add .
   git commit -m "First version"
   git remote add origin https://github.com/YOUR-NAME/YOUR-REPOSITORY.git
   git push -u origin main
   ```
   The first push opens a browser window to sign in to GitHub. The two `git config` lines are only
   needed the first time you use Git.
4. Open the repository's **Actions** tab. The **CI** run starts by itself and takes 5 to 10 minutes the
   first time. A green tick means everything passed. If something fails, open the run, then the job
   marked with a red cross, to read the log; the test reports are attached at the bottom of the run's
   page.

From then on, every `git push` runs it again. If nothing appears in the Actions tab, check
**Settings** → **Actions** → **General** allows actions to run.

Optional extras:

- **Publish the browser-only version** on GitHub Pages: **Settings** → **Pages** → **Source:
  GitHub Actions**. The **GitHub Pages** workflow then publishes it at
  `https://YOUR-NAME.github.io/YOUR-REPOSITORY/` (sign in with `demo` / `demo`) whenever the
  frontend changes. On a free GitHub account, Pages needs the repository to be public.
- **Stop changes that break the tests:** in **Settings** → **Branches**, add a rule for `main` that
  requires the two CI jobs to pass.
- **Show the result in this README:** add
  `![CI](https://github.com/YOUR-NAME/YOUR-REPOSITORY/actions/workflows/ci.yml/badge.svg)` under the
  title.

## If something goes wrong

| Problem | Fix |
|---|---|
| *Windows protected your PC* when you open `start.bat` | Windows warns about scripts from downloaded zips. Choose **More info** → **Run anyway**. |
| *Java 25 was not found* | Install it with `winget install EclipseAdoptium.Temurin.25.JDK`, or set `JAVA_HOME` to the folder of the JDK 25 you have, then double-click `start.bat` again. |
| *Port 8080 was already in use* | The app is already running in another window, or another program uses port 8080. |
| The app fails to start with an error about the database or port 54321 | The database was left running after the app was closed without Ctrl+C. Restart Windows, or end `postgres.exe` in Task Manager. |
| The app stops with an error about `VCRUNTIME140.dll` or `initdb` | The built-in database needs Microsoft's Visual C++ runtime: `winget install Microsoft.VCRedist.2015+.x64`, then run `start.bat` again. |
| The build fails behind a company proxy | The first build downloads Maven, Node and libraries from the internet. Ask IT for proxy settings. |

## More

[docs/TECHNICAL.md](docs/TECHNICAL.md) covers the features, architecture, data model, API, settings,
tests and the static version for cPanel or GitHub Pages.
