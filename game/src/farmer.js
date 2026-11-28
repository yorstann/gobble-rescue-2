// The farmer and his farm threats: the chasing farmer with patrol /
// suspicious / search / sprint states, the woods dog, the orchard hawk
// and the dawn-market tractor that closes in from behind.

import { VIEW } from './config.js';

export function createFarmer() {
  const f = {
    danger: 18, // 0..100 — at 100 the farmer catches Tom
    state: 'patrol',
    gapM: 26, // how far behind Tom the farmer runs, in metres
    taunt: '', tauntT: 0,
    pokeT: 0, poking: false,
    x: -140,
  };
  const TAUNTS = [
    'Come back here, dinner!', 'I can smell the gravy already!',
    'No turkey outruns ME!', 'Thanksgiving is coming, bird!',
    'That oven is already warm!', 'Get back in your pen!',
  ];
  let tauntIdx = 0;

  function update(dt, distM, hiding, speed, perks) {
    // Danger creeps up with distance and falls when Tom plays smart.
    const creep = 0.55 + distM / 3200 * 0.9;
    f.danger += creep * dt;
    if (hiding) f.danger -= (perks.dangerFast ? 26 : 20) * dt;
    f.danger = Math.max(0, Math.min(100, f.danger));

    f.state = f.danger > 75 ? 'sprint' : f.danger > 45 ? 'search' : f.danger > 25 ? 'suspicious' : 'patrol';
    const targetGap = f.state === 'sprint' ? 6 : f.state === 'search' ? 12 : f.state === 'suspicious' ? 18 : 26;
    f.gapM += (targetGap - f.gapM) * Math.min(1, dt * 0.8);

    // The farmer rides the left edge of the screen when close.
    const screenGap = f.gapM * 40;
    f.x = VIEW.playerX - screenGap;
    f.tauntT -= dt;
    if (f.tauntT <= 0 && f.state !== 'patrol') {
      f.taunt = TAUNTS[tauntIdx++ % TAUNTS.length];
      f.tauntT = 4.5;
    } else if (f.state === 'patrol') {
      f.taunt = '';
    }
    return f.danger >= 100;
  }

  function pushBack(m) { f.danger = Math.max(0, f.danger - m); }
  function addDanger(m) { f.danger = Math.min(100, f.danger + m); }

  return { f, update, pushBack, addDanger };
}

export function createDog() {
  const d = { active: false, x: 0, y: VIEW.groundY - 52, state: 'idle', t: 0, vx: 0, sniffed: false };
  function spawn(x) {
    d.active = true; d.x = x; d.state = 'charge'; d.t = 0; d.vx = 520; d.sniffed = false;
  }
  function update(dt, playerX) {
    if (!d.active) return;
    d.t += dt;
    if (d.state === 'charge') {
      d.x -= d.vx * dt;
      // Stops once to sniff near the player, then runs on past him and
      // off the left edge. Without the sniffed flag the dog re-entered
      // charge still left of the trigger line, flipped straight back to
      // sniff, and parked in front of Tom for the rest of the run.
      if (!d.sniffed && d.x < playerX + 260) { d.state = 'sniff'; d.t = 0; d.sniffed = true; }
    } else if (d.state === 'sniff') {
      // Stops to sniff for 1.4 s — hop it while it sniffs.
      if (d.t > 1.4) { d.state = 'charge'; d.t = 0; d.vx = 640; }
    }
    if (d.x < -120) d.active = false;
  }
  return { d, spawn, update };
}

export function createHawk() {
  const h = { active: false, phase: 'idle', t: 0, shadowX: 0, x: 0, y: 0 };
  function spawn(playerScreenX) {
    h.active = true; h.phase = 'telegraph'; h.t = 0;
    h.shadowX = playerScreenX + 260;
    h.x = h.shadowX + 420; h.y = 90;
  }
  function update(dt) {
    if (!h.active) return;
    h.t += dt;
    if (h.phase === 'telegraph' && h.t > 1.25) { h.phase = 'swoop'; h.t = 0; }
    else if (h.phase === 'swoop') {
      h.x -= 980 * dt;
      h.y = VIEW.groundY - 70 + Math.sin(h.t * 6) * 14;
      if (h.t > 0.95) { h.active = false; h.phase = 'idle'; }
    }
  }
  // The swoop crosses at head height: sliding under it is the safe play.
  function hitBox() {
    if (!h.active || h.phase !== 'swoop') return null;
    return { x: h.x - 34, y: h.y - 20, w: 68, h: 40 };
  }
  return { h, spawn, update, hitBox };
}

export function createTractor() {
  const t = { gapM: 60, active: false, rumble: 0 };
  function activate() { t.active = true; }
  function update(dt, dashing, cornEaten, decoyUsed) {
    if (!t.active) return false;
    // It closes in steadily; dashing holds it off, corn and decoys slow it.
    t.gapM -= (dashing ? 0.4 : 2.1) * dt;
    if (cornEaten) t.gapM += 1.5;
    if (decoyUsed) t.gapM += 12;
    t.gapM = Math.min(70, t.gapM);
    t.rumble = Math.max(0, 1 - t.gapM / 60);
    if (t.gapM <= 0) { t.gapM = 34; return true; } // ran Tom over
    return false;
  }
  return { t, activate, update };
}
