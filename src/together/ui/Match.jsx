/**
 * The live match: header (round, clock, scores), the current game, and the
 * countdown / round intro / round results overlays. Reactions, partner
 * pings and the once-a-match freeze live in the bottom bar.
 */
import { useEffect, useRef, useState } from 'react';
import { getClient } from '../net/client';
import { useTogether } from '../net/store';
import { ROLES, REACTIONS, PINGS, PING_TEXT } from '../games/catalog';
import { Toasts, ConnectionPill, MuteButton, CountUp } from './common';
import { useServerCountdown, formatClock } from './helpers';
import DuoDash from '../games/duo-dash/DuoDash';
import KitchenChaos from '../games/kitchen-chaos/KitchenChaos';
import PartnerDetective from '../games/partner-detective/PartnerDetective';
import { sfx } from '../sound';

const GAME_COMPONENTS = {
  'duo-dash': DuoDash,
  'kitchen-chaos': KitchenChaos,
  'partner-detective': PartnerDetective,
};

function Countdown({ target }) {
  const left = useServerCountdown(target, 100);
  const n = Math.ceil(left / 1000);
  const last = useRef(null);
  useEffect(() => {
    if (n !== last.current) {
      last.current = n;
      if (n > 0) sfx.tick();
      else sfx.go();
    }
  }, [n]);
  return (
    <div className="tg-overlay" role="status" aria-live="assertive">
      <div style={{ textAlign: 'center' }}>
        <div style={{ font: '700 22px/1 var(--font-display)', color: '#fff', marginBottom: 10 }}>Get ready!</div>
        <div key={n} className="tg-big-count">
          {n > 0 ? n : 'GO!'}
        </div>
      </div>
    </div>
  );
}

function RoundIntro({ match, slot }) {
  const left = useServerCountdown(match.introEndsAt, 100);
  const role = ROLES[match.game.id]?.[slot];
  return (
    <div className="tg-overlay">
      <div className="tg-intro">
        <span className="tg-round-label" style={{ color: 'var(--brand)' }}>
          Round {match.round + 1} of {match.roundCount}
        </span>
        <h2>{match.game.title}</h2>
        {role && (
          <div className="tg-role">
            <span aria-hidden="true">{role.icon}</span> You’re the {role.name}
          </div>
        )}
        <ul className="tg-howto">
          {(role?.howto || []).map(([icon, text]) => (
            <li key={text}>
              <b aria-hidden="true">{icon}</b>
              <span>{text}</span>
            </li>
          ))}
        </ul>
        {match.game.id === 'duo-dash' && (
          <>
            <p className="tg-keys tg-keys-kb">
              <kbd>←</kbd> <kbd>→</kbd> or <kbd>A</kbd> <kbd>D</kbd> move · <kbd>↑</kbd>/<kbd>W</kbd>/<kbd>Space</kbd> jump · <kbd>E</kbd> pull lever
            </p>
            <p className="tg-keys tg-keys-touch">
              <kbd>◀</kbd> <kbd>▶</kbd> move · <kbd>▲</kbd> jump · <kbd>PULL</kbd> pull lever
            </p>
          </>
        )}
        <div className="tg-big-count" style={{ fontSize: 64, animation: 'none' }}>
          {Math.ceil(left / 1000)}
        </div>
      </div>
    </div>
  );
}

function RoundResults({ match, room, myTeamId }) {
  const result = match.roundResult;
  const left = useServerCountdown(result?.nextAt, 250);
  if (!result) return null;
  const teamOf = (id) => room.teams.find((t) => t.id === id) || { name: 'Couple', color: '#999' };
  const myRow = result.rows.find((r) => r.teamId === myTeamId);
  return (
    <div className="tg-overlay">
      <div className="tg-results">
        <span className="tg-round-label" style={{ color: 'var(--brand)', display: 'block', textAlign: 'center' }}>
          Round {result.round + 1} results
        </span>
        <h2>
          {myRow?.rank === 1 ? '🎉 You won the round!' : myRow ? `You came #${myRow.rank}` : 'Round over'}
        </h2>
        {result.rows.map((r, i) => {
          const team = teamOf(r.teamId);
          return (
            <div
              key={r.teamId}
              className={`tg-rank-row${r.teamId === myTeamId ? ' mine' : ''}`}
              style={{ '--team': team.color, animationDelay: `${i * 90}ms` }}
            >
              <span className={`tg-rank r${r.rank}`}>{r.rank}</span>
              <span>
                <div className="tg-rank-name" style={{ color: team.color }}>{team.name}</div>
                <div className="tg-rank-sub">{r.highlight}</div>
              </span>
              <span className="tg-rank-plus">
                +<CountUp value={r.score} delay={i * 90} />
              </span>
              <span className="tg-rank-pts">
                <CountUp value={r.total} delay={300 + i * 90} />
              </span>
            </div>
          );
        })}
        <p className="tg-hint" style={{ textAlign: 'center', margin: '12px 0 0' }}>
          {result.last ? 'Crowning the winner…' : `Next round in ${Math.ceil(left / 1000)}…`}
        </p>
      </div>
    </div>
  );
}

