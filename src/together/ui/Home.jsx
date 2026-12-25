/**
 * /together: the Nura Together home. Play, create or join a room, quick
 * match, today's challenge, games, leaderboards and the couple profile.
 */
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getClient, loadProfile, saveProfile, getDaily, whenOnline } from '../net/client';
import { startTogether } from '../net/store';
import { GAME_LIST } from '../games/catalog';
import useReveal from '../../hooks/useReveal';
import { DuoDashArt, KitchenArt, DetectiveArt, HeroArt, PeekArt } from './GameArt';
import { TopBar, Toasts, Sheet, AvatarPicker } from './common';
import Leaderboard from './Leaderboard';
import Profile from './Profile';

const GAME_ART = {
  'duo-dash': DuoDashArt,
  'kitchen-chaos': KitchenArt,
  'partner-detective': DetectiveArt,
};

/** Your couple as it will look in the room, updating while you type. */
function CouplePreview({ profile }) {
  return (
    <aside className="tg-preview" aria-hidden="true">
      <div className="tg-preview-pair">
        <span className="me" key={profile.avatar}>{profile.avatar}</span>
        <span className="partner">?</span>
      </div>
      <b>{profile.teamName?.trim() || 'Your couple'}</b>
      <small>{profile.name.trim() || 'You'} and your partner</small>
    </aside>
  );
}

function ProfileFields({ profile, setProfile }) {
  return (
    <>
      <div className="tg-field">
        <span>Pick your player</span>
        <AvatarPicker value={profile.avatar} onChange={(avatar) => setProfile({ ...profile, avatar })} />
      </div>
      <div className="tg-pairfields">
        <label className="tg-field">
          <span>Your name</span>
          <input
            className="tg-input"
            value={profile.name}
            maxLength={20}
            autoComplete="nickname"
            placeholder="Asha"
            onChange={(e) => setProfile({ ...profile, name: e.target.value })}
          />
        </label>
        <label className="tg-field">
          <span>Couple name <em>optional</em></span>
          <input
            className="tg-input"
            value={profile.teamName || ''}
            maxLength={24}
            placeholder="Team Nura"
            onChange={(e) => setProfile({ ...profile, teamName: e.target.value })}
          />
        </label>
      </div>
    </>
  );
}

