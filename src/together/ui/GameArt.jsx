/**
 * The drawn, moving pictures on /together. Everything is decorative SVG; the
 * motion lives in together.css (tga- classes) and stops under reduced motion.
 */
const ROSE = '#C2416F';
const CORAL = '#FF8A73';
const INK = '#2B0A1C';

/** One player: a 120×170 body standing on its own (0, 0). Eyes follow --ex/--ey. */
function Buddy({ x = 0, y = 0, scale = 1, color, delay = 0, children }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className="tga-breathe" style={{ animationDelay: `${delay}s` }}>
        <rect x="-60" y="-170" width="120" height="170" rx="60" fill={color} />
        {[-21, 21].map((ex) => (
          <g key={ex} transform={`translate(${ex} -112)`}>
            <g className="tga-blink" style={{ animationDelay: `${delay * 2}s` }}>
              <ellipse rx="14" ry="17" fill="#fff" />
              <circle className="tga-pupil" r="7.5" fill={INK} />
            </g>
          </g>
        ))}
        <path d="M-15 -78c8 10 22 10 30 0" stroke={INK} strokeWidth="6" strokeLinecap="round" fill="none" />
      </g>
      {children}
    </g>
  );
}

const HEART = 'M0 14C-16 2-24-7-24-17c0-8 6-13 12-13 5 0 9 3 12 8 3-5 7-8 12-8 6 0 12 5 12 13C24-7 16 2 0 14Z';

/** Two players run in, hug, and a heart pops up. Other couples watch from behind. */
export function HeroArt() {
  return (
    <svg viewBox="0 0 640 560" aria-hidden="true">
      <Buddy x={70} y={440} scale={0.74} color="#7A2149" delay={0.6} />
      <Buddy x={150} y={450} scale={0.66} color="#9A3059" delay={1.1} />
      <Buddy x={498} y={450} scale={0.66} color="#9A3059" delay={0.3} />
      <Buddy x={576} y={440} scale={0.74} color="#7A2149" delay={0.9} />
      <path d="M-3000 600V500C-1100 500-260 380 320 380s1420 120 3320 120v100Z" fill="#4A1230" />
      <g className="tga-in-right">
        <Buddy x={385} y={500} scale={1.42} color={CORAL} delay={0.5} />
      </g>
      <g className="tga-in-left">
        <Buddy x={255} y={506} scale={1.42} color={ROSE} />
      </g>
      <path className="tga-hug" pathLength="1" d="M196 402c34 52 150 58 214 14" stroke="#A93160" strokeWidth="34" strokeLinecap="round" fill="none" />
      <g transform="translate(320 200) scale(1.9)">
        <g className="tga-heart"><path d={HEART} fill="#FFC3B5" /></g>
      </g>
    </svg>
  );
}

/** The two of them looking over the edge at the bottom of the page. */
export function PeekArt() {
  return (
    <svg viewBox="0 0 420 150" aria-hidden="true">
      <Buddy x={150} y={212} scale={1.15} color="#2B0A1C" />
      <Buddy x={270} y={222} scale={1.15} color={CORAL} delay={0.6} />
    </svg>
  );
}

/** One holds the plate, the gate lifts, the other runs through and jumps. */
export function DuoDashArt() {
  return (
    <svg viewBox="0 0 600 460" aria-hidden="true">
      <rect x="-20" y="360" width="400" height="100" rx="26" fill="#8E2650" />
      <rect x="456" y="360" width="200" height="100" rx="26" fill="#8E2650" />
      <rect x="62" y="348" width="126" height="14" rx="7" fill="#FFC3B5" className="tga-plate" />
      <path d="M548 360V214" stroke="#fff" strokeWidth="9" strokeLinecap="round" />
      <path className="tga-flag" d="M548 216c-26-14-42 12-72-2v52c30 14 46-12 72 2Z" fill="#fff" />
      <g className="tga-gate"><rect x="278" y="196" width="30" height="164" rx="12" fill="#4A1230" /><rect x="286" y="216" width="14" height="60" rx="7" fill="#C2416F" /></g>
      <rect x="264" y="160" width="58" height="40" rx="14" fill="#4A1230" />
      <Buddy x={125} y={348} scale={0.86} color="#2B0A1C" />
      <g className="tga-run"><g className="tga-jump"><Buddy x={222} y={360} scale={0.72} color={CORAL} delay={0.4} /></g></g>
      <g transform="translate(418 210)"><path className="tga-star" d="M0-26 8-8l19 2-14 13 4 19L0 16l-17 10 4-19L-27-6l19-2Z" fill="#FFC3B5" /></g>
    </svg>
  );
}

