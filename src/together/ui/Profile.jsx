import { useEffect, useState } from 'react';
import { getMyProfile } from '../net/client';

/** The couples this browser has played as: XP, level, wins, streaks. */
export default function Profile() {
  const [state, setState] = useState({ loading: true, data: null, error: false });
  useEffect(() => {
    getMyProfile()
      .then((data) => setState({ loading: false, data, error: false }))
      .catch(() => setState({ loading: false, data: null, error: true }));
  }, []);

  if (state.loading) {
    return (
      <div className="tg-empty">
        <div className="tg-spinner" style={{ margin: '0 auto' }} />
      </div>
    );
  }
  if (state.error) {
    return (
      <div className="tg-empty">
        <b>Couldn’t load your profile</b>Try again in a moment.
      </div>
    );
  }
  const couples = state.data?.couples || [];
  if (!couples.length) {
    return (
      <div className="tg-empty">
        <span style={{ fontSize: 36 }}>💞</span>
        <b>No matches yet</b>
        Finish a match with your partner and your couple’s XP, level and win streak show up here.
      </div>
    );
  }
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      {couples.map((c) => (
        <div key={c.teamName + c.lastPlayedAt} className="tg-card" style={{ padding: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'baseline' }}>
            <b style={{ font: '900 19px/1.2 var(--font-display)' }}>{c.teamName}</b>
            <span className="tg-pill">Level {c.level}</span>
          </div>
          <div className="tg-hint" style={{ marginBottom: 10 }}>
            {(c.playerNames || []).join(' & ')}
          </div>
          <div className="tg-xp-bar" aria-label={`${c.intoLevel} of ${c.nextLevelAt} XP to the next level`}>
            <i style={{ width: `${Math.round((c.intoLevel / c.nextLevelAt) * 100)}%` }} />
          </div>
          <div className="tg-hint" style={{ margin: '4px 0 10px' }}>
            {c.xp} XP · {c.nextLevelAt - c.intoLevel} XP to level {c.level + 1}
          </div>
          <div className="tg-meta">
            <span>🏆 {c.wins} wins</span>
            <span>🎮 {c.matches} matches</span>
            <span>🔥 Streak {c.winStreak}</span>
            <span>⭐ Best {c.bestWinStreak}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
