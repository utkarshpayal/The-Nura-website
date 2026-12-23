import { useEffect, useState } from 'react';
import { getLeaderboard } from '../net/client';

const TABS = [
  ['daily', 'Today'],
  ['weekly', 'This week'],
  ['all', 'All time'],
  ['challenge', 'Daily challenge'],
];

/** Live leaderboards from the API: real finished matches only. */
export default function Leaderboard() {
  const [tab, setTab] = useState('weekly');
  const [state, setState] = useState({ loading: true, data: null, error: false });

  useEffect(() => {
    let alive = true;
    setState({ loading: true, data: null, error: false });
    const req =
      tab === 'challenge' ? getLeaderboard('daily', 'daily-challenge') : getLeaderboard(tab);
    req
      .then((data) => alive && setState({ loading: false, data, error: false }))
      .catch(() => alive && setState({ loading: false, data: null, error: true }));
    return () => {
      alive = false;
    };
  }, [tab]);

  const rows = state.data?.rows || [];
  return (
    <div className="tg-lb">
      <div className="tg-section-head" style={{ marginBottom: 10 }}>
        <h2 style={{ font: '900 26px/1.1 var(--font-display)' }}>🏆 Leaderboard</h2>
      </div>
      <div className="tg-chip-row" style={{ marginBottom: 10 }}>
        {TABS.map(([id, label]) => (
          <button key={id} type="button" className="tg-chip" aria-pressed={tab === id} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>
      {tab === 'challenge' && state.data?.challenge && (
        <p className="tg-hint" style={{ margin: '0 0 6px' }}>
          Today’s challenge: <b>{state.data.challenge.title}</b>. Best score per couple.
        </p>
      )}
      {state.loading ? (
        <div className="tg-empty">
          <div className="tg-spinner" style={{ margin: '0 auto' }} />
        </div>
      ) : state.error ? (
        <div className="tg-empty">
          <span style={{ fontSize: 32 }}>📡</span>
          <b>Couldn’t load the leaderboard</b>
          Check your connection and try again.
        </div>
      ) : rows.length === 0 ? (
        <div className="tg-empty">
          <span style={{ fontSize: 32 }}>🥇</span>
          <b>No couples here yet</b>
          Finish a match and your couple could be first.
        </div>
      ) : (
        <div role="table" aria-label="Leaderboard">
          {rows.map((r) => (
            <div key={`${r.rank}-${r.teamName}`} className="tg-lb-row" role="row">
              <span className={`tg-rank r${r.rank}`} style={{ width: 34, height: 34 }}>
                {r.rank}
              </span>
              <span>
                <b>{r.teamName}</b>
                <small>{(r.playerNames || []).join(' & ')}</small>
              </span>
              <span className="tg-lb-num">
                {tab === 'challenge' ? '' : `${r.wins} 🏆`}
                <small>{tab === 'challenge' ? `${r.plays} plays` : `${r.matches} played`}</small>
              </span>
              <span className="tg-lb-num" style={{ minWidth: 64 }}>
                {tab === 'challenge' ? r.score : r.points}
                <small>{tab === 'challenge' ? 'pts' : r.pointsLabel}</small>
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
