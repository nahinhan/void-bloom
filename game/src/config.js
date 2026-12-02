// Void Bloom: every tuning number in one place. Balance lives here, so the
// game logic never has to change when a speed or a score does.
export const CFG = {
  // The arena the canvas is scaled to fit, keeping this aspect.
  W: 960,
  H: 600,

  // The player ship.
  playerRadius: 13,
  playerAccel: 2600,
  playerMaxSpeed: 340,
  playerDrag: 3.2,
  fireInterval: 0.14,
  bulletSpeed: 620,
  bulletRadius: 4,
  bulletLife: 0.9,
  invulnTime: 2.0,

  // Lives, and the pause between waves.
  startLives: 3,
  waveBreak: 2.2,

  // Combo: kills closer together than this keep the chain going.
  comboWindow: 2.5,
  comboMax: 8,

  // The nova blast, charged by embers.
  novaNeed: 100,
  novaRadius: 420,

  // Enemy kinds: sides, speed, hp, radius, score and ember drops.
  kinds: {
    shard: { sides: 3, speed: 62, hp: 1, radius: 15, score: 50, embers: 1, color: '#ff5d8f' },
    hex: { sides: 6, speed: 48, hp: 2, radius: 19, score: 100, embers: 2, color: '#ffb020' },
    dart: { sides: 3, speed: 150, hp: 1, radius: 11, score: 80, embers: 1, color: '#c86bff' },
    spitter: { sides: 4, speed: 40, hp: 2, radius: 18, score: 150, embers: 3, color: '#3ae0c8' },
  },

  // What each wave spawns. Later waves add 2 of each kind per cycle.
  waves: [
    { shard: 6 },
    { shard: 8, hex: 2 },
    { shard: 8, hex: 4, dart: 3 },
    { shard: 10, hex: 5, dart: 4, spitter: 2 },
    { shard: 12, hex: 6, dart: 6, spitter: 3 },
    { shard: 14, hex: 8, dart: 8, spitter: 4 },
  ],

  // Palette.
  bg: '#070a18',
  grid: 'rgba(90, 120, 255, 0.07)',
  player: '#7df9ff',
  bullet: '#ffe66d',
  ember: '#ffcf4d',
  nova: '#b8f6ff',
  text: '#eaf6ff',
  dim: '#8fa3c8',
};
