/**
 * Small shared pieces of the Nura Together UI.
 */
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import mark from '../../assets/images/logo-mark.svg';
import { getClient } from '../net/client';
import { useTogether } from '../net/store';
import { AVATARS } from '../games/catalog';
import { isMuted, setMuted, sfx } from '../sound';

export function TopBar({ dark = false, children }) {
  return (
    <div className="tg-top" style={dark ? { color: '#fff' } : undefined}>
      <div className="tg-brand" style={dark ? { color: '#fff' } : undefined}>
        <Link to="/together" className="tg-brand-mark" aria-label="Nura Together home">
          <img src={mark} alt="" width="26" height="32" />
        </Link>
        <span>
          <Link to="/together" className="tg-brand-name">
            <b>Nura Together</b>
          </Link>
          <Link to="/" className="tg-brand-by" style={dark ? { color: 'rgba(255,255,255,.65)' } : undefined}>
            by The Nura Care
          </Link>
        </span>
      </div>
      <div className="tg-top-right">
        {children}
        <ConnectionPill />
        <MuteButton />
      </div>
    </div>
  );
}

export function ConnectionPill() {
  const { status } = useTogether();
  const map = {
    online: ['on', 'Online'],
    connecting: ['warn', 'Connecting…'],
    reconnecting: ['warn', 'Reconnecting…'],
    replaced: ['off', 'Open in another tab'],
    failed: ['off', 'Offline'],
    idle: ['warn', 'Connecting…'],
  };
  const [dot, label] = map[status] || map.idle;
  return (
    <span className={`tg-pill is-${dot}`} role="status" aria-live="polite">
      <span className={`tg-dot ${dot}`} />
      <span className="tg-pill-label">{label}</span>
      {(status === 'failed' || status === 'replaced') && (
        <button
          type="button"
          className="tg-btn tg-btn-sm tg-btn-light"
          style={{ minHeight: 26, padding: '0 8px', marginLeft: 4 }}
          onClick={() => getClient().reconnectNow()}
        >
          Retry
        </button>
      )}
    </span>
  );
}

export function MuteButton() {
  const [muted, setState] = useState(isMuted());
  return (
    <button
      type="button"
      className="tg-icon-btn"
      aria-label={muted ? 'Turn sound on' : 'Mute sound'}
      aria-pressed={muted}
      onClick={() => {
        setMuted(!muted);
        setState(!muted);
        if (muted) sfx.click();
      }}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9.500v5h3.500L12 18.500v-13L7.5 9.500Z" />
        <path d={muted ? 'm16 9.5 5 5M21 9.500l-5 5' : 'M15.5 9a4.2 4.2 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11'} />
      </svg>
    </button>
  );
}

export function Avatar({ emoji, online, size }) {
  return (
    <span className={`tg-avatar${size === 'sm' ? ' sm' : ''}`} aria-hidden="true">
      {emoji}
      {online != null && <span className={`tg-dot ${online ? 'on' : 'off'}`} />}
    </span>
  );
}

export function AvatarPicker({ value, onChange }) {
  // On phones the avatars are one swipeable row; open it on the picked one.
  const row = useRef(null);
  useEffect(() => {
    const on = row.current?.querySelector('[aria-pressed="true"]');
    if (on) row.current.scrollLeft = on.offsetLeft - row.current.offsetLeft - (row.current.clientWidth - on.clientWidth) / 2;
  }, []);
  return (
    <div ref={row} className="tg-avatars" role="group" aria-label="Choose your avatar">
      {AVATARS.map((a) => (
        <button
          key={a}
          type="button"
          className="tg-avatar-pick"
          aria-pressed={value === a}
          aria-label={`Avatar ${a}`}
          onClick={() => onChange(a)}
        >
          {a}
        </button>
      ))}
    </div>
  );
}

export function Toasts() {
  const { toasts } = useTogether();
  return (
    <div className="tg-toasts" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`tg-toast ${t.kind}`}>
          {t.text}
        </div>
      ))}
    </div>
  );
}

/** A dialog; a bottom sheet on phones. `aside` is a picture beside it on wide screens. */
export function Sheet({ title, sub, aside, onClose, children }) {
  // The page behind stays still while the sheet is open.
  useEffect(() => {
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = before;
    };
  }, []);
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div
      className="tg-sheet-backdrop"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className={`tg-sheet${aside ? ' has-aside' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        {aside}
        <div className="tg-sheet-main">
        <div className="tg-sheet-head">
          <div>
            <h2>{title}</h2>
            {sub && <p className="tg-hint" style={{ margin: 0 }}>{sub}</p>}
          </div>
          <button type="button" className="tg-icon-btn" aria-label="Close" onClick={onClose}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </div>
        {children}
        </div>
      </div>
    </div>
  );
}

export function Spinner({ label = 'Loading…' }) {
  return (
    <div className="tg-center">
      <div>
        <div className="tg-spinner" style={{ margin: '0 auto 12px' }} />
        <div className="tg-hint">{label}</div>
      </div>
    </div>
  );
}

/** A number that counts up to its value (instantly with reduced motion). */
export function CountUp({ value, duration = 900, delay = 0 }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setShown(value);
      return undefined;
    }
    let raf;
    const start = performance.now() + delay;
    const step = (now) => {
      const k = Math.min(1, Math.max(0, (now - start) / duration));
      setShown(Math.round(value * (1 - (1 - k) ** 3)));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, duration, delay]);
  return <>{shown}</>;
}
