import mark from '../assets/images/logo-mark.svg';

/*
 * The app's screens, drawn in code so they stay sharp and can move. They follow
 * the real screens' layout with made-up data; update them when the app changes.
 * Everything is laid out at 300×640 and scaled with the --s CSS variable.
 */
const cx = (...c) => c.filter(Boolean).join(' ');

function TabBar({ active }) {
  return (
    <div className="ap-tabs">
      {['Home', 'Tracker', null, 'Care', 'Profile'].map((t) =>
        t ? <span key={t} className={cx(t === active && 'on')}><i />{t}</span> : <img key="nura" src={mark} alt="" />
      )}
    </div>
  );
}

function Track() {
  return (
    <>
      <div className="ap-title">Tracker</div>
      <div className="ap-week">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
          <span key={i} className={cx(i === 3 && 'today', i > 0 && i < 7 && 'fertile')}><small>{d}</small><b>{12 + i}</b></span>
        ))}
      </div>
      <div className="ap-cycle">
        <svg viewBox="0 0 220 220">
          <circle cx="110" cy="110" r="102" fill="none" stroke="#F7DCE6" strokeWidth="9" />
          <circle className="ap-cycle__arc" cx="110" cy="110" r="102" fill="none" stroke="#C2416F" strokeWidth="9" strokeLinecap="round" pathLength="100" transform="rotate(-90 110 110)" />
        </svg>
        <div className="ap-bubble"><i /><i /></div>
        <div className="ap-cycle__text"><small>Cycle day</small><b>12</b><span>Fertile window</span></div>
      </div>
      <div className="ap-next">Next period in <b>17 days</b></div>
      <div className="ap-quick">
        {[
          ['Log period', 'M12 3c3.5 4.2 6 7.3 6 11a6 6 0 0 1-12 0c0-3.7 2.5-6.8 6-11Z'],
          ['Symptoms', 'M12 5v14M5 12h14'],
          ['Mood', 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM8.5 14.500c1.8 2 5.2 2 7 0M9 9.500v.1M15 9.500v.1'],
        ].map(([label, d], i) => (
          <span key={label} className={cx(i === 0 && 'main')}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
            {label}
          </span>
        ))}
      </div>
      <TabBar active="Tracker" />
    </>
  );
}

function Ask() {
  return (
    <>
      <div className="ap-chathead"><img src={mark} alt="" /><span><b>Nura AI</b><small>Private guidance</small></span></div>
      <div className="ap-chat">
        <p className="me">My period is 6 days late. Should I worry?</p>
        <p className="nura">One late period is common. Stress, travel or illness can delay it.</p>
        <p className="nura">If you could be pregnant, take a test. If it keeps happening, see a doctor.</p>
        <p className="ap-chat__cta">Talk to a gynaecologist</p>
      </div>
      <div className="ap-composer"><span>Ask anything</span><i><svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M6 11l6-6 6 6" /></svg></i></div>
    </>
  );
}

function Doctor() {
  return (
    <>
      <div className="ap-title">Book a call</div>
      <div className="ap-doc">
        <i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M6 3v5a4 4 0 0 0 8 0V3M10 12v3a5 5 0 0 0 10 0v-2" /><circle cx="20" cy="11" r="2" /></svg></i>
        <span><b>Your gynaecologist</b><small>Private video call and chat</small></span>
      </div>
      <div className="ap-days">{[['Wed', 14], ['Thu', 15], ['Fri', 16], ['Sat', 17]].map(([d, n], i) => <span key={d} className={cx(i === 1 && 'on')}><small>{d}</small><b>{n}</b></span>)}</div>
      <div className="ap-label">Morning</div>
      <div className="ap-times"><span>10:00</span><span>10:30</span><span className="on">11:00</span></div>
      <div className="ap-label">Evening</div>
      <div className="ap-times"><span>5:30</span><span>6:00</span><span>6:30</span></div>
      <div className="ap-booked">
        <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path pathLength="1" d="M6 12.500l4 4 8-9" /></svg>
        <span><b>Call booked</b><small>Thursday, 11:00 AM</small></span>
      </div>
    </>
  );
}

function Forest() {
  return (
    <div className="ap-forest">
      <div className="ap-forest__pill">Your tree is in bloom</div>
      <svg viewBox="0 0 300 640" preserveAspectRatio="xMidYMax slice">
        <circle cx="232" cy="132" r="30" fill="#FFF3DC" />
        <path d="M0 430c60-50 110-46 160-14s90 22 140-16v240H0Z" fill="#8FCBB4" />
        <path d="M0 482c70-34 150-34 300 6v152H0Z" fill="#4FA486" />
        <ellipse cx="150" cy="508" rx="78" ry="9" fill="#2F7F66" />
        <g className="ap-tree">
          <path d="M141 510c5-46 3-84-2-128h22c-5 44-7 82-2 128Z" fill="#7A4B38" />
          <path d="M149 424c-14-18-28-26-44-32M152 408c12-16 26-24 42-28" stroke="#7A4B38" strokeWidth="7" strokeLinecap="round" fill="none" />
          <g className="ap-crown">
            <circle cx="96" cy="372" r="42" fill="#23745C" /><circle cx="206" cy="366" r="44" fill="#23745C" />
            <circle cx="122" cy="334" r="48" fill="#2F8F72" /><circle cx="182" cy="328" r="50" fill="#2F8F72" />
            <circle cx="150" cy="300" r="46" fill="#45A888" /><circle cx="150" cy="362" r="44" fill="#3B9C7E" />
            {[[92, 352], [118, 318], [146, 284], [178, 304], [212, 348], [160, 340], [128, 366], [190, 376], [104, 388], [150, 314], [200, 322]].map(([x, y], i) => (
              <g key={i} className="ap-bloom" style={{ transitionDelay: `${0.7 + i * 0.07}s` }}><circle cx={x} cy={y} r="7" fill="#FFD3DF" /><circle cx={x} cy={y} r="2.6" fill="#C2416F" /></g>
            ))}
          </g>
        </g>
      </svg>
      <div className="ap-forest__card"><b>3 of 3 done today</b><small>Logged, watered, one habit ticked</small><i /></div>
    </div>
  );
}

function Lock() {
  return (
    <div className="ap-lock">
      <img src={mark} alt="" />
      <b>Enter your PIN</b>
      <div className="ap-pin"><i /><i /><i /><i /></div>
      <div className="ap-keys">{[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, ''].map((k, i) => <span key={i}>{k}</span>)}</div>
      <small>Use Face ID</small>
    </div>
  );
}

const SCREENS = { track: Track, ask: Ask, doctor: Doctor, forest: Forest, lock: Lock };

/** One phone. Pass several `screens` and move between them with `active`. */
export default function AppPhone({ screens, active = 0, label, className = '' }) {
  return (
    <div className={`ap ${className}`} role="img" aria-label={label}>
      <div className="ap__body">
        {screens.map((name, i) => {
          const Screen = SCREENS[name];
          return (
            <div key={name} className={cx('ap__screen', i === active && 'on', i < active && 'past')} aria-hidden="true">
              <Screen />
            </div>
          );
        })}
      </div>
    </div>
  );
}
