import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Nav from '../components/Nav';
import Footer from '../components/Footer';
import Newsletter from '../components/Newsletter';
import AppPhone from '../components/AppPhone';
import EmbraceMark from '../components/EmbraceMark';
import GetApp from '../components/GetApp';
import useReveal from '../hooks/useReveal';
import useScrollProgress from '../hooks/useScrollProgress';
import usePageSeo from '../hooks/usePageSeo';

const CHAPTERS = [
  {
    screen: 'track', title: 'See what’s coming.',
    body: 'Log in one tap. Nura learns your rhythm and shows your next period, your fertile days and anything unusual.',
    label: 'Nura’s tracker showing cycle day 12',
  },
  {
    screen: 'ask', title: 'Ask anything.',
    body: 'By voice or text, in your language, at 2 in the morning. Clear answers, and an honest “see a doctor” when it matters.',
    label: 'A chat with Nura AI about a late period',
  },
  {
    screen: 'doctor', title: 'Talk to a real doctor.',
    body: 'Book a private video call with a verified gynaecologist. Your prescription stays in the app.',
    label: 'Picking a time for a video call with a gynaecologist',
  },
  {
    screen: 'forest', title: 'Watch yourself grow.',
    body: 'Every log and every healthy habit grows a tree that’s yours alone.',
    label: 'A tree in bloom in the Nura Forest',
  },
];

const STATEMENT =
  'Most apps stop at a calendar and a guess. Nura adds real doctors, a doctor-ready report, and government benefits you may not know you qualify for.'.split(' ');

const MORE = [
  { to: '/features', title: 'Government health benefits', body: 'Find Indian schemes for reproductive health and check if you may be eligible.', tag: 'Free' },
  { to: '/features', title: 'Report chat', body: 'Upload a lab report and ask what it means.', tag: 'Premium' },
  { to: '/features', title: 'Partner Sync', body: 'Share only what you choose, so they know how to help.', tag: 'Premium' },
  { to: '/diagnostics', title: 'Nura Diagnostics', body: 'Home sample collection and digital reports.', tag: 'Coming soon' },
];

const PROMISES = [
  ['Never sold', 'Not to advertisers, not to data brokers.'],
  ['Encrypted', 'Your notes, chats and messages are encrypted in our database.'],
  ['Locked', 'App Lock keeps Nura behind a PIN or Face ID.'],
  ['Yours to take', 'Export or permanently delete your data anytime.'],
];

const QUOTES = [
  {
    quote: 'The AI report chat helped me understand my hormone panel before my appointment. I finally knew what to ask my doctor.',
    name: 'Jinal M.', tag: 'Using Nura for 2 months',
  },
  {
    quote: 'Partner Sync means my husband gets gentle context without me having to explain everything every month.',
    name: 'Priya R.', tag: 'Partner Sync user',
  },
  {
    quote: 'Booking a video consultation in-app, then getting a plain-language summary of my report, saved me so much anxiety.',
    name: 'Anshika R.', tag: 'Booked a video consultation',
  },
];

// Under 900px each chapter carries its own phone, which starts moving only once
// it's properly on screen.
function InlinePhone({ screen, label }) {
  const [ref, visible] = useReveal(0.4);
  return (
    <div ref={ref} className={`story__inline ${visible ? 'in' : ''}`}>
      <AppPhone screens={[screen]} active={visible ? 0 : -1} label={label} />
    </div>
  );
}

function Story() {
  const [active, setActive] = useState(0);
  const chapters = useRef([]);

  // The chapter crossing the middle of the screen picks the phone's screen.
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(Number(e.target.dataset.i))),
      { rootMargin: '-50% 0px -50% 0px' }
    );
    chapters.current.forEach((node) => node && io.observe(node));
    return () => io.disconnect();
  }, []);

  return (
    <section className="story" aria-label="What Nura does">
      <div className="story__chapters">
        {CHAPTERS.map((c, i) => (
          <div key={c.screen} data-i={i} ref={(n) => { chapters.current[i] = n; }} className={`story__chapter ${i === active ? 'on' : ''}`}>
            <div className="story__copy">
              <h2>{c.title}</h2>
              <p>{c.body}</p>
            </div>
            <InlinePhone screen={c.screen} label={c.label} />
          </div>
        ))}
      </div>
      <div className={`story__stage story__stage--${active}`}>
        <div className="story__pin"><AppPhone screens={CHAPTERS.map((c) => c.screen)} active={active} label={CHAPTERS[active].label} /></div>
      </div>
    </section>
  );
}

function Quotes() {
  const [current, setCurrent] = useState(0);
  const q = QUOTES[current];
  return (
    <section className="container voices" aria-label="What members say">
      <figure key={current} aria-live="polite">
        <blockquote>“{q.quote}”</blockquote>
      </figure>
      <div className="voices__people">
        {QUOTES.map((p, i) => (
          <button key={p.name} type="button" aria-pressed={i === current} onClick={() => setCurrent(i)}>
            <b>{p.name}</b>{p.tag}
          </button>
        ))}
      </div>
    </section>
  );
}

export default function Home() {
  usePageSeo('/');
  const hero = useScrollProgress({ leave: true });
  const statement = useScrollProgress();
  const [moreRef, moreIn] = useReveal();
  const [lockRef, lockIn] = useReveal(0.35);
  const [endRef, endIn] = useReveal(0.3);

  return (
    <div className="page home">
      <Nav overDark />

      <header ref={hero} className="hero">
        <div className="container hero__grid">
          <div className="hero__copy">
            <h1>Your cycle, understood.</h1>
            <p>Track it, ask about it, and talk to a real gynaecologist. One private app, free to start.</p>
            <GetApp onDark note={false} />
          </div>
          <div className="hero__stage">
            <EmbraceMark />
            <AppPhone screens={['track']} label="Nura’s tracker showing cycle day 12" />
          </div>
        </div>
      </header>

      <Story />

      <section className="container statement">
        <p ref={statement} style={{ '--n': STATEMENT.length }}>
          {STATEMENT.map((w, i) => <span key={i} style={{ '--i': i }}>{w} </span>)}
        </p>
      </section>

      <section ref={moreRef} className={`container more reveal ${moreIn ? 'in' : ''}`}>
        <h2>And more in every month</h2>
        <ul className="stagger">
          {MORE.map((m) => (
            <li key={m.title}>
              <Link to={m.to}>
                <b>{m.title}</b><span>{m.body}</span><i>{m.tag}</i>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="vault">
        <div className="container vault__grid">
          <div>
            <h2>What you log stays yours.</h2>
            <dl>
              {PROMISES.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}
            </dl>
            <Link to="/security">How we protect your data</Link>
          </div>
          <div ref={lockRef} className="vault__stage"><AppPhone screens={['lock']} active={lockIn ? 0 : -1} label="Nura asking for a PIN before it opens" /></div>
        </div>
      </section>

      <Quotes />

      <section ref={endRef} className={`finale ${endIn ? 'in' : ''}`}>
        <EmbraceMark />
        <div className="finale__copy">
          <h2>Start with today.</h2>
          <p>Tracking, predictions and daily insights are always free. <Link to="/pricing">See what Premium adds</Link></p>
          <GetApp onDark />
        </div>
      </section>

      <Newsletter title="Cycle tips, in your inbox" subtitle="One thoughtful email a month. No spam, unsubscribe anytime." />
      <Footer />
    </div>
  );
}
