/**
 * What the website says about each mini-game: cards, round intros and the
 * how-to for each partner's role. Rules and timings live on the server
 * (period-buddy-be src/together/games); keep the wording in step.
 */
export const GAME_LIST = [
  {
    id: 'duo-dash',
    title: 'Duo Dash',
    genre: 'Co-op race',
    blurb: 'Race an obstacle course together. Hold gates open, pull levers for timed bridges and grab stars. Neither of you can finish alone.',
    players: '2 per couple',
    duration: '75 sec',
    difficulty: 'Medium',
    color: '#ffe3d3',
  },
  {
    id: 'kitchen-chaos',
    title: 'Couple Kitchen Chaos',
    genre: 'Co-op cooking',
    blurb: 'One of you preps, the other cooks. Pass food across the counter, serve orders before customers walk out and build combos.',
    players: '2 per couple',
    duration: '70 sec',
    difficulty: 'Chaotic',
    color: '#fff0c4',
  },
  {
    id: 'partner-detective',
    title: 'Partner Detective',
    genre: 'Split-screen puzzle',
    blurb: 'One of you sees the room, the other sees the clues. Talk it through, find the right objects and crack all three cases.',
    players: '2 per couple',
    duration: '75 sec',
    difficulty: 'Brainy',
    color: '#e6e0ff',
  },
];

export const gameById = (id) => GAME_LIST.find((g) => g.id === id);

/** Role name and how-to for the round intro, by game and seat (0 or 1). */
export const ROLES = {
  'duo-dash': [
    {
      name: 'Runner 1',
      icon: '🏃',
      howto: [
        ['🚪', 'Gates open only while your partner stands on the glowing plate. Take turns holding it.'],
        ['🌉', 'Timed bridges rise when someone pulls the lever. Keep pulling it while your partner crosses.'],
        ['⭐', 'Stars +10, hearts +30. Finish together for the big time bonus.'],
      ],
    },
    {
      name: 'Runner 2',
      icon: '🏃‍♀️',
      howto: [
        ['🚪', 'Gates open only while your partner stands on the glowing plate. Take turns holding it.'],
        ['🌉', 'Timed bridges rise when someone pulls the lever. Keep pulling it while your partner crosses.'],
        ['⭐', 'Stars +10, hearts +30. Finish together for the big time bonus.'],
      ],
    },
  ],
  'kitchen-chaos': [
    {
      name: 'Prep cook',
      icon: '🔪',
      howto: [
        ['🧺', 'Take ingredients from the pantry. Tomato, lettuce and fruit need chopping on your board.'],
        ['🔪', 'Tap Chop until the bar fills, then pick the chopped food up.'],
        ['🤝', 'Put everything on the counter. That’s the only way it reaches your partner.'],
      ],
    },
    {
      name: 'Chef',
      icon: '👩‍🍳',
      howto: [
        ['🔥', 'Grill patties (don’t burn them), bake pizzas and make juice from chopped fruit.'],
        ['🍽️', 'Build dishes on the plate, then tap an order ticket to serve it.'],
        ['⚡', 'Serve in a row for a combo. A wrong dish costs points.'],
      ],
    },
  ],
  'partner-detective': [
    {
      name: 'Seeker',
      icon: '🔍',
      howto: [
        ['👀', 'You see the room. Your partner has the clue. Ask them what to look for!'],
        ['👆', 'Tap the object you think it is. Your partner locks it in.'],
        ['⭐', 'Spot the bonus star for extra time on a clue.'],
      ],
    },
    {
      name: 'Guide',
      icon: '🗺️',
      howto: [
        ['📜', 'You see the clue and hints, not the room. Describe what to find.'],
        ['✅', 'When your partner marks an object, lock it in or send them back.'],
        ['⏱️', 'Wrong answers cost points and a short lockout. Skip a clue if you’re stuck.'],
      ],
    },
  ],
};

export const FORMATS = [
  { id: 'tournament', label: 'Tournament', sub: '3 rounds: Dash, Kitchen, Detective' },
  { id: 'single', label: 'Single game', sub: 'One round of the game you pick' },
];

export const REACTIONS = ['❤️', '😂', '🔥', '👏', '😎', 'GG'];
export const PINGS = [
  ['here', '📍 Here!'],
  ['wait', '✋ Wait'],
  ['go', '🚀 Go!'],
  ['help', '🆘 Help'],
  ['nice', '💖 Nice'],
];
export const PING_TEXT = Object.fromEntries(PINGS);
export const AVATARS = ['🦊', '🐼', '🐨', '🦁', '🐯', '🐰', '🐸', '🐵', '🦄', '🐙', '🐧', '🦉'];
