/**
 * Small shared pieces of the Nura Together UI.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getClient } from '../net/client';
import { useTogether } from '../net/store';
import { AVATARS } from '../games/catalog';
import { isMuted, setMuted, sfx } from '../sound';

export function TopBar({ dark = false, children }) {
  return (
    <div className="tg-top" style={dark ? { color: '#fff' } : undefined}>
      <div className="tg-brand" style={dark ? { color: '#fff' } : undefined}>
        <Link to="/together" className="tg-brand-mark" aria-label="Nura Together home">
          💞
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
      {muted ? '🔇' : '🔊'}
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
  return (
    <div className="tg-avatars" role="group" aria-label="Choose your avatar">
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

export function Sheet({ title, sub, onClose, children }) {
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
      <div className="tg-sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div className="tg-sheet-head">
          <div>
            <h2>{title}</h2>
            {sub && <p className="tg-hint" style={{ margin: 0 }}>{sub}</p>}
          </div>
          <button type="button" className="tg-icon-btn" aria-label="Close" onClick={onClose}>
            ✕
          </button>
        </div>
        {children}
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
