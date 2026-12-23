/**
 * Couple Kitchen Chaos in the browser. The server owns the kitchen; this
 * shows it and sends actions. Tap a station to pick up or put down (your
 * hand holds one thing), or drag from one station to another. Your
 * partner's stations are visible but not yours to use.
 */
import { useEffect, useRef, useState } from 'react';
import { getClient } from '../../net/client';
import { useTogether } from '../../net/store';
import { sfx } from '../../sound';

const ITEMS = {
  bun: { e: '🥯', label: 'Bun' },
  patty: { e: '🥩', label: 'Raw patty' },
  patty_cooked: { e: '🍖', label: 'Cooked patty' },
  burnt: { e: '🌑', label: 'Burnt!' },
  lettuce: { e: '🥬', label: 'Lettuce' },
  lettuce_chopped: { e: '🥬', label: 'Chopped lettuce', chopped: true },
  tomato: { e: '🍅', label: 'Tomato' },
  tomato_chopped: { e: '🍅', label: 'Sliced tomato', chopped: true },
  cheese: { e: '🧀', label: 'Cheese' },
  bread: { e: '🍞', label: 'Bread' },
  dough: { e: '🫓', label: 'Dough' },
  sauce: { e: '🥫', label: 'Sauce' },
  orange: { e: '🍊', label: 'Orange' },
  orange_chopped: { e: '🍊', label: 'Chopped orange', chopped: true },
  apple: { e: '🍎', label: 'Apple' },
  apple_chopped: { e: '🍎', label: 'Chopped apple', chopped: true },
  pizza: { e: '🍕', label: 'Pizza' },
  orange_juice: { e: '🧃', label: 'Orange juice', tint: '#ffb347' },
  apple_juice: { e: '🧃', label: 'Apple juice', tint: '#9be37a' },
};
const DISH = {
  burger: '🍔',
  cheeseburger: '🍔',
  sandwich: '🥪',
  pizza: '🍕',
  orange_juice: '🧃',
  apple_juice: '🧃',
};
const ERRORS = {
  hands_full: 'Your hands are full. Put it down first.',
  hands_empty: 'Pick something up first.',
  cannot_chop: 'That doesn’t need chopping.',
  cannot_grill: 'Only raw patties go on the grill.',
  cannot_bake: 'The oven takes dough, sauce and cheese (one each).',
  cannot_juice: 'Chop the fruit first.',
  not_ready: 'Not ready yet!',
  occupied: 'That spot is taken.',
  plate_full: 'Plate’s full.',
  empty: 'Nothing there.',
  not_your_station: 'That’s your partner’s station! Use the counter.',
  nothing_to_serve: 'Build the dish on the plate (or hold a pizza or juice) first.',
};

function Item({ id, size = 30 }) {
  if (!id) return null;
  const it = ITEMS[id] || { e: '❓', label: id };
  return (
    <span className="tg-k-item" title={it.label} style={{ fontSize: size }}>
      {it.e}
      {it.chopped && <i className="tg-k-badge">🔪</i>}
      {it.tint && <i className="tg-k-badge" style={{ background: it.tint }} />}
    </span>
  );
}

const Progress = ({ value, danger }) => (
  <span className="tg-k-progress">
    <i
      style={{
        width: `${Math.max(0, Math.min(100, value * 100))}%`,
        background: danger ? '#e0457b' : '#7fd1ae',
      }}
    />
  </span>
);

