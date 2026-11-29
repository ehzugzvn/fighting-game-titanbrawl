// Every pixel of Titan Brawl: the sunset colosseum, the fighters, the hazard,
// the hit sparks and the HUD. Fighters are drawn as vector bodies — torso,
// head, limbs — posed by their state, so a jab, a block and a KO all read at
// a glance, even when the contact sheet shrinks the frame.
import { FIELD, HAZARD, PALETTE, FONT } from './config.js';
import { SCREEN_TITLE } from './combat.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, back) {
  ctx.fillStyle = back;
  rr(ctx, x, y, w, h, h / 2);
  ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = fill;
    rr(ctx, x, y, w * Math.max(0, Math.min(1, frac)), h, h / 2);
    ctx.fill();
  }
}

/** Draw the sunset colosseum behind the fight. */
function drawArena(ctx, m) {
  const W = FIELD.width;
  const H = FIELD.height;
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.55, PALETTE.skyMid);
  sky.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, FIELD.groundY + 2);

  // Low sun with a halo, dead centre behind the hazard.
  const glow = ctx.createRadialGradient(640, 300, 10, 640, 300, 260);
  glow.addColorStop(0, PALETTE.sunGlow);
  glow.addColorStop(0.4, 'rgba(255, 158, 79, 0.45)');
  glow.addColorStop(1, 'rgba(255, 158, 79, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(360, 20, 560, 560);
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath();
  ctx.arc(640, 300, 62, 0, Math.PI * 2);
  ctx.fill();

  // Colosseum ring: arches and columns silhouetted against the sky.
  ctx.fillStyle = PALETTE.crowd;
  ctx.fillRect(0, 430, W, 90);
  for (let x = 30; x < W; x += 118) {
    ctx.beginPath();
    ctx.arc(x + 40, 470, 26, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(x + 14, 470, 52, 50);
  }
  ctx.fillStyle = PALETTE.columnDark;
  for (let x = 0; x < W; x += 118) {
    ctx.fillRect(x, 400, 16, 120);
    ctx.fillRect(x - 4, 392, 24, 12);
  }
  // The crowd: a restless row of heads above the arches.
  ctx.fillStyle = '#1a1226';
  for (let x = 8; x < W; x += 26) {
    const bob = Math.sin((x + m.time * 40) * 0.05) * 2;
    ctx.beginPath();
    ctx.arc(x, 424 + bob, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Arena floor: warm stone with a glowing centre line.
  const floor = ctx.createLinearGradient(0, FIELD.groundY, 0, H);
  floor.addColorStop(0, PALETTE.floor);
  floor.addColorStop(1, '#2e1d14');
  ctx.fillStyle = floor;
  ctx.fillRect(0, FIELD.groundY, W, H - FIELD.groundY);
  ctx.strokeStyle = PALETTE.floorLine;
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY + 18 + i * 20);
    ctx.lineTo(W, FIELD.groundY + 18 + i * 20);
    ctx.stroke();
  }
  ctx.strokeStyle = PALETTE.floorGlow;
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.5;
  ctx.beginPath();
  ctx.moveTo(0, FIELD.groundY + 4);
  ctx.lineTo(W, FIELD.groundY + 4);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/** The obelisk: standing, toppling, or lying in rubble. */
function drawHazard(ctx, m) {
  const hz = m.hazard;
  const baseX = HAZARD.x;
  const baseY = FIELD.groundY;
  ctx.save();
  if (hz.state === 'standing') {
    ctx.translate(baseX, baseY);
    ctx.fillStyle = '#3a2a1c';
    ctx.beginPath();
    ctx.ellipse(0, 2, 52, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    const grad = ctx.createLinearGradient(-26, 0, 26, 0);
    grad.addColorStop(0, '#6b543a');
    grad.addColorStop(0.5, '#a8895f');
    grad.addColorStop(1, '#5d4830');
    ctx.fillStyle = grad;
    ctx.fillRect(-26, -HAZARD.height, 52, HAZARD.height);
    ctx.fillStyle = '#8a6f4d';
    ctx.fillRect(-30, -HAZARD.height - 8, 60, 14);
    ctx.fillRect(-30, -14, 60, 14);
    ctx.fillStyle = '#d8c49a';
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('HAZARD', 0, -HAZARD.height - 18);
    // Cracks show how much punishment it has taken.
    if (hz.hp < HAZARD.hp) {
      ctx.strokeStyle = '#2e1d14';
      ctx.lineWidth = 2;
      const cracks = Math.round((1 - hz.hp / HAZARD.hp) * 4);
      for (let i = 0; i < cracks; i += 1) {
        ctx.beginPath();
        ctx.moveTo(-14 + i * 9, -HAZARD.height + 30 + i * 22);
        ctx.lineTo(-2 + i * 7, -HAZARD.height + 52 + i * 22);
        ctx.stroke();
      }
    }
  } else {
    // Falling or fallen: rotate the pillar around its base.
    ctx.translate(baseX, baseY);
    ctx.rotate(hz.angle);
    const grad = ctx.createLinearGradient(-26, 0, 26, 0);
    grad.addColorStop(0, '#6b543a');
    grad.addColorStop(0.5, '#a8895f');
    grad.addColorStop(1, '#5d4830');
    ctx.fillStyle = grad;
    ctx.fillRect(-26, -HAZARD.height, 52, HAZARD.height);
    ctx.fillStyle = '#8a6f4d';
    ctx.fillRect(-30, -HAZARD.height - 8, 60, 14);
    ctx.fillRect(-30, -14, 60, 14);
  }
  ctx.restore();
  if (hz.state === 'fallen') {
    ctx.fillStyle = '#6b543a';
    const dx = hz.fallDir;
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.arc(baseX + dx * (150 + i * 26), baseY - 4 - (i % 2) * 6, 9 - i, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** One fighter, posed by state: idle sway, walk cycle, crouch, block, the
 * reach of a strike, the sprawl of a KO. The two archetypes read apart in
 * silhouette — the striker lean and low, the grappler tall and broad. */
function drawFighter(ctx, f, m) {
  const a = f.arch;
  const flash = f.flashT > 0;
  const crouch = f.state === 'crouch' || f.state === 'block';
  const h = crouch ? f.height * 0.62 : f.height;
  const topY = f.y - h;
  const cx = f.x;
  const dir = f.facing;
  const scale = f.height / 148;

  // Ground shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, FIELD.groundY + 8, f.width * 0.75, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(cx, f.y);
  ctx.scale(dir * scale, scale);

  const body = flash ? '#ffffff' : a.body;
  const trim = flash ? '#ffffff' : a.trim;
  const skin = a.skin;
  const dark = flash ? '#dddddd' : a.dark;

  if (f.state === 'ko') {
    // Flat on the floor, arms out, stars circling.
    ctx.rotate(dir * 0.06);
    ctx.fillStyle = body;
    rr(ctx, -52, -26, 104, 26, 12);
    ctx.fill();
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(-62, -14, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = trim;
    ctx.fillRect(-76, -22, 26, 6);
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      const ang = m.time * 3 + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(-62 + Math.cos(ang) * 22, -34 + Math.sin(ang) * 8, 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  const bob = f.state === 'walk' ? Math.abs(Math.sin(f.walkPhase)) * 4 : Math.sin(m.time * 2.2) * 2;
  const legSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 22 : 0;
  const crouchDrop = crouch ? 34 : 0;

  // Legs.
  ctx.strokeStyle = dark;
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -52 + crouchDrop);
  ctx.lineTo(-14 - legSwing, 0);
  ctx.moveTo(6, -52 + crouchDrop);
  ctx.lineTo(16 + legSwing, 0);
  ctx.stroke();
  // Boots.
  ctx.fillStyle = '#241a12';
  ctx.fillRect(-24 - legSwing, -8, 22, 9);
  ctx.fillRect(8 + legSwing, -8, 22, 9);

  // Torso: a broad chest plate with a belt.
  ctx.fillStyle = body;
  rr(ctx, -24, -108 + crouchDrop - bob, 48, 62, 14);
  ctx.fill();
  ctx.fillStyle = trim;
  ctx.fillRect(-24, -56 + crouchDrop - bob, 48, 8);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(-24, -108 + crouchDrop - bob, 10, 62);

  // Head with a headband and a determined brow.
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(4, -126 + crouchDrop - bob, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = trim;
  ctx.fillRect(-14, -140 + crouchDrop - bob, 38, 7);
  ctx.fillRect(36, -140 + crouchDrop - bob, 14, 5);
  ctx.fillStyle = '#1a1226';
  ctx.fillRect(12, -128 + crouchDrop - bob, 6, 4);

  // Arms: posed by state.
  ctx.strokeStyle = skin;
  ctx.lineWidth = 11;
  if (f.state === 'attack' || f.state === 'special') {
    if (f.state === 'special' && f.archKey === 'grappler') {
      // Titan Slam: both fists driven down at the floor, not a punch.
      const armY = -88 + crouchDrop - bob;
      ctx.beginPath();
      ctx.moveTo(10, armY);
      ctx.lineTo(38, -46);
      ctx.moveTo(-8, -84 + crouchDrop - bob);
      ctx.lineTo(22, -44);
      ctx.stroke();
      ctx.fillStyle = trim;
      ctx.beginPath();
      ctx.arc(40, -44, 10, 0, Math.PI * 2);
      ctx.arc(24, -42, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = skin;
      ctx.beginPath();
      ctx.moveTo(-8, -84 + crouchDrop - bob);
      ctx.lineTo(4, -104 + crouchDrop - bob);
      ctx.stroke();
    } else {
      // The striking arm reaches out; the other guards the chin.
      const reach = f.move ? 34 + f.move.range * 0.62 : 60;
      const armY = -88 + crouchDrop - bob;
      ctx.beginPath();
      ctx.moveTo(10, armY);
      ctx.lineTo(reach, armY - 4);
      ctx.stroke();
      ctx.fillStyle = trim;
      ctx.beginPath();
      ctx.arc(reach + 6, armY - 4, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = skin;
      ctx.beginPath();
      ctx.moveTo(-8, -84 + crouchDrop - bob);
      ctx.lineTo(4, -104 + crouchDrop - bob);
      ctx.stroke();
    }
  } else if (f.state === 'block' || f.state === 'blockstun') {
    // Both forearms up in front of the face.
    ctx.beginPath();
    ctx.moveTo(-6, -88 + crouchDrop - bob);
    ctx.lineTo(22, -112 + crouchDrop - bob);
    ctx.moveTo(8, -80 + crouchDrop - bob);
    ctx.lineTo(26, -96 + crouchDrop - bob);
    ctx.stroke();
    if (f.state === 'block') {
      ctx.strokeStyle = 'rgba(159, 216, 255, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(34, -96 + crouchDrop - bob, 26, -1.2, 1.2);
      ctx.stroke();
    }
  } else if (f.state === 'grab') {
    ctx.beginPath();
    ctx.moveTo(10, -88 + crouchDrop - bob);
    ctx.lineTo(52, -80 + crouchDrop - bob);
    ctx.moveTo(-8, -84 + crouchDrop - bob);
    ctx.lineTo(40, -72 + crouchDrop - bob);
    ctx.stroke();
  } else if (f.state === 'hit' || f.state === 'grabbed') {
    // Flung back, arms windmilling.
    ctx.beginPath();
    ctx.moveTo(-6, -88 + crouchDrop - bob);
    ctx.lineTo(-30, -118 + crouchDrop - bob);
    ctx.moveTo(8, -84 + crouchDrop - bob);
    ctx.lineTo(30, -116 + crouchDrop - bob);
    ctx.stroke();
  } else if (f.state === 'win') {
    // Fist raised to the crowd.
    ctx.beginPath();
    ctx.moveTo(10, -88 - bob);
    ctx.lineTo(22, -138 - bob);
    ctx.moveTo(-8, -84 - bob);
    ctx.lineTo(-18, -60 - bob);
    ctx.stroke();
    ctx.fillStyle = trim;
    ctx.beginPath();
    ctx.arc(23, -140 - bob, 10, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Guard: fists up, ready.
    ctx.beginPath();
    ctx.moveTo(10, -88 + crouchDrop - bob);
    ctx.lineTo(26, -98 + crouchDrop - bob);
    ctx.moveTo(-8, -84 + crouchDrop - bob);
    ctx.lineTo(6, -100 + crouchDrop - bob);
    ctx.stroke();
  }

  // The grappler's shoulder pads and the striker's lightning sash.
  if (f.archKey === 'grappler') {
    ctx.fillStyle = trim;
    ctx.beginPath();
    ctx.arc(-18, -102 + crouchDrop - bob, 11, 0, Math.PI * 2);
    ctx.arc(18, -102 + crouchDrop - bob, 11, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = trim;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-22, -104 + crouchDrop - bob);
    ctx.lineTo(-6, -88 + crouchDrop - bob);
    ctx.lineTo(-18, -72 + crouchDrop - bob);
    ctx.stroke();
  }
  ctx.restore();

  // Meter-full aura: a fighter with a special ready glows.
  if (f.meter >= 100 && f.state !== 'ko') {
    ctx.strokeStyle = f.archKey === 'striker' ? 'rgba(125, 255, 94, 0.8)' : 'rgba(255, 176, 58, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, topY + h / 2, h * 0.62 + 8 + Math.sin(m.time * 6) * 3, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** Sparks, shockwave rings, debris and floating damage text. */
function drawEffects(ctx, m) {
  for (const w of m.shockwaves) {
    const frac = 1 - w.life / w.maxLife;
    ctx.strokeStyle = `rgba(255, 210, 63, ${0.9 * (1 - frac)})`;
    ctx.lineWidth = 10 * (1 - frac) + 2;
    ctx.beginPath();
    ctx.ellipse(w.x, w.y, w.r, w.r * 0.22, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.7 * (1 - frac)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(w.x, w.y, w.r * 0.8, w.r * 0.18, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const p of m.particles) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  for (const s of m.sparks) {
    const frac = s.life / s.maxLife;
    ctx.strokeStyle = s.color;
    ctx.globalAlpha = frac;
    ctx.lineWidth = s.size * 0.5;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x - s.vx * 0.03, s.y - s.vy * 0.03);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size * 0.28 * frac + 1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.font = `bold 22px ${FONT}`;
  for (const fl of m.floaters) {
    ctx.globalAlpha = Math.max(0, fl.life / fl.maxLife);
    ctx.fillStyle = fl.color;
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 4;
    ctx.strokeText(fl.text, fl.x, fl.y);
    ctx.fillText(fl.text, fl.x, fl.y);
  }
  ctx.globalAlpha = 1;
}

/** Health bars, names, round pips, timer and meter bars across the top. */
function drawHUD(ctx, m) {
  const y = 22;
  const barW = 470;
  const barH = 26;

  // P1 health drains left-to-right from the left; P2 mirrors it.
  const hp1 = m.p1.hp / m.p1.maxHp;
  const hp2 = m.p2.hp / m.p2.maxHp;
  ctx.save();
  ctx.translate(36, y);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  rr(ctx, -6, -6, barW + 12, barH + 12, 8);
  ctx.fill();
  bar(ctx, 0, 0, barW, barH, hp1, hp1 < 0.25 ? PALETTE.hpLow : PALETTE.hpFull, '#3a1420');
  ctx.restore();

  ctx.save();
  ctx.translate(FIELD.width - 36 - barW, y);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  rr(ctx, -6, -6, barW + 12, barH + 12, 8);
  ctx.fill();
  // Mirror: draw the bar right-aligned by flipping.
  ctx.translate(barW, 0);
  ctx.scale(-1, 1);
  bar(ctx, 0, 0, barW, barH, hp2, hp2 < 0.25 ? PALETTE.hpLow : PALETTE.hpFull, '#3a1420');
  ctx.restore();

  // Names and archetype titles under the bars.
  ctx.font = `bold 20px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(m.p1.name, 36, y + barH + 26);
  ctx.font = `15px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(m.p1.arch.title, 36, y + barH + 46);
  ctx.font = `bold 20px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(m.p2.name, FIELD.width - 36, y + barH + 26);
  ctx.font = `15px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(m.p2.arch.title, FIELD.width - 36, y + barH + 46);

  // Round pips beside each name.
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = i < m.p1.roundsWon ? PALETTE.hpFull : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(36 + i * 26, y + barH + 66, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < m.p2.roundsWon ? PALETTE.hpFull : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(FIELD.width - 36 - i * 26, y + barH + 66, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Timer in a sun medallion, centre top.
  ctx.fillStyle = '#171226';
  ctx.beginPath();
  ctx.arc(640, 48, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.sun;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = m.timer <= 10 ? '#ff6b5e' : PALETTE.text;
  ctx.font = `bold 34px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.ceil(m.timer)), 640, 60);

  // Meter bars, bottom corners, with the special's name when full.
  const mw = 300;
  const mh = 14;
  bar(ctx, 36, FIELD.height - 34, mw, mh, m.p1.meter / 100, m.p1.meter >= 100 ? PALETTE.meterFull : PALETTE.meter, '#10202e');
  bar(ctx, FIELD.width - 36 - mw, FIELD.height - 34, mw, mh, m.p2.meter / 100, m.p2.meter >= 100 ? PALETTE.meterFull : PALETTE.meter, '#10202e');
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = m.p1.meter >= 100 ? PALETTE.meterFull : PALETTE.muted;
  ctx.fillText(m.p1.meter >= 100 ? `SPECIAL READY — ${m.p1.arch.special.name}` : 'METER', 36, FIELD.height - 42);
  ctx.textAlign = 'right';
  ctx.fillStyle = m.p2.meter >= 100 ? PALETTE.meterFull : PALETTE.muted;
  ctx.fillText(m.p2.meter >= 100 ? `SPECIAL READY — ${m.p2.arch.special.name}` : 'METER', FIELD.width - 36, FIELD.height - 42);

  // Round number, small, under the timer.
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.textAlign = 'center';
  ctx.fillText(`ROUND ${m.round}  •  FIRST TO 2`, 640, 104);
}

/** The big centre banner: ROUND 1, FIGHT!, K.O.!, the winner. */
function drawBanner(ctx, m) {
  if (!m.banner) return;
  const show =
    (m.phase === 'intro' && m.phaseT < 1.1) ||
    (m.phase === 'fight' && m.phaseT < 0.7 && m.banner === 'FIGHT!') ||
    m.phase === 'ko' ||
    m.phase === 'over';
  if (!show) return;
  const big = m.phase === 'ko' || m.phase === 'over';
  const size = big ? 110 : 72;
  const y = big ? 300 : 330;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = `900 ${size}px ${FONT}`;
  const scaleIn = m.phase === 'ko' ? 1 + Math.max(0, 0.25 - m.phaseT) * 1.2 : 1;
  ctx.translate(640, y);
  ctx.scale(scaleIn, scaleIn);
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(0,0,0,0.75)';
  ctx.strokeText(m.banner, 0, 0);
  ctx.fillStyle = m.phase === 'ko' ? '#ff4d3d' : m.phase === 'over' ? PALETTE.hpFull : PALETTE.text;
  ctx.fillText(m.banner, 0, 0);
  ctx.restore();
  if (m.phase === 'over' && m.matchWinner) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`${m.matchWinner.name} — ${m.matchWinner.arch.title} — takes the colosseum`, 640, 360);
    ctx.font = `18px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Press ENTER for a rematch', 640, 392);
    ctx.restore();
  }
}

/** The title screen: the game sells itself before a punch is thrown. */
function drawTitle(ctx, m) {
  ctx.fillStyle = 'rgba(10, 6, 20, 0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hpFull;
  ctx.font = `900 96px ${FONT}`;
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0,0,0,0.8)';
  ctx.strokeText('TITAN BRAWL', 640, 210);
  ctx.fillText('TITAN BRAWL', 640, 210);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 28px ${FONT}`;
  ctx.fillText('Two archetypes. One meter. A falling obelisk.', 640, 258);
  ctx.font = `20px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('VOLT the lightning striker  vs  BRUTE the mountain grappler  •  best of 3', 640, 292);

  // Versus panel: the two fighters face off.
  ctx.fillStyle = 'rgba(23, 18, 38, 0.85)';
  rr(ctx, 340, 330, 600, 150, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.floorGlow;
  ctx.lineWidth = 2;
  rr(ctx, 340, 330, 600, 150, 16);
  ctx.stroke();
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillStyle = '#19c2ff';
  ctx.fillText('VOLT', 480, 392);
  ctx.font = `16px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Fast jabs • Volt Rush', 480, 420);
  ctx.fillText('Dash in, chip away', 480, 444);
  ctx.font = `bold 34px ${FONT}`;
  ctx.fillStyle = PALETTE.hpFull;
  ctx.fillText('VS', 640, 396);
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillStyle = '#ff5a3c';
  ctx.fillText('BRUTE', 800, 392);
  ctx.font = `16px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Heavy swings • Titan Slam', 800, 420);
  ctx.fillText('Armour through jabs, grab close', 800, 444);

  ctx.font = `bold 24px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  const blink = Math.sin(m.time * 4) > -0.2;
  if (blink) {
    ctx.fillText('ENTER — two players    •    C — fight the CPU', 640, 540);
  }
  ctx.font = `17px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('P1  WASD move  •  F attack  •  G special  •  H grab     —     P2  Arrows  •  , attack  •  . special  •  / grab', 640, 580);
  ctx.fillText('Hold away from your opponent to block  •  Smash the obelisk to drop it on them', 640, 606);
}

/** Draw one frame of the match onto the canvas context. */
export function drawMatch(ctx, m) {
  ctx.save();
  if (m.shakeMag > 0) {
    const mag = m.shakeMag * (m.shakeT > 0 ? 1 : 0);
    ctx.translate((m.rng() - 0.5) * mag * 2, (m.rng() - 0.5) * mag * 2);
  }
  drawArena(ctx, m);
  drawHazard(ctx, m);
  // The fighter further back draws first.
  const order = m.p1.y <= m.p2.y ? [m.p1, m.p2] : [m.p2, m.p1];
  for (const f of order) drawFighter(ctx, f, m);
  drawEffects(ctx, m);
  ctx.restore();

  if (m.screen === SCREEN_TITLE) {
    drawTitle(ctx, m);
    return;
  }
  drawHUD(ctx, m);
  drawBanner(ctx, m);
}
