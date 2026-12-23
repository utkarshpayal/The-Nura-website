/**
 * /together: the Nura Together home. Play, create or join a room, quick
 * match, today's challenge, games, leaderboards and the couple profile.
 */
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getClient, loadProfile, saveProfile, getDaily, whenOnline } from '../net/client';
import { startTogether } from '../net/store';
import { GAME_LIST, FORMATS } from '../games/catalog';
import { DuoDashArt, KitchenArt, DetectiveArt, HeroArt } from './GameArt';

const GAME_ART = {
  'duo-dash': DuoDashArt,
  'kitchen-chaos': KitchenArt,
  'partner-detective': DetectiveArt,
};
import { TopBar, Toasts, Sheet, AvatarPicker } from './common';
import Leaderboard from './Leaderboard';
import Profile from './Profile';

function ProfileFields({ profile, setProfile, withTeam }) {
  return (
    <>
      <label className="tg-field">
        <span>Your name</span>
        <input
          className="tg-input"
          value={profile.name}
          maxLength={20}
          autoComplete="nickname"
          placeholder="What should other players call you?"
          onChange={(e) => setProfile({ ...profile, name: e.target.value })}
        />
      </label>
      <div className="tg-field">
        <span>Your avatar</span>
        <AvatarPicker value={profile.avatar} onChange={(avatar) => setProfile({ ...profile, avatar })} />
      </div>
      {withTeam && (
        <label className="tg-field">
          <span>Couple name</span>
          <input
            className="tg-input"
            value={profile.teamName || ''}
            maxLength={24}
            placeholder="Team Nura"
            onChange={(e) => setProfile({ ...profile, teamName: e.target.value })}
          />
        </label>
      )}
      <p className="tg-hint" style={{ marginTop: -6 }}>
        Just a game name. Nura Together never uses your Nura account or health data.
      </p>
    </>
  );
}

function useSubmit(onDone) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async (event, data) => {
    setBusy(true);
    setError('');
    const client = startTogether();
    const online = await whenOnline(client);
    if (!online) {
      setBusy(false);
      setError('Can’t reach the game server. Check your connection and try again.');
      return;
    }
    const res = await getClient().request(event, data);
    setBusy(false);
    if (!res.ok) {
      setError(res.message || 'Something went wrong. Try again.');
      return;
    }
    onDone(res);
  };
  return { busy, error, run, setError };
}

