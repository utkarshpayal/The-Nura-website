import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import Nav from '../components/Nav';
import Footer from '../components/Footer';
import Newsletter from '../components/Newsletter';
import { StoreBadge } from '../components/GetApp';
import PageHero from '../components/PageHero';
import { ANDROID_PLAY_STORE_URL, WEB_APP_URL } from '../constants';
import usePageSeo from '../hooks/usePageSeo';

const IPHONE_STEPS = [
  <>Open <a href={WEB_APP_URL}>app.thenura.care</a> in Safari.</>,
  <>Tap <b>Share</b> <ShareIcon />. If you don&apos;t see it, tap <b>•••</b> first.</>,
  <>Scroll down and tap <b>Add to Home Screen</b>, then <b>Add</b>.</>,
  <>Open Nura from its new icon and sign in.</>,
];

function ShareIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ verticalAlign: '-3px' }}>
      <path d="M12 15V3M8 6.5 12 3l4 3.5M8 10H6a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1h-2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Qr({ value, title, label }) {
  return (
    <div className="install__qr">
      <QRCodeSVG value={value} size={104} level="M" marginSize={2} fgColor="#1E1823" bgColor="#FFFFFF" title={title} />
      <span>{label}</span>
    </div>
  );
}

export default function Download() {
  usePageSeo('/download');

  // Links here from other pages carry #iphone; the router doesn't scroll to it.
  const { hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' });
  }, [hash]);

  return (
    <div className="page">
      <Nav />
      <PageHero title="Get Nura on your phone" subtitle="Free, with no ads. Your account and logs are the same on every device." />

      <div className="container install">
        <section id="android" className="install__card">
          <h2>Android</h2>
          <p>Install it from Google Play. Needs Android 10 or later.</p>
          <StoreBadge store="android" />
          <Qr value={ANDROID_PLAY_STORE_URL} title="QR code: Nura on Google Play" label="On a computer? Scan this with your Android phone." />
        </section>

        <section id="iphone" className="install__card install__card--iphone">
          <h2>iPhone and iPad</h2>
          <p>Nura installs from Safari in under a minute, without the App Store. Works best on iOS 16.4 or later.</p>
          <ol>
            {IPHONE_STEPS.map((step, i) => <li key={i}><span>{step}</span></li>)}
          </ol>
          <a href={WEB_APP_URL} className="btn btn-brand">Open app.thenura.care</a>
          <Qr value={WEB_APP_URL} title="QR code: app.thenura.care" label="On a computer? Scan this with your iPhone camera." />
        </section>
      </div>

      <p className="container install__web">
        No phone nearby? <a href={WEB_APP_URL}>Use Nura in your browser</a>
      </p>

      <Newsletter title="Not ready yet? Get cycle tips instead" subtitle="One thoughtful email a month. No spam, unsubscribe anytime." padding="64px 32px 96px" />
      <Footer />
    </div>
  );
}
