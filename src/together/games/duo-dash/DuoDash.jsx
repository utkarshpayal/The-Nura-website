/**
 * Duo Dash in the browser. The server simulates the course; this draws it.
 * The local runner is predicted with the same physics (./physics.js) so
 * keys feel instant, and corrected toward the server's position. The
 * partner and rival ghosts are drawn 100ms in the past, between snapshots.
 */
import { useEffect, useRef, useState } from 'react';
import { getClient } from '../../net/client';
import { TILE, BOOST_MULT, JUMP_BUFFER_S, stepPlayer } from './physics';
import { drawFrame } from './renderer';
import { sfx } from '../../sound';

const INTERP_MS = 100;

/** The next obstacle ahead of x (in tiles), as a short coaching line. */
function coachTip(level, xTile, gatesOpen, touch) {
  const row = level.grid[11];
  // Only talk about what's close: a tip for something off-screen confuses.
  const end = Math.min(level.width, Math.floor(xTile) + 12);
  for (let c = Math.max(0, Math.floor(xTile)); c < end; c += 1) {
    const ch = row[c];
    if (ch === 'a' || ch === 'b') {
      const gate = ch.toUpperCase();
      return gatesOpen.includes(gate)
        ? 'Gate open! Run through, then hold the far plate for your partner.'
        : 'Gate ahead 🔒 One of you stands on the yellow plate, the other runs through.';
    }
    if (ch === '1') {
      return `Timed bridge ahead 🌉 One of you keeps pulling the lever (${touch ? 'PULL' : 'E'}) while the other crosses.`;
    }
    if (level.grid[12][c] === '.' && level.grid[13][c] === '^' && c > 70 && c < 86) {
      return 'Moving platform ahead. Jump on when it comes close, jump off at the far end.';
    }
    if (ch === 'F') return 'Finish line! You both need to reach the flag 🏁';
  }
  return touch
    ? 'Run right and jump the gaps. Grab the stars together ⭐'
    : 'Run right (→) and jump the gaps (Space). Grab the stars together ⭐';
}
const KEYS = {
  left: ['ArrowLeft', 'a', 'A'],
  right: ['ArrowRight', 'd', 'D'],
  jump: ['ArrowUp', 'w', 'W', ' '],
  act: ['e', 'E', 'Enter', 'Shift', 'f', 'F'],
};
const has = (list, key) => list.includes(key);

