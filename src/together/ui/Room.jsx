/**
 * /together/:code: join the room, wait in the lobby, play the match, see
 * the winner. Which screen shows comes from the server's room status.
 */
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { getClient, getRoomPreview, loadProfile, saveProfile, whenOnline } from '../net/client';
import { startTogether, useTogether } from '../net/store';
import {
  TopBar,
  Toasts,
  Avatar,
  AvatarPicker,
  Spinner,
} from './common';
import { copyText, inviteUrl, whatsappUrl } from './helpers';
import Match from './Match';
import Final from './Final';
import { sfx } from '../sound';

const normalize = (raw) => {
  const body = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^NURA/, '');
  return body.length === 4 ? `NURA-${body}` : null;
};

function JoinPanel({ code, preselectTeam }) {
  const [preview, setPreview] = useState({ loading: true });
  const [profile, setProfile] = useState(loadProfile);
  const [teamChoice, setTeamChoice] = useState(preselectTeam || null);
  const [teamName, setTeamName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    const load = () =>
      getRoomPreview(code)
        .then((data) => alive && setPreview({ loading: false, data }))
        .catch((e) => alive && setPreview({ loading: false, error: e.status === 404 ? 'missing' : 'network' }));
    load();
    const id = setInterval(load, 4000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [code]);

  if (preview.loading) return <Spinner label="Finding the room…" />;
  if (preview.error) {
    return (
      <div className="tg-center">
        <div className="tg-card" style={{ maxWidth: 440 }}>
          <div style={{ fontSize: 46 }}>{preview.error === 'missing' ? '🔍' : '📡'}</div>
          <h2 style={{ font: '900 24px/1.2 var(--font-display)', margin: '8px 0' }}>
            {preview.error === 'missing' ? 'Room not found' : 'Can’t reach the game server'}
          </h2>
          <p className="tg-hint">
            {preview.error === 'missing'
              ? `${code} doesn’t exist or has expired. Rooms close after a while with nobody in them.`
              : 'Check your connection and try again.'}
          </p>
          <Link to="/together" className="tg-btn tg-btn-primary">
            Back to Nura Together
          </Link>
        </div>
      </div>
    );
  }

  const room = preview.data;
  const openTeams = room.teams.filter((t) => t.players < 2);
  const canNewTeam = room.teams.length < room.maxCouples;
  const choice = teamChoice && room.teams.some((t) => t.id === teamChoice && t.players < 2)
    ? teamChoice
    : openTeams[0]?.id || (canNewTeam ? 'new' : null);

  const join = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    saveProfile({ ...loadProfile(), name: profile.name, avatar: profile.avatar });
    const client = startTogether();
    if (!(await whenOnline(client))) {
      setBusy(false);
      setError('Can’t reach the game server. Try again.');
      return;
    }
    const res = await getClient().request('join_room', {
      code,
      name: profile.name,
      avatar: profile.avatar,
      ...(choice === 'new' ? { newTeam: true, teamName } : { teamId: choice }),
    });
    setBusy(false);
    if (!res.ok) setError(res.message || 'Couldn’t join. Try again.');
    else sfx.good();
  };

  return (
    <div style={{ maxWidth: 620, margin: '10px auto 60px' }}>
      <div className="tg-card">
        <span className="tg-pill">{room.code}</span>
        <h1 style={{ font: '900 clamp(28px,4vw,36px)/1.1 var(--font-display)', margin: '12px 0 6px' }}>
          You’re invited to Nura Together
        </h1>
        <p className="tg-hint" style={{ fontSize: 15 }}>
          {room.format === 'tournament' ? '3-round tournament' : room.gameTitle} ·{' '}
          {room.teams.length} of {room.maxCouples} couples
        </p>
        {!room.joinable ? (
          <p className="tg-error">This room is mid-match. Ask the host to send you the rematch link.</p>
        ) : (
          <form onSubmit={join} style={{ marginTop: 16 }}>
            <label className="tg-field">
              <span>Your name</span>
              <input
                className="tg-input"
                value={profile.name}
                maxLength={20}
                autoFocus
                placeholder="Your game name"
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              />
            </label>
            <div className="tg-field">
              <span>Your avatar</span>
              <AvatarPicker value={profile.avatar} onChange={(avatar) => setProfile({ ...profile, avatar })} />
            </div>
            <div className="tg-field">
              <span>Your couple</span>
              <div style={{ display: 'grid', gap: 8 }}>
                {openTeams.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className="tg-chip"
                    aria-pressed={choice === t.id}
                    style={{ textAlign: 'left', padding: 14, borderRadius: 14 }}
                    onClick={() => setTeamChoice(t.id)}
                  >
                    <span style={{ color: t.color }}>●</span> Join <b>{t.name}</b> as the partner
                  </button>
                ))}
                {canNewTeam && (
                  <button
                    type="button"
                    className="tg-chip"
                    aria-pressed={choice === 'new'}
                    style={{ textAlign: 'left', padding: 14, borderRadius: 14 }}
                    onClick={() => setTeamChoice('new')}
                  >
                    ➕ Start a new couple
                  </button>
                )}
              </div>
            </div>
            {choice === 'new' && (
              <label className="tg-field">
                <span>Couple name</span>
                <input
                  className="tg-input"
                  value={teamName}
                  maxLength={24}
                  placeholder="Team Lovebirds"
                  onChange={(e) => setTeamName(e.target.value)}
                />
              </label>
            )}
            {!choice && <p className="tg-error">This room is full.</p>}
            {error && <p className="tg-error">{error}</p>}
            <button
              className="tg-btn tg-btn-primary tg-btn-lg tg-btn-block"
              disabled={busy || !choice || !profile.name.trim()}
            >
              {busy ? 'Joining…' : 'Join the room'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

function InviteButtons({ code, teamId, label }) {
  const [copied, setCopied] = useState(false);
  const link = inviteUrl(code, teamId);
  const text = teamId
    ? `Be my partner on Nura Together 💞 Join our couple: ${link}`
    : `Join our couples game on Nura Together 🎮 Room ${code}: ${link}`;
  return (
    <div className="tg-invite">
      <button
        type="button"
        className="tg-btn tg-btn-sm tg-btn-light"
        onClick={async () => {
          if (await copyText(link)) {
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
          }
        }}
      >
        {copied ? '✓ Copied' : `🔗 ${label || 'Copy link'}`}
      </button>
      <a className="tg-btn tg-btn-sm tg-btn-mint" href={whatsappUrl(text)} target="_blank" rel="noreferrer">
        WhatsApp
      </a>
    </div>
  );
}

function TeamCard({ team, room, playerId, myTeamId }) {
  const mine = team.id === myTeamId;
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(team.name);
  const client = getClient();
  const hasSpace = team.players.some((p) => !p);

  const rename = async (e) => {
    e.preventDefault();
    await client.request('rename_team', { name });
    setEditing(false);
  };

  return (
    <div className={`tg-team${mine ? ' mine' : ''}`} style={{ '--team': team.color }}>
      <div className="tg-team-head">
        {editing ? (
          <form onSubmit={rename} style={{ display: 'flex', gap: 6, flex: 1 }}>
            <input className="tg-input" value={name} maxLength={24} autoFocus onChange={(e) => setName(e.target.value)} style={{ minHeight: 40 }} />
            <button className="tg-btn tg-btn-sm tg-btn-primary">Save</button>
          </form>
        ) : (
          <span className="tg-team-name">
            <i aria-hidden="true" />
            {team.name}
            {mine && (
              <button type="button" className="tg-btn tg-btn-sm tg-btn-light tg-edit-btn" onClick={() => setEditing(true)} aria-label="Rename your couple">
                ✏️
              </button>
            )}
          </span>
        )}
        {mine && <span className="tg-pill">You</span>}
      </div>
      {team.players.map((p, i) =>
        p ? (
          <div key={p.id} className="tg-seat">
            <Avatar emoji={p.avatar} online={p.connected} />
            <div>
              <div className="tg-seat-name">
                {p.name}
                {p.id === playerId && ' (you)'}
              </div>
              <div className="tg-seat-sub">
                {room.hostId === p.id ? '👑 Host · ' : ''}
                {p.connected ? 'Online' : 'Reconnecting…'}
              </div>
            </div>
            <span className={`tg-ready ${p.ready || room.hostId === p.id ? 'yes' : 'no'}`}>
              {room.hostId === p.id ? 'Host' : p.ready ? 'Ready' : 'Waiting'}
            </span>
          </div>
        ) : (
          <div key={`empty-${i}`} className="tg-seat empty" style={{ flexDirection: 'column', gap: 8, padding: 12 }}>
            {mine ? (
              <>
                <span>Waiting for your partner</span>
                <InviteButtons code={room.code} teamId={team.id} label="Partner link" />
              </>
            ) : (
              <>
                <span>Open seat</span>
                {hasSpace && (
                  <button type="button" className="tg-btn tg-btn-sm tg-btn-light" onClick={() => client.request('switch_team', { teamId: team.id })}>
                    Join this couple
                  </button>
                )}
              </>
            )}
          </div>
        ),
      )}
    </div>
  );
}

function Lobby({ room, playerId }) {
  const client = getClient();
  const navigate = useNavigate();
  const myTeam = room.teams.find((t) => t.players.some((p) => p?.id === playerId));
  const me = myTeam?.players.find((p) => p?.id === playerId);
  const isHost = room.hostId === playerId;
  const [busy, setBusy] = useState(false);
  const empties = Math.max(0, room.maxCouples - room.teams.length);

  const start = async () => {
    setBusy(true);
    await client.request('start_match');
    setBusy(false);
  };
  const leave = async () => {
    await client.request('leave_room');
    navigate('/together');
  };

  return (
    <div style={{ paddingBottom: 30 }}>
      <div className="tg-room-head">
        <div>
          <span className="tg-round-label" style={{ color: 'var(--brand)' }}>
            {room.format === 'tournament'
              ? 'Tournament · 3 rounds'
              : room.format === 'daily'
                ? `Daily challenge · ${room.gameTitle}`
                : room.gameTitle}
          </span>
          <h1 style={{ font: '900 clamp(28px,4vw,40px)/1.1 var(--font-display)', margin: '4px 0 0' }}>
            Waiting lobby
          </h1>
          <p className="tg-hint" style={{ fontSize: 15, margin: '4px 0 0' }}>
            {room.teams.length} of {room.maxCouples} couples · {room.isPublic ? '🌍 Open to random couples' : '🔒 Invite only'}
          </p>
        </div>
        <div className="tg-room-share">
          <div className="tg-room-code">
            <span>
              <small style={{ display: 'block', font: '700 11px/1 var(--font-sans)', opacity: 0.7 }}>ROOM CODE</small>
              <b>{room.code}</b>
            </span>
          </div>
          <InviteButtons code={room.code} label="Invite couples" />
        </div>
      </div>

      <div className="tg-teams">
        {room.teams.map((t) => (
          <TeamCard key={t.id} team={t} room={room} playerId={playerId} myTeamId={myTeam?.id} />
        ))}
        {empties > 0 && (
          <div className="tg-team-empty-slot">
            <div>
              <div style={{ fontSize: 34 }}>💌</div>
              <b style={{ font: '900 17px/1.3 var(--font-display)', color: 'var(--ink)' }}>{empties === 1 ? 'Room for 1 more couple' : `Room for ${empties} more couples`}</b>
              <p className="tg-hint" style={{ margin: '4px 0 10px' }}>Share the code {room.code} or send the invite link.</p>
              {myTeam && myTeam.players.filter(Boolean).length > 1 && (
                <button type="button" className="tg-btn tg-btn-sm tg-btn-light" onClick={() => client.request('switch_team', {})}>
                  Move me to a new couple
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {isHost && (
        <div className="tg-card" style={{ marginTop: 16, display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
          <b style={{ font: '900 16px/1 var(--font-display)' }}>👑 Host controls</b>
          <div className="tg-chip-row">
            {[2, 3, 4].map((n) => (
              <button
                key={n}
                type="button"
                className="tg-chip"
                aria-pressed={room.maxCouples === n}
                disabled={n < room.teams.length}
                onClick={() => client.request('update_settings', { maxCouples: n })}
              >
                {n} couples
              </button>
            ))}
          </div>
          <div className="tg-chip-row">
            <button type="button" className="tg-chip" aria-pressed={!room.isPublic} onClick={() => client.request('update_settings', { isPublic: false })}>
              🔒 Invite only
            </button>
            <button type="button" className="tg-chip" aria-pressed={room.isPublic} onClick={() => client.request('update_settings', { isPublic: true })}>
              🌍 Open to random couples
            </button>
          </div>
        </div>
      )}

      <div className="tg-lobby-bar">
        <button type="button" className="tg-btn tg-btn-sm tg-btn-ghost" onClick={leave}>
          Leave
        </button>
        <span className="tg-status" role="status">
          {room.canStart.ok
            ? isHost
              ? 'Everyone’s ready. Start when you are!'
              : 'Everyone’s ready. Waiting for the host to start.'
            : room.canStart.reason}
        </span>
        {!isHost && me && (
          <button
            type="button"
            className={`tg-btn ${me.ready ? 'tg-btn-mint' : 'tg-btn-sun'}`}
            onClick={() => {
              sfx.click();
              client.request(me.ready ? 'player_unready' : 'player_ready');
            }}
          >
            {me.ready ? '✓ Ready' : 'I’m ready'}
          </button>
        )}
        {isHost && (
          <button type="button" className="tg-btn tg-btn-primary" disabled={!room.canStart.ok || busy} onClick={start}>
            {busy ? 'Starting…' : '▶ Start match'}
          </button>
        )}
      </div>
    </div>
  );
}

export default function TogetherRoom() {
  const params = useParams();
  const [search] = useSearchParams();
  const code = normalize(params.code);
  const { status, room, playerId, match } = useTogether();
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    startTogether();
  }, []);

  // After connecting, give the server a moment to say we're already seated
  // (a refresh or a reconnect) before showing the join form.
  useEffect(() => {
    if (status !== 'online') return undefined;
    const id = setTimeout(() => setSettled(true), 500);
    return () => clearTimeout(id);
  }, [status]);

  if (!code) {
    return (
      <div className="tg">
        <div className="tg-wrap">
          <TopBar />
          <div className="tg-center">
            <div>
              <h1 style={{ font: '900 28px/1.2 var(--font-display)' }}>That doesn’t look like a room code</h1>
              <Link to="/together" className="tg-btn tg-btn-primary">Back to Nura Together</Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const inThisRoom = room && room.code === code;
  // The match screen stays up until the winner screen is ready.
  if (inThisRoom && (room.status === 'playing' || (room.status === 'finished' && match && match.phase !== 'final'))) {
    return <Match room={room} />;
  }

  return (
    <div className="tg">
      <Toasts />
      <div className="tg-wrap">
        <TopBar />
        {inThisRoom && room.status === 'finished' ? (
          <Final room={room} playerId={playerId} />
        ) : inThisRoom ? (
          <Lobby room={room} playerId={playerId} />
        ) : !settled ? (
          <Spinner label={status === 'online' ? 'Checking the room…' : 'Connecting to Nura Together…'} />
        ) : (
          <JoinPanel code={code} preselectTeam={search.get('team')} />
        )}
      </div>
    </div>
  );
}
