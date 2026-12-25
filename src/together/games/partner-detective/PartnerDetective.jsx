/**
 * Partner Detective in the browser. The Seeker sees the scene, not the
 * clue; the Guide sees the clue and hints, not the scene. The server only
 * ever sends each partner their half, so the answer can't be peeked at.
 */
import { useEffect, useRef, useState } from 'react';
import { getClient } from '../../net/client';
import { useTogether } from '../../net/store';
import { sfx } from '../../sound';

const ClueTimer = ({ leftMs, total }) => (
  <div className="tg-d-timer" aria-label={`${Math.ceil(leftMs / 1000)} seconds left on this clue`}>
    <i style={{ width: `${Math.max(0, Math.min(100, (leftMs / total) * 100))}%`, background: leftMs < 5000 ? '#e0457b' : '#7fd1ae' }} />
    <b>{Math.ceil(leftMs / 1000)}s</b>
  </div>
);

function Progress({ me }) {
  return (
    <div className="tg-d-progress">
      <span>
        Case {me.scene ? me.scene.index + 1 : 3} of 3 · {me.scene?.title || 'Closed'}
      </span>
      <span>
        🔎 {me.solved}/{me.totalClues} solved{me.streak > 1 ? ` · 🔥 ${me.streak} in a row` : ''}
      </span>
    </div>
  );
}

