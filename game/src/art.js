// All art for Gobble Rescue 2 is drawn in code: the turkey, the farmer,
// the farm threats, eight zone backdrops and the particles. No images,
// no network — every pixel comes from these functions.

import { ZONES, VIEW } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawBackground(ctx, zone, distPx, time) {
  const z = ZONES[zone];
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, z.sky[0]); g.addColorStop(1, z.sky[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  // Day-progress sun / moon: sunrise in the barnyard, moon in the woods,
  // dawn over the market and the river.
  const dayT = Math.min(1, distPx / (3200 * 40));
  const sx = 100 + dayT * 900, sy = 150 - Math.sin(dayT * Math.PI) * 60;
  ctx.save();
  ctx.fillStyle = zone === 5 ? '#f4ead0' : '#ffdf6b';
  ctx.beginPath(); ctx.arc(sx, sy, zone === 5 ? 34 : 44, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,223,107,0.25)';
  ctx.beginPath(); ctx.arc(sx, sy, 62, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Rolling hills, two parallax layers.
  for (let layer = 0; layer < 2; layer++) {
    ctx.fillStyle = layer === 0 ? z.grass : shade(z.grass, -18);
    ctx.beginPath(); ctx.moveTo(0, 520);
    const off = distPx * (0.12 + layer * 0.18);
    for (let x = 0; x <= VIEW.w; x += 20) {
      ctx.lineTo(x, 500 - layer * 34 + Math.sin((x + off) / 260) * 22);
    }
    ctx.lineTo(VIEW.w, VIEW.h); ctx.lineTo(0, VIEW.h); ctx.closePath(); ctx.fill();
  }

  // Zone silhouettes drifting past.
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = shade(z.ground, -30);
  const off = distPx * 0.45;
  for (let i = 0; i < 7; i++) {
    const tx = ((i * 260 - off) % 1560 + 1560) % 1560 - 140;
    const th = 90 + (i % 3) * 30;
    if (zone === 4) { // farmhouse chimneys in the kitchen zone
      ctx.fillRect(tx, 430 - th, 60, th);
      ctx.fillRect(tx + 12, 410 - th, 20, 26);
    } else if (zone === 6) { // market stalls
      ctx.fillRect(tx, 470 - th, 90, th);
      ctx.beginPath(); ctx.moveTo(tx - 8, 470 - th); ctx.lineTo(tx + 45, 500 - th); ctx.lineTo(tx + 98, 470 - th); ctx.closePath(); ctx.fill();
    } else { // trees
      ctx.beginPath(); ctx.arc(tx + 30, 440 - th, 42, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(tx + 22, 440 - th, 16, th);
    }
  }
  ctx.restore();
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const gg = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${gg},${b})`;
}

export function drawGround(ctx, zone, distPx) {
  const z = ZONES[zone];
  ctx.fillStyle = z.ground; ctx.fillRect(0, VIEW.groundY, VIEW.w, VIEW.h - VIEW.groundY);
  ctx.fillStyle = z.grass; ctx.fillRect(0, VIEW.groundY, VIEW.w, 14);
  // Dirt speckles scrolling with the world.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let i = 0; i < 40; i++) {
    const x = ((i * 173 - distPx) % 1400 + 1400) % 1400 - 60;
    ctx.fillRect(x, VIEW.groundY + 26 + (i % 5) * 18, 10, 5);
  }
}

export function drawTurkey(ctx, x, y, opts) {
  const { sliding, gliding, squash = 0, phase = 0, shield = false, blink = false, scale = 1 } = opts;
  if (blink) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * (1 + squash * 0.4), scale * (1 - squash * 0.4));
  const legSwing = sliding ? 0 : Math.sin(phase) * 7;
  // Legs
  ctx.strokeStyle = '#e8862a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-8, 46); ctx.lineTo(-8 + legSwing, 62); ctx.moveTo(8, 46); ctx.lineTo(8 - legSwing, 62); ctx.stroke();
  // Tail feathers fanned out
  const tailCols = ['#c0392b', '#e67e22', '#f1c40f', '#8e44ad', '#2980b9'];
  tailCols.forEach((c, i) => {
    ctx.save(); ctx.translate(-26, 6); ctx.rotate(-0.9 + i * 0.42);
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.ellipse(-16, 0, 20, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  });
  // Body
  ctx.fillStyle = '#a0522d';
  ctx.beginPath(); ctx.ellipse(0, 22, 30, 26, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c47a3d';
  ctx.beginPath(); ctx.ellipse(4, 28, 20, 17, 0, 0, Math.PI * 2); ctx.fill();
  // Wing (spread when gliding)
  ctx.fillStyle = '#7a3b1e';
  ctx.save(); ctx.translate(-6, 14);
  if (gliding) { ctx.rotate(-0.7); ctx.beginPath(); ctx.ellipse(-18, -6, 26, 9, 0, 0, Math.PI * 2); ctx.fill(); }
  else { ctx.beginPath(); ctx.ellipse(-12, 2, 16, 10, -0.4, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
  // Head + wattle + beak
  ctx.fillStyle = '#a0522d';
  ctx.beginPath(); ctx.arc(24, -8, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e74c3c'; ctx.beginPath(); ctx.ellipse(26, 6, 5, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f39c12';
  ctx.beginPath(); ctx.moveTo(36, -10); ctx.lineTo(50, -5); ctx.lineTo(36, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(28, -12, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(29.5, -12, 2.2, 0, Math.PI * 2); ctx.fill();
  // Pumpkin shield ring
  if (shield) {
    ctx.strokeStyle = 'rgba(255,150,30,0.9)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 12, 52, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

export function drawBird(ctx, x, y, icon, scale = 0.62) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.fillStyle = '#8d5a2b';
  ctx.beginPath(); ctx.ellipse(0, 18, 22, 18, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c0392b';
  ctx.beginPath(); ctx.ellipse(-18, 4, 12, 6, -0.7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8d5a2b'; ctx.beginPath(); ctx.arc(16, -4, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f39c12';
  ctx.beginPath(); ctx.moveTo(24, -6); ctx.lineTo(34, -3); ctx.lineTo(24, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(18, -7, 2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawFarmer(ctx, x, y, state, phase) {
  ctx.save(); ctx.translate(x, y);
  const bob = state === 'sprint' ? Math.abs(Math.sin(phase * 2)) * 6 : Math.sin(phase) * 2;
  ctx.translate(0, -bob);
  // Legs
  ctx.strokeStyle = '#3a2f28'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  const swing = state === 'sprint' ? Math.sin(phase * 2) * 12 : Math.sin(phase) * 5;
  ctx.beginPath(); ctx.moveTo(-8, 44); ctx.lineTo(-8 + swing, 66); ctx.moveTo(8, 44); ctx.lineTo(8 - swing, 66); ctx.stroke();
  // Overalls + shirt
  ctx.fillStyle = '#2e5fa3'; rr(ctx, -20, 2, 40, 48, 8); ctx.fill();
  ctx.fillStyle = '#e2574c'; rr(ctx, -20, -18, 40, 24, 8); ctx.fill();
  // Arms: one holds the lantern, one the carving knife
  ctx.strokeStyle = '#e2574c'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(16, -8); ctx.lineTo(34, 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-16, -8); ctx.lineTo(-32, 2); ctx.stroke();
  // Knife glint
  ctx.fillStyle = '#dfe6ea';
  ctx.beginPath(); ctx.moveTo(-32, 2); ctx.lineTo(-52, -14); ctx.lineTo(-46, -20); ctx.lineTo(-28, -6); ctx.closePath(); ctx.fill();
  // Lantern glow
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.arc(38, 12, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,215,106,0.25)';
  ctx.beginPath(); ctx.arc(38, 12, 20, 0, Math.PI * 2); ctx.fill();
  // Head, hat, beard, angry eyes
  ctx.fillStyle = '#f2c79b'; ctx.beginPath(); ctx.arc(0, -30, 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath(); ctx.ellipse(0, -44, 24, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(-14, -58, 28, 16);
  ctx.fillStyle = '#e8e8e8'; ctx.beginPath(); ctx.ellipse(0, -18, 12, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(-6, -32, 2.4, 0, Math.PI * 2); ctx.arc(6, -32, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#222'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-9, -38); ctx.lineTo(-3, -36); ctx.moveTo(9, -38); ctx.lineTo(3, -36); ctx.stroke();
  ctx.restore();
}

export function drawDog(ctx, x, y, sniffing) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#7a4a21';
  ctx.beginPath(); ctx.ellipse(0, 0, 34, 16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(32, -10, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5a3413';
  ctx.beginPath(); ctx.moveTo(24, -20); ctx.lineTo(28, -32); ctx.lineTo(32, -20); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(36, -20); ctx.lineTo(40, -32); ctx.lineTo(44, -20); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(38, -12, 2.5, 0, Math.PI * 2); ctx.fill();
  if (sniffing) {
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(52, -6, 6, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(60, -12, 4, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

export function drawHawk(ctx, x, y) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#4a3220';
  ctx.beginPath(); ctx.ellipse(0, 0, 30, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.rotate(-0.5); ctx.beginPath(); ctx.ellipse(-26, -8, 26, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  ctx.save(); ctx.rotate(0.5); ctx.beginPath(); ctx.ellipse(-26, 8, 26, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  ctx.fillStyle = '#f2c79b'; ctx.beginPath(); ctx.arc(28, -2, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f39c12'; ctx.beginPath(); ctx.moveTo(34, -4); ctx.lineTo(44, 0); ctx.lineTo(34, 2); ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function drawTractor(ctx, x, y, rumble) {
  ctx.save(); ctx.translate(x, y + Math.sin(rumble * 40) * 2);
  ctx.fillStyle = '#c0392b'; rr(ctx, -70, -70, 110, 60, 10); ctx.fill();
  ctx.fillStyle = '#e74c3c'; rr(ctx, 30, -110, 60, 100, 8); ctx.fill();
  ctx.fillStyle = '#bfe8ff'; rr(ctx, 38, -102, 44, 40, 6); ctx.fill();
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(-40, 0, 30, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(60, 0, 18, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#666';
  ctx.beginPath(); ctx.arc(-40, 0, 12, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(60, 0, 7, 0, Math.PI * 2); ctx.fill();
  // Farmer at the wheel
  ctx.fillStyle = '#f2c79b'; ctx.beginPath(); ctx.arc(60, -84, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a5a2b'; ctx.beginPath(); ctx.ellipse(60, -94, 18, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawObstacle(ctx, o, screenX, groundY, time) {
  const y = groundY;
  ctx.save();
  switch (o.kind) {
    case 'fence': {
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(screenX, y - 84, 8, 84); ctx.fillRect(screenX + 68, y - 84, 8, 84);
      ctx.fillRect(screenX - 6, y - 76, 88, 10); ctx.fillRect(screenX - 6, y - 44, 88, 10);
      break;
    }
    case 'bale': {
      ctx.fillStyle = '#d9a441'; ctx.beginPath(); ctx.arc(screenX + 55, y - 44, 44, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#b9822e'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(screenX + 55, y - 44, 30, 0, Math.PI * 2); ctx.stroke();
      break;
    }
    case 'scarecrow': {
      ctx.strokeStyle = '#6b4a2f'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(screenX + 42, y); ctx.lineTo(screenX + 42, y - 140); ctx.moveTo(screenX + 6, y - 110); ctx.lineTo(screenX + 78, y - 110); ctx.stroke();
      ctx.fillStyle = '#e2574c'; ctx.beginPath(); ctx.arc(screenX + 42, y - 148, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f2c230'; ctx.beginPath(); ctx.moveTo(screenX + 26, y - 156); ctx.lineTo(screenX + 58, y - 156); ctx.lineTo(screenX + 42, y - 172); ctx.closePath(); ctx.fill();
      break;
    }
    case 'pumpkin': {
      ctx.fillStyle = '#ff7a1a';
      ctx.beginPath(); ctx.ellipse(screenX + 42, y - 40, 42, 38, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#d35400'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(screenX + 42, y - 40, 26, 38, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#27ae60'; ctx.fillRect(screenX + 38, y - 84, 8, 14);
      ctx.fillStyle = '#222';
      ctx.beginPath(); ctx.moveTo(screenX + 28, y - 52); ctx.lineTo(screenX + 36, y - 44); ctx.lineTo(screenX + 44, y - 52); ctx.closePath(); ctx.fill();
      break;
    }
    case 'crate': {
      ctx.fillStyle = '#a0713d'; ctx.fillRect(screenX, y - 84, 84, 84);
      ctx.strokeStyle = '#7a5228'; ctx.lineWidth = 4; ctx.strokeRect(screenX, y - 84, 84, 84);
      ctx.beginPath(); ctx.moveTo(screenX, y - 84); ctx.lineTo(screenX + 84, y); ctx.moveTo(screenX + 84, y - 84); ctx.lineTo(screenX, y); ctx.stroke();
      break;
    }
    case 'oven': {
      ctx.fillStyle = '#3a3a3a'; rr(ctx, screenX, y - 150, 84, 150, 10); ctx.fill();
      ctx.fillStyle = '#ff5a2a';
      ctx.beginPath(); ctx.ellipse(screenX + 42, y - 96, 26, 34, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd76a'; ctx.beginPath(); ctx.ellipse(screenX + 42, y - 96, 16, 22, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#222'; ctx.fillRect(screenX + 10, y - 30, 64, 8);
      break;
    }
    case 'knife': {
      // Swings from the ceiling on a timer.
      const ang = Math.sin(time * 2.2 + (o.phase || 0)) * 0.9;
      ctx.save(); ctx.translate(screenX + 30, y - 210); ctx.rotate(ang);
      ctx.fillStyle = '#dfe6ea';
      ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(8, 0); ctx.lineTo(4, 150); ctx.lineTo(-4, 150); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8a5a2b'; ctx.fillRect(-10, -34, 20, 36);
      ctx.restore();
      ctx.fillStyle = '#5a3a22'; ctx.fillRect(screenX + 22, y - 244, 16, 8);
      break;
    }
    case 'stump': {
      ctx.fillStyle = '#6b4a2f'; ctx.fillRect(screenX, y - 84, 84, 84);
      ctx.fillStyle = '#a0713d'; ctx.beginPath(); ctx.ellipse(screenX + 42, y - 84, 42, 10, 0, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'log': {
      ctx.fillStyle = '#7a5228'; ctx.beginPath(); ctx.ellipse(screenX + 42, y - 40, 44, 40, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#a0713d'; ctx.beginPath(); ctx.ellipse(screenX + 42, y - 40, 30, 28, 0, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'branch': case 'stall': {
      // Overhang: slide under.
      if (o.kind === 'branch') {
        ctx.fillStyle = '#5da24a';
        ctx.beginPath(); ctx.ellipse(screenX + 55, y - 150, 70, 26, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#6b4a2f'; ctx.fillRect(screenX, y - 130, 110, 10);
        // Hanging vines reach down to the slide line so the branch
        // reads as low as its collision box.
        ctx.strokeStyle = '#3f7a2e'; ctx.lineWidth = 5;
        for (let i = 0; i < 5; i++) {
          const vx = screenX + 14 + i * 22;
          ctx.beginPath(); ctx.moveTo(vx, y - 128); ctx.lineTo(vx + 4, y - 44); ctx.stroke();
        }
        ctx.fillStyle = '#e2574c';
        ctx.beginPath(); ctx.arc(screenX + 30, y - 52, 6, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(screenX + 80, y - 48, 6, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = '#ff4d6d';
        ctx.beginPath(); ctx.moveTo(screenX - 6, y - 118); ctx.lineTo(screenX + 116, y - 118); ctx.lineTo(screenX + 104, y - 96); ctx.lineTo(screenX + 6, y - 96); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillRect(screenX + 20, y - 118, 14, 22); ctx.fillRect(screenX + 52, y - 118, 14, 22); ctx.fillRect(screenX + 84, y - 118, 14, 22);
        ctx.fillStyle = '#6b4a2f'; ctx.fillRect(screenX + 2, y - 96, 8, 96); ctx.fillRect(screenX + 100, y - 96, 8, 96);
        // Hanging market banner in the middle, down to the slide line.
        ctx.fillStyle = '#ffd76a'; ctx.fillRect(screenX + 42, y - 96, 26, 56);
        ctx.fillStyle = '#c0392b'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('SALE', screenX + 55, y - 66);
      }
      break;
    }
    default: break;
  }
  ctx.restore();
}

export function drawPickup(ctx, pk, screenX, magnetX = null) {
  let x = screenX, y = pk.y;
  if (magnetX !== null && pk.kind === 'feather') x += (magnetX - x) * 0.25;
  ctx.save();
  if (pk.kind === 'corn') {
    ctx.fillStyle = '#f2c230';
    ctx.beginPath(); ctx.ellipse(x, y, 12, 20, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2f9e44';
    ctx.beginPath(); ctx.moveTo(x - 10, y + 14); ctx.lineTo(x - 18, y + 30); ctx.lineTo(x - 2, y + 22); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + 10, y + 14); ctx.lineTo(x + 18, y + 30); ctx.lineTo(x + 2, y + 22); ctx.closePath(); ctx.fill();
  } else if (pk.kind === 'feather') {
    const bob = Math.sin(performance.now() / 300 + x) * 5;
    ctx.translate(0, bob);
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath(); ctx.ellipse(x, y, 10, 26, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e8a91c'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - 8, y + 20); ctx.lineTo(x + 8, y - 20); ctx.stroke();
    ctx.fillStyle = 'rgba(255,215,106,0.3)';
    ctx.beginPath(); ctx.arc(x, y, 34, 0, Math.PI * 2); ctx.fill();
  } else if (pk.kind === 'pie') {
    ctx.fillStyle = '#d35400';
    ctx.beginPath(); ctx.moveTo(x - 22, y + 12); ctx.lineTo(x + 22, y + 12); ctx.lineTo(x, y - 20); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f5d76e'; ctx.beginPath(); ctx.arc(x, y + 2, 7, 0, Math.PI * 2); ctx.fill();
  } else if (pk.kind === 'shield') {
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath(); ctx.ellipse(x, y, 18, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#27ae60'; ctx.fillRect(x - 3, y - 26, 6, 10);
    ctx.strokeStyle = 'rgba(255,150,30,0.8)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, 28, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

export function drawCage(ctx, x, groundY, zone, time) {
  ctx.save(); ctx.translate(x, groundY);
  ctx.fillStyle = '#8a8a8a';
  for (let i = -2; i <= 2; i++) ctx.fillRect(i * 18 - 3, -110, 6, 110);
  ctx.fillRect(-48, -110, 96, 6); ctx.fillRect(-48, -6, 96, 6);
  ctx.fillStyle = '#5a5a5a'; ctx.fillRect(-48, -116, 96, 8);
  // The friend inside, hopping to be noticed.
  const hop = Math.abs(Math.sin(time * 3 + zone)) * 8;
  ctx.translate(0, -hop);
  ctx.fillStyle = '#c47a3d';
  ctx.beginPath(); ctx.ellipse(0, -34, 20, 16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c47a3d'; ctx.beginPath(); ctx.arc(14, -52, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f39c12'; ctx.beginPath(); ctx.moveTo(22, -54); ctx.lineTo(30, -51); ctx.lineTo(22, -48); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(16, -55, 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(17, -55, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // "FREE ME!" bubble
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  rr(ctx, x - 46, groundY - 168, 92, 30, 10); ctx.fill();
  ctx.fillStyle = '#c0392b'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('FREE ME!', x, groundY - 147);
  ctx.restore();
}

export function drawHideSpot(ctx, h, screenX, groundY) {
  ctx.save();
  if (h.kind === 'hay') {
    ctx.fillStyle = '#d9a441';
    ctx.beginPath(); ctx.ellipse(screenX + 75, groundY - 46, 78, 48, 0, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#b9822e'; ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(screenX + 75 + i * 26, groundY - 90); ctx.lineTo(screenX + 75 + i * 20, groundY - 30); ctx.stroke();
    }
  } else if (h.kind === 'bush') {
    ctx.fillStyle = '#2f7a33';
    ctx.beginPath(); ctx.arc(screenX + 40, groundY - 40, 42, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(screenX + 95, groundY - 44, 46, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(screenX + 68, groundY - 66, 40, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e2574c';
    ctx.beginPath(); ctx.arc(screenX + 52, groundY - 58, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(screenX + 96, groundY - 48, 6, 0, Math.PI * 2); ctx.fill();
  } else if (h.kind === 'sack') {
    ctx.fillStyle = '#e8dcc0';
    ctx.beginPath(); ctx.ellipse(screenX + 75, groundY - 44, 62, 48, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c9b48a'; ctx.fillRect(screenX + 52, groundY - 96, 46, 14);
    ctx.fillStyle = '#8a6a4a'; ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('FLOUR', screenX + 75, groundY - 38);
  } else if (h.kind === 'stall') {
    ctx.fillStyle = '#a8875a'; ctx.fillRect(screenX + 10, groundY - 70, 130, 70);
    ctx.fillStyle = '#ff4d6d';
    ctx.beginPath(); ctx.moveTo(screenX, groundY - 70); ctx.lineTo(screenX + 150, groundY - 70); ctx.lineTo(screenX + 136, groundY - 46); ctx.lineTo(screenX + 14, groundY - 46); ctx.closePath(); ctx.fill();
  } else { // reeds
    ctx.strokeStyle = '#4a7a3a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const rx = screenX + 12 + i * 16;
      ctx.beginPath(); ctx.moveTo(rx, groundY); ctx.quadraticCurveTo(rx + 8, groundY - 60, rx + (i % 2 ? 14 : -4), groundY - 108); ctx.stroke();
    }
  }
  ctx.restore();
  // "HOLD ↓ TO HIDE" hint
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, screenX + 18, groundY - 132, 114, 22, 8); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('HOLD ↓ TO HIDE', screenX + 75, groundY - 117);
  ctx.restore();
}