function Floating() {
  const { reactions, pings } = useTogether();
  return (
    <>
      <div className="tg-floating" aria-hidden="true">
        {reactions.map((r) => (
          <span key={r.id} style={{ left: `${r.x}%` }}>
            {r.emoji}
            <small>{r.name}</small>
          </span>
        ))}
      </div>
      {pings.slice(-1).map((p) => (
        <div key={p.id} className="tg-ping" role="status">
          {p.name}: {PING_TEXT[p.ping] || p.ping}
        </div>
      ))}
    </>
  );
}

export default function Match({ room }) {
  const { match, playerId } = useTogether();
  const client = getClient();
  const myTeam = room.teams.find((t) => t.players.some((p) => p?.id === playerId));
  const slot = myTeam?.players.findIndex((p) => p?.id === playerId) ?? 0;
  const [freezeMsg, setFreezeMsg] = useState('');

  const endsAt = match?.phase === 'playing' || match?.phase === 'intro' ? match.endsAt : null;
  const left = useServerCountdown(endsAt, 250);

  if (!match || !match.phase) {
    return (
      <div className="tg-match">
        <Toasts />
        <div className="tg-overlay">
          <div className="tg-spinner" />
        </div>
      </div>
    );
  }

  const Game = match.game && GAME_COMPONENTS[match.game.id];
  const scoreOf = (teamId) => (match.totals?.[teamId] || 0) + (match.live?.[teamId] || 0);
  const ranked = [...room.teams].sort((a, b) => scoreOf(b.id) - scoreOf(a.id));

  const freeze = async () => {
    const res = await client.request('use_powerup', { kind: 'freeze' });
    if (res.ok) sfx.freeze();
    else {
      setFreezeMsg(
        {
          no_target: 'You’re in the lead. Nobody to freeze!',
          target_immune: 'They were just frozen. Try again soon.',
          already_used: 'Already used this match.',
        }[res.error] || res.message || 'Can’t freeze now.',
      );
      setTimeout(() => setFreezeMsg(''), 2500);
    }
  };

  return (
    <div className="tg tg-match" style={{ '--team': myTeam?.color }}>
      <Toasts />
      <Floating />
      <div className="tg-match-top">
        <div>
          <div className="tg-round-label">
            {match.round >= 0 && match.roundCount ? `Round ${match.round + 1} / ${match.roundCount}` : 'Starting'}
          </div>
          <div className="tg-round-title">{match.game?.title || 'Get ready'}</div>
        </div>
        <div className={`tg-timer${match.phase === 'playing' && left < 10000 ? ' low' : ''}`} role="timer">
          {match.phase === 'playing' ? formatClock(left) : match.phase === 'intro' ? formatClock(match.game.durationS * 1000) : '–:––'}
        </div>
        <div className="tg-score-strip" aria-label="Scores">
          {ranked.map((t) => (
            <span key={t.id} className={`tg-score-chip${t.id === myTeam?.id ? ' mine' : ''}`} style={{ '--team': t.color }}>
              <i aria-hidden="true" />
              {t.name}
              <b>{scoreOf(t.id)}</b>
            </span>
          ))}
        </div>
      </div>

      <div className="tg-stage">
        {Game && match.phase !== 'countdown' && (
          <Game key={`${match.round}-${match.game.id}`} match={match} room={room} playerId={playerId} myTeam={myTeam} slot={slot} />
        )}
      </div>

      <div className="tg-match-bottom">
        {REACTIONS.map((e) => (
          <button key={e} type="button" className="tg-reaction-btn" aria-label={`Send ${e}`} onClick={() => client.request('send_reaction', { emoji: e })}>
            {e}
          </button>
        ))}
        <span style={{ flex: 1 }} />
        {PINGS.map(([id, label]) => (
          <button key={id} type="button" className="tg-ping-btn" onClick={() => client.request('team_ping', { ping: id })}>
            {label}
          </button>
        ))}
        <button
          type="button"
          className="tg-btn tg-btn-sm tg-freeze"
          style={{ background: '#5bc0eb', color: '#08324a' }}
          disabled={!match.freezeAvailable || match.phase !== 'playing'}
          onClick={freeze}
          title="Freeze the couple just ahead of you for 3 seconds. Once per match."
        >
          ❄️ Freeze rival
        </button>
        {freezeMsg && <span className="tg-hint" style={{ color: '#fff' }}>{freezeMsg}</span>}
        <ConnectionPill />
        <MuteButton />
      </div>

      {match.phase === 'countdown' && <Countdown target={match.startsAt} />}
      {match.phase === 'intro' && match.game && <RoundIntro match={match} slot={slot} />}
      {match.phase === 'results' && <RoundResults match={match} room={room} myTeamId={myTeam?.id} />}
      {match.phase === 'playing' && !Game && <div className="tg-overlay"><div className="tg-spinner" /></div>}
    </div>
  );
}
