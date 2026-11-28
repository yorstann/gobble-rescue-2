// Gobble Rescue 2 — Flock United: the game loop. One canvas, one loop:
// title → intro → run → end, with the farmer, the flock, the combo, the
// hawk, the dog, the tractor and eight zones in between.

import { VIEW, RUN, PX_PER_M, ZONES, FLOCK, PLAYER, ENDINGS, loadBest, saveBest, loadUnlockedEndings, saveUnlockedEndings } from './config.js';
import { buildWorld, zoneAt } from './world.js';
import { createPlayer } from './player.js';
import { createFlock } from './flock.js';
import { createFarmer, createDog, createHawk, createTractor } from './farmer.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import * as art from './art.js';
import { drawTitle, drawIntro, drawHUD, drawBanner, drawEnd, drawPause } from './hud.js';
import { stageShot } from './shots.js';
import { createBot } from './bot.js';

const params = new URLSearchParams(location.search);
const SEED = Number(params.get('seed') || 7);
const TIME_SCALE = Number(params.get('timescale') || 1);
const BOT_MODE = params.get('bot') === '1';
const SHOT = params.get('shot') || null;

export function startGame() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const input = createInput(canvas);
  const audio = createAudio();
  const world = buildWorld(SEED);
  const flock = createFlock();
  const player = createPlayer(flock.perks);
  const farmer = createFarmer();
  const dog = createDog();
  const hawk = createHawk();
  const tractor = createTractor();
  const bot = BOT_MODE ? createBot(input) : null;

  const g = {
    state: 'title', time: 0, runTime: 0,
    distM: 0, distPx: 0, speed: 380,
    score: 0, combo: 0, comboT: 0, bestCombo: 0,
    hearts: 3, maxHearts: 3, decoys: 2,
    zone: 0, banner: null, bannerT: 0,
    particles: [], popups: [],
    shake: 0, slowmo: 0, flash: 0,
    hiding: false, hideT: 0, pokeWarn: 0,
    hawkT: 4, dogT: 6, tractorOn: false, frozen: false,
    introPanel: 0, result: null, newEndings: [],
    best: loadBest(), unlocked: loadUnlockedEndings(),
    muted: false, paused: false,
  };

  window.__GAME__ = g;
  window.__PLAYER__ = player;
  window.__WORLD__ = world;
  window.__DOG__ = dog;
  window.__HAWK__ = hawk;
  window.__TRACE__ = [];
  window.__BTRACE__ = [];
  window.__ERRORS__ = [];
  window.addEventListener('error', (e) => window.__ERRORS__.push(String(e.message || e.error)));

  function addScore(base, x, y, label) {
    const mult = Math.min(4, 1 + Math.floor(g.combo / 5));
    let pts = Math.round(base * mult * (flock.perks.scoreBonus ? 1.1 : 1));
    g.score += pts;
    if (x !== undefined) g.popups.push({ x, y, text: `+${pts}${label ? ' ' + label : ''}`, t: 0, color: mult > 1 ? '#ff5a2a' : '#fff' });
    return pts;
  }

  function bumpCombo() {
    g.combo += 1; g.comboT = 3;
    g.bestCombo = Math.max(g.bestCombo, g.combo);
  }

  function burst(x, y, n, color) {
    for (let i = 0; i < n; i++) {
      g.particles.push({ x, y, vx: (Math.random() - 0.5) * 260, vy: -Math.random() * 220 - 40, life: 0.7, max: 0.7, color, size: 3 + Math.random() * 4, kind: 'dot' });
    }
  }

  function spawnAmbient(dt) {
    const z = ZONES[g.zone];
    if (Math.random() < dt * 14) {
      const kind = z.particle;
      g.particles.push({
        x: VIEW.w + 20, y: Math.random() * 420 + 40,
        vx: -60 - Math.random() * 80, vy: kind === 'steam' ? -40 : 20 + Math.random() * 40,
        life: 4, max: 4, size: kind === 'fireflies' ? 3 : 6,
        color: kind === 'fireflies' ? '#ffe98a' : kind === 'petals' ? '#ffb3c1' : kind === 'steam' ? 'rgba(255,255,255,0.5)' : kind === 'confetti' ? ['#ff4d6d', '#ffd76a', '#7fd4ff'][Math.floor(Math.random() * 3)] : kind === 'spray' ? '#bfe8ff' : '#e8a91c',
        kind,
      });
    }
  }

  function setBanner(text, sub) { g.banner = { text, sub }; g.bannerT = 2.4; }

  function hurtPlayer(cause) {
    const res = player.hurt();
    if (res === false) return;
    g.combo = 0; g.comboT = 0;
    g.shake = 14;
    farmer.addDanger(12);
    if (res === 'shield') {
      addScore(0); g.popups.push({ x: player.p.x, y: player.p.y - 30, text: 'SHIELD SAVED YOU!', t: 0, color: '#ff9e1a' });
      audio.hurt(); burst(player.p.x, player.p.y, 14, '#ff9e1a');
      return;
    }
    g.hearts -= 1;
    audio.hurt(); audio.sting();
    burst(player.p.x, player.p.y, 18, '#e74c3c');
    if (g.hearts <= 0) endRun(false, cause);
  }

  function endRun(escaped, cause) {
    if (g.state !== 'play') return;
    g.state = 'end';
    const result = {
      escaped, cause: cause || '',
      score: g.score, distM: g.distM, timeS: g.runTime,
      birds: flock.count(), feathers: g.feathers, bestCombo: g.bestCombo,
      endings: [],
    };
    result.endings = ENDINGS.filter((e) => e.test(result));
    g.newEndings = result.endings.filter((e) => !g.unlocked.includes(e.id)).map((e) => e.id);
    g.unlocked = [...new Set([...g.unlocked, ...result.endings.map((e) => e.id)])];
    saveUnlockedEndings(g.unlocked);
    if (g.score > g.best.score) {
      g.best = { score: g.score, birds: result.birds, feathers: result.feathers, timeS: result.timeS };
      saveBest(g.best);
    }
    g.result = result;
    if (escaped) { audio.win(); } else { audio.lose(); }
    audio.stopMusic();
    if (BOT_MODE) {
      window.__BOT_RESULT__ = { result: escaped ? 'WIN' : 'LOSS', score: result.score, birds: result.birds, feathers: result.feathers, timeS: result.timeS, cause: result.cause, errors: window.__ERRORS__.length };
      document.title = `BOT ${escaped ? 'WIN' : 'LOSS'} ${result.score}`;
    }
  }

  function startRun() {
    audio.unlock(); audio.startMusic();
    g.state = 'play';
    setBanner(ZONES[0].name, ZONES[0].sub);
  }

  // ---- per-frame update during a run ----
  function updatePlay(dt) {
    const p = player.p;
    g.runTime += dt;
    g.speed = Math.min(660, 380 + g.distM * 0.085 + (p.dashT > 0 ? PLAYER.dashSpeed : 0));
    const step = g.speed * dt;
    g.distPx += step;
    g.distM = g.distPx / PX_PER_M;
    g.score += Math.round(step / PX_PER_M * 2);

    const newZone = zoneAt(g.distM);
    if (newZone !== g.zone) {
      g.zone = newZone;
      setBanner(ZONES[newZone].name, ZONES[newZone].sub);
      audio.setTempo(ZONES[newZone].music);
      if (newZone === 6) { tractor.activate(); g.tractorOn = true; }
    }

    // Combo decay.
    if (g.comboT > 0) { g.comboT -= dt; if (g.comboT <= 0) g.combo = 0; }

    // Hiding: near a hide spot, hold down on the ground.
    const hideSpot = world.hides.find((h) => Math.abs((h.x + h.w / 2) - (g.distPx + p.x)) < 130);
    const wantHide = hideSpot && input.downHeld() && p.grounded && !p.sliding;
    if (wantHide && !g.hiding) { g.hiding = true; g.hideT = 0; g.pokeWarn = 0; }
    if (g.hiding) {
      if (!input.downHeld() || !hideSpot) { g.hiding = false; }
      else {
        g.hideT += dt;
        if (g.hideT > 2.2 && g.pokeWarn === 0) g.pokeWarn = 0.7;
        if (g.pokeWarn > 0) {
          g.pokeWarn -= dt;
          if (g.pokeWarn <= 0) { g.hiding = false; hurtPlayer('farmer poke'); }
        }
      }
    }

    // The farmer creeps closer; hiding and corn push him back.
    if (farmer.update(dt, g.distM, g.hiding, g.speed, flock.perks)) endRun(false, 'farmer caught Tom');

    // Decoy.
    if (input.decoyPressed() && g.decoys > 0) {
      g.decoys -= 1; farmer.pushBack(18);
      g.popups.push({ x: p.x, y: p.y - 40, text: 'DECOY! 🌽', t: 0, color: '#ffd76a' });
      audio.coin();
    }

    // Dash pushes the farmer back a touch too.
    if (input.dashPressed() && p.dashCd <= 0) farmer.pushBack(2);

    player.update(dt, input, g.speed);
    flock.update(dt, p.x, p.y, g.speed);

    // Stomp shockwave: smashes pumpkins/crates nearby on landing. This
    // runs BEFORE the obstacle collisions, so a stomp that lands on a
    // crate smashes it instead of the crate hurting Tom.
    if (p.grounded && p.stomping === false && g.justStomped) {
      g.justStomped = false;
      const radius = PLAYER.stompRadius * (flock.perks.stompWide ? 1.5 : 1);
      for (const o of world.obstacles) {
        if (!o.smash || o.passed) continue;
        const sx = o.x - g.distPx;
        if (Math.abs(sx - p.x) < radius) smashObstacle(o, sx);
      }
      farmer.pushBack(6);
      audio.stomp(); g.shake = Math.max(g.shake, 8);
      burst(p.x, VIEW.groundY - 6, 12, '#c9a227');
    }
    if (p.stomping) g.justStomped = true;

    // Tractor in the market.
    if (g.tractorOn) {
      const ranOver = tractor.update(dt, p.dashT > 0, false, false);
      if (ranOver) hurtPlayer('tractor');
      if (Math.random() < dt * 2) audio.tractor();
    }

    // Hawk in the orchard.
    if (g.zone === 2) {
      g.hawkT -= dt;
      if (g.hawkT <= 0) { hawk.spawn(p.x); g.hawkT = 6.5; audio.hawk(); }
    }
    hawk.update(dt);
    const hb = hawk.hitBox();
    if (hb && !p.sliding && overlap(player.box(), hb)) hurtPlayer('hawk');

    // Dog in the woods.
    if (g.zone === 5) {
      g.dogT -= dt;
      if (g.dogT <= 0) { dog.spawn(VIEW.w + 80); g.dogT = 8; }
    }
    dog.update(dt, p.x);
    if (dog.d.active) {
      const db = { x: dog.d.x - 30, y: dog.d.y - 26, w: 60, h: 52 };
      if (overlap(player.box(), db)) hurtPlayer('dog');
    }

    // Springs: landing on one launches Tom to the high route.
    for (const s of world.springs) {
      const sx = s.x - g.distPx;
      if (Math.abs(sx - p.x) < 46 && p.grounded && p.y > VIEW.groundY - 90) {
        p.vy = -1080; p.grounded = false; p.jumps = 1; p.gliding = false;
        audio.spring(); burst(sx, VIEW.groundY - 10, 10, '#7fd4ff');
        addScore(50, sx, VIEW.groundY - 120, 'BOING!');
        bumpCombo();
      }
    }

    // Obstacles: collision + clear bonus.
    const px = g.distPx + p.x;
    for (const o of world.obstacles) {
      if (o.x < g.distPx - 200 || o.x > g.distPx + VIEW.w + 200) continue;
      if (o.passed) continue;
      const sx = o.x - g.distPx;
      if (sx < p.x - 90) { o.passed = true; bumpCombo(); addScore(10); continue; }
      const box = player.box();
      if (o.kind === 'gap') continue; // handled below
      let ob;
      if (o.kind === 'knife') {
        const down = Math.sin(g.time * 2.2 + (o.phase || 0)) > 0.2;
        if (!down) continue;
        ob = { x: sx, y: VIEW.groundY - 150, w: 60, h: 120 };
      } else if (o.top) {
        ob = { x: sx, y: VIEW.groundY - 170, w: o.w, h: 120 };
      } else {
        ob = { x: sx, y: VIEW.groundY - o.h, w: o.w, h: o.h };
      }
      if (overlap(box, ob)) {
        if (p.stomping && o.smash) {
          smashObstacle(o, sx);
        } else {
          hurtPlayer(o.kind);
          // Shove Tom past the thing he hit so one obstacle cannot hit twice.
          o.passed = true;
        }
      }
    }

    // Gaps: falling in costs a heart and a hop back to the bank.
    for (const gap of world.gaps) {
      if (gap.x < g.distPx - 100 || gap.x > g.distPx + VIEW.w) continue;
      const gx0 = gap.x - g.distPx, gx1 = gx0 + gap.w;
      if (p.grounded && p.x > gx0 + 10 && p.x < gx1 - 10) {
        hurtPlayer('creek');
        p.y = VIEW.groundY - p.h; p.vy = -500; p.grounded = false;
        g.distPx += gap.w; // stumble across to the far bank
      }
    }

    // Pickups.
    for (const pk of world.pickups) {
      if (pk.taken) continue;
      const sx = pk.x - g.distPx;
      if (sx < -80 || sx > VIEW.w + 80) continue;
      let pkx = sx, pky = pk.y;
      if (pk.kind === 'feather' && flock.perks.featherMagnet) pkx += (p.x - pkx) * 0.2;
      const dx = pkx - p.x, dy = pky - (p.y + 30);
      if (Math.abs(dx) < 52 && Math.abs(dy) < 62) {
        pk.taken = true;
        if (pk.kind === 'corn') {
          addScore(flock.perks.cornBonus ? 75 : 50, sx, pky); bumpCombo();
          farmer.pushBack(1.5); g.decoys = Math.min(2 + (flock.perks.cornBonus ? 1 : 0), g.decoys + 0); // corn feeds the decoy pouch slowly
          audio.coin();
        } else if (pk.kind === 'feather') {
          g.feathers = (g.feathers || 0) + 1;
          addScore(150, sx, pky, 'GOLDEN!'); bumpCombo();
          p.jumps = 0; p.dashCd = 0; p.glide = player.maxGlide();
          audio.feather(); burst(sx, pky, 16, '#ffd76a');
        } else if (pk.kind === 'pie') {
          g.hearts = Math.min(g.maxHearts, g.hearts + 1);
          addScore(100, sx, pky, '+1 LIFE'); audio.cage();
        } else if (pk.kind === 'shield') {
          p.shield = true;
          addScore(100, sx, pky, 'SHIELD!'); audio.feather();
        }
      }
    }

    // Cages: run into one to break it open.
    for (const cage of world.cages) {
      if (cage.rescued) continue;
      const sx = cage.x - g.distPx;
      if (Math.abs(sx - p.x) < 64 && p.grounded) {
        cage.rescued = true;
        const bird = flock.rescue(cage.zone);
        if (bird) {
          if (flock.count() === 7) { g.maxHearts = 4; g.hearts = Math.min(4, g.hearts + 1); }
          g.decoys = Math.min(3, g.decoys + 1);
        }
        addScore(300, sx, VIEW.groundY - 140, 'FREED!');
        bumpCombo();
        farmer.pushBack(10);
        g.slowmo = 0.55; g.flash = 0.35;
        audio.cage(); audio.gobble();
        burst(sx, VIEW.groundY - 80, 26, '#ffd76a');
        setBanner(`${FLOCK[cage.zone].name} is free!`, FLOCK[cage.zone].perk);
      }
    }

    // Finish line: the Freedom Gate at 3,200 m.
    if (g.distM >= RUN.lengthM) endRun(true, 'escaped');

    // Ambient particles + popups + shake decay.
    spawnAmbient(dt);
    if (params.get('trace') === '1') {
      window.__TRACE__.push({ m: Math.round(g.distM), y: Math.round(p.y), vy: Math.round(p.vy), j: p.jumps, h: g.hearts, d: Math.round(farmer.f.danger), z: g.zone, held: [...input.held].join('+'), sl: p.sliding });
      if (window.__TRACE__.length > 400) window.__TRACE__.shift();
    }
    g.particles = g.particles.filter((pt) => (pt.life -= dt) > 0);
    g.popups.forEach((pp) => { pp.t += dt; pp.y -= 34 * dt; });
    g.popups = g.popups.filter((pp) => pp.t < 1.1);
    g.shake = Math.max(0, g.shake - dt * 30);
    g.flash = Math.max(0, g.flash - dt);
    if (g.bannerT > 0) g.bannerT -= dt;
  }

  function smashObstacle(o, sx) {
    o.passed = true;
    addScore(100, sx, VIEW.groundY - 120, 'SMASH!');
    bumpCombo();
    burst(sx + 40, VIEW.groundY - 50, 16, '#ff7a1a');
    farmer.pushBack(3);
  }

  function overlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  // ---- render ----
  function render() {
    ctx.save();
    if (g.shake > 0) ctx.translate((Math.random() - 0.5) * g.shake, (Math.random() - 0.5) * g.shake);
    if (g.state === 'title') { drawTitle(ctx, g.time, g.best, g.unlocked, SEED); ctx.restore(); return; }
    if (g.state === 'intro') { drawIntro(ctx, g.introPanel, g.time); ctx.restore(); return; }
    if (g.state === 'end' && g.result) { drawEnd(ctx, g.result, g.best, g.unlocked, g.newEndings); ctx.restore(); return; }

    const z = g.zone;
    art.drawBackground(ctx, z, g.distPx, g.time);
    // Gaps cut into the ground.
    art.drawGround(ctx, z, g.distPx);
    for (const gap of world.gaps) {
      const gx = gap.x - g.distPx;
      if (gx < -220 || gx > VIEW.w + 20) continue;
      ctx.fillStyle = '#2fa8ff'; ctx.fillRect(gx, VIEW.groundY + 4, gap.w, VIEW.h - VIEW.groundY);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillRect(gx + 10, VIEW.groundY + 30, gap.w - 20, 4);
    }
    // Hide spots behind the runner.
    for (const h of world.hides) {
      const hx = h.x - g.distPx;
      if (hx < -200 || hx > VIEW.w + 20) continue;
      art.drawHideSpot(ctx, h, hx, VIEW.groundY);
      if (g.pokeWarn > 0 && g.hiding) {
        ctx.fillStyle = '#ff3b30'; ctx.font = '900 34px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('!', hx + 75, VIEW.groundY - 150);
      }
    }
    // Springs.
    for (const s of world.springs) {
      const sx = s.x - g.distPx;
      if (sx < -60 || sx > VIEW.w + 60) continue;
      ctx.fillStyle = '#e74c3c';
      ctx.beginPath(); ctx.ellipse(sx, VIEW.groundY - 8, 34, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7fd4ff'; ctx.beginPath(); ctx.ellipse(sx, VIEW.groundY - 14, 26, 7, 0, 0, Math.PI * 2); ctx.fill();
    }
    // Cages.
    for (const cage of world.cages) {
      if (cage.rescued) continue;
      const cx = cage.x - g.distPx;
      if (cx < -120 || cx > VIEW.w + 120) continue;
      art.drawCage(ctx, cx, VIEW.groundY, cage.zone, g.time);
    }
    // Pickups.
    for (const pk of world.pickups) {
      if (pk.taken) continue;
      const sx = pk.x - g.distPx;
      if (sx < -80 || sx > VIEW.w + 80) continue;
      art.drawPickup(ctx, pk, sx);
    }
    // Obstacles.
    for (const o of world.obstacles) {
      if (o.passed || o.kind === 'gap') continue;
      const sx = o.x - g.distPx;
      if (sx < -200 || sx > VIEW.w + 200) continue;
      art.drawObstacle(ctx, o, sx, VIEW.groundY, g.time);
    }
    // Hawk telegraph shadow, then the hawk.
    if (hawk.h.active && hawk.h.phase === 'telegraph') {
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath(); ctx.ellipse(hawk.h.shadowX, VIEW.groundY + 8, 60, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff3b30'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('⚠ HAWK!', hawk.h.shadowX, VIEW.groundY - 130);
    }
    if (hawk.h.active && hawk.h.phase === 'swoop') art.drawHawk(ctx, hawk.h.x, hawk.h.y);
    // Dog.
    if (dog.d.active) art.drawDog(ctx, dog.d.x, VIEW.groundY - 26, dog.d.state === 'sniff');
    // Tractor closing in from the left.
    if (g.tractorOn) {
      const tx = 40 - tractor.t.gapM * 2.2;
      if (tx > -220) art.drawTractor(ctx, tx, VIEW.groundY - 6, tractor.t.rumble);
      if (tractor.t.gapM < 26) {
        ctx.fillStyle = '#ff3b30'; ctx.font = '900 20px sans-serif'; ctx.textAlign = 'left';
        ctx.fillText(`🚜 TRACTOR ${Math.round(tractor.t.gapM)} m — DASH!`, 16, 160);
      }
    }
    // The farmer, when close enough to see.
    if (farmer.f.x > -160) {
      art.drawFarmer(ctx, Math.max(-60, farmer.f.x), VIEW.groundY - 66, farmer.f.state, g.time * 8);
      if (farmer.f.taunt) {
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.beginPath(); ctx.roundRect(Math.max(8, farmer.f.x - 30), VIEW.groundY - 210, 250, 34, 10); ctx.fill();
        ctx.fillStyle = '#c0392b'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'left';
        ctx.fillText(farmer.f.taunt, Math.max(16, farmer.f.x - 22), VIEW.groundY - 188);
      }
    }
    // The flock trailing Tom.
    for (const b of flock.birds) art.drawBird(ctx, b.x, b.y, b.icon);
    // Tom (hidden inside the hide spot when hiding).
    const p = player.p;
    const blink = p.invuln > 0 && Math.floor(g.time * 14) % 2 === 0;
    if (!g.hiding) {
      art.drawTurkey(ctx, p.x, p.y, { sliding: p.sliding, gliding: p.gliding, squash: p.squash, phase: p.runPhase, shield: p.shield, blink });
    } else {
      ctx.save(); ctx.globalAlpha = 0.85;
      art.drawTurkey(ctx, p.x, p.y + 18, { sliding: true, squash: 0.2, phase: 0 });
      ctx.restore();
    }
    // Particles.
    for (const pt of g.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.max);
      ctx.fillStyle = pt.color;
      if (pt.kind === 'fireflies') { ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill(); }
      else ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;
    // Score popups.
    ctx.textAlign = 'center';
    for (const pp of g.popups) {
      ctx.globalAlpha = 1 - pp.t;
      ctx.fillStyle = pp.color; ctx.font = '900 20px sans-serif';
      ctx.fillText(pp.text, pp.x, pp.y);
    }
    ctx.globalAlpha = 1;
    // Freedom Gate at the end.
    if (g.distM > RUN.lengthM - 120) {
      const gx = RUN.lengthM * PX_PER_M - g.distPx;
      ctx.fillStyle = '#8a5a2b'; ctx.fillRect(gx - 8, VIEW.groundY - 260, 16, 260); ctx.fillRect(gx + 120, VIEW.groundY - 260, 16, 260);
      ctx.fillStyle = '#ffd76a'; ctx.font = '900 30px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('FREEDOM GATE', gx + 56, VIEW.groundY - 270);
      ctx.fillStyle = '#ff5a2a';
      ctx.beginPath(); ctx.arc(gx + 56, VIEW.groundY - 200, 40, 0, Math.PI * 2); ctx.fill();
    }
    // Speed lines at high speed.
    if (g.speed > 540 && !g.hiding) {
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const ly = 120 + i * 80 + Math.random() * 20;
        ctx.beginPath(); ctx.moveTo(VIEW.w - 40, ly); ctx.lineTo(VIEW.w - 140 - Math.random() * 80, ly); ctx.stroke();
      }
    }
    drawHUD(ctx, {
      score: g.score, combo: g.combo,
      distM: g.distM, hearts: g.hearts, maxHearts: g.maxHearts, danger: farmer.f.danger,
      farmerGap: farmer.f.gapM, decoys: g.decoys, dashCd: p.dashCd, glide: p.glide / player.maxGlide(),
      zone: g.zone, birds: flock.count(), shield: p.shield,
    });
    if (g.banner && g.bannerT > 0) drawBanner(ctx, g.banner.text, g.banner.sub, Math.min(1, g.bannerT));
    if (g.flash > 0) { ctx.fillStyle = `rgba(255,215,106,${g.flash * 0.9})`; ctx.fillRect(0, 0, VIEW.w, VIEW.h); }
    if (g.paused) drawPause(ctx);
    ctx.restore();
  }

  // ---- main loop ----
  let last = performance.now();
  function frame(now) {
    let dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (g.slowmo > 0) { g.slowmo -= dt; dt *= 0.3; }
    dt *= TIME_SCALE;
    g.time += dt;

    if (input.mutePressed()) { g.muted = audio.toggleMute(); }
    if (input.pausePressed() && g.state === 'play') g.paused = !g.paused;

    if (g.state === 'title') {
      if (BOT_MODE) { g.state = 'intro'; g.introPanel = 0; }
      else if (input.anyKey || input.jumpPressed()) { input.anyKey = false; g.state = 'intro'; g.introPanel = 0; audio.unlock(); }
    } else if (g.state === 'intro') {
      if (BOT_MODE) { startRun(); }
      else if (input.jumpPressed() || input.anyKey) {
        input.anyKey = false;
        g.introPanel += 1;
        if (g.introPanel >= 3) startRun();
      }
    } else if (g.state === 'play') {
      if (!g.paused && !g.frozen) {
        // Substep so physics stays exact at high time scales. The bot
        // decides inside the substep loop too, so its reactions run at
        // 60 Hz of sim time instead of once per render frame — a frame
        // late at 30 fps used to be a fatal jump. Edge-triggered
        // presses are consumed by the substep that reads them.
        const n = Math.max(1, Math.ceil(dt / 0.0167));
        for (let i = 0; i < n; i++) {
          if (bot) bot.update(g, world, player, farmer, dog, hawk, tractor);
          updatePlay(dt / n);
          input.pressed.clear();
        }
      }
    } else if (g.state === 'end') {
      if (input.jumpPressed() || (input.pressed.has('KeyR'))) location.reload();
    }
    render();
    input.endFrame();
    requestAnimationFrame(frame);
  }

  // Screenshot staging: ?shot=start|play|market|end (+&seed=N).
  if (SHOT) stageShot(g, SHOT, { startRun, endRun, world, player, flock, farmer, tractor, setBanner, audio });
  requestAnimationFrame(frame);
}

document.addEventListener('DOMContentLoaded', startGame);
