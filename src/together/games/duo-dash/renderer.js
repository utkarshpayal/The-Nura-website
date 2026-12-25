/**
 * Duo Dash canvas drawing. Pure functions of (ctx, frame state); no game
 * logic lives here.
 */
import { TILE, PLAYER_W, PLAYER_H, platformOffset } from './physics';

const C = {
  skyTop: '#ffe9dc',
  skyBottom: '#fff6ee',
  hill: '#f9d3c4',
  hill2: '#f3c1d3',
  soil: '#523060',
  soilDark: '#3b2344',
  grass: '#7fd1ae',
  spike: '#c2416f',
  star: '#ffc93c',
  heart: '#e0457b',
  gate: '#6a5bc9',
  plate: '#ffd36e',
  wood: '#c9833b',
  woodDark: '#9c5f25',
};

const roundRect = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

const starPath = (ctx, cx, cy, r) => {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const rad = i % 2 ? r * 0.45 : r;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
  }
  ctx.closePath();
};

const heartPath = (ctx, cx, cy, s) => {
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.35);
  ctx.bezierCurveTo(cx - s, cy - s * 0.3, cx - s * 0.45, cy - s, cx, cy - s * 0.45);
  ctx.bezierCurveTo(cx + s * 0.45, cy - s, cx + s, cy - s * 0.3, cx, cy + s * 0.35);
  ctx.closePath();
};

function drawBackground(ctx, view) {
  const { w, h, camX } = view;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, C.skyTop);
  g.addColorStop(1, C.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // Parallax hills.
  ctx.fillStyle = C.hill;
  for (let i = -1; i < 8; i += 1) {
    const x = i * 260 - ((camX * 0.25) % 260);
    ctx.beginPath();
    ctx.ellipse(x, h * 0.92, 180, 120, 0, Math.PI, 0);
    ctx.fill();
  }
  ctx.fillStyle = C.hill2;
  for (let i = -1; i < 10; i += 1) {
    const x = i * 190 + 90 - ((camX * 0.45) % 190);
    ctx.beginPath();
    ctx.ellipse(x, h, 120, 90, 0, Math.PI, 0);
    ctx.fill();
  }
}

