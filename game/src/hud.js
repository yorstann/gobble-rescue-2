// Menus and HUD for Gobble Rescue 2, all drawn on the canvas so the
// screenshots show the real game: title with the flock running, the
// three-panel intro story, zone banners, the day-progress bar and the
// end screen with its endings gallery.

import { VIEW, ZONES, FLOCK, ENDINGS, RUN } from './config.js';
import { drawTurkey, drawBird, drawBackground, drawGround } from './art.js';

function panel(ctx, x, y, w, h, alpha = 0.88) {
  ctx.save();
  ctx.fillStyle = `rgba(30,18,8,${alpha})`;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,106,0.7)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.stroke();
  ctx.restore();
}

export function drawTitle(ctx, time, best, unlocked, seed) {
  drawBackground(ctx, 0, time * 60, time);
  drawGround(ctx, 0, time * 60);
  // The flock runs across the title.
  for (let i = 0; i < 4; i++) {
    const bx = ((time * 160 + i * 260) % 1500) - 110;
    drawBird(ctx, bx, VIEW.groundY - 46, '', 0.8);
  }
  drawTurkey(ctx, 1060, VIEW.groundY - 170, { phase: time * 10, squash: Math.sin(time * 10) * 0.08, scale: 1.35 });

  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 10;
  ctx.font = '900 64px sans-serif';
  ctx.fillText('GOBBLE RESCUE 2', VIEW.w / 2, 130);
  ctx.font = '900 30px sans-serif';
  ctx.fillStyle = '#ffd76a';
  ctx.fillText('— FLOCK UNITED —', VIEW.w / 2, 172);
  ctx.shadowBlur = 0;
  ctx.font = '20px sans-serif'; ctx.fillStyle = '#fff';
  ctx.fillText('Tom is running from Thanksgiving dinner — and this time,', VIEW.w / 2, 216);
  ctx.fillText('nobody gets left behind. Eight friends. Eight cages. One flock.', VIEW.w / 2, 244);
  ctx.restore();

  panel(ctx, VIEW.w / 2 - 330, 280, 660, 118);
  ctx.save(); ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText('SPACE / ↑ / TAP — jump & double jump    ↓ — slide / stomp', VIEW.w / 2, 312);
  ctx.fillText('Hold SPACE in the air — glide    SHIFT — dash    C — corn decoy', VIEW.w / 2, 340);
  ctx.fillText('Hold ↓ in a haystack to hide    Smash pumpkins with a stomp', VIEW.w / 2, 368);
  ctx.font = 'bold 22px sans-serif'; ctx.fillStyle = '#ffd76a';
  const blink = Math.sin(time * 4) > -0.2;
  if (blink) ctx.fillText('PRESS SPACE OR CLICK TO RUN', VIEW.w / 2, 436);
  ctx.restore();

  // Endings gallery.
  panel(ctx, 60, 480, 1160, 150);
  ctx.save(); ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 17px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('ENDINGS GALLERY — unlock them all:', 84, 508);
  ctx.font = '15px sans-serif'; ctx.fillStyle = '#fff';
  ENDINGS.forEach((e, i) => {
    const col = i % 4, row = (i / 4) | 0;
    const x = 84 + col * 290, y = 538 + row * 28;
    const got = unlocked.includes(e.id);
    ctx.fillStyle = got ? '#ffd76a' : 'rgba(255,255,255,0.45)';
    ctx.fillText((got ? '★ ' : '☆ ') + e.title, x, y);
  });
  ctx.fillStyle = '#fff'; ctx.font = 'bold 16px sans-serif';
  ctx.fillText(`Best score: ${best.score.toLocaleString()}   •   Best flock: ${best.birds}/8 birds   •   Best feathers: ${best.feathers}/8`, 84, 606);
  ctx.restore();
}

