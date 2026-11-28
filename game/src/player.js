// Tom the turkey: run, jump, double jump, glide, stomp, slide and dash.
// All movement lives here; the game loop only feeds it input and the
// world, and reads back the box the renderer and the collisions use.

import { PLAYER, VIEW } from './config.js';

export function createPlayer(perks) {
  const p = {
    x: VIEW.playerX, y: VIEW.groundY - 64, vy: 0,
    w: 58, h: 64,
    grounded: true, jumps: 0, gliding: false, glide: PLAYER.glideMax,
    sliding: false, slideT: 0, stomping: false,
    dashT: 0, dashCd: 0, invuln: 0, shield: false,
    squash: 0, face: 1, runPhase: 0, dead: false, prevJumpHeld: false,
  };

  function maxGlide() { return PLAYER.glideMax * (perks.glideBonus ? 1.4 : 1); }

  function update(dt, input, speed) {
    if (p.dead) return;
    p.invuln = Math.max(0, p.invuln - dt);
    p.dashCd = Math.max(0, p.dashCd - dt * (perks.dashFast ? 1.25 : 1));
    p.squash = Math.max(0, p.squash - dt * 4);
    p.runPhase += dt * (speed / 28);

    const onGround = p.grounded;

    // Jump / double jump / glide.
    if (input.jumpPressed()) {
      if (onGround) {
        p.vy = PLAYER.jumpVel; p.grounded = false; p.jumps = 1; p.gliding = false;
        p.squash = -0.25;
      } else if (p.jumps < 2) {
        p.vy = PLAYER.doubleJumpVel; p.jumps = 2; p.gliding = false;
        p.squash = -0.2;
      }
    }
    if (!p.grounded && p.jumps >= 2 && input.jumpHeld() && p.vy > 120 && p.glide > 0) {
      p.gliding = true;
      p.glide -= dt * PLAYER.glideDrain;
    } else if (!input.jumpHeld() || p.glide <= 0) {
      p.gliding = false;
    }
    // Variable jump height: letting go on the way up cuts the rise once,
    // so a tap hops and a hold jumps full height.
    const jumpHeldNow = input.jumpHeld();
    if (p.prevJumpHeld && !jumpHeldNow && p.vy < -120 && !p.gliding) p.vy *= 0.72;
    p.prevJumpHeld = jumpHeldNow;

    // Stomp: press down in the air to slam down.
    if (input.downPressed() && !p.grounded && !p.stomping) {
      p.stomping = true; p.vy = PLAYER.stompVel; p.gliding = false;
    }

    // Slide: hold down on the ground to stay low. Sliding lasts exactly
    // as long as the key is held — a timed slide that blinks off for a
    // frame mid-obstacle would read as a phantom hit, so there is no
    // expiry gap here.
    if (input.downHeld() && p.grounded) {
      p.sliding = true; p.slideT = PLAYER.slideTime;
    } else if (p.grounded) {
      p.sliding = false; p.slideT = PLAYER.slideTime;
    }

    // Dash: burst of speed + brief invulnerability.
    if (input.dashPressed() && p.dashCd <= 0) {
      p.dashT = PLAYER.dashTime; p.dashCd = PLAYER.dashCooldown;
      p.invuln = Math.max(p.invuln, 0.35);
    }
    if (p.dashT > 0) p.dashT -= dt;

    // Gravity, with the glide cap.
    p.vy += PLAYER.gravity * dt;
    if (p.gliding && p.vy > PLAYER.glideFall) p.vy = PLAYER.glideFall;
    p.y += p.vy * dt;

    const floor = VIEW.groundY - p.h;
    if (p.y >= floor) {
      const hard = p.stomping;
      p.y = floor; p.vy = 0;
      if (!p.grounded) p.squash = hard ? 0.45 : 0.18;
      p.grounded = true; p.jumps = 0; p.stomping = false; p.gliding = false;
      p.glide = Math.min(maxGlide(), p.glide + dt * 0.5);
    } else {
      p.grounded = false;
    }
  }

  function box() {
    const h = p.sliding ? 38 : p.h;
    return { x: p.x - p.w / 2 + 6, y: p.y + (p.h - h), w: p.w - 12, h };
  }

  function hurt() {
    if (p.invuln > 0 || p.dead) return false;
    if (p.shield) { p.shield = false; p.invuln = PLAYER.invulnTime; return 'shield'; }
    p.invuln = PLAYER.invulnTime;
    return 'hit';
  }

  function heal() { p.shield = false; }

  return { p, update, box, hurt, heal, maxGlide };
}