/** A row where one of a few short options is on. */
function Segments({ label, options, value, onChange }) {
  return (
    <div className="tg-field">
      <span>{label}</span>
      <div className="tg-segments" role="group" aria-label={label}>
        {options.map(([id, text]) => (
          <button key={String(id)} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

/** The error and the one button, always in reach at the bottom of the sheet. */
function SheetFoot({ error, disabled, children }) {
  return (
    <div className="tg-sheet-foot">
      {error && <p className="tg-error">{error}</p>}
      <button className="tg-btn tg-btn-primary tg-btn-lg tg-btn-block" disabled={disabled}>{children}</button>
      <p className="tg-hint">A game name only. Your Nura account and health data are never used.</p>
    </div>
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

  // One choice on screen: the whole tournament, or a single game.
  const play = format === 'tournament' ? 'tournament' : gameId;
  const choose = (id) => {
    setFormat(id === 'tournament' ? 'tournament' : 'single');
    if (id !== 'tournament') setGameId(id);
  };
  const choices = [
    { id: 'tournament', title: 'Tournament', sub: 'All three games, 2+ couples' },
    ...GAME_LIST.map((g) => ({ id: g.id, title: g.title, sub: g.duration })),
  ];

  return (
    <Sheet
      title={initial.daily ? 'Daily challenge' : 'Create a room'}
      sub={
        initial.daily
          ? `Today it’s ${initial.daily.title}. Every couple plays the same course.`
          : 'You’ll get a link to send your partner.'
      }
      aside={<CouplePreview profile={profile} />}
      onClose={onClose}
    >
      <form onSubmit={submit}>
        <ProfileFields profile={profile} setProfile={setProfile} />
        {!initial.daily && (
          <>
            <div className="tg-field">
              <span>What to play</span>
              <div className="tg-choices" role="group" aria-label="What to play">
                {choices.map((c) => (
                  <button key={c.id} type="button" className={`tg-choice is-${c.id}`} aria-pressed={play === c.id} onClick={() => choose(c.id)}>
                    <b>{c.title}</b>
                    <small>{c.sub}</small>
                  </button>
                ))}
              </div>
            </div>
            <div className="tg-pairfields">
              <Segments label="Couples, at most" options={[[2, '2'], [3, '3'], [4, '4']]} value={maxCouples} onChange={setMaxCouples} />
              <Segments label="Who can join" options={[[false, 'Invited'], [true, 'Anyone']]} value={isPublic} onChange={setIsPublic} />
            </div>
          </>
        )}
        <SheetFoot error={error} disabled={busy || !profile.name.trim()}>
          {busy ? 'Creating…' : initial.daily ? 'Start today’s challenge' : 'Create room'}
        </SheetFoot>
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
      sub="We’ll find an open room, then you invite your partner."
      aside={<CouplePreview profile={profile} />}
      onClose={onClose}
    >
      <form onSubmit={submit}>
        <ProfileFields profile={profile} setProfile={setProfile} />
        <SheetFoot error={error} disabled={busy || !profile.name.trim()}>
          {busy ? 'Searching…' : 'Find a room'}
        </SheetFoot>
      </form>
    </Sheet>
  );
}

const WAYS = [
  { id: 'create', title: 'Private room', sub: 'You two, plus couples you know.' },
  { id: 'quick', title: 'Random couples', sub: 'Play whoever is online right now.' },
  { id: 'daily', title: 'Daily challenge', sub: 'The same game for every couple today.' },
  { id: 'join', title: 'I have a code', sub: 'Someone sent you a NURA code.' },
];

const STEPS = [
  ['Make a room', 'Pick a couple name and get a code.'],
  ['Send the link', 'To your partner, and up to 3 more couples.'],
  ['Play three rounds', 'About five minutes, start to finish.'],
  ['Crown a winner', 'Earn couple XP, then ask for a rematch.'],
];

export default function TogetherHome() {
  const [sheet, setSheet] = useState(null);
  const [daily, setDaily] = useState(null);
  const [waysRef, waysIn] = useReveal();
  const [stepsRef, stepsIn] = useReveal(0.3);

  useEffect(() => {
    startTogether();
    getDaily().then(setDaily).catch(() => setDaily(null));
  }, []);

  const open = (id, extra = {}) => setSheet({ id, ...extra });
  const openWay = (id) =>
    id === 'daily' ? open('create', { format: 'daily', daily: daily || { title: 'Today’s game' } }) : open(id);

  // The players' eyes follow the pointer (or the last tap).
  const look = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--ex', (((e.clientX - box.left) / box.width) * 14 - 7 - 3).toFixed(1));
    e.currentTarget.style.setProperty('--ey', (((e.clientY - box.top) / box.height) * 16 - 9).toFixed(1));
  };

  return (
    <div className="tg tgh">
      <Toasts />

      <header className="tgh-hero" onPointerMove={look} onPointerDown={look}>
        <div className="tg-wrap">
          <TopBar dark>
            <button type="button" className="tg-icon-btn" onClick={() => open('profile')} aria-label="Our couple profile">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 20C6 15.6 3 12.4 3 8.9 3 6.2 5.1 4.3 7.5 4.300c1.9 0 3.5 1 4.5 2.7 1-1.7 2.6-2.7 4.5-2.7 2.4 0 4.5 1.9 4.5 4.6 0 3.5-3 6.7-9 11.100Z" />
              </svg>
            </button>
          </TopBar>
          <div className="tgh-hero__grid">
            <div className="tgh-hero__copy">
              <h1>Play as two. Win as one.</h1>
              <p>Three quick games made for couples. Bring your person, take on up to three other pairs, and settle it in five minutes.</p>
              <div className="tgh-cta">
                <button type="button" className="tg-btn tg-btn-white tg-btn-lg" onClick={() => open('create', { format: 'tournament' })}>
                  Play now
                </button>
                <button type="button" className="tg-btn tg-btn-ghost tg-btn-lg" onClick={() => open('join')}>
                  Join with a code
                </button>
              </div>
            </div>
            <div className="tgh-hero__art"><HeroArt /></div>
          </div>
        </div>
      </header>

      <section className="tgh-stack" aria-label="The games">
        {GAME_LIST.map((g) => {
          const Art = GAME_ART[g.id];
          return (
            <article key={g.id} className={`tgh-game tgh-game--${g.id}`}>
              <div className="tg-wrap tgh-game__grid">
                <div>
                  <h2>{g.title}</h2>
                  <p>{g.blurb}</p>
                  <ul>
                    <li>{g.genre}</li>
                    <li>{g.duration}</li>
                    <li>{g.difficulty}</li>
                  </ul>
                  <button type="button" className="tg-btn tg-btn-lg tgh-game__play" onClick={() => open('create', { format: 'single', gameId: g.id })}>
                    Play {g.title}
                  </button>
                </div>
                <div className="tgh-game__art"><Art /></div>
              </div>
            </article>
          );
        })}
      </section>

      <div className="tgh-after">
        <section ref={waysRef} className={`tg-wrap tgh-ways reveal ${waysIn ? 'in' : ''}`}>
          <h2>Choose how you play</h2>
          <div className="stagger">
            {WAYS.map((w) => (
              <button key={w.id} type="button" onClick={() => openWay(w.id)}>
                <b>{w.title}</b>
                <span>{w.id === 'daily' && daily ? `Today it’s ${daily.title}. Same course for every couple.` : w.sub}</span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </button>
            ))}
          </div>
        </section>

        <section className="tg-wrap tgh-board">
          <div ref={stepsRef} className={`tgh-steps ${stepsIn ? 'in' : ''}`}>
            <h2>From link to winner</h2>
            <ol>
              {STEPS.map(([title, sub], i) => (
                <li key={title} style={{ '--i': i }}><b>{title}</b><span>{sub}</span></li>
              ))}
            </ol>
          </div>
          <div className="tg-card tg-card-fill" id="leaderboard">
            <Leaderboard />
          </div>
        </section>
      </div>

      <section className="tgh-finale">
        <h2>Go get your person.</h2>
        <button type="button" className="tg-btn tg-btn-white tg-btn-lg" onClick={() => open('create', { format: 'tournament' })}>
          Start a tournament
        </button>
        <p>Just for fun. It uses a game name you choose and never touches your Nura account, cycle or health data.</p>
        <Link to="/">Back to The Nura Care</Link>
        <PeekArt />
      </section>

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