export function drawIntro(ctx, panelIdx, time) {
  ctx.save();
  ctx.fillStyle = '#1d1208'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  const panels = [
    { big: '🦃', title: 'The farmer sharpened his knife…', sub: 'Thanksgiving is tomorrow. The oven is already warm.' },
    { big: '🔒', title: 'Eight friends are locked in cages…', sub: 'From the barnyard to the river, one in every zone.' },
    { big: '💨', title: 'RUN!', sub: 'Break every cage. Bring the whole flock home.' },
  ];
  const p = panels[panelIdx];
  ctx.font = '90px sans-serif';
  ctx.fillText(p.big, VIEW.w / 2, 260);
  ctx.fillStyle = '#ffd76a'; ctx.font = '900 44px sans-serif';
  ctx.fillText(p.title, VIEW.w / 2, 360);
  ctx.fillStyle = '#fff'; ctx.font = '24px sans-serif';
  ctx.fillText(p.sub, VIEW.w / 2, 410);
  ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.font = '18px sans-serif';
  const dots = panels.map((_, i) => (i === panelIdx ? '●' : '○')).join('  ');
  ctx.fillText(dots, VIEW.w / 2, 480);
  if (Math.sin(time * 4) > -0.2) {
    ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 20px sans-serif';
    ctx.fillText('SPACE / CLICK — continue', VIEW.w / 2, 540);
  }
  ctx.restore();
}

export function drawHUD(ctx, g) {
  const { score, combo, distM, hearts, maxHearts, danger, farmerGap, decoys, dashCd, glide, zone, birds, shield } = g;
  ctx.save();
  // Top bar.
  panel(ctx, 16, 12, 560, 86, 0.72);
  ctx.fillStyle = '#fff'; ctx.textAlign = 'left';
  ctx.font = '900 30px sans-serif';
  ctx.fillText(`SCORE ${score.toLocaleString()}`, 32, 48);
  ctx.font = 'bold 17px sans-serif'; ctx.fillStyle = '#ffd76a';
  ctx.fillText(`${Math.floor(distM)} m  •  ${ZONES[zone].name}`, 32, 74);
  if (combo >= 3) {
    const mult = Math.min(4, 1 + Math.floor(combo / 5));
    ctx.fillStyle = mult >= 4 ? '#ff5a2a' : '#ffd76a';
    ctx.font = '900 30px sans-serif'; ctx.textAlign = 'right';
    ctx.fillText(`COMBO ×${mult}`, 560, 50);
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(`${combo} in a row`, 560, 72);
  }
  // Hearts.
  ctx.textAlign = 'left'; ctx.font = '26px sans-serif';
  let heartsStr = '';
  for (let i = 0; i < maxHearts; i++) heartsStr += i < hearts ? '❤️' : '🖤';
  ctx.fillText(heartsStr, 32, 122);
  if (shield) ctx.fillText('🛡️', 32 + maxHearts * 30, 122);
  // Danger bar.
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.roundRect(596, 20, 260, 26, 8); ctx.fill();
  ctx.fillStyle = danger > 75 ? '#ff3b30' : danger > 45 ? '#ff9500' : '#ffd76a';
  ctx.beginPath(); ctx.roundRect(596, 20, 260 * (danger / 100), 26, 8); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`⚠️ FARMER ${Math.max(1, Math.round(farmerGap))} m — DANGER ${Math.round(danger)}%`, 596, 64);
  // Dash / glide / decoy meters.
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.roundRect(596, 72, 260, 12, 6); ctx.fill();
  ctx.fillStyle = '#7fd4ff'; ctx.beginPath(); ctx.roundRect(596, 72, 260 * (1 - dashCd / 2.6), 12, 6); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '13px sans-serif';
  ctx.fillText(`DASH ${dashCd <= 0 ? 'READY' : '…'}   GLIDE ${Math.round(glide * 100)}%   🌽 ×${decoys}`, 596, 104);
  // Day-progress bar: sun → moon → dawn.
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.roundRect(880, 20, 384, 22, 10); ctx.fill();
  const prog = Math.min(1, distM / RUN.lengthM);
  const dg = ctx.createLinearGradient(880, 0, 1264, 0);
  dg.addColorStop(0, '#ffdf6b'); dg.addColorStop(0.6, '#2c4a6b'); dg.addColorStop(1, '#ff9e57');
  ctx.fillStyle = dg; ctx.beginPath(); ctx.roundRect(880, 20, 384 * prog, 22, 10); ctx.fill();
  ctx.font = '16px sans-serif'; ctx.fillText('🌅', 880 + 384 * prog - 8, 40);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 13px sans-serif';
  ctx.fillText('DAWN', 880, 60); ctx.textAlign = 'right'; ctx.fillText('FREEDOM', 1264, 60); ctx.textAlign = 'left';
  // Flock icons.
  ctx.font = '22px sans-serif';
  FLOCK.forEach((b, i) => {
    ctx.globalAlpha = i < birds ? 1 : 0.28;
    ctx.fillText(b.icon, 880 + i * 34, 92);
  });
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#fff'; ctx.font = 'bold 14px sans-serif';
  ctx.fillText(`FLOCK ${birds}/8`, 1150, 90);
  ctx.restore();
}