export default function KitchenChaos({ match, myTeam, slot }) {
  const { match: live } = useTogether();
  const view = live?.view?.me;
  const timings = live?.view?.timings;
  const setup = match.setup;
  const role = setup?.role;
  const recipes = setup?.recipes || {};
  const client = getClient();
  const [flash, setFlash] = useState(null);
  const [drag, setDrag] = useState(null);
  const lastEvent = useRef(null);
  const dragRef = useRef(null);
  const partner = myTeam?.players[1 - slot];

  const act = async (msg) => {
    const res = await client.request('game_input', msg);
    if (res.ok) sfx.click();
    else if (res.error !== 'frozen') {
      setFlash({ id: Date.now(), text: ERRORS[res.error] || 'Can’t do that.', points: 0 });
    }
    return res;
  };

  // Server events (served, wrong dish, walked out) as a flash.
  useEffect(() => {
    const ev = view?.event;
    if (!ev || ev.id === lastEvent.current) return;
    lastEvent.current = ev.id;
    if (ev.points > 0) sfx.good();
    else if (ev.points < 0) sfx.bad();
    setFlash(ev);
  }, [view?.event]);
  useEffect(() => {
    if (!flash) return undefined;
    const id = setTimeout(() => setFlash(null), 1700);
    return () => clearTimeout(id);
  }, [flash]);

  // Drag: release over another station = pick up there, put down here.
  const dragKey = drag ? `${drag.station}:${drag.slotIdx}:${drag.item}` : null;
  useEffect(() => {
    if (!dragKey) return undefined;
    const move = (e) => {
      const d = dragRef.current;
      if (!d) return;
      if (!d.moved && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 8) return;
      dragRef.current = { ...d, x: e.clientX, y: e.clientY, moved: true };
      setDrag(dragRef.current);
    };
    const up = async (e) => {
      const d = dragRef.current;
      dragRef.current = null;
      setDrag(null);
      if (!d?.moved) return;
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-station]');
      if (!el) return;
      const to = el.dataset.station;
      const toSlot = Number(el.dataset.slot || 0);
      if (to === d.station && toSlot === d.slotIdx) return;
      const took = await act({ k: 'take', from: d.station, slot: d.slotIdx, ...d.extra });
      if (took.ok && to !== 'pantry') act({ k: 'put', to, slot: toSlot });
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up, { once: true });
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dragKey]);

  if (!view || !setup) {
    return (
      <div className="tg-center" style={{ color: '#fff' }}>
        <div className="tg-spinner" />
      </div>
    );
  }

  const hand = view.hands[slot];
  const partnerHand = view.hands[1 - slot];
  const MINE = {
    pantry: role === 'prep',
    board: role === 'prep',
    counter: true,
    trash: true,
    grill: role === 'chef',
    oven: role === 'chef',
    juicer: role === 'chef',
    plate: role === 'chef',
  };

  /** Tap on a station: put down if holding, else pick up. */
  const tapStation = (station, slotIdx = 0) => {
    if (!MINE[station]) {
      setFlash({ id: Date.now(), text: ERRORS.not_your_station, points: 0 });
      return;
    }
    act({ k: 'use', station, slot: slotIdx });
  };

  const startDrag = (e, station, slotIdx, item, extra = {}) => {
    if (hand || !MINE[station] || !item) return;
    dragRef.current = { station, slotIdx, item, extra, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, moved: false };
    setDrag(dragRef.current);
  };

  const stationProps = (station, slotIdx = 0, item = null) => ({
    'data-station': station,
    'data-slot': slotIdx,
    role: 'button',
    tabIndex: MINE[station] ? 0 : -1,
    className: `tg-k-station${MINE[station] ? ' mine' : ' theirs'}${hand && MINE[station] ? ' drop' : ''}`,
    onClick: () => !drag?.moved && tapStation(station, slotIdx),
    onKeyDown: (e) => (e.key === 'Enter' || e.key === ' ') && tapStation(station, slotIdx),
    onPointerDown: (e) => startDrag(e, station, slotIdx, item),
  });

  const grillState = (g) => {
    if (g.item === 'burnt') return { label: 'Burnt! Bin it', value: 1, danger: true };
    if (g.item === 'patty_cooked') {
      return {
        label: 'Ready, grab it!',
        value: g.cookedMs / timings.pattyBurnMs,
        danger: g.cookedMs > timings.pattyBurnMs - 3000,
      };
    }
    return { label: 'Cooking…', value: g.cookedMs / timings.pattyCookMs };
  };
  const o = view.oven;
  const oven =
    o.state === 'baking'
      ? { label: 'Baking…', value: o.bakedMs / timings.pizzaBakeMs }
      : o.state === 'pizza'
        ? { label: 'Pizza ready!', value: o.bakedMs / timings.pizzaBurnMs, danger: o.bakedMs > timings.pizzaBurnMs - 3000 }
        : o.state === 'burnt'
          ? { label: 'Burnt! Bin it', value: 1, danger: true }
          : { label: o.items.length ? `${3 - o.items.length} more to bake` : 'Dough + sauce + cheese', value: o.items.length / 3 };
  const ovenItem = o.state === 'pizza' || o.state === 'burnt' ? o.state : o.items.at(-1);

  return (
    <div className="tg-kitchen">
      <div className="tg-k-orders" aria-label="Orders">
        {view.orders.length === 0 && <span className="tg-k-wait">Orders are on their way…</span>}
        {view.orders.map((ord) => {
          const r = recipes[ord.recipe];
          const frac = ord.leftMs / ord.totalMs;
          return (
            <button
              key={ord.id}
              type="button"
              className={`tg-k-ticket${ord.golden ? ' golden' : ''}${role === 'chef' ? ' serveable' : ''}${frac < 0.3 ? ' late' : ''}`}
              onClick={() =>
                role === 'chef'
                  ? act({ k: 'serve', orderId: ord.id })
                  : setFlash({ id: Date.now(), text: 'Only the chef serves. Prep the ingredients!', points: 0 })
              }
              aria-label={`${r?.label} order${role === 'chef' ? ', tap to serve' : ''}`}
            >
              {ord.golden && <span className="tg-k-golden">×2</span>}
              <span className="tg-k-dish">{DISH[ord.recipe]}</span>
              <b>{r?.label}</b>
              <span className="tg-k-needs">
                {r?.items.map((it, i) => (
                  <Item key={i} id={it} size={16} />
                ))}
              </span>
              <Progress value={frac} danger={frac < 0.3} />
              {role === 'chef' && <span className="tg-k-serve">Tap to serve</span>}
            </button>
          );
        })}
      </div>

      <div className="tg-k-floor">
        <section className={`tg-k-side${role === 'prep' ? ' me' : ''}`} aria-label="Prep cook stations">
          <header>
            <b>🔪 Prep cook</b>
            <span>{role === 'prep' ? 'You' : partner?.name}</span>
          </header>
          <div className="tg-k-pantry">
            {setup.pantry.map((it) => (
              <button
                key={it}
                type="button"
                data-station="pantry"
                className={`tg-k-pantry-item${role === 'prep' ? '' : ' theirs'}`}
                onClick={() =>
                  role === 'prep'
                    ? act({ k: 'take', from: 'pantry', item: it })
                    : setFlash({ id: Date.now(), text: 'The pantry is your partner’s. Ask them for it!', points: 0 })
                }
                onPointerDown={(e) => startDrag(e, 'pantry', 0, it, { item: it })}
                aria-label={`Take ${ITEMS[it].label}`}
              >
                <Item id={it} size={24} />
                <small>{ITEMS[it].label}</small>
              </button>
            ))}
          </div>
          <div className="tg-k-row">
            {(() => {
              const b = view.board;
              const boardItem = b ? (b.chops >= setup.chopTaps ? `${b.item}_chopped` : b.item) : null;
              return (
                <div {...stationProps('board', 0, boardItem)} style={{ flex: 1 }}>
                  <span className="tg-k-label">Chopping board</span>
                  {b ? (
                    <>
                      <Item id={boardItem} />
                      <Progress value={b.chops / setup.chopTaps} />
                    </>
                  ) : (
                    <span className="tg-k-empty">Veg or fruit to chop</span>
                  )}
                </div>
              );
            })()}
            <button
              type="button"
              className="tg-btn tg-btn-sun tg-k-chop"
              disabled={role !== 'prep' || !view.board || view.board.chops >= setup.chopTaps}
              onClick={() => act({ k: 'chop' })}
            >
              <span style={{ fontSize: 26 }}>🔪</span>Chop!
            </button>
          </div>
        </section>

        <section className="tg-k-middle" aria-label="Shared counter">
          <div className="tg-k-hands">
            <div className="tg-k-hand me">
              <small>You’re holding</small>
              {hand ? <Item id={hand} size={34} /> : <span className="tg-k-empty">nothing</span>}
            </div>
            <div className="tg-k-hand">
              <small>{partner?.name || 'Partner'} has</small>
              {partnerHand ? <Item id={partnerHand} size={26} /> : <span className="tg-k-empty">nothing</span>}
            </div>
          </div>
          <div className="tg-k-counter">
            <span className="tg-k-label">🤝 Shared counter</span>
            {view.counter.map((it, i) => (
              <div key={i} {...stationProps('counter', i, it)}>
                {it ? <Item id={it} /> : <span className="tg-k-empty">empty</span>}
              </div>
            ))}
          </div>
          <div {...stationProps('trash')}>
            <span>🗑️ Bin</span>
          </div>
        </section>

        <section className={`tg-k-side${role === 'chef' ? ' me' : ''}`} aria-label="Chef stations">
          <header>
            <b>👩‍🍳 Chef</b>
            <span>{role === 'chef' ? 'You' : partner?.name}</span>
          </header>
          <div className="tg-k-grid">
            {view.grill.map((g, i) => {
              const st = g && grillState(g);
              return (
                <div key={i} {...stationProps('grill', i, g?.item)}>
                  <span className="tg-k-label">🔥 Grill {i + 1}</span>
                  {g ? (
                    <>
                      <Item id={g.item} />
                      <small className={st.danger ? 'tg-k-warn' : ''}>{st.label}</small>
                      <Progress value={st.value} danger={st.danger} />
                    </>
                  ) : (
                    <span className="tg-k-empty">Raw patty</span>
                  )}
                </div>
              );
            })}
            <div {...stationProps('oven', 0, ovenItem)}>
              <span className="tg-k-label">♨️ Oven</span>
              {o.state === 'pizza' || o.state === 'burnt' ? (
                <Item id={o.state} />
              ) : (
                <span className="tg-k-inline">
                  {o.items.map((it) => (
                    <Item key={it} id={it} size={22} />
                  ))}
                </span>
              )}
              <small className={oven.danger ? 'tg-k-warn' : ''}>{oven.label}</small>
              <Progress value={oven.value} danger={oven.danger} />
            </div>
            <div {...stationProps('juicer', 0, view.juicer && view.juicer.item !== 'juicing' ? view.juicer.item : null)}>
              <span className="tg-k-label">🥤 Juicer</span>
              {view.juicer ? (
                <>
                  {view.juicer.item === 'juicing' ? <span style={{ fontSize: 28 }}>🌀</span> : <Item id={view.juicer.item} />}
                  <Progress value={view.juicer.doneMs / timings.juiceMs} />
                </>
              ) : (
                <span className="tg-k-empty">Chopped fruit</span>
              )}
            </div>
          </div>
          <div {...stationProps('plate', 0, view.plate.at(-1))}>
            <span className="tg-k-label">🍽️ Plate</span>
            {view.plate.length ? (
              <span className="tg-k-inline">
                {view.plate.map((it, i) => (
                  <Item key={i} id={it} size={26} />
                ))}
              </span>
            ) : (
              <span className="tg-k-empty">Build burgers and sandwiches here, then tap an order</span>
            )}
          </div>
          {role === 'chef' && view.plate.length > 0 && (
            <button type="button" className="tg-btn tg-btn-sm tg-btn-light" onClick={() => act({ k: 'clear_plate' })}>
              Clear plate
            </button>
          )}
        </section>
      </div>

      <div className="tg-k-status">
        <span>✅ {view.served} served</span>
        {view.streak > 1 && (
          <span className="tg-k-combo">🔥 Combo ×{(1 + 0.25 * Math.min(view.streak, 4)).toFixed(2)}</span>
        )}
        <span>Score {view.score}</span>
      </div>

      {flash && (
        <div className={`tg-k-flash${flash.points > 0 ? ' good' : flash.points < 0 ? ' bad' : ''}`} role="status">
          {flash.text}
          {flash.points ? ` ${flash.points > 0 ? '+' : ''}${flash.points}` : ''}
        </div>
      )}
      {view.frozen > 0 && (
        <div className="tg-frozen-banner" style={{ position: 'fixed' }}>
          ❄️ FROZEN!
        </div>
      )}
      {drag?.moved && (
        <div className="tg-k-drag" style={{ left: drag.x, top: drag.y }} aria-hidden="true">
          <Item id={drag.item} size={36} />
        </div>
      )}
    </div>
  );
}
