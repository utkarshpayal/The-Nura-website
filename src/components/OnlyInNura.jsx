import { useEffect, useState } from 'react';
import useReveal from '../hooks/useReveal';

const STAY_MS = 6500;

/** Which schemes fit: the list narrows to one, then the nearest hospital. */
function SchemeDemo() {
  return (
    <div className="oin-schemes">
      <div className="oin-paper">
        <small>Eligibility check</small>
        {['Your state', 'Your age', 'What you need help with'].map((q, i) => (
          <p key={q} style={{ '--i': i }}>
            {q}
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path pathLength="1" d="m5 12.5 4.5 4.500L19 7.5" /></svg>
          </p>
        ))}
        <b>You may be eligible</b>
      </div>
      <div className="oin-hospital">
        <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a7.5 7.5 0 0 0-7.5 7.500C4.5 15 12 22 12 22s7.5-7 7.5-12.500A7.5 7.5 0 0 0 12 2Zm0 10a2.6 2.6 0 1 1 0-5.2 2.6 2.6 0 0 1 0 5.200Z" /></svg>
        <span><b>Government hospital</b><small>Nearest to you</small></span>
      </div>
    </div>
  );
}

/** Loose logs slide into one page a doctor can read. */
function ReportDemo() {
  return (
    <div className="oin-report">
      {['Cramps', 'Heavy flow', 'Slept 5 h', 'Headache', 'Low mood', 'Lab PDF'].map((t, i) => (
        <span key={t} style={{ '--i': i, '--x': `${[-150, 130, -170, 160, -120, 140][i]}px`, '--y': `${[-130, -160, 0, -20, 130, 140][i]}px` }}>{t}</span>
      ))}
      <div className="oin-paper">
        <small>Health report</small>
        <b>Summary for your doctor</b>
        <i /><i /><i />
        <svg viewBox="0 0 240 70" fill="none"><path pathLength="1" d="M4 54c26-4 30-34 56-32s28 26 54 20 28-36 56-30 34 20 66 10" stroke="#C2416F" strokeWidth="5" strokeLinecap="round" /></svg>
        <i /><i />
      </div>
    </div>
  );
}

/** What she logs on the left becomes what he can do on the right. */
function PartnerDemo() {
  return (
    <div className="oin-partner">
      <p><small>You log</small>Feeling anxious</p>
      <svg viewBox="0 0 60 90" fill="none"><path pathLength="1" d="M30 4v74M12 60l18 20 18-20" stroke="#FF8A73" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /></svg>
      <p><small>Your partner sees</small>She’s feeling anxious today. A calm evening would help.</p>
    </div>
  );
}

const ITEMS = [
  {
    title: 'Government schemes',
    body: 'Find Indian health schemes, central and state, check if you may qualify, and get to the nearest government hospital. Free. Premium lets you submit and track applications in the app.',
    Demo: SchemeDemo,
  },
  {
    title: 'A report your doctor can use',
    premium: true,
    body: 'Months of logs and documents, written up by AI as one clear summary for a five-minute appointment.',
    Demo: ReportDemo,
  },
  {
    title: 'A partner who knows what helps',
    premium: true,
    body: 'Partner Sync turns how you feel into something they can do, so nobody has to guess.',
    Demo: PartnerDemo,
  },
];

/**
 * The Features page's opening: three things most period apps don't have, each
 * with a moving example. It steps through them by itself until someone picks
 * one, and never with reduced motion.
 */
export default function OnlyInNura() {
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(false);
  const [ref, seen] = useReveal(0.3);

  useEffect(() => {
    if (seen && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) setAuto(true);
  }, [seen]);

  useEffect(() => {
    if (!auto) return undefined;
    const id = setTimeout(() => setActive((i) => (i + 1) % ITEMS.length), STAY_MS);
    return () => clearTimeout(id);
  }, [auto, active]);

  const { Demo } = ITEMS[active];
  return (
    <header className="oin">
      <div className="container">
        <div ref={ref} className="oin__grid">
          <div className="oin__copy">
            <h1>Not just another period tracker.</h1>
            <p className="oin__lead">Here are three things most period apps don’t do.</p>
          </div>
          <div className={`oin__list ${auto ? 'is-auto' : ''}`} style={{ '--stay': `${STAY_MS}ms` }}>
            {ITEMS.map((item, i) => (
              <div key={item.title} className={`oin__item ${i === active ? 'on' : ''}`}>
                <h2>
                  <button type="button" aria-expanded={i === active} aria-controls={`oin-${i}`} onClick={() => { setAuto(false); setActive(i); }}>
                    {item.title}
                    {item.premium && <span className="premium-tag">Premium</span>}
                  </button>
                </h2>
                <div className="oin__body" id={`oin-${i}`}><p>{item.body}</p></div>
              </div>
            ))}
          </div>
          <div className={`oin__stage oin__stage--${active}`} aria-hidden="true"><Demo key={active} /></div>
        </div>
      </div>
    </header>
  );
}
