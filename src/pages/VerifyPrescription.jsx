import { useEffect, useState } from 'react';
import Nav from '../components/Nav';
import Footer from '../components/Footer';
import Loader from '../components/Loader';
import usePageSeo from '../hooks/usePageSeo';
import { verifyPrescription } from '../lib/api';

/*
 * /verify#<code>: where the QR code on a Nura prescription leads. A pharmacist
 * compares what Nura has on file with the paper in their hand. The code sits
 * after the # so it never reaches a server log or a Referer header; it's sent
 * to the API in a POST body. Noindex and client-only (scripts/prerender.mjs).
 */

const STATUS = {
  valid: {
    title: 'This is a genuine prescription',
    text: 'It was issued through Nura and is the latest version. Check that everything below matches the prescription you have.',
    color: 'var(--teal)',
    tint: 'var(--teal-tint)',
    icon: 'M5 12.5l4.5 4.5L19 7.5',
  },
  replaced: {
    title: 'A newer version exists',
    text: 'The doctor changed this prescription after issuing it. Please ask the patient for the latest one. This is the older version.',
    color: 'var(--amber)',
    tint: 'var(--amber-tint)',
    icon: 'M12 7v6M12 16.5v.5',
  },
  cancelled: {
    title: 'This prescription was cancelled',
    text: 'The doctor withdrew it. Please do not dispense these medicines.',
    color: 'var(--danger)',
    tint: 'var(--danger-tint)',
    icon: 'M7 7l10 10M17 7L7 17',
  },
  unknown: {
    title: 'Not a Nura prescription',
    text: 'We have no prescription with this code. Scan the QR code again. If you still see this, do not rely on the prescription.',
    color: 'var(--danger)',
    tint: 'var(--danger-tint)',
    icon: 'M7 7l10 10M17 7L7 17',
  },
  empty: {
    title: 'Check a prescription',
    text: 'Scan the QR code at the bottom of a Nura prescription with your phone camera to check that it is genuine.',
    color: 'var(--brand)',
    tint: 'var(--brand-tint)',
    icon: 'M5 9V5h4M15 5h4v4M19 15v4h-4M9 19H5v-4',
  },
  error: {
    title: "We couldn't check it just now",
    text: 'This says nothing about the prescription itself. Check your connection and try again.',
    color: 'var(--amber)',
    tint: 'var(--amber-tint)',
    icon: 'M12 7v6M12 16.5v.5',
  },
};

function Fact({ label, children }) {
  return (
    <div>
      <div style={{ font: 'var(--t-label-sm)', color: 'var(--ink-4)' }}>{label}</div>
      <div style={{ font: 'var(--t-title-sm)', color: 'var(--ink)', overflowWrap: 'anywhere' }}>{children}</div>
    </div>
  );
}

export default function VerifyPrescription() {
  usePageSeo('/verify');
  const [code, setCode] = useState(() => window.location.hash.slice(1));
  const [attempt, setAttempt] = useState(0);
  // `key` says which check the answer belongs to, so an old one never shows for a new code.
  const [answer, setAnswer] = useState(null);
  const key = `${code}:${attempt}`;

  // Scanning a second prescription into the same tab only changes the hash.
  useEffect(() => {
    const onHash = () => setCode(window.location.hash.slice(1));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    if (!code) return undefined;
    let current = true;
    verifyPrescription(code)
      .then((data) => current && setAnswer({ key, status: data.status, data }))
      .catch((error) => current && setAnswer({ key, status: error.status === 404 ? 'unknown' : 'error' }));
    return () => {
      current = false;
    };
  }, [code, key]);

  const result = code ? (answer?.key === key ? answer : null) : { status: 'empty' };
  const look = result && (STATUS[result.status] || STATUS.error);
  const rx = result?.data;

  return (
    <>
      <Nav />
      <main className="container" style={{ maxWidth: 680, minHeight: '62vh', padding: '48px 20px 72px' }}>
        <div aria-live="polite">
          {!look ? (
            <div className="card" style={{ padding: 40, display: 'flex', gap: 14, alignItems: 'center', justifyContent: 'center' }}>
              <Loader color="var(--brand)" trackColor="var(--brand-tint-2)" />
              <span style={{ font: 'var(--t-body)', color: 'var(--ink-3)' }}>Checking the prescription…</span>
            </div>
          ) : (
            <section style={{ background: look.tint, borderRadius: 'var(--radius-lg)', padding: '24px 22px', display: 'flex', gap: 16 }}>
              <span
                aria-hidden="true"
                style={{ flex: 'none', width: 44, height: 44, borderRadius: '50%', background: look.color, display: 'grid', placeItems: 'center' }}
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d={look.icon} />
                </svg>
              </span>
              <div>
                <h1 style={{ font: 'var(--t-h3)', color: 'var(--ink)', margin: '0 0 6px' }}>{look.title}</h1>
                <p style={{ font: 'var(--t-body)', color: 'var(--ink-2)', margin: 0 }}>{look.text}</p>
                {result.status === 'error' && (
                  <button type="button" className="btn btn-brand" style={{ marginTop: 16, padding: '12px 22px' }} onClick={() => setAttempt((n) => n + 1)}>
                    Try again
                  </button>
                )}
              </div>
            </section>
          )}
        </div>

        {rx && (
          <section className="card" style={{ marginTop: 16, padding: 22 }} aria-label="Prescription on file">
            <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
              <Fact label="Doctor">{rx.doctorName}</Fact>
              <Fact label="Registration number">{rx.registration || 'Not given'}</Fact>
              <Fact label="Prescription number">{rx.number}</Fact>
              <Fact label="Issued">{rx.issuedOn}</Fact>
              <Fact label="Patient's initials">{rx.patientInitials}</Fact>
            </div>

            <h2 style={{ font: 'var(--t-h4)', color: 'var(--ink)', margin: '26px 0 6px' }}>{rx.medicines.length ? 'Medicines' : 'Prescription'}</h2>
            {rx.medicines.length ? (
              <ol style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                {rx.medicines.map((m, i) => (
                  <li key={i} style={{ borderTop: '1px solid var(--line)', padding: '12px 0' }}>
                    <div style={{ font: 'var(--t-title-sm)', color: 'var(--ink)', overflowWrap: 'anywhere' }}>
                      {i + 1}. {m.name}
                    </div>
                    <div style={{ font: 'var(--t-body-sm)', color: 'var(--ink-3)' }}>
                      {[m.dose, m.frequency, m.timing, m.duration].filter((v) => v && v !== '—').join(' · ')}
                    </div>
                    {m.notes && <div style={{ font: 'var(--t-body-sm)', color: 'var(--ink-3)' }}>{m.notes}</div>}
                  </li>
                ))}
              </ol>
            ) : (
              <p style={{ font: 'var(--t-body)', color: 'var(--ink-2)', whiteSpace: 'pre-wrap', margin: 0 }}>
                {rx.text || 'No medicines on this one: tests or advice only.'}
              </p>
            )}
          </section>
        )}

        <p style={{ font: 'var(--t-body-sm)', color: 'var(--ink-4)', margin: '20px 4px 0' }}>
          Something doesn't match? Write to <a href="mailto:hello@thenura.care">hello@thenura.care</a> before dispensing.
        </p>
      </main>
      <Footer />
    </>
  );
}