export default function PartnerDetective({ match, myTeam, slot }) {
  const { match: live } = useTogether();
  const me = live?.view?.me;
  const role = match.setup?.role;
  const clueTotal = (match.setup?.clueSeconds || 20) * 1000;
  const partner = myTeam?.players[1 - slot];
  const client = getClient();
  const [flash, setFlash] = useState(null);
  const lastEvent = useRef(null);
  const lastMark = useRef(null);

  useEffect(() => {
    const ev = me?.event;
    if (!ev || ev.id === lastEvent.current) return;
    lastEvent.current = ev.id;
    if (ev.kind === 'good') sfx.good();
    else if (ev.kind === 'bad') sfx.bad();
    else if (ev.kind === 'bonus') sfx.heart();
    setFlash(ev);
  }, [me?.event]);
  useEffect(() => {
    if (!flash) return undefined;
    const id = setTimeout(() => setFlash(null), 1600);
    return () => clearTimeout(id);
  }, [flash]);
  // The guide hears a blip when the seeker marks something.
  useEffect(() => {
    const id = me?.mark?.id || null;
    if (id && id !== lastMark.current && role === 'guide') sfx.click();
    lastMark.current = id;
  }, [me?.mark?.id, role]);

  const act = async (msg) => {
    const res = await client.request('game_input', msg);
    if (!res.ok && res.error === 'locked') setFlash({ id: Date.now(), text: 'Wrong guess cooldown…', points: 0 });
    return res;
  };

  if (!me) {
    return (
      <div className="tg-center" style={{ color: '#fff' }}>
        <div className="tg-spinner" />
      </div>
    );
  }

  if (me.done) {
    return (
      <div className="tg-center" style={{ color: '#fff' }}>
        <div>
          <div style={{ fontSize: 64 }}>🕵️‍♀️🕵️</div>
          <h2 style={{ font: '700 32px/1.1 var(--font-display)', margin: '10px 0' }}>Every case closed!</h2>
          <p style={{ opacity: 0.8 }}>
            {me.solved} of {me.totalClues} solved · {me.score} points. Waiting for the other couples…
          </p>
        </div>
      </div>
    );
  }

  const flashEl = flash && (
    <div className={`tg-k-flash${flash.points > 0 ? ' good' : flash.points < 0 ? ' bad' : ''}`} role="status">
      {flash.text}
      {flash.points ? ` ${flash.points > 0 ? '+' : ''}${flash.points}` : ''}
    </div>
  );
  const frozenEl = me.frozen > 0 && (
    <div className="tg-frozen-banner" style={{ position: 'fixed' }}>
      ❄️ FROZEN!
    </div>
  );

  if (role === 'seeker') {
    return (
      <div className="tg-detective">
        <Progress me={me} />
        <div className="tg-d-bar">
          <div className="tg-d-ask">
            <span className="tg-d-role">🔍 Seeker</span>
            {me.mark ? (
              <span>
                You picked <b>{me.mark.e} {me.mark.name}</b>. Waiting for {partner?.name || 'your partner'} to lock it in…
              </span>
            ) : (
              <span>
                Ask <b>{partner?.name || 'your partner'}</b> for clue {me.clueNo} of {me.clueCount}, then tap the object.
              </span>
            )}
          </div>
          <ClueTimer leftMs={me.clueLeftMs} total={clueTotal} />
        </div>
        <div className={`tg-d-scene bg-${me.scene.bg}`} role="group" aria-label={`${me.scene.title}: tap an object`}>
          {me.objects.map((o) => (
            <button
              key={o.id}
              type="button"
              className={`tg-d-obj${me.mark?.id === o.id ? ' marked' : ''}${o.found ? ' found' : ''}`}
              style={{
                // Keep emoji clear of the scene's edges.
                left: `${7 + o.x * 0.86}%`,
                top: `${9 + o.y * 0.82}%`,
                '--rot': `${o.r}deg`,
                fontSize: `calc(clamp(30px, 5.4vw, 58px) * ${o.s})`,
              }}
              disabled={o.found || me.lockedMs > 0}
              onClick={() => {
                sfx.click();
                act({ k: 'mark', obj: o.id });
              }}
              aria-label={o.found ? 'Already found' : 'An object'}
            >
              {o.e}
              {o.found && <i aria-hidden="true">✓</i>}
            </button>
          ))}
          {me.bonus && (
            <button
              type="button"
              className="tg-d-bonus"
              style={{ left: `${7 + me.bonus.x * 0.86}%`, top: `${9 + me.bonus.y * 0.82}%` }}
              onClick={() => act({ k: 'mark', obj: 'bonus' })}
              aria-label="Bonus star: extra time"
            >
              ⭐
            </button>
          )}
          {me.lockedMs > 0 && <div className="tg-d-locked">Wrong one! Try again in a sec…</div>}
        </div>
        {flashEl}
        {frozenEl}
      </div>
    );
  }

  // Guide
  return (
    <div className="tg-detective">
      <Progress me={me} />
      <div className="tg-d-guide">
        <div className="tg-d-clue">
          <span className="tg-d-role">🗺️ Guide · clue {me.clueNo} of {me.clueCount}</span>
          <p className="tg-d-clue-text">“{me.clue}”</p>
          <ClueTimer leftMs={me.clueLeftMs} total={clueTotal} />
          <ul className="tg-d-hints" aria-live="polite">
            {me.hints.length === 0 && <li className="muted">💡 Hints unlock in a few seconds…</li>}
            {me.hints.map((h) => (
              <li key={h}>💡 {h}</li>
            ))}
          </ul>
          <p className="tg-hint" style={{ color: 'rgba(255,255,255,.7)', margin: 0 }}>
            {partner?.name || 'Your partner'} can see {me.objectCount} objects in {me.scene.title}. Describe what to find!
          </p>
        </div>
        <div className="tg-d-verdict">
          {me.mark ? (
            <>
              <span className="tg-hint">{partner?.name || 'Your partner'} picked</span>
              <span className="tg-d-pick">{me.mark.e}</span>
              <b style={{ font: '700 22px/1.2 var(--font-display)' }}>{me.mark.name}</b>
              <div style={{ display: 'grid', gap: 10, width: '100%', marginTop: 8 }}>
                <button
                  type="button"
                  className="tg-btn tg-btn-mint tg-btn-lg"
                  disabled={me.lockedMs > 0}
                  onClick={() => act({ k: 'confirm' })}
                >
                  ✓ Lock it in
                </button>
                <button type="button" className="tg-btn tg-btn-light" onClick={() => act({ k: 'reject' })}>
                  ✗ Not that one
                </button>
              </div>
            </>
          ) : (
            <>
              <span className="tg-d-pick" style={{ opacity: 0.35 }}>❔</span>
              <b style={{ font: '700 18px/1.3 var(--font-display)' }}>Waiting for {partner?.name || 'your partner'} to pick something</b>
              <span className="tg-hint">Their pick shows up here for you to check.</span>
            </>
          )}
          <button
            type="button"
            className="tg-btn tg-btn-sm tg-btn-ghost"
            style={{ marginTop: 'auto' }}
            onClick={() => act({ k: 'skip' })}
          >
            Skip this clue (−5)
          </button>
        </div>
      </div>
      {flashEl}
      {frozenEl}
    </div>
  );
}
