// Level generation for Gobble Rescue 2. The whole 3,200 m farm is built
// once from the seed: 8 zones, 8 cages, 8 golden feathers, springs that
// open a high route, and hide spots the farmer loves to poke.

import { makeRng } from './random.js';
import { RUN, PX_PER_M, ZONES } from './config.js';

const GROUND_OBSTACLES = {
  0: ['fence', 'bale', 'fence'],
  1: ['scarecrow', 'bale', 'fence'],
  2: ['stump', 'branch', 'stump'],
  3: ['pumpkin', 'crate', 'pumpkin'],
  4: ['oven', 'knife', 'oven'],
  5: ['stump', 'log', 'stump'],
  6: ['crate', 'stall', 'crate'],
  7: ['log', 'gap', 'log'],
};

const HIDE_KIND = { 0: 'hay', 1: 'hay', 2: 'bush', 3: 'bush', 4: 'sack', 5: 'bush', 6: 'stall', 7: 'reeds' };

export function buildWorld(seed) {
  const rng = makeRng(seed);
  const totalPx = RUN.lengthM * PX_PER_M;
  const obstacles = [];
  const pickups = [];
  const springs = [];
  const cages = [];
  const hides = [];
  const gaps = [];

  const groundY = 600;
  let x = 900; // gentle opening: no trouble before 20 m

  for (let zone = 0; zone < ZONES.length; zone++) {
    const zoneStart = zone * RUN.zoneM * PX_PER_M;
    const zoneEnd = (zone + 1) * RUN.zoneM * PX_PER_M;
    const cageX = zoneEnd - 30 * PX_PER_M;

    // One hide spot per zone, mid-zone, clear of the cage approach.
    const hideX = zoneStart + rng.range(0.35, 0.55) * RUN.zoneM * PX_PER_M;
    hides.push({ kind: HIDE_KIND[zone], x: hideX, w: 150, zone });

    // One springboard per zone (except the kitchen) opening the high route.
    if (zone !== 4) {
      const sx = zoneStart + rng.range(0.2, 0.7) * RUN.zoneM * PX_PER_M;
      springs.push({ x: sx, zone });
      // Dense corn arc on the high route, right after the spring.
      for (let i = 0; i < 5; i++) {
        pickups.push({ kind: 'corn', x: sx + 120 + i * 70, y: 300 - Math.abs(i - 2) * 22 });
      }
    }

    // The zone's golden feather: high up, earned by the spring or a
    // well-timed double jump + glide.
    const featherX = zoneStart + rng.range(0.45, 0.8) * RUN.zoneM * PX_PER_M;
    pickups.push({ kind: 'feather', x: featherX, y: 265, zone });

    // Obstacle rhythm: spacing tightens as the run goes on. A ground
    // obstacle and an overhang are never placed close together: jumping
    // a stump must not drop Tom straight into a branch, and sliding
    // under a branch must not run him into a fence. Spacing stays above
    // a single jump's distance (456 px) minus the jump lead, so there
    // is always a real landing gap between obstacles — at 380 px the
    // bot (and a human) landed on the next stump no matter what.
    const spacing = 580 - zone * 16;
    let prevTop = null;
    while (x < cageX - 500) {
      const kind = rng.pick(GROUND_OBSTACLES[zone]);
      const isTop = kind === 'branch' || kind === 'stall';
      if (prevTop !== null && prevTop !== isTop) x += 260;
      prevTop = isTop;
      if (kind === 'gap') {
        const w = rng.range(150, 210);
        gaps.push({ x, w, zone });
        obstacles.push({ kind: 'gap', x, w, zone });
      } else if (kind === 'knife') {
        obstacles.push({ kind: 'knife', x, w: 60, h: 210, zone, phase: rng.next() * Math.PI * 2 });
      } else if (kind === 'branch' || kind === 'stall') {
        // Overhang: slide under it.
        obstacles.push({ kind, x, w: 110, h: 120, top: true, zone });
      } else {
        const smash = kind === 'pumpkin' || kind === 'crate';
        const h = kind === 'oven' ? 120 : kind === 'scarecrow' ? 95 : rng.range(72, 92);
        obstacles.push({ kind, x, w: kind === 'bale' ? 96 : 76, h, zone, smash });
      }
      // Corn trail between obstacles, sometimes arcing over them.
      const trail = rng.int(2, 4);
      for (let i = 0; i < trail; i++) {
        const cx = x + 130 + i * 64;
        const arc = kind !== 'gap' && rng.chance(0.4);
        pickups.push({ kind: 'corn', x: cx, y: arc ? groundY - 150 : groundY - 56 });
      }
      x += spacing * rng.range(0.9, 1.15);
    }

    // A pie slice (extra life) in zones 1, 4 and 6; a pumpkin shield in 2 and 5.
    if ([1, 4, 6].includes(zone)) {
      pickups.push({ kind: 'pie', x: zoneStart + rng.range(0.15, 0.85) * RUN.zoneM * PX_PER_M, y: groundY - 150 });
    }
    if ([2, 5].includes(zone)) {
      pickups.push({ kind: 'shield', x: zoneStart + rng.range(0.3, 0.7) * RUN.zoneM * PX_PER_M, y: groundY - 56 });
    }

    // The cage: 30 m before the zone ends, approach kept clear.
    cages.push({ x: cageX, zone, rescued: false });
    x = zoneEnd + 500;
  }

  const world = { totalPx, obstacles, pickups, springs, cages, hides, gaps, groundY };
  // A spring must never sit just before an overhang: jumping it would
  // drop Tom straight into the branch or stall he cannot slide under
  // while airborne.
  world.springs = springs.filter((s) => !obstacles.some((o) => o.top && o.x > s.x && o.x - s.x < 560));
  return world;
}

export function zoneAt(distM) {
  return Math.min(ZONES.length - 1, Math.floor(distM / RUN.zoneM));
}
