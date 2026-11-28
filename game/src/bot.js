// Scripted auto-player for Gobble Rescue 2. It plays the game through
// the same input flags a human uses — jump, slide, stomp, dash, decoy —
// so the playtest proves a run can actually be won, and reports the
// result on window.__BOT_RESULT__ for the test harness.

import { VIEW, PX_PER_M, PLAYER } from './config.js';

const params_trace = () => new URLSearchParams(location.search).get('trace') === '1';

const JUMP = 'PointerJump';
const DOWN = 'PointerDown';
const DASH = 'PointerDash';
const DECOY = 'PointerDecoy';

export function createBot(input) {
  let holdingJump = false;
  let dbg = null; // last sensed state, for the jump log
  function clearBotKeys(p) {
    for (const k of [JUMP, DOWN, DASH, DECOY]) { input.held.delete(k); input.pressed.delete(k); }
    // Keep holding jump through the rise: releasing early cuts the jump.
    if (holdingJump && p && !p.grounded && p.vy < 0) input.held.add(JUMP);
  }
  function press(k) {
    input.pressed.add(k); input.held.add(k);
    if (k === JUMP) {
      holdingJump = true;
      if (params_trace() && dbg) {
        window.__BTRACE__.push({ m: Math.round(dbg.g.distM), act: 'JUMP!', near: dbg.near ? dbg.near.o.kind + ':' + Math.round(dbg.near.d) : null, gap: dbg.nearGap ? Math.round(dbg.nearGap.d) : null, spring: dbg.nearSpring ? Math.round(dbg.nearSpring.d) : null, pickup: dbg.nearPickup ? dbg.nearPickup.pk.kind + ':' + Math.round(dbg.nearPickup.d) : null, dog: dbg.dogNear, over: dbg.nearOver ? dbg.nearOver.o.kind + ':' + Math.round(dbg.nearOver.d) : null, y: Math.round(dbg.p.y), vy: Math.round(dbg.p.vy), j: dbg.p.jumps, gr: dbg.p.grounded, h: dbg.g.hearts });
        if (window.__BTRACE__.length > 400) window.__BTRACE__.shift();
      }
    }
  }
  // Project where Tom will land if he keeps falling (no more jumps),
  // and whether that landing spot is clear. The double jump adds a
  // fixed ~400 px of flight, so firing it blindly overshoots into the
  // obstacle after the one it was meant to clear. Only extend when
  // the landing without it would be bad.
  function landingClear(g, world, p, vyOverride) {
    const vy = vyOverride !== undefined ? vyOverride : p.vy;
    const floorY = VIEW.groundY - 64;
    const dy = Math.max(0, floorY - p.y);
    const grav = PLAYER.gravity;
    const disc = vy * vy + 2 * grav * dy;
    const t = (-vy + Math.sqrt(Math.max(0, disc))) / grav;
    const landX = g.distPx + p.x + t * g.speed;
    for (const o of world.obstacles) {
      if (o.passed) continue;
      if (o.kind === 'gap') {
        // Landing inside a gap is a fall, not a landing.
        if (o.x + o.w > landX && o.x < landX + 64) return false;
      } else if (!o.top) {
        // Give Tom his width plus a little reaction room past the landing.
        if (o.x + o.w > landX - 20 && o.x < landX + 110) return false;
      }
    }
    return true;
  }
  function hold(k) { input.held.add(k); }

  return {
    update(g, world, player, farmer, dog, hawk, tractor) {
      if (g.state !== 'play' || g.paused) return;
      const p = player.p;
      // Stop holding jump once Tom is falling: holding it then would
      // engage the glide and float him into the next obstacle. Holding
      // through the rise (including a double jump) is what keeps the
      // jump at full height, so jumps>=2 does NOT clear the hold.
      if (p.grounded || p.vy > 0) holdingJump = false;
      clearBotKeys(p);
      const px = g.distPx + p.x; // player world x

      // Nearest obstacle ahead (within 460 px of world distance).
      let near = null, nearGap = null, nearOver = null, nearSpring = null, nearPickup = null;
      for (const o of world.obstacles) {
        if (o.passed) continue;
        const d = o.x - px;
        // Overhangs are tracked until their tail has fully passed the
        // player (their width reaches 110 px behind their front edge);
        // dropping them early would make Tom stand up into the branch.
        const minD = o.top ? -140 : -40;
        if (d < minD || d > 460) continue;
        if (o.kind === 'gap') { if (!nearGap) nearGap = { o, d }; continue; }
        if (o.top) { if (!nearOver || d < nearOver.d) nearOver = { o, d }; continue; }
        if (o.kind === 'knife') {
          // The blade swings on a timer: it can drop between the
          // decision and the arrival, so always jump it like a fence.
        }
        if (!near || d < near.d) near = { o, d };
      }
      if (params_trace()) {
        window.__BTRACE__.push({ m: Math.round(g.distM), near: near ? near.o.kind + ':' + Math.round(near.d) : null, over: nearOver ? nearOver.o.kind + ':' + Math.round(nearOver.d) : null, hawk: hawk.h.active ? hawk.h.phase + ':' + Math.round(hawk.h.x - p.x) : null, y: Math.round(p.y), vy: Math.round(p.vy), j: p.jumps, gr: p.grounded, sl: p.sliding, h: g.hearts });
        if (window.__BTRACE__.length > 400) window.__BTRACE__.shift();
      }
      for (const s of world.springs) {
        const d = s.x - px;
        if (d > -20 && d < 200 && (!nearSpring || d < nearSpring.d)) nearSpring = { s, d };
      }
      // Nearest cage ahead. A cage only opens if Tom is ON THE GROUND
      // when he passes it, so near one the bot must not extend a flight
      // over it — no double jump, no spring or feather jump, no glide.
      let nearCage = null;
      for (const c of world.cages) {
        if (c.rescued) continue;
        const d = c.x - px;
        if (d > -20 && d < 650 && (!nearCage || d < nearCage.d)) nearCage = { c, d };
      }
      for (const pk of world.pickups) {
        if (pk.taken) continue;
        const d = pk.x - px;
        if (d > -20 && d < 220 && pk.y < VIEW.groundY - 110 && (!nearPickup || d < nearPickup.d)) nearPickup = { pk, d };
      }

      // Hawk: slide while it is anywhere near.
      const hawkNear = hawk.h.active && hawk.h.x > p.x - 60 && hawk.h.x < p.x + 340;
      // Dog: hop it when it closes in.
      const dogNear = dog.d.active && dog.d.x - p.x < 240 && dog.d.x > p.x - 40;
      dbg = { g, p, near, nearGap, nearOver, nearSpring, nearPickup, dogNear, hawkNear };

      // Priority 1: slide under an overhang or a hawk.
      if ((nearOver && nearOver.d < 230) || hawkNear) {
        holdingJump = false;
        hold(DOWN);
        return;
      }
      // Priority 2: jump the next ground obstacle, gap, dog or spring.
      // Jump by TIME to impact, not distance: the jump's high window
      // must cover the obstacle passing under Tom, at any speed.
      // Corn arcs are skipped on purpose: jumping for corn wastes the
      // double jump and invites a glide into the next obstacle.
      const obstacleNear = near && near.d < 520;
      const overhangNear = nearOver && nearOver.d < 520;
      const timeTo = (d) => d / g.speed;
      if (p.grounded) {
        if (near && timeTo(near.d) < 0.33) { press(JUMP); return; }
        if (nearGap && timeTo(nearGap.d) < 0.38) { press(JUMP); return; }
        // Dog near a cage: jumping it would carry Tom over the cage
        // (it only opens while he is grounded), so dash through it
        // instead — the dash's brief invulnerability covers the crossing
        // and he stays on the ground. If the dash is on cooldown, take
        // the hit rather than jump: a heart is worth less than the bird.
        // Only jump when Tom is on his last heart, when surviving
        // matters more than the cage.
        if (dogNear && nearCage && nearCage.d < 450) {
          if (p.dashCd <= 0) { press(DASH); return; }
          if (g.hearts > 1) return;
        }
        // Dog: hop it — but never jump under an overhang to do it; the
        // dog passes on its own in about a second.
        if (dogNear && !overhangNear) { press(JUMP); return; }
        // Springs and feathers launch Tom forward: never take one with
        // an overhang in the landing zone, and never near a cage — the
        // flight would carry him over it while airborne.
        if (nearSpring && nearSpring.d < 170 && !overhangNear && !(nearCage && nearCage.d < 450)) { press(JUMP); return; }
        if (!obstacleNear && !overhangNear && nearPickup && nearPickup.pk.kind === 'feather' && nearPickup.d < 190 && !(nearCage && nearCage.d < 450)) { press(JUMP); return; }
      } else {
        // Falling toward another obstacle with the double jump still
        // banked: extend the jump instead of landing on it. Only while
        // falling, so it never fires early into a glide — and never
        // when an overhang waits in the landing zone. And only when the
        // landing WITHOUT the double jump would be bad: the extension
        // adds ~400 px, so firing it when the landing is already clear
        // overshoots straight into the next obstacle.
        if (p.jumps === 1 && p.vy > 0 && near && near.d < 220 && near.d > -20 && !overhangNear && !landingClear(g, world, p) && !(nearCage && nearCage.d < 650)) { press(JUMP); return; }
        if (p.jumps === 1 && p.vy > 0 && nearGap && nearGap.d < 220 && nearGap.d > -20 && !landingClear(g, world, p) && !(nearCage && nearCage.d < 650)) { press(JUMP); return; }
        // Dog crossing while Tom is airborne: extend with the double
        // jump so he is still high when the dog passes under him. The
        // grounded dog jump alone is not enough — the dog often arrives
        // while Tom is already mid-jump over a stump.
        if (p.jumps === 1 && p.vy > 0 && dogNear && !(nearCage && nearCage.d < 650)) { press(JUMP); return; }
        // Stomp a smashable obstacle right below — but only from high
        // above it, so the slam lands ON it and the shockwave smashes
        // it. Stomping from just off the ground slams Tom straight back
        // down into the crate he just jumped, and the jump-stomp loop
        // lets the crate close in until it kills him mid-rise.
        if (near && near.o.smash && near.d < 60 && near.d > -10 && p.y < VIEW.groundY - 180) { press(DOWN); return; }
        // Glide only toward a golden feather, with clear air ahead —
        // and never over a cage.
        const featherNear = nearPickup && nearPickup.pk.kind === 'feather' && nearPickup.d < 220 && (!near || near.d > 300);
        if (p.jumps >= 2 && featherNear && !(nearCage && nearCage.d < 500)) hold(JUMP);
        // Both jumps spent and falling toward a ground obstacle: glide
        // over it instead of landing on it. Only for an ISOLATED
        // obstacle — in a gauntlet the glide just carries Tom into the
        // next stump — and only when high enough that the glide keeps
        // Tom's feet well above the obstacle top by the time it arrives.
        // Never under an overhang, and never over a cage.
        if (p.jumps === 2 && p.vy > 0 && near && near.d < 380 && near.d > -20 && p.glide > 0.2 && p.y < VIEW.groundY - 200 && !overhangNear && !(nearCage && nearCage.d < 500)) {
          const nextGround = world.obstacles.some((o) => !o.top && o.kind !== 'gap' && o.x > near.o.x && o.x - near.o.x < 450);
          if (!nextGround) {
            const top = VIEW.groundY - (near.o.h || 90);
            const bottomAtArrival = p.y + 64 + PLAYER.glideFall * (near.d / g.speed);
            if (bottomAtArrival < top - 8) hold(JUMP);
          }
        }
        // Last-resort save: falling onto an obstacle that is right here.
        if (p.vy > 300 && p.jumps < 2 && near && near.d < 60 && near.d > -40) {
          const bottom = p.y + 64;
          const top = VIEW.groundY - (near.o.h || 90);
          if (bottom > top - 10) { press(JUMP); return; }
        }
        if (p.vy > 300 && p.jumps < 2 && nearGap && nearGap.d < 60) { press(JUMP); return; }
      }
      // Dash on open ground — but save it when a cage is ahead: a dog
      // often crosses right at the cage, and the dash is what lets Tom
      // stay grounded through it. Decoy when the farmer is closing in.
      const threatAhead = near || nearGap || nearOver || dogNear || hawkNear;
      if (p.dashCd <= 0 && !threatAhead && p.grounded && !(nearCage && nearCage.d < 600)) press(DASH);
      if (farmer.f.danger > 72 && g.decoys > 0) press(DECOY);
      if (tractor.t.active && tractor.t.gapM < 24 && p.dashCd <= 0) press(DASH);
    },
  };
}