function drawTile(ctx, ch, c, r, level, s) {
  const x = c * TILE;
  const y = r * TILE;
  const above = r > 0 ? level.grid[r - 1][c] : '.';
  switch (ch) {
    case '#': {
      ctx.fillStyle = C.soil;
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = C.soilDark;
      ctx.fillRect(x + 6, y + 14, 4, 4);
      ctx.fillRect(x + 20, y + 22, 4, 4);
      if (above !== '#') {
        ctx.fillStyle = C.grass;
        roundRect(ctx, x - 1, y - 2, TILE + 2, 9, 4);
        ctx.fill();
      }
      break;
    }
    case '^': {
      ctx.fillStyle = C.spike;
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.moveTo(x + i * 11, y + TILE);
        ctx.lineTo(x + i * 11 + 5.5, y + TILE - 18);
        ctx.lineTo(x + i * 11 + 11, y + TILE);
        ctx.fill();
      }
      break;
    }
    case '*':
    case 'h':
    case '>':
    case 's': {
      if (s.collected.has(`${c},${r}`)) break;
      const bob = Math.sin(s.time * 4 + c) * 3;
      const cx = x + TILE / 2;
      const cy = y + TILE / 2 + bob;
      if (ch === '*') {
        ctx.fillStyle = C.star;
        starPath(ctx, cx, cy, 11);
        ctx.fill();
        ctx.strokeStyle = '#e09b10';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (ch === 'h') {
        ctx.fillStyle = C.heart;
        heartPath(ctx, cx, cy + 2, 13);
        ctx.fill();
      } else {
        ctx.fillStyle = ch === '>' ? '#ff8a65' : '#5bc0eb';
        ctx.beginPath();
        ctx.arc(cx, cy, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 14px system-ui';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ch === '>' ? '⚡' : '🛡', cx, cy + 1);
      }
      break;
    }
    case 'C': {
      ctx.fillStyle = '#2a1830';
      ctx.fillRect(x + 8, y - 20, 4, TILE + 20);
      ctx.fillStyle = s.checkpoints.has(c) ? C.grass : '#e7d6df';
      ctx.beginPath();
      ctx.moveTo(x + 12, y - 20);
      ctx.lineTo(x + 30, y - 12);
      ctx.lineTo(x + 12, y - 4);
      ctx.fill();
      break;
    }
    case 'F': {
      if (level.grid[r - 1]?.[c] === 'F') break;
      ctx.fillStyle = '#2a1830';
      ctx.fillRect(x + 4, y - 10, 5, TILE * 3 + 10);
      for (let i = 0; i < 4; i += 1) {
        for (let j = 0; j < 3; j += 1) {
          ctx.fillStyle = (i + j) % 2 ? '#2a1830' : '#fff';
          ctx.fillRect(x + 9 + i * 8, y - 10 + j * 8, 8, 8);
        }
      }
      ctx.fillStyle = '#2a1830';
      ctx.font = '900 11px Manrope, system-ui';
      ctx.textAlign = 'left';
      ctx.fillText('FINISH', x - 4, y - 16);
      break;
    }
    case 'A':
    case 'B': {
      const open = s.gates.has(ch);
      if (open) {
        ctx.strokeStyle = 'rgba(106,91,201,.35)';
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(x + 6, y + 1, TILE - 12, TILE - 2);
        ctx.setLineDash([]);
      } else {
        ctx.fillStyle = C.gate;
        roundRect(ctx, x + 6, y, TILE - 12, TILE, 4);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.35)';
        ctx.fillRect(x + 12, y + 4, 3, TILE - 8);
        if (level.grid[r - 1]?.[c] !== ch) {
          ctx.font = '16px system-ui';
          ctx.textAlign = 'center';
          ctx.fillText('🔒', x + TILE / 2, y - 6);
        }
      }
      break;
    }
    case 'a':
    case 'b': {
      const active = s.gates.has(ch.toUpperCase());
      ctx.fillStyle = active ? '#7fd1ae' : C.plate;
      roundRect(ctx, x + 2, y + TILE - (active ? 5 : 9), TILE - 4, active ? 5 : 9, 3);
      ctx.fill();
      if (s.showHints) {
        ctx.fillStyle = 'rgba(42,24,48,.75)';
        ctx.font = '800 10px Manrope, system-ui';
        ctx.textAlign = 'center';
        ctx.fillText(active ? 'HOLDING ✓' : 'STAND HERE', x + TILE / 2, y + 6);
      }
      break;
    }
    case '1':
    case '2': {
      const bridge = ch === '1' ? 'x' : 'y';
      const left = s.bridges[bridge] || 0;
      ctx.fillStyle = '#2a1830';
      roundRect(ctx, x + 6, y + TILE - 8, TILE - 12, 8, 3);
      ctx.fill();
      ctx.save();
      ctx.translate(x + TILE / 2, y + TILE - 6);
      ctx.rotate(left > 0 ? 0.6 : -0.6);
      ctx.fillStyle = '#9c5f25';
      ctx.fillRect(-2, -22, 4, 22);
      ctx.fillStyle = left > 0 ? '#7fd1ae' : '#e0457b';
      ctx.beginPath();
      ctx.arc(0, -22, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (s.showHints) {
        ctx.fillStyle = 'rgba(42,24,48,.75)';
        ctx.font = '800 10px Manrope, system-ui';
        ctx.textAlign = 'center';
        ctx.fillText(s.touch ? 'PULL' : 'PULL (E)', x + TILE / 2, y - 22);
      }
      break;
    }
    case 'x':
    case 'y': {
      const left = s.bridges[ch] || 0;
      if (left > 0) {
        ctx.fillStyle = C.wood;
        roundRect(ctx, x + 1, y, TILE - 2, 12, 3);
        ctx.fill();
        ctx.fillStyle = C.woodDark;
        ctx.fillRect(x + 4, y + 4, TILE - 8, 2);
        // Time left on the bridge, as a shrinking strip.
        ctx.fillStyle = left < 800 ? '#e0457b' : '#7fd1ae';
        ctx.fillRect(x + 1, y + 13, (TILE - 2) * Math.min(1, left / s.bridgeMs), 3);
      } else {
        ctx.strokeStyle = 'rgba(156,95,37,.45)';
        ctx.setLineDash([3, 4]);
        ctx.strokeRect(x + 2, y + 1, TILE - 4, 10);
        ctx.setLineDash([]);
      }
      break;
    }
    default:
  }
}

/** One runner: a rounded body in the couple's colour with their avatar. */
function drawRunner(ctx, r, time) {
  const { x, y, color, avatar, name, flags = 0, facing = 1, ghost, me } = r;
  const shielded = flags & 8;
  const boosted = flags & 4;
  const invuln = flags & 16;
  if (invuln && Math.floor(time * 12) % 2 === 0) return;
  ctx.save();
  ctx.globalAlpha = ghost ? 0.3 : 1;
  if (boosted && !ghost) {
    ctx.fillStyle = 'rgba(255,138,101,.45)';
    for (let i = 1; i <= 3; i += 1) {
      roundRect(ctx, x - facing * i * 7, y + 6, PLAYER_W, PLAYER_H - 10, 8);
      ctx.fill();
    }
  }
  const squish = r.onGround ? 0 : 2;
  ctx.fillStyle = color;
  roundRect(ctx, x - 2 + squish / 2, y - 4 - squish, PLAYER_W + 4 - squish, PLAYER_H + 4 + squish, 10);
  ctx.fill();
  if (me) {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.font = '16px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(avatar || '🙂', x + PLAYER_W / 2 + facing, y + 9);
  // Little feet.
  ctx.fillStyle = '#2a1830';
  const step = r.moving && r.onGround ? Math.sin(time * 18) * 3 : 0;
  ctx.fillRect(x + 2 + step, y + PLAYER_H - 2, 6, 4);
  ctx.fillRect(x + PLAYER_W - 8 - step, y + PLAYER_H - 2, 6, 4);
  if (shielded && !ghost) {
    ctx.strokeStyle = 'rgba(91,192,235,.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x + PLAYER_W / 2, y + PLAYER_H / 2, 22, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (!ghost && name) {
    ctx.font = '800 11px Manrope, system-ui';
    const w = ctx.measureText(name).width + 10;
    ctx.fillStyle = me ? '#2a1830' : 'rgba(42,24,48,.7)';
    roundRect(ctx, x + PLAYER_W / 2 - w / 2, y - 24, w, 15, 6);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText(name, x + PLAYER_W / 2, y - 16);
  }
  if (flags & 2 && !ghost) {
    ctx.font = '16px system-ui';
    ctx.fillText('👑', x + PLAYER_W / 2, y - 34);
  }
  ctx.restore();
}

/**
 * Draw a frame. `s` holds: level, camera, team state (gates, bridges,
 * collected), runners, game time.
 */
export function drawFrame(ctx, s) {
  const { level, view } = s;
  ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  drawBackground(ctx, { w: view.cssW, h: view.cssH, camX: view.camX * view.scale });

  ctx.save();
  ctx.translate(0, view.offsetY);
  ctx.scale(view.scale, view.scale);
  ctx.translate(-view.camX, 0);

  const c0 = Math.max(0, Math.floor(view.camX / TILE) - 1);
  const c1 = Math.min(level.width - 1, Math.ceil((view.camX + view.worldW) / TILE) + 1);
  for (let r = 0; r < level.height; r += 1) {
    const row = level.grid[r];
    for (let c = c0; c <= c1; c += 1) {
      const ch = row[c];
      if (ch !== '.') drawTile(ctx, ch, c, r, level, s);
    }
  }

  for (const plat of level.platforms) {
    const px = plat.x + platformOffset(plat, s.gameT);
    ctx.fillStyle = C.wood;
    roundRect(ctx, px, plat.y, plat.w, 14, 6);
    ctx.fill();
    ctx.fillStyle = C.woodDark;
    ctx.fillRect(px + 6, plat.y + 5, plat.w - 12, 3);
  }

  for (const r of s.runners) drawRunner(ctx, r, s.time);
  ctx.restore();
}
