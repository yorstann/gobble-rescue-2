// Gobble Rescue 2 — Flock United: tuning, zones, endings and flock perks.
// One place for every number the rest of the game reads, so balancing the
// run never means hunting through the physics or the renderer.

export const VIEW = { w: 1280, h: 720, groundY: 600, playerX: 250 };
export const RUN = { lengthM: 3200, zoneM: 400, parTimeS: 300 };
export const PX_PER_M = 40;

export const PLAYER = {
  gravity: 2800,
  jumpVel: -1120,
  doubleJumpVel: -1000,
  jumpCut: 0.45,
  glideFall: 95,
  glideDrain: 0.55,
  glideMax: 1.0,
  stompVel: 1050,
  stompRadius: 170,
  slideTime: 0.55,
  dashTime: 0.28,
  dashSpeed: 620,
  dashCooldown: 2.6,
  invulnTime: 1.8,
  runAccel: 26,
};

export const ZONES = [
  { name: 'Barnyard', sub: 'Where it all began', sky: ['#ffd98a', '#ff9e57'], ground: '#8a5a2b', grass: '#7fae3f', accent: '#e2574c', particle: 'straw', music: 112 },
  { name: 'Cornfield', sub: 'Tall stalks, taller trouble', sky: ['#ffe9a8', '#ffb347'], ground: '#7c4f24', grass: '#c9a227', accent: '#f2c230', particle: 'pollen', music: 120 },
  { name: 'Apple Orchard', sub: 'Mind the hawk above', sky: ['#ffe3b3', '#ff8f6b'], ground: '#6e4520', grass: '#5da24a', accent: '#d63c2f', particle: 'petals', music: 126 },
  { name: 'Pumpkin Patch', sub: 'Smash first, ask later', sky: ['#ffb36b', '#e2603a'], ground: '#5f3a1c', grass: '#c96a1e', accent: '#ff7a1a', particle: 'leaves', music: 118 },
  { name: 'Farmhouse Kitchen', sub: 'The oven is warm. Run.', sky: ['#3a2b26', '#6b3a24'], ground: '#4a2f1d', grass: '#8a6a4a', accent: '#ff5a2a', particle: 'steam', music: 132 },
  { name: 'Night Woods', sub: 'The dog can hear you', sky: ['#101c3a', '#2c4a6b'], ground: '#22331f', grass: '#2f5230', accent: '#ffd76a', particle: 'fireflies', music: 100 },
  { name: 'Dawn Market', sub: 'The tractor is coming', sky: ['#ffd1a1', '#b57edc'], ground: '#6b4a2f', grass: '#a8875a', accent: '#ff4d6d', particle: 'confetti', music: 138 },
  { name: 'River & Freedom Gate', sub: 'Almost home, flock', sky: ['#bfe8ff', '#ffcf8a'], ground: '#4a5a33', grass: '#6fae5f', accent: '#2fa8ff', particle: 'spray', music: 128 },
];

export const FLOCK = [
  { name: 'Pip', perk: 'Corn is worth +25', icon: '🐥' },
  { name: 'Mabel', perk: 'Dash recharges 25% faster', icon: '🐤' },
  { name: 'Gus', perk: 'Glide lasts 40% longer', icon: '🦃' },
  { name: 'Daisy', perk: 'Danger drains 25% faster', icon: '🐥' },
  { name: 'Hank', perk: 'Stomp shockwave +50% wider', icon: '🐤' },
  { name: 'Pearl', perk: 'All scores +10%', icon: '🦃' },
  { name: 'Rusty', perk: '+1 heart capacity', icon: '🐥' },
  { name: 'Willa', perk: 'Feathers pull toward you', icon: '🐤' },
];

export const ENDINGS = [
  { id: 'lone', title: 'Lone Gobble', test: (r) => r.birds <= 2, text: 'Tom made it out alone. The farm still holds his friends.' },
  { id: 'half', title: 'Half the Flock', test: (r) => r.birds >= 3 && r.birds <= 4, text: 'Half the flock is free. The rest are still behind the wire.' },
  { id: 'nearly', title: 'Nearly Everyone', test: (r) => r.birds >= 5 && r.birds <= 6, text: 'So close — one or two friends still wait for rescue.' },
  { id: 'every', title: 'Every Bird Free', test: (r) => r.birds >= 7, text: 'All eight birds, one flock, one dawn. Nobody left behind.' },
  { id: 'feather', title: 'Golden Feather Master', test: (r) => r.feathers >= 8, text: 'Every golden feather in the valley, gathered mid-escape.' },
  { id: 'speed', title: 'Speed Gobble', test: (r) => r.timeS <= RUN.parTimeS, text: 'Under par time — Tom outran the whole farm before breakfast.' },
  { id: 'feast', title: 'Feast Crasher', test: (r) => r.birds >= 8 && r.feathers >= 8 && r.timeS <= RUN.parTimeS, text: 'Every bird, every feather, under par. The feast is cancelled.' },
];

export const BEST_KEY = 'gobble-rescue-2-best';
export const ENDINGS_KEY = 'gobble-rescue-2-endings';

export function loadBest() {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    return raw ? JSON.parse(raw) : { score: 0, birds: 0, feathers: 0, timeS: 0 };
  } catch { return { score: 0, birds: 0, feathers: 0, timeS: 0 }; }
}

export function saveBest(r) {
  try { localStorage.setItem(BEST_KEY, JSON.stringify(r)); } catch { /* offline play */ }
}

export function loadUnlockedEndings() {
  try { return JSON.parse(localStorage.getItem(ENDINGS_KEY) || '[]'); } catch { return []; }
}

export function saveUnlockedEndings(ids) {
  try { localStorage.setItem(ENDINGS_KEY, JSON.stringify(ids)); } catch { /* offline play */ }
}