/** Prep on the left, stove on the right, tomatoes flying between them. */
export function KitchenArt() {
  return (
    <svg viewBox="0 0 600 460" aria-hidden="true">
      <Buddy x={92} y={372} scale={1.15} color={ROSE} />
      <Buddy x={518} y={372} scale={1.15} color="#4A1230" delay={0.5} />
      <g transform="translate(300 34)">
        <rect x="-76" y="0" width="152" height="112" rx="22" fill="#fff" />
        <path d="M-38 44c0-22 76-22 76 0Z" fill="#E9A05C" /><rect x="-42" y="49" width="84" height="9" rx="4.5" fill="#5FA777" />
        <rect x="-38" y="61" width="76" height="12" rx="6" fill="#7A4B38" />
        <rect x="-50" y="88" width="100" height="9" rx="4.5" fill="#F6E3E9" /><rect className="tga-time" x="-50" y="88" width="100" height="9" rx="4.5" fill={ROSE} />
      </g>
      <g className="tga-toss-x"><g className="tga-toss-y">
        <circle r="25" fill="#E5484D" /><path d="M0-26c-4 10-14 10-18 6M0-26c4 10 14 10 18 6M0-26v11" stroke="#3E8E5A" strokeWidth="6" strokeLinecap="round" fill="none" />
      </g></g>
      <rect x="-20" y="318" width="640" height="34" rx="17" fill="#fff" />
      <path d="M10 352h580v68a30 30 0 0 1-30 30H40a30 30 0 0 1-30-30Z" fill="#F2705A" />
      <rect x="160" y="300" width="120" height="18" rx="9" fill="#F0C49B" />
      <g className="tga-chop"><path d="M210 296h58v-22c0-6-58-10-58 22Z" fill="#E9E3E6" /><rect x="266" y="272" width="42" height="13" rx="6.5" fill={INK} /></g>
      <rect x="352" y="292" width="112" height="28" rx="12" fill={INK} /><rect x="460" y="296" width="60" height="13" rx="6.5" fill={INK} />
      {[380, 408, 436].map((x, i) => (
        <path key={x} className="tga-steam" style={{ animationDelay: `${i * 0.5}s` }} d={`M${x} 280c-9-12 9-20 0-34`} stroke="#fff" strokeWidth="7" strokeLinecap="round" fill="none" />
      ))}
    </svg>
  );
}

/** One searches the room with a glass; the other has only the clue. */
export function DetectiveArt() {
  return (
    <svg viewBox="0 0 600 460" aria-hidden="true">
      <rect x="10" y="34" width="350" height="300" rx="34" fill="#7A2149" />
      <rect x="10" y="256" width="350" height="78" fill="#8E2F59" /><path d="M10 300h350a34 34 0 0 1-34 34H44a34 34 0 0 1-34-34Z" fill="#8E2F59" />
      <g fill="#F2A0B4">
        <path d="M70 118h64l-14-48H84Z" /><rect x="97" y="118" width="10" height="126" rx="5" /><rect x="76" y="240" width="52" height="12" rx="6" />
        <path d="M288 252h42l6-46h-54Z" /><path d="M309 206c-34-8-34-44-24-60 16 10 24 32 24 60Zm0 0c30-6 36-36 28-54-18 8-28 28-28 54Z" />
        <rect x="190" y="82" width="92" height="66" rx="10" fill="none" stroke="#F2A0B4" strokeWidth="9" />
      </g>
      <g className="tga-key" stroke="#FFD08A" strokeWidth="11" strokeLinecap="round" fill="none"><circle cx="196" cy="222" r="17" /><path d="M213 222h46M246 222v17" /></g>
      <g className="tga-glass"><circle cx="0" cy="0" r="50" fill="#fff" fillOpacity=".16" stroke="#fff" strokeWidth="13" /><path d="m37 37 42 42" stroke="#fff" strokeWidth="19" strokeLinecap="round" /></g>
      <Buddy x={92} y={452} scale={0.98} color={ROSE} />
      <Buddy x={492} y={452} scale={1.14} color={CORAL} delay={0.5} />
      <g className="tga-clue">
        <path d="M400 62h168a28 28 0 0 1 28 28v76a28 28 0 0 1-28 28h-52l-24 30-20-30h-72a28 28 0 0 1-28-28V90a28 28 0 0 1 28-28Z" fill="#fff" />
        <text x="484" y="121" textAnchor="middle">It&apos;s gold, and it</text><text x="484" y="151" textAnchor="middle">opens things</text>
      </g>
    </svg>
  );
}
