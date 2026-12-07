// Packages the static version of the dashboard as a standalone Vite project for GitHub Pages or a
// web host: the source in the usual Vite layout (npm run dev / build / preview), its unit tests, a
// GitHub Pages workflow, a README, and a ready-built dist/ that also opens straight from disk.
//
//   npm run package:website   ->   dist-website/manchester-air-pollution-website/
//
// The app's source is copied as it is, so the static site never drifts from the full app.
import { execFileSync } from 'node:child_process'
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const frontend = join(dirname(fileURLToPath(import.meta.url)), '..')
const project = join(frontend, 'dist-website', 'manchester-air-pollution-website')

rmSync(join(frontend, 'dist-website'), { recursive: true, force: true })
mkdirSync(project, { recursive: true })

for (const entry of ['index.html', 'public', 'src', 'vite.config.ts', 'tsconfig.app.json', 'tsconfig.node.json', '.oxlintrc.json']) {
  cpSync(join(frontend, entry), join(project, entry), { recursive: true })
}
cpSync(join(frontend, 'website'), project, { recursive: true })
mkdirSync(join(project, 'screenshots'))
for (const shot of ['dashboard.png', 'login.png']) {
  cpSync(join(frontend, '..', 'docs', 'screenshots', shot), join(project, 'screenshots', shot))
}

// The browser tests (Playwright) need the full app's scripts, so they stay behind.
writeFileSync(
  join(project, 'tsconfig.json'),
  `${JSON.stringify({ files: [], references: [{ path: './tsconfig.app.json' }, { path: './tsconfig.node.json' }] }, null, 2)}\n`,
)

const app = JSON.parse(readFileSync(join(frontend, 'package.json'), 'utf8'))
const { '@playwright/test': _playwright, ...devDependencies } = app.devDependencies
const website = {
  name: 'manchester-air-pollution-website',
  private: true,
  version: app.version,
  description: 'Manchester Air Pollution Tracker: the static version, running in the browser on a month of sample readings',
  type: 'module',
  scripts: {
    dev: 'vite --mode demo',
    build: 'tsc -b && vite build --mode demo --base ./',
    preview: 'vite preview',
    lint: 'oxlint',
    typecheck: 'tsc -b',
    test: 'vitest run',
  },
  engines: app.engines,
  dependencies: app.dependencies,
  devDependencies,
}
writeFileSync(join(project, 'package.json'), `${JSON.stringify(website, null, 2)}\n`)

// The ready-built site, with the marker that stops GitHub Pages running Jekyll over it.
execFileSync('npx', ['vite', 'build', '--mode', 'demo', '--base', './', '--outDir', join(project, 'dist'), '--emptyOutDir'], {
  cwd: frontend,
  stdio: 'inherit',
  shell: process.platform === 'win32',
})
writeFileSync(join(project, 'dist', '.nojekyll'), '')

console.log(`\nThe website project is in ${project}`)