function CreateSheet({ initial, onClose }) {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(() => ({ teamName: '', ...loadProfile() }));
  const [format, setFormat] = useState(initial.format || 'tournament');
  const [gameId, setGameId] = useState(initial.gameId || 'duo-dash');
  const [maxCouples, setMaxCouples] = useState(4);
  const [isPublic, setIsPublic] = useState(Boolean(initial.isPublic));
  const { busy, error, run } = useSubmit((res) => navigate(`/together/${res.code}`));

  const submit = (e) => {
    e.preventDefault();
    saveProfile({ name: profile.name, avatar: profile.avatar, teamName: profile.teamName });
    run('create_room', {
      name: profile.name,
      avatar: profile.avatar,
      teamName: profile.teamName,
      format,
      gameId,
      maxCouples,
      isPublic,
    });
  };

  return (
    <Sheet
      title={initial.daily ? 'Daily challenge' : 'Create a room'}
      sub={
        initial.daily
          ? `Today: ${initial.daily.title}. Same course for every couple today. Play as a couple and beat the board.`
          : 'You’ll get a code and a link to send your partner and the other couples.'
      }
      onClose={onClose}
    >
      <form onSubmit={submit}>
        <ProfileFields profile={profile} setProfile={setProfile} withTeam />
        {!initial.daily && (
          <>
            <div className="tg-field">
              <span>Game mode</span>
              <div className="tg-chip-row">
                {FORMATS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className="tg-chip"
                    aria-pressed={format === f.id}
                    onClick={() => setFormat(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <span className="tg-hint">{FORMATS.find((f) => f.id === format).sub}</span>
            </div>
            {format === 'single' && (
              <div className="tg-field">
                <span>Game</span>
                <div className="tg-chip-row">
                  {GAME_LIST.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      className="tg-chip"
                      aria-pressed={gameId === g.id}
                      onClick={() => setGameId(g.id)}
                    >
                      {g.title}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="tg-two">
              <div className="tg-field">
                <span>Max couples</span>
                <div className="tg-chip-row">
                  {[2, 3, 4].map((n) => (
                    <button
                      key={n}
                      type="button"
                      className="tg-chip"
                      aria-pressed={maxCouples === n}
                      onClick={() => setMaxCouples(n)}
                    >
                      {n} couples
                    </button>
                  ))}
                </div>
              </div>
              <div className="tg-field">
                <span>Who can join</span>
                <div className="tg-chip-row">
                  <button type="button" className="tg-chip" aria-pressed={!isPublic} onClick={() => setIsPublic(false)}>
                    🔒 Invite only
                  </button>
                  <button type="button" className="tg-chip" aria-pressed={isPublic} onClick={() => setIsPublic(true)}>
                    🌍 Open
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
        {error && <p className="tg-error">{error}</p>}
        <button className="tg-btn tg-btn-primary tg-btn-lg tg-btn-block" disabled={busy || !profile.name.trim()}>
          {busy ? 'Creating…' : initial.daily ? 'Start today’s challenge' : 'Create room'}
        </button>
      </form>
    </Sheet>
  );
}

function JoinSheet({ onClose }) {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^NURA/, '');
  const submit = (e) => {
    e.preventDefault();
    if (clean.length === 4) navigate(`/together/NURA-${clean}`);
  };
  return (
    <Sheet title="Join with a code" sub="Ask the host for their room code." onClose={onClose}>
      <form onSubmit={submit}>
        <label className="tg-field">
          <span>Room code</span>
          <input
            className="tg-input tg-code-input"
            value={code}
            autoFocus
            maxLength={9}
            placeholder="NURA-82K9"
            autoCapitalize="characters"
            onChange={(e) => setCode(e.target.value)}
          />
        </label>
        <button className="tg-btn tg-btn-primary tg-btn-lg tg-btn-block" disabled={clean.length !== 4}>
          Find room
        </button>
      </form>
    </Sheet>
  );
}

function QuickMatchSheet({ onClose }) {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(() => ({ teamName: '', ...loadProfile() }));
  const { busy, error, run } = useSubmit((res) => navigate(`/together/${res.code}`));
  const submit = (e) => {
    e.preventDefault();
    saveProfile({ name: profile.name, avatar: profile.avatar, teamName: profile.teamName });
    run('quick_match', { name: profile.name, avatar: profile.avatar, teamName: profile.teamName });
  };
  return (
    <Sheet
      title="Find random couples"
      sub="We’ll put your couple in an open room with other real couples, or open a new one they can find. Then invite your partner."
      onClose={onClose}
    >
      <form onSubmit={submit}>
        <ProfileFields profile={profile} setProfile={setProfile} withTeam />
        {error && <p className="tg-error">{error}</p>}
        <button className="tg-btn tg-btn-primary tg-btn-lg tg-btn-block" disabled={busy || !profile.name.trim()}>
          {busy ? 'Searching…' : 'Find a room'}
        </button>
      </form>
    </Sheet>
  );
}

const ACTIONS = [
  { id: 'create', icon: '🏠', bg: '#fde3ec', title: 'Create private room', sub: 'Invite your partner and friends' },
  { id: 'join', icon: '🔑', bg: '#ece6ff', title: 'Join with code', sub: 'Got a NURA code? Hop in' },
  { id: 'quick', icon: '🎲', bg: '#dff6ec', title: 'Find random couples', sub: 'Play with couples online now' },
  { id: 'daily', icon: '📅', bg: '#fff0c4', title: 'Daily challenge', sub: 'Same game for everyone today' },
];

export default function TogetherHome() {
  const [sheet, setSheet] = useState(null);
  const [daily, setDaily] = useState(null);

  useEffect(() => {
    startTogether();
    getDaily().then(setDaily).catch(() => setDaily(null));
  }, []);

  const open = (id, extra = {}) => setSheet({ id, ...extra });

  return (
    <div className="tg">
      <Toasts />
      <div className="tg-wrap">
        <TopBar>
          <button type="button" className="tg-btn tg-btn-sm tg-btn-light" onClick={() => open('profile')} aria-label="Our profile">
            💞 <span className="tg-top-label">Our profile</span>
          </button>
        </TopBar>

        <section className="tg-hero">
          <div>
            <span className="tg-eyebrow">🎮 Couples party game</span>
            <h1>
              Nura <span>Together</span>
            </h1>
            <p className="tg-tagline">Two hearts. One team. One winner.</p>
            <p className="tg-sub">
              Team up with your person. Challenge other couples. Make memories. Up to 4 couples, 3 mini-games and about 5 minutes of glorious chaos.
            </p>
            <div className="tg-hero-actions">
              <button type="button" className="tg-btn tg-btn-primary tg-btn-lg" onClick={() => open('create', { format: 'tournament' })}>
                ▶ Play now
              </button>
              <button type="button" className="tg-btn tg-btn-ghost tg-btn-lg" onClick={() => open('join')}>
                Join with code
              </button>
            </div>
          </div>
          <div className="tg-hero-art">
            <HeroArt />
          </div>
        </section>

        <div className="tg-actions">
          {ACTIONS.map((a) => (
            <button
              key={a.id}
              type="button"
              className="tg-action"
              onClick={() =>
                a.id === 'daily' ? open('create', { format: 'daily', daily: daily || { title: 'Today’s game' } }) : open(a.id)
              }
            >
              <span className="tg-action-icon" style={{ background: a.bg }} aria-hidden="true">
                {a.icon}
              </span>
              <span>
                <b>{a.title}</b>
                <small>{a.id === 'daily' && daily ? `Today: ${daily.title}` : a.sub}</small>
              </span>
            </button>
          ))}
        </div>

        <section className="tg-section" aria-labelledby="tg-games-title">
          <div className="tg-section-head">
            <div>
              <h2 id="tg-games-title">The games</h2>
              <p>Every round needs both of you. No one sits and watches.</p>
            </div>
          </div>
          <div className="tg-games">
            {GAME_LIST.map((g) => {
              const Art = GAME_ART[g.id];
              return (
                <article key={g.id} className="tg-game-card">
                  <div className="tg-game-art" style={{ background: g.color }}>
                    <Art />
                    <span className="tg-game-badge">{g.genre}</span>
                  </div>
                  <div className="tg-game-body">
                    <h3>{g.title}</h3>
                    <p>{g.blurb}</p>
                    <div className="tg-meta">
                      <span>👫 {g.players}</span>
                      <span>⏱ {g.duration}</span>
                      <span>⚡ {g.difficulty}</span>
                    </div>
                    <button
                      type="button"
                      className="tg-btn tg-btn-dark tg-btn-block"
                      onClick={() => open('create', { format: 'single', gameId: g.id })}
                    >
                      Play {g.title}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section className="tg-section tg-two">
          <div className="tg-card tg-card-fill" id="leaderboard">
            <Leaderboard />
          </div>
          <div className="tg-card tg-card-dark tg-card-fill">
            <h2 style={{ font: '900 26px/1.1 var(--font-display)', margin: '0 0 14px' }}>How it works</h2>
            {[
              ['1', 'Create a room', 'Pick a couple name. You get a code like NURA-82K9.'],
              ['2', 'Invite', 'Send the link to your partner and up to 3 other couples. WhatsApp works great.'],
              ['3', 'Play 3 rounds', 'Duo Dash, Kitchen Chaos, Partner Detective. Scores are checked by the server.'],
              ['4', 'Crown a winner', 'Earn couple XP, build a win streak, then hit rematch.'],
            ].map(([n, t, s]) => (
              <div key={n} style={{ display: 'flex', gap: 14, marginBottom: 14 }}>
                <span
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 12,
                    background: 'var(--tg-sun)',
                    color: 'var(--tg-plum)',
                    display: 'grid',
                    placeItems: 'center',
                    font: '900 17px/1 var(--font-display)',
                    flex: 'none',
                  }}
                >
                  {n}
                </span>
                <div>
                  <b style={{ font: '800 16px/1.3 var(--font-display)' }}>{t}</b>
                  <div style={{ color: 'rgba(255,255,255,.75)', fontSize: 14.5 }}>{s}</div>
                </div>
              </div>
            ))}
            <button type="button" className="tg-btn tg-btn-sun tg-btn-block tg-card-foot" onClick={() => open('create', { format: 'tournament' })}>
              Start a tournament
            </button>
          </div>
        </section>

        <div style={{ textAlign: 'center', padding: '8px 0 36px' }}>
          <p className="tg-hint" style={{ margin: '0 0 10px' }}>
            Nura Together is just for fun. It uses a game name you choose and never touches your Nura account, cycle or health data.
          </p>
          <Link to="/" className="tg-back">
            ← Back to The Nura
          </Link>
        </div>
      </div>

      {sheet?.id === 'create' && <CreateSheet initial={sheet} onClose={() => setSheet(null)} />}
      {sheet?.id === 'join' && <JoinSheet onClose={() => setSheet(null)} />}
      {sheet?.id === 'quick' && <QuickMatchSheet onClose={() => setSheet(null)} />}
      {sheet?.id === 'profile' && (
        <Sheet title="Your couple profile" sub="XP, wins and streaks for the couples you’ve played as." onClose={() => setSheet(null)}>
          <Profile />
        </Sheet>
      )}
    </div>
  );
}
