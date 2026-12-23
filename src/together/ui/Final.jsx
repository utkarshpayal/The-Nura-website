/**
 * Winner announcement, final standings, round breakdown, couple XP and
 * streak, and the rematch button.
 */
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { getClient } from '../net/client';
import { useTogether } from '../net/store';
import { gameById } from '../games/catalog';
import { sfx } from '../sound';
import { CountUp } from './common';

function Confetti() {
  const ref = useRef(null);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
    };
    resize();
    window.addEventListener('resize', resize);
    const colors = ['#C2416F', '#F5A3BD', '#FFD36E', '#A8E6CF', '#C9BFF5', '#6A5BC9'];
    const pieces = Array.from({ length: 160 }, () => ({
      x: Math.random() * canvas.width,
      y: -Math.random() * canvas.height,
      w: (6 + Math.random() * 8) * dpr,
      h: (8 + Math.random() * 10) * dpr,
      vy: (2 + Math.random() * 3) * dpr,
      vx: (Math.random() - 0.5) * 2 * dpr,
      r: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.2,
      c: colors[Math.floor(Math.random() * colors.length)],
      heart: Math.random() < 0.15,
    }));
    let raf;
    const started = performance.now();
    const draw = (now) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const fading = Math.max(0, 1 - (now - started - 5000) / 2000);
      ctx.globalAlpha = fading;
      for (const p of pieces) {
        p.y += p.vy;
        p.x += p.vx + Math.sin((now / 600) + p.r) * 0.6;
        p.r += p.vr;
        if (p.y > canvas.height && fading === 1) p.y = -20;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.r);
        ctx.fillStyle = p.c;
        if (p.heart) {
          ctx.font = `${p.h * 1.6}px sans-serif`;
          ctx.fillText('💖', 0, 0);
        } else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      if (fading > 0) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);
  return <canvas ref={ref} className="tg-confetti" aria-hidden="true" style={{ width: '100%', height: '100%' }} />;
}

export default function Final({ room, playerId }) {
  const { match } = useTogether();
  const result = match?.final || room.lastResult;
  const [busy, setBusy] = useState(false);
  const myTeam = room.teams.find((t) => t.players.some((p) => p?.id === playerId));
  const played = useRef(false);

  const standings = result?.standings || [];
  const winner = standings.find((s) => s.teamId === result?.winnerTeamId);
  const iWon = winner && winner.teamId === myTeam?.id;
  const solo = standings.length === 1;

  useEffect(() => {
    if (!played.current && result) {
      played.current = true;
      sfx.win();
    }
  }, [result]);

  if (!result) {
    return (
      <div className="tg-center">
        <div className="tg-spinner" />
      </div>
    );
  }

  const myStats = result.stats?.[myTeam?.id];
  const myRow = standings.find((s) => s.teamId === myTeam?.id);

  const rematch = async () => {
    setBusy(true);
    await getClient().request('request_rematch');
    setBusy(false);
  };

  return (
    <div style={{ paddingBottom: 40 }}>
      {(winner || solo) && <Confetti />}
      <div className="tg-card tg-card-dark" style={{ marginTop: 8, position: 'relative', zIndex: 31 }}>
        <div className="tg-winner" style={{ '--team': winner?.color }}>
          <span className="tg-trophy" aria-hidden="true">{solo ? '🌟' : winner ? '🏆' : '🤝'}</span>
          <h1>
            {solo ? (
              <>
                <span>{standings[0].name}</span> scored {standings[0].total}!
              </>
            ) : winner ? (
              <>
                <span>{winner.name.toUpperCase()}</span> WINS!
              </>
            ) : (
              'It’s a tie at the top!'
            )}
          </h1>
          <p style={{ color: 'rgba(255,255,255,.8)', fontSize: 17, margin: 0 }}>
            {solo
              ? 'Nice teamwork. Bring another couple next time and make it a battle.'
              : iWon
                ? 'You two are unstoppable. 💞'
                : myRow
                  ? `You finished #${myRow.rank}. Rematch?`
                  : 'GG everyone!'}
          </p>
        </div>

        {myRow && (
          <div className="tg-stat-grid">
            <div className="tg-stat">
              <b>+{myStats?.xpGained ?? myRow.xp}</b>
              <small>Couple XP</small>
            </div>
            {myStats ? (
              <>
                <div className="tg-stat">
                  <b>Lv {myStats.level}</b>
                  <small>Couple level</small>
                </div>
                <div className="tg-stat">
                  <b>🔥 {myStats.winStreak}</b>
                  <small>Win streak</small>
                </div>
                <div className="tg-stat">
                  <b>{myStats.wins}</b>
                  <small>Total wins</small>
                </div>
              </>
            ) : (
              <>
                <div className="tg-stat">
                  <b>#{myRow.rank}</b>
                  <small>Final place</small>
                </div>
                <div className="tg-stat">
                  <b>{myRow.total}</b>
                  <small>Points</small>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      <div className="tg-two" style={{ marginTop: 18, alignItems: 'start' }}>
        <div className="tg-card">
          <h2 style={{ font: '900 22px/1.2 var(--font-display)', margin: '0 0 12px' }}>Final standings</h2>
          {standings.map((s, i) => (
            <div
              key={s.teamId}
              className={`tg-rank-row${s.teamId === myTeam?.id ? ' mine' : ''}`}
              style={{ '--team': s.color, animationDelay: `${i * 120}ms` }}
            >
              <span className={`tg-rank r${s.rank}`}>{s.rank}</span>
              <span className="tg-rank-name" style={{ color: s.color }}>{s.name}</span>
              <span className="tg-rank-plus">+{s.xp} XP</span>
              <span className="tg-rank-pts">
                <CountUp value={s.total} delay={i * 120} duration={1400} />
              </span>
            </div>
          ))}
        </div>
        <div className="tg-card">
          <h2 style={{ font: '900 22px/1.2 var(--font-display)', margin: '0 0 12px' }}>Round by round</h2>
          {(result.rounds || []).map((r, idx) => (
            <div key={idx} style={{ marginBottom: 12 }}>
              <b style={{ font: '800 15px/1.4 var(--font-display)' }}>
                {idx + 1}. {gameById(r.gameId)?.title || r.gameId}
              </b>
              {r.rows.map((row) => {
                const team = standings.find((s) => s.teamId === row.teamId);
                return (
                  <div key={row.teamId} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 14, padding: '3px 0' }}>
                    <span style={{ color: team?.color, fontWeight: 700 }}>{team?.name}</span>
                    <span className="tg-hint" style={{ flex: 1, textAlign: 'right' }}>{row.highlight}</span>
                    <b style={{ minWidth: 44, textAlign: 'right' }}>{row.score}</b>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="tg-lobby-bar">
        <Link to="/together" className="tg-btn tg-btn-sm tg-btn-ghost">
          Home
        </Link>
        <span className="tg-status">
          {room.format === 'tournament' ? 'Same couples, new tournament.' : 'Same couples, one more round.'} Everyone gets a fresh start.
        </span>
        <button type="button" className="tg-btn tg-btn-primary" onClick={rematch} disabled={busy}>
          🔁 Rematch
        </button>
      </div>
    </div>
  );
}