export default function DuoDash({ match, room, myTeam, slot }) {
  const canvasRef = useRef(null);
  const wrapRef = useRef(null);
  const snaps = useRef([]);
  const me = useRef(null);
  const input = useRef({ l: false, r: false });
  const checkpoints = useRef(new Set());
  const [hud, setHud] = useState(null);
  const [pressed, setPressed] = useState({});
  const level = match.setup?.level;
  const touch = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;

  // Snapshots from the server.
  useEffect(() => {
    const client = getClient();
    const prev = { stars: 0, hearts: 0, deaths: 0, gates: '' };
    return client.on('game_state_updated', (d) => {
      if (d.round !== match.round || !d.view?.me) return;
      const v = d.view.me;
      const now = performance.now();
      snaps.current.push({ at: now, v, rivals: d.view.rivals });
      if (snaps.current.length > 6) snaps.current.shift();

      // Sounds for things that happened on the server.
      if (v.stars > prev.stars) sfx.coin();
      if (v.hearts > prev.hearts) sfx.heart();
      if (v.deaths > prev.deaths) sfx.hurt();
      const gates = v.g.join('');
      if (gates.length > prev.gates.length) sfx.click();
      Object.assign(prev, { stars: v.stars, hearts: v.hearts, deaths: v.deaths, gates });

      // Reconcile the predicted runner with the server's.
      const [sx, sy, facing, flags, vx, vy] = v.p[slot];
      const local = me.current;
      if (!local) {
        me.current = { x: sx, y: sy, vx, vy, onGround: Boolean(flags & 1), coyote: 0, jumpBuffer: 0, platform: null, facing, flags };
        return;
      }
      local.flags = flags;
      const err = Math.hypot(local.x - sx, local.y - sy);
      const idle = !input.current.l && !input.current.r;
      if (err > 56 || flags & 2 || v.frozen > 0) {
        Object.assign(local, { x: sx, y: sy, vx, vy, platform: null });
      } else if (idle && err > 2) {
        local.x += (sx - local.x) * 0.35;
        local.y += (sy - local.y) * 0.35;
      }
      // Checkpoints the team has passed (for the flags' colour).
      for (const p of v.p) {
        for (let c = 0; c < level.width; c += 1) {
          if (level.grid[11][c] === 'C' && p[0] >= c * TILE) checkpoints.current.add(c);
        }
      }
    });
  }, [match.round, slot, level]);

  // Keyboard and window blur.
  useEffect(() => {
    const client = getClient();
    const sendMove = () => client.send('game_input', { k: 'move', ...input.current });
    const down = (e) => {
      if (e.target instanceof HTMLInputElement) return;
      const k = e.key;
      if (has(KEYS.left, k) || has(KEYS.right, k) || has(KEYS.jump, k) || has(KEYS.act, k)) e.preventDefault();
      if (e.repeat) return;
      if (has(KEYS.left, k) && !input.current.l) {
        input.current = { ...input.current, l: true };
        sendMove();
      } else if (has(KEYS.right, k) && !input.current.r) {
        input.current = { ...input.current, r: true };
        sendMove();
      } else if (has(KEYS.jump, k)) {
        jump();
      } else if (has(KEYS.act, k)) {
        act();
      }
    };
    const up = (e) => {
      const k = e.key;
      if (has(KEYS.left, k)) input.current = { ...input.current, l: false };
      else if (has(KEYS.right, k)) input.current = { ...input.current, r: false };
      else return;
      sendMove();
    };
    const blur = () => {
      input.current = { l: false, r: false };
      sendMove();
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function jump() {
    getClient().send('game_input', { k: 'jump' });
    if (me.current) {
      if (me.current.onGround) sfx.jump();
      me.current.jumpBuffer = JUMP_BUFFER_S;
    }
  }
  function act() {
    getClient().send('game_input', { k: 'act' });
  }

  // Render loop.
  useEffect(() => {
    if (!level) return undefined;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    let raf;
    let last = performance.now();
    let lastHud = 0;
    const teamPlayers = myTeam?.players || [];
    const rivalTeams = Object.fromEntries(room.teams.map((t) => [t.id, t]));
    const worldH = level.height * TILE;

    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const list = snaps.current;
      const latest = list[list.length - 1];

      // Canvas size and camera.
      const rect = wrapRef.current.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
        canvas.width = Math.round(rect.width * dpr);
        canvas.height = Math.round(rect.height * dpr);
      }
      const scale = Math.min(rect.height / worldH, rect.width / (10 * TILE));
      const worldW = rect.width / scale;

      if (!latest) {
        raf = requestAnimationFrame(frame);
        return;
      }
      const v = latest.v;
      const gameT = (v.t + (now - latest.at)) / 1000;
      const teamState = {
        gates: Object.fromEntries(v.g.map((g) => [g, true])),
        bridges: Object.fromEntries(Object.entries(v.b).map(([k, ms]) => [k, ms - (now - latest.at) > 0])),
      };

      // Predict the local runner.
      const local = me.current;
      if (local && !(local.flags & 2) && !(v.frozen > 0)) {
        const boosted = local.flags & 4;
        stepPlayer(level, teamState, local, input.current, dt, gameT, boosted ? BOOST_MULT : 1);
      }

      // Partner and rivals, interpolated.
      const renderAt = now - INTERP_MS;
      let a = list[0];
      let b = latest;
      for (let i = list.length - 1; i > 0; i -= 1) {
        if (list[i - 1].at <= renderAt) {
          a = list[i - 1];
          b = list[i];
          break;
        }
      }
      const k = b.at === a.at ? 1 : Math.max(0, Math.min(1, (renderAt - a.at) / (b.at - a.at)));
      const lerp = (p, q) => p + (q - p) * k;

      const runners = [];
      for (const rv of b.rivals) {
        const ra = a.rivals.find((x) => x.id === rv.id) || rv;
        const team = rivalTeams[rv.id];
        rv.p.forEach((pos, i) => {
          const pa = ra.p[i] || pos;
          runners.push({
            x: lerp(pa[0], pos[0]),
            y: lerp(pa[1], pos[1]),
            color: team?.color || '#999',
            avatar: team?.players[i]?.avatar,
            ghost: true,
            onGround: true,
          });
        });
      }
      const partnerSlot = 1 - slot;
      const pa = a.v.p[partnerSlot];
      const pb = b.v.p[partnerSlot];
      runners.push({
        x: lerp(pa[0], pb[0]),
        y: lerp(pa[1], pb[1]),
        facing: pb[2],
        flags: pb[3],
        onGround: Boolean(pb[3] & 1),
        moving: Math.abs(pb[4]) > 1,
        color: myTeam?.color,
        avatar: teamPlayers[partnerSlot]?.avatar,
        name: teamPlayers[partnerSlot]?.name,
      });
      if (local) {
        runners.push({
          x: local.x,
          y: local.y,
          facing: local.facing,
          flags: local.flags,
          onGround: local.onGround,
          moving: input.current.l || input.current.r,
          color: myTeam?.color,
          avatar: teamPlayers[slot]?.avatar,
          name: 'You',
          me: true,
        });
      }

      // Camera follows the local runner, smoothly.
      const focusX = local ? local.x : pb[0];
      const target = Math.max(0, Math.min(level.width * TILE - worldW, focusX - worldW * 0.4));
      const view = canvas.camState || (canvas.camState = { camX: target });
      view.camX += (target - view.camX) * Math.min(1, dt * 8);

      drawFrame(ctx, {
        level,
        view: {
          dpr,
          scale,
          camX: view.camX,
          worldW,
          cssW: rect.width,
          cssH: rect.height,
          offsetY: Math.max(0, (rect.height - worldH * scale) / 2),
        },
        gates: new Set(v.g),
        bridges: Object.fromEntries(Object.entries(v.b).map(([kk, ms]) => [kk, Math.max(0, ms - (now - latest.at))])),
        bridgeMs: (match.setup.bridgeSeconds || 2.5) * 1000,
        collected: new Set(v.c),
        checkpoints: checkpoints.current,
        runners,
        gameT,
        time: now / 1000,
        showHints: true,
        touch,
      });

      if (now - lastHud > 200) {
        lastHud = now;
        setHud({
          stars: v.stars,
          hearts: v.hearts,
          assists: v.assists,
          deaths: v.deaths,
          frozen: v.frozen,
          tip: coachTip(level, (local ? local.x : pb[0]) / TILE, v.g, touch),
          finished: Boolean(local?.flags & 2),
          partnerFinished: Boolean(pb[3] & 2),
          race: [
            { id: myTeam?.id, progress: v.progress, mine: true },
            ...b.rivals.map((r) => ({ id: r.id, progress: r.progress, done: r.done })),
          ],
        });
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [level, myTeam, room.teams, slot, match.setup, touch]);

  // Touch pad: hold left/right, tap jump/pull.
  const hold = (dir, on) => {
    input.current = { ...input.current, [dir]: on };
    setPressed((p) => ({ ...p, [dir]: on }));
    getClient().send('game_input', { k: 'move', ...input.current });
  };
  const padProps = (dir) => ({
    onPointerDown: (e) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      hold(dir, true);
    },
    onPointerUp: () => hold(dir, false),
    onPointerCancel: () => hold(dir, false),
    onContextMenu: (e) => e.preventDefault(),
  });

  const teamById = Object.fromEntries(room.teams.map((t) => [t.id, t]));

  return (
    <div className="tg-dash">
      <div className="tg-dash-canvas-wrap" ref={wrapRef}>
        <canvas ref={canvasRef} aria-label="Duo Dash course" role="img" />
        {hud && (
          <div className="tg-dash-hud">
            <span className="tg-hud-chip">
              <span>⭐ {hud.stars}</span>
              <span>❤️ {hud.hearts}</span>
              <span title="Teamwork assists">🤝 {hud.assists}</span>
            </span>
            <span className="tg-hud-chip tg-coach" role="status">
              {hud.finished && !hud.partnerFinished
                ? 'You’re home! Cheer your partner to the flag 💞'
                : hud.finished
                  ? 'Both home! Waiting for the other couples 🏁'
                  : hud.tip}
            </span>
          </div>
        )}
        {hud?.frozen > 0 && <div className="tg-frozen-banner">❄️ FROZEN!</div>}
      </div>

      {hud && (
        <div className="tg-race" aria-label="Race progress">
          {hud.race.map((r) => {
            const t = teamById[r.id];
            return (
              <div key={r.id} className="tg-race-row" style={{ '--team': t?.color }}>
                <span style={{ color: r.mine ? '#fff' : 'rgba(255,255,255,.75)' }}>
                  {r.mine ? '★ ' : ''}
                  {t?.name}
                </span>
                <span className="tg-race-track">
                  <i style={{ width: `${r.progress}%` }} />
                </span>
                <span>{r.done ? '🏁' : `${r.progress}%`}</span>
              </div>
            );
          })}
        </div>
      )}

      <div className="tg-pad">
        <div className="tg-pad-group">
          <button type="button" aria-label="Move left" className={pressed.l ? 'on' : ''} {...padProps('l')}>
            ◀
          </button>
          <button type="button" aria-label="Move right" className={pressed.r ? 'on' : ''} {...padProps('r')}>
            ▶
          </button>
        </div>
        <div className="tg-pad-group">
          <button type="button" className="act" onPointerDown={(e) => { e.preventDefault(); act(); }}>
            PULL
          </button>
          <button type="button" className="jump" aria-label="Jump" onPointerDown={(e) => { e.preventDefault(); jump(); }}>
            ▲
          </button>
        </div>
      </div>
      <p className="tg-dash-help">
        <kbd>←</kbd> <kbd>→</kbd> move · <kbd>↑</kbd> <kbd>W</kbd> <kbd>Space</kbd> jump · <kbd>E</kbd> pull lever
      </p>
    </div>
  );
}
