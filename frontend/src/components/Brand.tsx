// Bundled with a hashed name, so a new logo is never hidden behind a cached copy. The browser-tab
// icon is the same drawing, in public/favicon.svg.
import logo from '../assets/logo.svg'
import { APP_NAME_LINES } from './appName'

/** The logo: an M for Manchester drawn as a line chart, two peaks of readings over an axis. Decorative beside the name. */
export function BrandLogo({ size, className }: { readonly size: number; readonly className?: string }) {
  return <img className={className} src={logo} alt="" width={size} height={size} />
}

/** "Manchester Air / POLLUTION TRACKER": two short lines that fit a phone's navbar. */
export function Wordmark() {
  return (
    <span className="wordmark" aria-hidden="true">
      <span className="wordmark-main">{APP_NAME_LINES[0]}</span>
      <span className="wordmark-sub">{APP_NAME_LINES[1]}</span>
    </span>
  )
}
