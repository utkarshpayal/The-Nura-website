/**
 * Nura Together connection: a guest token from the API, then one WebSocket
 * to the backend's /together path that reconnects by itself. Messages are
 * `{ t, d }`; a request carries an `id` and resolves on the matching `ack`.
 * Contract: period-buddy-be docs/API_DOCUMENTATION.md § Nura Together.
 */
import { API_URL } from '../../lib/api';

const GUEST_KEY = 'nura.together.guest';
const PROFILE_KEY = 'nura.together.profile';

export const SOCKET_URL = `${API_URL.replace(/\/api\/?$/, '')}/together`.replace(/^http/, 'ws');

const readJson = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null');
  } catch {
    return null;
  }
};

const FIRST_AVATARS = ['🦊', '🐼', '🐨', '🦁', '🐯', '🐰', '🐸', '🐵', '🦄', '🐙', '🐧', '🦉'];
// A first-time player gets a random avatar, so a fresh lobby isn't all foxes.
export const loadProfile = () =>
  readJson(PROFILE_KEY) || {
    name: '',
    avatar: FIRST_AVATARS[Math.floor(Math.random() * FIRST_AVATARS.length)],
  };
export const saveProfile = (profile) => {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Private mode: the profile just isn't remembered.
  }
};

async function api(path, options = {}) {
  const res = await fetch(`${API_URL}/together${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  let body = null;
  try {
    body = await res.json();
  } catch {
    // no body
  }
  if (!res.ok) {
    const error = new Error(body?.message || `Request failed (${res.status})`);
    error.status = res.status;
    throw error;
  }
  return body?.data;
}

/** The stored guest token, renewed with the server (same id) or created. */
export async function ensureGuest() {
  const saved = readJson(GUEST_KEY);
  const data = await api('/guest', {
    method: 'POST',
    body: JSON.stringify({ token: saved?.token || null }),
  });
  try {
    localStorage.setItem(GUEST_KEY, JSON.stringify(data));
  } catch {
    // Private mode: a new guest each visit.
  }
  return data;
}

export const getRoomPreview = (code) => api(`/rooms/${encodeURIComponent(code)}`);
export const getDaily = () => api('/daily');
export const getLeaderboard = (period, board = 'tournament') =>
  api(`/leaderboard?period=${period}&board=${board}`);
export const getMyProfile = () => {
  const saved = readJson(GUEST_KEY);
  if (!saved?.token) return Promise.resolve({ couples: [], recent: [] });
  return api('/me', { headers: { Authorization: `Bearer ${saved.token}` } });
};

export class TogetherClient {
  constructor() {
    this.ws = null;
    this.status = 'idle'; // idle | connecting | online | reconnecting | replaced | failed
    this.playerId = null;
    this.listeners = new Map();
    this.pending = new Map();
    this.seq = 0;
    this.offset = 0;
    this.retry = 0;
    this.closedByUs = false;
  }

  on(type, fn) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(fn);
    return () => this.listeners.get(type)?.delete(fn);
  }

  emit(type, data, msg) {
    this.listeners.get(type)?.forEach((fn) => fn(data, msg));
    this.listeners.get('*')?.forEach((fn) => fn(type, data, msg));
  }

  setStatus(status) {
    this.status = status;
    this.emit('status', status);
  }

  /** Server time now, from the clock offset seen in recent messages. */
  serverNow() {
    return Date.now() + this.offset;
  }

  async connect() {
    if (this.ws && this.ws.readyState <= 1) return;
    this.closedByUs = false;
    this.setStatus(this.retry ? 'reconnecting' : 'connecting');
    let guest;
    try {
      guest = await ensureGuest();
    } catch {
      this.scheduleReconnect();
      return;
    }
    this.playerId = guest.playerId;
    const ws = new WebSocket(`${SOCKET_URL}?token=${encodeURIComponent(guest.token)}`);
    this.ws = ws;
    ws.onopen = () => {
      this.retry = 0;
      this.setStatus('online');
    };
    ws.onmessage = (event) => {
      let msg;
      try {
        msg = JSON.parse(event.data);
      } catch {
        return;
      }
      if (typeof msg.now === 'number') {
        // Smoothed offset; never trust a single slow message.
        const sample = msg.now - Date.now();
        this.offset = this.offsetSet ? this.offset * 0.9 + sample * 0.1 : sample;
        this.offsetSet = true;
      }
      if (msg.t === 'ack') {
        const p = this.pending.get(msg.d?.id);
        if (p) {
          clearTimeout(p.timer);
          this.pending.delete(msg.d.id);
          p.resolve(msg.d);
        }
        return;
      }
      if (msg.t === 'hello') this.playerId = msg.d.playerId;
      if (msg.t === 'match_error' && msg.d?.code === 'replaced') this.replaced = true;
      this.emit(msg.t, msg.d, msg);
    };
    ws.onclose = () => {
      if (this.ws !== ws) return;
      this.ws = null;
      for (const p of this.pending.values()) {
        clearTimeout(p.timer);
        p.resolve({ ok: false, error: 'offline', message: 'Connection lost. Reconnecting…' });
      }
      this.pending.clear();
      if (this.replaced) {
        this.setStatus('replaced');
        return;
      }
      if (!this.closedByUs) this.scheduleReconnect();
      else this.setStatus('idle');
    };
  }

  scheduleReconnect() {
    this.retry += 1;
    this.setStatus(this.retry > 8 ? 'failed' : 'reconnecting');
    const delay = Math.min(8000, 500 * 2 ** Math.min(this.retry - 1, 4));
    clearTimeout(this.retryTimer);
    this.retryTimer = setTimeout(() => this.connect(), delay);
  }

  /** Try again now (the "Reconnect" button). */
  reconnectNow() {
    this.replaced = false;
    this.retry = 0;
    clearTimeout(this.retryTimer);
    this.connect();
  }

  send(t, d = {}) {
    if (this.ws?.readyState === 1) this.ws.send(JSON.stringify({ t, d }));
  }

  request(t, d = {}) {
    if (this.ws?.readyState !== 1) {
      return Promise.resolve({ ok: false, error: 'offline', message: 'Not connected yet.' });
    }
    const id = (this.seq += 1);
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        resolve({ ok: false, error: 'timeout', message: 'The server didn’t answer. Try again.' });
      }, 8000);
      this.pending.set(id, { resolve, timer });
      this.ws.send(JSON.stringify({ t, d, id }));
    });
  }

  close() {
    this.closedByUs = true;
    clearTimeout(this.retryTimer);
    this.ws?.close();
  }
}

/** Resolves once the socket is up (or after a timeout). */
export const whenOnline = (client, timeoutMs = 8000) =>
  new Promise((resolve) => {
    if (client.status === 'online') {
      resolve(true);
      return;
    }
    const off = client.on('status', (s) => {
      if (s === 'online') {
        off();
        clearTimeout(timer);
        resolve(true);
      }
    });
    const timer = setTimeout(() => {
      off();
      resolve(false);
    }, timeoutMs);
  });

let shared = null;
/** One connection for the whole /together area, kept across its pages. */
export const getClient = () => {
  if (!shared) shared = new TogetherClient();
  return shared;
};
