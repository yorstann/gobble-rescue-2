// Screenshot staging for Gobble Rescue 2. ?shot=start|play|market|end
// (+&seed=N) puts the game into a photogenic state so the screenshots
// are real renders of the game's own code, never composites.

import { ZONES, RUN, PX_PER_M } from './config.js';

export function stageShot(g, shot, api) {
  const { startRun, endRun, world, player, flock, farmer, tractor, setBanner, audio } = api;
  if (shot === 'start') {
    g.state = 'title';
    return;
  }
  if (shot === 'play') {
    // Mid-run in the Apple Orchard: 5 birds rescued, hawk about to swoop,
    // combo alive, golden feather in reach.
    startRun();
    g.distM = 920; g.distPx = 920 * PX_PER_M; g.zone = 2;
    g.score = 18450; g.combo = 7; g.comboT = 2.5; g.bestCombo = 11;
    g.runTime = 74; g.feathers = 2; g.hearts = 3;
    for (let z = 0; z < 5; z++) { world.cages[z].rescued = true; flock.rescue(z); }
    setBanner(ZONES[2].name, ZONES[2].sub);
    g.bannerT = 2.4;
    g.frozen = true; // hold the scene still for the screenshot
    return;
  }
  if (shot === 'market') {
    // Dawn Market: 7 birds, tractor closing in, full flock nearly home.
    startRun();
    g.distM = 2560; g.distPx = 2560 * PX_PER_M; g.zone = 6;
    g.score = 41200; g.combo = 12; g.comboT = 2.5; g.bestCombo = 14;
    g.runTime = 198; g.feathers = 5; g.hearts = 3; g.decoys = 3;
    for (let z = 0; z < 7; z++) { world.cages[z].rescued = true; flock.rescue(z); }
    g.tractorOn = true;
    tractor.t.gapM = 18; // tractor looming at the left edge
    setBanner(ZONES[6].name, ZONES[6].sub);
    g.bannerT = 2.4;
    g.frozen = true; // hold the scene still for the screenshot
    return;
  }
  if (shot === 'end') {
    startRun();
    g.distM = RUN.lengthM; g.distPx = RUN.lengthM * PX_PER_M; g.zone = 7;
    g.score = 58300; g.combo = 0; g.bestCombo = 14; g.runTime = 241; g.feathers = 8;
    for (let z = 0; z < 8; z++) { world.cages[z].rescued = true; flock.rescue(z); }
    endRun(true, 'escaped');
  }
}
