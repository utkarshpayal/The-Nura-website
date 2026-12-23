/**
 * Nura Together client state, built from server events. Lives at module
 * level (one per tab) so moving between /together pages keeps the room and
 * the match. Components read it with useTogether().
 *
 * Duo Dash positions arrive 20 times a second; they go straight to the game
 * canvas through client.on('game_state_updated') and are not stored here,
 * so React only re-renders on things people actually read.
 */
import { useSyncExternalStore } from 'react';
import { getClient } from './client';

const HIGH_FREQUENCY_GAMES = new Set(['duo-dash']);

const initial = {
  status: 'idle',
  playerId: null,
  room: null,
  match: null,
  toasts: [],
  reactions: [],
  pings: [],
};

let state = initial;
const subscribers = new Set();
const set = (patch) => {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) };
  subscribers.forEach((fn) => fn());
};
const setMatch = (patch) =>
  set((s) => ({ match: s.match ? { ...s.match, ...patch } : { ...patch } }));

let toastSeq = 0;
export const toast = (text, kind = 'info') => {
  const id = (toastSeq += 1);
  set((s) => ({ toasts: [...s.toasts.slice(-3), { id, text, kind }] }));
  setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 3500);
};

const nameIn = (room, playerId) => {
  for (const team of room?.teams || []) {
    for (const p of team.players) if (p?.id === playerId) return p.name;
  }
  return 'A player';
};

let wired = false;
const wire = () => {
  if (wired) return;
  wired = true;
  const client = getClient();
  client.on('status', (status) => set({ status }));
  client.on('hello', (d) => set({ playerId: d.playerId }));
  client.on('room_updated', (room) => {
    if (!room) {
      set({ room: null, match: null });
      return;
    }
    set((s) => ({
      room,
      // Back in the lobby (rematch): the old match is over.
      match: room.status === 'lobby' ? null : s.match,
    }));
  });
  client.on('player_joined', (d) => toast(`${d.name} joined ${d.teamName}`));
  client.on('player_left', (d) => toast(`${d.name} left`));
  client.on('player_disconnected', (d) => toast(`${d.name} lost connection`, 'warn'));
  client.on('player_reconnected', (d) => toast(`${d.name} is back`));
  client.on('match_countdown', (d) =>
    set({ match: { phase: 'countdown', startsAt: d.startsAt, totals: {}, live: {} } }),
  );
  client.on('match_started', (d) =>
    setMatch({ rounds: d.rounds, teams: d.teams, freezeAvailable: true, final: null }),
  );
  client.on('round_started', (d) =>
    setMatch({
      phase: 'intro',
      round: d.round,
      roundCount: d.roundCount,
      game: d.game,
      setup: d.setup,
      introEndsAt: d.introEndsAt,
      endsAt: d.endsAt,
      totals: d.totals,
      live: {},
      view: null,
      roundResult: null,
    }),
  );
  client.on('game_state_updated', (d) => {
    const m = state.match;
    if (!m || d.round !== m.round) return;
    if (HIGH_FREQUENCY_GAMES.has(m.game?.id)) {
      if (m.phase !== 'playing') setMatch({ phase: 'playing' });
      return;
    }
    setMatch({ phase: 'playing', view: d.view });
  });
  client.on('score_updated', (d) => {
    if (state.match && d.round === state.match.round) setMatch({ live: d.live, totals: d.totals });
  });
  client.on('round_completed', (d) =>
    setMatch({ phase: 'results', roundResult: d, live: {}, nextAt: d.nextAt }),
  );
  client.on('leaderboard_updated', (d) => setMatch({ standings: d.standings }));
  client.on('match_completed', (d) => setMatch({ phase: 'final', final: d }));
  client.on('match_snapshot', (snap) => {
    const playing = snap.phase === 'playing' || snap.phase === 'intro';
    set({
      match: {
        phase: snap.phase,
        rounds: snap.rounds,
        round: snap.round,
        roundCount: snap.rounds.length,
        game: snap.game,
        setup: snap.setup,
        view: playing ? snap.view : null,
        introEndsAt: snap.phase === 'intro' ? snap.phaseEndsAt : 0,
        endsAt: snap.endsAt,
        startsAt: snap.phaseEndsAt,
        totals: snap.totals,
        live: {},
        standings: snap.standings,
        freezeAvailable: snap.freezeAvailable,
        roundResult:
          snap.phase === 'results'
            ? {
                ...snap.roundResults.at(-1),
                round: snap.round,
                nextAt: snap.phaseEndsAt,
                last: snap.round + 1 >= snap.rounds.length,
              }
            : null,
        final: snap.result,
      },
    });
  });
  client.on('powerup_used', (d) => {
    const room = state.room;
    const by = room?.teams.find((t) => t.id === d.byTeamId)?.name || 'A couple';
    const target = room?.teams.find((t) => t.id === d.targetTeamId)?.name || 'a couple';
    toast(`❄️ ${by} froze ${target} for ${d.seconds}s!`, 'freeze');
    const myTeam = myTeamId();
    if (d.byTeamId === myTeam) setMatch({ freezeAvailable: false });
  });
  client.on('reaction', (d) => {
    const id = (toastSeq += 1);
    set((s) => ({
      reactions: [...s.reactions.slice(-12), { id, ...d, x: 10 + Math.random() * 80 }],
    }));
    setTimeout(() => set((s) => ({ reactions: s.reactions.filter((r) => r.id !== id) })), 2600);
  });
  client.on('team_ping', (d) => {
    const id = (toastSeq += 1);
    set((s) => ({ pings: [...s.pings.slice(-2), { id, ...d }] }));
    setTimeout(() => set((s) => ({ pings: s.pings.filter((p) => p.id !== id) })), 2200);
  });
  client.on('match_error', (d) => {
    if (d?.code === 'room_expired') set({ room: null, match: null });
    if (d?.message) toast(d.message, 'error');
  });
};

/** The team the local player is in, from the room snapshot. */
export const myTeamId = () => {
  const { room, playerId } = state;
  return room?.teams.find((t) => t.players.some((p) => p?.id === playerId))?.id || null;
};

export const playerName = (playerId) => nameIn(state.room, playerId);

const subscribe = (fn) => {
  subscribers.add(fn);
  return () => subscribers.delete(fn);
};
const getSnapshot = () => state;
const getServerSnapshot = () => initial;

/** Connects on first use (browser only) and returns the live state. */
export function useTogether() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function startTogether() {
  wire();
  const client = getClient();
  if (client.status === 'idle' || client.status === 'failed') client.connect();
  return client;
}
