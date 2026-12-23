/**
 * Non-component helpers for the Nura Together UI.
 */
import { useEffect, useState } from 'react';
import { getClient } from '../net/client';

/** Milliseconds left until a server timestamp, ticking. */
export function useServerCountdown(target, stepMs = 200) {
  const [left, setLeft] = useState(() =>
    target ? Math.max(0, target - getClient().serverNow()) : 0,
  );
  useEffect(() => {
    if (!target) return undefined;
    const update = () => setLeft(Math.max(0, target - getClient().serverNow()));
    update();
    const id = setInterval(update, stepMs);
    return () => clearInterval(id);
  }, [target, stepMs]);
  return left;
}

export const formatClock = (ms) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** Copy to clipboard with a fallback for older browsers. */
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const el = document.createElement('textarea');
    el.value = text;
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    el.remove();
    return ok;
  }
}

export const inviteUrl = (code, teamId) =>
  `${window.location.origin}/together/${code}${teamId ? `?team=${teamId}` : ''}`;

export const whatsappUrl = (text) => `https://wa.me/?text=${encodeURIComponent(text)}`;
