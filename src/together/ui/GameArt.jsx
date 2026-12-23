/**
 * Flat illustrations for the game cards and the hero. Inline SVG, so no
 * image requests and they stay sharp at any size.
 */
const Blob = ({ x, y, color, face, flip }) => (
  <g transform={`translate(${x} ${y})${flip ? ' scale(-1 1)' : ''}`}>
    <rect x="-16" y="-22" width="32" height="40" rx="14" fill={color} />
    <circle cx="-5" cy="-8" r="3" fill="#2a1830" />
    <circle cx="6" cy="-8" r="3" fill="#2a1830" />
    <path d="M-5 2 Q1 8 7 2" stroke="#2a1830" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    {face}
  </g>
);

export function DuoDashArt() {
  return (
    <svg viewBox="0 0 320 200" role="img" aria-label="Two runners on an obstacle course">
      <rect width="320" height="200" fill="#ffe3d3" />
      <circle cx="268" cy="44" r="22" fill="#ffd36e" />
      <rect x="0" y="150" width="120" height="50" fill="#523060" />
      <rect x="0" y="150" width="120" height="8" fill="#a8e6cf" />
      <rect x="196" y="150" width="124" height="50" fill="#523060" />
      <rect x="196" y="150" width="124" height="8" fill="#a8e6cf" />
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={122 + i * 18} y="150" width="16" height="8" rx="2" fill="#d9822b" />
      ))}
      <path d="M126 196 l8 -14 l8 14 M146 196 l8 -14 l8 14 M166 196 l8 -14 l8 14" fill="#c2416f" />
      <rect x="236" y="92" width="10" height="58" rx="3" fill="#6a5bc9" opacity=".35" />
      <rect x="88" y="146" width="26" height="6" rx="3" fill="#ffd36e" />
      <Blob x={100} y={124} color="#c2416f" />
      <Blob x={160} y={110} color="#6a5bc9" />
      <path d="M200 60 l5 10 l11 2 l-8 8 l2 11 l-10 -5 l-10 5 l2 -11 l-8 -8 l11 -2z" fill="#ffd36e" />
      <path d="M60 64 c0 -8 12 -8 12 0 c0 -8 12 -8 12 0 c0 10 -12 16 -12 16 s-12 -6 -12 -16z" fill="#c2416f" />
      <rect x="290" y="104" width="4" height="46" fill="#2a1830" />
      <path d="M294 104 h20 v14 h-20z" fill="#fff" />
      <path d="M294 104 h7 v7 h-7z M301 111 h7 v7 h-7z M308 104 h6 v7 h-6z" fill="#2a1830" />
    </svg>
  );
}

export function KitchenArt() {
  return (
    <svg viewBox="0 0 320 200" role="img" aria-label="A busy two-person kitchen">
      <rect width="320" height="200" fill="#fff0c4" />
      <rect x="0" y="128" width="320" height="72" fill="#d9822b" />
      <rect x="0" y="122" width="320" height="12" rx="4" fill="#f6b26b" />
      <rect x="22" y="30" width="80" height="54" rx="10" fill="#fff" />
      <text x="62" y="50" textAnchor="middle" fontSize="12" fontWeight="800" fill="#2a1830">ORDER</text>
      <text x="62" y="74" textAnchor="middle" fontSize="22">🍔</text>
      <rect x="220" y="30" width="80" height="54" rx="10" fill="#fff" />
      <text x="260" y="50" textAnchor="middle" fontSize="12" fontWeight="800" fill="#2a1830">ORDER</text>
      <text x="260" y="74" textAnchor="middle" fontSize="22">🍕</text>
      <text x="140" y="118" fontSize="30">🍅</text>
      <text x="176" y="118" fontSize="30">🥬</text>
      <rect x="120" y="140" width="80" height="34" rx="8" fill="#523060" />
      <path d="M134 140 q6 -16 12 0 q6 -16 12 0 q6 -16 12 0 q6 -16 12 0" fill="#ff8a65" />
      <Blob x={60} y={110} color="#c2416f" />
      <Blob x={262} y={110} color="#6a5bc9" flip />
      <path d="M100 100 q60 -40 120 0" stroke="#2a1830" strokeWidth="2" strokeDasharray="5 6" fill="none" />
    </svg>
  );
}

export function DetectiveArt() {
  return (
    <svg viewBox="0 0 320 200" role="img" aria-label="A room full of hidden objects and a clue card">
      <rect width="320" height="200" fill="#e6e0ff" />
      <rect x="18" y="20" width="180" height="160" rx="16" fill="#fff" />
      {[
        ['⏰', 40, 58],
        ['🎸', 120, 62],
        ['🌵', 70, 110],
        ['🔑', 150, 120],
        ['📚', 46, 158],
        ['☕', 118, 162],
        ['🎁', 168, 74],
      ].map(([e, x, y]) => (
        <text key={e} x={x} y={y} fontSize="24">
          {e}
        </text>
      ))}
      <circle cx="160" cy="112" r="22" fill="none" stroke="#c2416f" strokeWidth="5" />
      <rect x="176" y="130" width="10" height="34" rx="4" fill="#c2416f" transform="rotate(-40 181 147)" />
      <rect x="214" y="46" width="90" height="108" rx="14" fill="#2a1830" />
      <text x="259" y="74" textAnchor="middle" fontSize="11" fontWeight="800" fill="#f5a3bd">CLUE</text>
      <rect x="226" y="86" width="66" height="8" rx="4" fill="#fff" opacity=".8" />
      <rect x="226" y="102" width="52" height="8" rx="4" fill="#fff" opacity=".6" />
      <rect x="226" y="118" width="60" height="8" rx="4" fill="#fff" opacity=".4" />
    </svg>
  );
}


export function HeroArt() {
  return (
    <svg viewBox="0 0 360 300" role="img" aria-label="Four couples cheering">
      <circle cx="180" cy="150" r="130" fill="rgba(255,255,255,.06)" />
      <circle cx="180" cy="150" r="90" fill="rgba(255,255,255,.06)" />
      <text x="180" y="96" textAnchor="middle" fontSize="54">🏆</text>
      <Blob x={110} y={170} color="#c2416f" />
      <Blob x={150} y={176} color="#f5a3bd" />
      <Blob x={212} y={176} color="#6a5bc9" flip />
      <Blob x={252} y={170} color="#a8e6cf" flip />
      <path d="M130 140 c0 -6 9 -6 9 0 c0 -6 9 -6 9 0 c0 8 -9 12 -9 12 s-9 -4 -9 -12z" fill="#ffd36e" />
      <path d="M222 140 c0 -6 9 -6 9 0 c0 -6 9 -6 9 0 c0 8 -9 12 -9 12 s-9 -4 -9 -12z" fill="#ffd36e" />
      <rect x="60" y="214" width="240" height="14" rx="7" fill="rgba(255,255,255,.12)" />
      {['❤️', '😂', '🔥', 'GG'].map((e, i) => (
        <text key={e} x={70 + i * 72} y={262} fontSize="22" fill="#fff" fontWeight="900">
          {e}
        </text>
      ))}
    </svg>
  );
}
