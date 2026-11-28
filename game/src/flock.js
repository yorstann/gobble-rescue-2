// The rescued flock: birds freed from cages trail behind Tom, and each
// one grants a small passive perk. The HUD shows the whole flock.

import { FLOCK } from './config.js';

export function createFlock() {
  const birds = []; // { name, icon, perk, x, y, bob }
  const perks = {
    cornBonus: false, dashFast: false, glideBonus: false, dangerFast: false,
    stompWide: false, scoreBonus: false, heartBonus: false, featherMagnet: false,
  };
  const PERK_KEYS = ['cornBonus', 'dashFast', 'glideBonus', 'dangerFast', 'stompWide', 'scoreBonus', 'heartBonus', 'featherMagnet'];

  function rescue(zone) {
    const def = FLOCK[zone];
    if (!def || birds.length > zone) return null;
    const bird = { name: def.name, icon: def.icon, perk: def.perk, x: 0, y: 0, bob: Math.random() * 6 };
    birds.push(bird);
    perks[PERK_KEYS[zone]] = true;
    return bird;
  }

  function update(dt, playerX, playerY, speed) {
    // Trail behind Tom in a loose line, bobbing as they run.
    birds.forEach((b, i) => {
      const targetX = playerX - 62 - i * 46;
      const targetY = playerY + 6 + Math.sin(performance.now() / 240 + b.bob) * 4;
      b.x += (targetX - b.x) * Math.min(1, dt * 6);
      b.y += (targetY - b.y) * Math.min(1, dt * 6);
    });
  }

  return { birds, perks, rescue, update, count: () => birds.length };
}
