import { Link } from 'react-router-dom';
import { ANDROID_PLAY_STORE_URL, WEB_APP_URL } from '../constants';

const STORES = {
  android: {
    href: ANDROID_PLAY_STORE_URL,
    small: 'Get it on',
    name: 'Google Play',
    icon: (
      <>
        <path fill="#00C4FF" d="M4 2.6v18.8L13.4 12Z" />
        <path fill="#00E676" d="M4 2.6 13.4 12l3-3L5.6 2.3C4.9 1.9 4.3 2 4 2.6Z" />
        <path fill="#FF3D47" d="M4 21.4 13.4 12l3 3-10.8 6.7c-.7.4-1.3.3-1.6-.3Z" />
        <path fill="#FFCE00" d="m16.4 9 3.9 2.2c.8.5.8 1.2 0 1.6L16.4 15l-3-3Z" />
      </>
    ),
  },
  // No App Store release: this opens the web app, which installs from Safari.
  iphone: {
    href: WEB_APP_URL,
    small: 'Install on',
    name: 'iPhone',
    icon: (
      <path fill="currentColor" d="M17.05 12.54c-.03-2.72 2.22-4.03 2.32-4.09-1.27-1.85-3.23-2.1-3.93-2.13-1.67-.17-3.26.98-4.11.98-.85 0-2.15-.96-3.54-.93-1.82.03-3.5 1.06-4.44 2.69-1.89 3.28-.48 8.14 1.36 10.8.9 1.3 1.97 2.77 3.38 2.71 1.36-.05 1.87-.88 3.51-.88s2.1.88 3.54.85c1.46-.03 2.39-1.33 3.28-2.64 1.04-1.51 1.46-2.97 1.49-3.05-.03-.01-2.85-1.09-2.88-4.34ZM14.35 4.57c.75-.91 1.26-2.17 1.12-3.43-1.08.04-2.39.72-3.17 1.63-.7.81-1.31 2.1-1.14 3.33 1.2.09 2.44-.62 3.19-1.53Z" />
    ),
  },
};

export function StoreBadge({ store }) {
  const s = STORES[store];
  return (
    <a href={s.href} className="badge">
      <svg viewBox="0 0 24 24" aria-hidden="true">{s.icon}</svg>
      <span><small>{s.small}</small><strong>{s.name}</strong></span>
    </a>
  );
}

/** Google Play and iPhone, as a matching pair. `onDark` for dark sections. */
export default function GetApp({ onDark = false, note = true }) {
  return (
    <div className={`get-app ${onDark ? 'get-app--dark' : ''}`}>
      <div className="get-app__buttons">
        <StoreBadge store="android" />
        <StoreBadge store="iphone" />
      </div>
      {note && <p className="get-app__note"><Link to="/download#iphone">How to install on iPhone</Link></p>}
    </div>
  );
}