export function drawBanner(ctx, text, sub, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(30,18,8,0.8)';
  ctx.beginPath(); ctx.roundRect(VIEW.w / 2 - 340, 150, 680, 96, 16); ctx.fill();
  ctx.fillStyle = '#ffd76a'; ctx.font = '900 40px sans-serif';
  ctx.fillText(text, VIEW.w / 2, 196);
  ctx.fillStyle = '#fff'; ctx.font = '20px sans-serif';
  ctx.fillText(sub, VIEW.w / 2, 228);
  ctx.restore();
}

export function drawEnd(ctx, result, best, unlocked, newEndings) {
  ctx.save();
  ctx.fillStyle = 'rgba(20,12,4,0.82)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  const escaped = result.escaped;
  ctx.fillStyle = escaped ? '#ffd76a' : '#ff6b5e';
  ctx.font = '900 56px sans-serif';
  ctx.fillText(escaped ? 'FREEDOM!' : 'CAUGHT!', VIEW.w / 2, 110);
  ctx.fillStyle = '#fff'; ctx.font = '22px sans-serif';
  ctx.fillText(escaped ? 'Tom and the flock made it past the river.' : 'The farmer got Tom… this time. The flock waits.', VIEW.w / 2, 150);

  panel(ctx, VIEW.w / 2 - 360, 180, 720, 200);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 24px sans-serif';
  ctx.fillText(`Score  ${result.score.toLocaleString()}    •    Distance  ${Math.floor(result.distM)} m`, VIEW.w / 2, 224);
  ctx.fillText(`Birds rescued  ${result.birds}/8    •    Golden feathers  ${result.feathers}/8`, VIEW.w / 2, 260);
  ctx.fillText(`Time  ${fmtTime(result.timeS)}    •    Best combo  ×${result.bestCombo}`, VIEW.w / 2, 296);
  ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`Best score: ${best.score.toLocaleString()}`, VIEW.w / 2, 336);

  // Endings earned this run.
  ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 22px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('ENDINGS EARNED', VIEW.w / 2 - 360, 420);
  ctx.font = '19px sans-serif'; ctx.fillStyle = '#fff';
  result.endings.forEach((e, i) => {
    const isNew = newEndings.includes(e.id);
    ctx.fillStyle = isNew ? '#ffd76a' : '#fff';
    ctx.fillText(`${isNew ? '★ NEW! ' : '★ '}${e.title} — ${e.text}`, VIEW.w / 2 - 360, 450 + i * 28);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff'; ctx.font = 'bold 20px sans-serif';
  if (Math.sin(performance.now() / 300) > -0.3) ctx.fillText('PRESS R OR CLICK — RUN AGAIN', VIEW.w / 2, 640);
  ctx.font = '16px sans-serif'; ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText('Tip: rescue all 8 birds + all 8 feathers under 5:00 for the secret Feast Crasher ending.', VIEW.w / 2, 676);
  ctx.restore();
}

export function drawPause(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(20,12,4,0.7)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
  ctx.font = '900 48px sans-serif'; ctx.fillText('PAUSED', VIEW.w / 2, 330);
  ctx.font = '20px sans-serif'; ctx.fillText('P / ESC — resume    •    M — mute', VIEW.w / 2, 380);
  ctx.restore();
}

export function fmtTime(s) {
  const m = Math.floor(s / 60), ss = Math.floor(s % 60);
  return `${m}:${String(ss).padStart(2, '0')}`;
}
