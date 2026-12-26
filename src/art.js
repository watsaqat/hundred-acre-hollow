// Hand-painted watercolor textures, sprite animators, Verlet scarf, and crescent slash VFX
// Strict IP safety: Pooh is an unclothed warm honey-ochre stitched plush bear with a blue knit scarf.

import {
  HONEY_GOLD,
  HONEY_LIGHT,
  INK_DARK,
  INK_SOFT,
  PARCHMENT,
  SCARF_BLUE,
  SCARF_DEEP,
  SCARF_LIGHT,
} from "./constants.js";
import { hash2D, seededRandom } from "./utils.js";

const BIOME_TINTS = {
  meadow: { wash: "rgba(255, 234, 178, 0.12)", rim: "rgba(255, 246, 204, 0.10)" },
  brook: { wash: "rgba(176, 222, 232, 0.14)", rim: "rgba(224, 248, 255, 0.12)" },
  thicket: { wash: "rgba(62, 88, 108, 0.26)", rim: "rgba(168, 204, 214, 0.12)" },
  hollow: { wash: "rgba(38, 26, 18, 0.28)", rim: "rgba(255, 204, 116, 0.14)" },
  canopy: { wash: "rgba(255, 208, 118, 0.16)", rim: "rgba(255, 242, 184, 0.14)" },
  hive: { wash: "rgba(88, 58, 128, 0.24)", rim: "rgba(255, 196, 112, 0.16)" },
};

const LIT_SPRITE_CACHE = new Map();

export function getLitSprite(img, key, biomeId = "meadow") {
  if (!img || typeof document === "undefined" || !biomeId) return img;
  const spec = BIOME_TINTS[biomeId];
  if (!spec) return img;
  const cacheKey = `${key}__${biomeId}`;
  const cached = LIT_SPRITE_CACHE.get(cacheKey);
  if (cached) return cached;
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  if (!w || !h) return img;

  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const cctx = c.getContext("2d");
  cctx.drawImage(img, 0, 0, w, h);

  cctx.globalCompositeOperation = "source-atop";
  cctx.fillStyle = spec.wash;
  cctx.fillRect(0, 0, w, h);

  if (spec.rim) {
    const rg = cctx.createLinearGradient(0, 0, 0, h * 0.65);
    rg.addColorStop(0, spec.rim);
    rg.addColorStop(1, "rgba(255, 255, 255, 0)");
    cctx.fillStyle = rg;
    cctx.fillRect(0, 0, w, h * 0.65);
  }
  cctx.globalCompositeOperation = "source-over";

  if (LIT_SPRITE_CACHE.size > 180) {
    const firstKey = LIT_SPRITE_CACHE.keys().next().value;
    LIT_SPRITE_CACHE.delete(firstKey);
  }
  LIT_SPRITE_CACHE.set(cacheKey, c);
  return c;
}

export function createPaperPattern(ctx) {
  if (typeof document === "undefined") return null;
  const tile = document.createElement("canvas");
  tile.width = 256;
  tile.height = 256;
  const tctx = tile.getContext("2d");
  const img = tctx.createImageData(256, 256);
  const rand = seededRandom(9001);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (rand() - 0.5) * 30;
    const warm = rand() > 0.65 ? 8 : 0;
    img.data[i] = 240 + n + warm;
    img.data[i + 1] = 228 + n;
    img.data[i + 2] = 204 + n - warm * 0.5;
    img.data[i + 3] = 20;
  }
  tctx.putImageData(img, 0, 0);
  tctx.strokeStyle = "rgba(110, 82, 50, 0.045)";
  tctx.lineWidth = 1;
  for (let y = 0; y < 256; y += 7) {
    tctx.beginPath();
    tctx.moveTo(0, y + rand() * 3);
    tctx.lineTo(256, y + rand() * 3);
    tctx.stroke();
  }
  return ctx.createPattern(tile, "repeat");
}

function makeEarthTile(base, mid, dark, pebble, seed) {
  const S = 192;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const ctx = c.getContext("2d");
  const rand = seededRandom(seed);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, S, S);
  // Toroidally wrapped watercolor blotches -> 100% seamless with zero tile edges!
  for (let i = 0; i < 48; i++) {
    const bx = rand() * S;
    const by = rand() * S;
    const rx = 18 + rand() * 32;
    const ry = 12 + rand() * 22;
    const ang = rand() * Math.PI;
    ctx.fillStyle = i % 2 === 0 ? mid : dark;
    ctx.globalAlpha = 0.14 + rand() * 0.12;
    for (const ox of [-S, 0, S]) {
      for (const oy of [-S, 0, S]) {
        ctx.beginPath();
        ctx.ellipse(bx + ox, by + oy, rx, ry, ang, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // Subtle wrapped woodland stones
  ctx.globalAlpha = 0.36;
  for (let i = 0; i < 16; i++) {
    const px = rand() * S;
    const py = rand() * S;
    const rx = 4 + rand() * 7;
    const ry = 3 + rand() * 4.5;
    const ang = rand() * 0.6;
    ctx.fillStyle = pebble;
    ctx.strokeStyle = "rgba(38, 25, 14, 0.3)";
    ctx.lineWidth = 1.2;
    for (const ox of [-S, 0, S]) {
      for (const oy of [-S, 0, S]) {
        ctx.beginPath();
        ctx.ellipse(px + ox, py + oy, rx, ry, ang, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
  }
  // Fine wrapped sepia hairline root streaks
  ctx.globalAlpha = 0.22;
  ctx.strokeStyle = "#2b1c10";
  ctx.lineWidth = 1.1;
  for (let i = 0; i < 24; i++) {
    const rx = rand() * S;
    const ry = rand() * S;
    const cx = (rand() - 0.5) * 18;
    const dx = (rand() - 0.5) * 24;
    for (const ox of [-S, 0, S]) {
      for (const oy of [-S, 0, S]) {
        ctx.beginPath();
        ctx.moveTo(rx + ox, ry + oy);
        ctx.quadraticCurveTo(rx + ox + cx, ry + oy + 10, rx + ox + dx, ry + oy + 24);
        ctx.stroke();
      }
    }
  }
  ctx.globalAlpha = 1;
  return ctx.createPattern(c, "repeat");
}

function makeBarkTile() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 160;
  const ctx = c.getContext("2d");
  const rand = seededRandom(707);
  ctx.fillStyle = "#5c422c";
  ctx.fillRect(0, 0, 128, 160);
  for (let x = 0; x < 128; x += 8) {
    ctx.fillStyle = x % 16 === 0 ? "#473220" : "#705339";
    ctx.globalAlpha = 0.45 + rand() * 0.25;
    ctx.fillRect(x, 0, 5 + rand() * 4, 160);
  }
  ctx.globalAlpha = 0.42;
  ctx.strokeStyle = "#291b10";
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 24; i++) {
    const x = rand() * 128;
    const y = rand() * 160;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + (rand() - 0.5) * 6, y + 26, x + (rand() - 0.5) * 5, y + 54);
    ctx.stroke();
  }
  // Tiny moss specks clinging to bark
  ctx.fillStyle = "#6c8c4c";
  ctx.globalAlpha = 0.35;
  for (let i = 0; i < 16; i++) {
    ctx.beginPath();
    ctx.ellipse(rand() * 128, rand() * 160, 4 + rand() * 8, 2 + rand() * 4, rand() * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  return ctx.createPattern(c, "repeat");
}

function makeWoodTile() {
  const c = document.createElement("canvas");
  c.width = 160;
  c.height = 64;
  const ctx = c.getContext("2d");
  const rand = seededRandom(505);
  ctx.fillStyle = "#8a6037";
  ctx.fillRect(0, 0, 160, 64);
  for (let y = 0; y < 64; y += 5) {
    ctx.strokeStyle = y % 10 === 0 ? "#664322" : "#a87948";
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(50, y + (rand() - 0.5) * 4, 110, y + (rand() - 0.5) * 4, 160, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  return ctx.createPattern(c, "repeat");
}

function makeHiveTile() {
  const c = document.createElement("canvas");
  c.width = 96;
  c.height = 84;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#8c5920";
  ctx.fillRect(0, 0, 96, 84);
  const r = 16;
  const dx = r * 1.5;
  const dy = r * Math.sqrt(3);
  ctx.strokeStyle = "#d9a238";
  ctx.lineWidth = 2;
  for (let col = -1; col < 6; col++) {
    for (let row = -1; row < 5; row++) {
      const cx = col * dx;
      const cy = row * dy + (col % 2 ? dy * 0.5 : 0);
      ctx.fillStyle = (col + row) % 3 === 0 ? "#b87a24" : "#9c631c";
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i;
        const px = cx + Math.cos(a) * (r - 1.5);
        const py = cy + Math.sin(a) * (r - 1.5);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
  return ctx.createPattern(c, "repeat");
}

export function createTerrainPatterns(ctx) {
  if (typeof document === "undefined") return {};
  return {
    meadow: makeEarthTile("#6b5239", "#7f6246", "#4a3726", "#8c8172", 101),
    brook: makeEarthTile("#635446", "#786756", "#45392f", "#8a9494", 202),
    thicket: makeEarthTile("#4d4640", "#5f5851", "#332e2a", "#727b79", 303),
    hollow: makeEarthTile("#4d3c2d", "#624d39", "#2f2319", "#696158", 404),
    canopy: makeEarthTile("#69492a", "#825c36", "#473019", "#9e7d4f", 505),
    hive: makeHiveTile(),
    bark: makeBarkTile(),
    wood: makeWoodTile(),
  };
}

function wobbleOffset(x, y, boilFrame, amp = 1.4) {
  const h = hash2D(x * 0.13 + boilFrame * 17.3, y * 0.13 + boilFrame * 29.1);
  return (h - 0.5) * 2 * amp;
}

export function traceWobblyRect(ctx, x, y, w, h, boilFrame = 0, amp = 1.4, step = 42) {
  ctx.beginPath();
  ctx.moveTo(x + wobbleOffset(x, y, boilFrame, amp), y + wobbleOffset(x + 9, y, boilFrame, amp));
  for (let px = x + step; px < x + w; px += step) {
    ctx.lineTo(px, y + wobbleOffset(px, y, boilFrame, amp));
  }
  ctx.lineTo(x + w, y + wobbleOffset(x + w, y, boilFrame, amp));
  for (let py = y + step; py < y + h; py += step) {
    ctx.lineTo(x + w + wobbleOffset(x + w, py, boilFrame, amp), py);
  }
  ctx.lineTo(x + w, y + h);
  for (let px = x + w - step; px > x; px -= step) {
    ctx.lineTo(px, y + h + wobbleOffset(px, y + h, boilFrame, amp));
  }
  ctx.lineTo(x, y + h);
  for (let py = y + h - step; py > y; py -= step) {
    ctx.lineTo(x + wobbleOffset(x, py, boilFrame, amp), py);
  }
  ctx.closePath();
}

export function drawContactShadow(ctx, cx, footY, rx, ry = 5, alpha = 0.28) {
  ctx.save();
  ctx.fillStyle = `rgba(34, 22, 12, ${alpha})`;
  ctx.beginPath();
  ctx.ellipse(cx, footY + 1, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---------- POOH (Hand-painted vintage ochre plush bear + live Verlet blue scarf) ----------
export function drawPooh(ctx, player, assets, boilFrame = 0, time = 0, biomeId = "meadow") {
  // Soft ground shadow when near surface
  if (player.grounded) {
    drawContactShadow(ctx, player.cx, player.y + player.h, 22 * player.scaleX, 5.5, 0.28);
  }

  // Blue-Thread Dash afterimage ghosts
  for (const g of player.dashGhosts) {
    const alpha = (g.life / g.maxLife) * 0.42;
    const ghostImg = assets ? assets.get("pooh_run1") : null;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(g.x + player.w * 0.5, g.y + player.h);
    ctx.scale(g.facing, 1);
    if (ghostImg) {
      ctx.drawImage(ghostImg, -44, -84, 88, 88);
    } else {
      ctx.fillStyle = SCARF_LIGHT;
      ctx.beginPath();
      ctx.ellipse(0, -24, 18, 22, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Silky wind-ribbon trail ONLY during Dash, Wall-Jump burst, or Pogo flip (no wonky idle blue line!)
  if (
    player.scarfNodes &&
    player.scarfNodes.length > 1 &&
    (player.dashTimer > 0 || player.wallJumpTimer > 0 || player.pogoFlip > 0)
  ) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const ribbonAlpha = player.dashTimer > 0 ? 0.65 : player.wallJumpTimer > 0 ? 0.45 : 0.42;
    ctx.globalAlpha = ribbonAlpha;
    ctx.strokeStyle = player.pogoFlip > 0 ? HONEY_LIGHT : SCARF_LIGHT;
    ctx.lineWidth = player.dashTimer > 0 ? 5.5 : 3.6;
    ctx.beginPath();
    ctx.moveTo(player.scarfNodes[0].x, player.scarfNodes[0].y - 10);
    for (let i = 1; i < player.scarfNodes.length; i++) {
      ctx.lineTo(player.scarfNodes[i].x, player.scarfNodes[i].y - 10);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Pooh's Sky-Blue Balloon Glide!
  if (player.gliding) {
    const bImg = assets ? assets.get("prop_balloon") : null;
    const sway = Math.sin(time * 4.5 + player.vx * 0.01) * 6;
    ctx.save();
    ctx.translate(player.cx, player.y - 6);
    ctx.strokeStyle = "#f2e7cc";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(player.facing * 6, 8);
    ctx.quadraticCurveTo(sway * 0.5, -24, sway, -48);
    ctx.stroke();
    if (bImg) {
      const aspect = bImg.naturalWidth / Math.max(1, bImg.naturalHeight);
      const dh = 76;
      const dw = dh * aspect;
      ctx.drawImage(bImg, sway - dw * 0.5, -48 - dh * 0.72, dw, dh);
    } else {
      ctx.fillStyle = "#7cbbe0";
      ctx.strokeStyle = INK_DARK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(sway, -72, 18, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Pick silky 12-pose hand-painted sprite!
  let poseKey = "pooh_idle";
  let drawFacing = player.facing;
  let tuckX = 0;

  if (player.sitting) {
    poseKey = "pooh_sit";
  } else if (player.climbing) {
    poseKey = Math.floor(player.climbDist / 26) % 2 === 0 ? "pooh_climb1" : "pooh_climb2";
    drawFacing = 1;
  } else if (player.wallSliding) {
    poseKey = "pooh_wall_cling";
    drawFacing = -player.touchingWall || player.facing;
    tuckX = (player.touchingWall || 0) * 8;
  } else if (player.gliding) {
    poseKey = "pooh_jump";
  } else if ((player.slashTimer > 0 && player.slashDir === "down") || player.pogoFlip > 0) {
    poseKey = "pooh_pogo";
  } else if (player.slashTimer > 0) {
    poseKey = "pooh_slash";
  } else if (!player.grounded) {
    poseKey = player.vy >= 75 ? "pooh_fall" : "pooh_jump";
  } else if (Math.abs(player.vx) > 22) {
    const runFrames = ["pooh_run_contact", "pooh_run_pass", "pooh_run_opposite", "pooh_run_pass"];
    poseKey = runFrames[Math.floor(player.runDist / 38) % 4];
  }

  const rawSprite = assets ? assets.get(poseKey) : null;
  const sprite = rawSprite ? getLitSprite(rawSprite, poseKey, biomeId) : null;

  ctx.save();
  if (player.invulnTimer > 0 && player.dashTimer <= 0 && Math.floor(time * 18) % 2 === 0) {
    ctx.globalAlpha = 0.56;
  }

  const pivotX = player.cx + tuckX;
  const pivotY = player.pogoFlip > 0 ? player.cy : player.y + player.h;
  ctx.translate(pivotX, pivotY);

  if (player.pogoFlip > 0) {
    ctx.rotate(drawFacing * (Math.PI * 2 - player.pogoFlip));
    ctx.translate(0, player.h * 0.5);
  }

  const speedNorm = Math.min(1, Math.abs(player.vx) / 300);
  const breathY = player.grounded && speedNorm < 0.08 && !player.sitting ? 1 + Math.sin(time * 2.8) * 0.022 : 1;
  const trotBob = player.grounded && speedNorm > 0.1 ? Math.abs(Math.sin(player.runDist * 0.082)) * -4.2 : 0;
  const climbBob = player.climbing ? Math.sin(player.climbDist * 0.12) * 1.8 : 0;

  ctx.translate(0, player.sitting ? 6 : trotBob + climbBob);
  ctx.scale(drawFacing * player.scaleX, player.scaleY * breathY);
  ctx.rotate(player.visualTilt || 0);

  if (sprite) {
    // Draw hand-painted sprite bottom-anchored cleanly to Pooh's hitbox feet (y = 0)
    const size = 86;
    ctx.drawImage(sprite, -size * 0.5, -size + 6, size, size);
    if (player.hurtFlash > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = 0.55;
      ctx.drawImage(sprite, -size * 0.5, -size + 6, size, size);
      ctx.restore();
    }
  } else {
    // Minimal fallback while loading
    ctx.fillStyle = "#e3a64b";
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, -24, 16, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = SCARF_BLUE;
    ctx.fillRect(-12, -34, 24, 7);
  }
  ctx.restore();

  // Honey-Bind swirling golden & blue silk cocoon
  if (player.binding) {
    ctx.save();
    ctx.translate(player.cx, player.cy - 8);
    ctx.globalCompositeOperation = "lighter";
    const prog = player.bindTimer / 0.6;
    const rad = 40 + Math.sin(time * 20) * 4;
    const glow = ctx.createRadialGradient(0, 0, 6, 0, 0, rad + 16);
    glow.addColorStop(0, `rgba(255, 224, 130, ${0.32 + prog * 0.25})`);
    glow.addColorStop(1, "rgba(255, 224, 130, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, rad + 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = HONEY_LIGHT;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, rad, time * 9, time * 9 + Math.PI * 1.4);
    ctx.stroke();
    ctx.strokeStyle = SCARF_LIGHT;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, rad - 9, -time * 11, -time * 11 + Math.PI * 1.3);
    ctx.stroke();
    ctx.restore();
  }
}

// ---------- Multi-layered Additive Golden Crescent Slash Arc ----------
export function drawSlashArc(ctx, player, empowered = false) {
  if (player.slashTimer <= 0) return;
  const prog = 1 - player.slashTimer / 0.15;
  const alpha = 1 - prog * 0.78;
  const flipArc = player.slashCombo === 1 && (player.slashDir === "left" || player.slashDir === "right");

  ctx.save();
  ctx.translate(player.cx, player.cy - 4);
  let rot = 0;
  if (player.slashDir === "left") rot = Math.PI;
  else if (player.slashDir === "up") rot = -Math.PI * 0.5;
  else if (player.slashDir === "down") rot = Math.PI * 0.5;
  ctx.rotate(rot);
  if (flipArc) {
    ctx.scale(1, -1);
  }

  const sweep = -1.35 + prog * 0.65;
  const rOut = 78;
  const rIn = 38;

  // Soft ink sweep outer rim
  ctx.globalAlpha = alpha * 0.68;
  ctx.fillStyle = empowered ? "#c97410" : "#8c5b1e";
  ctx.beginPath();
  ctx.arc(6, 0, rOut + 4, sweep, sweep + 2.15);
  ctx.arc(-6, 0, rIn + 2, sweep + 2.15, sweep, true);
  ctx.closePath();
  ctx.fill();

  // Additive luminous golden core
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = alpha;
  ctx.fillStyle = empowered ? "#ffdd66" : "#fff4cc";
  ctx.beginPath();
  ctx.arc(5, 0, rOut, sweep + 0.05, sweep + 2.05);
  ctx.arc(-3, 0, rIn + 5, sweep + 2.05, sweep + 0.05, true);
  ctx.closePath();
  ctx.fill();

  // Sparkling nectar droplets along edge
  ctx.fillStyle = HONEY_LIGHT;
  for (let i = 0; i < 6; i++) {
    const a = sweep + 0.2 + i * 0.34;
    const dist = rOut + 6 + prog * 14 + (i % 2) * 5;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * dist, Math.sin(a) * dist, 3.6 - i * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---------- Hand-Painted NPCs ----------
export function drawNPC(ctx, npc, assets, time = 0, biomeId = null) {
  const spriteMap = {
    owl: { key: "npc_owl", h: 90, offY: 5 },
    piglet: { key: "npc_piglet", h: 72, offY: 5 },
    eeyore: { key: "npc_eeyore", h: 80, offY: 6 },
    tigger: { key: "npc_tigger", h: 94, offY: 6 },
    rabbit: { key: "npc_rabbit", h: 86, offY: 5 },
    kanga: { key: "npc_kanga", h: 96, offY: 6 },
  };
  const meta = spriteMap[npc.id] || spriteMap.owl;
  const rawImg = assets ? assets.get(meta.key) : null;
  const img = rawImg && biomeId ? getLitSprite(rawImg, meta.key, biomeId) : rawImg;

  drawContactShadow(ctx, npc.x, npc.y, npc.id === "eeyore" ? 36 : 22, 5.5, 0.28);

  ctx.save();
  ctx.translate(npc.x, npc.y);
  const bounce = npc.id === "tigger" ? Math.abs(Math.sin(time * 4.6)) * -14 : 0;
  const breath = 1 + Math.sin(time * 2.2 + npc.x * 0.03) * 0.024;
  ctx.translate(0, bounce);
  ctx.scale(npc.facing || -1, breath);

  if (img) {
    const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
    const dh = meta.h;
    const dw = dh * aspect;
    ctx.drawImage(img, -dw * 0.5, -dh + meta.offY, dw, dh);
  } else {
    ctx.fillStyle = "#8a6d50";
    ctx.beginPath();
    ctx.ellipse(0, -32, 20, 28, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function pickEnemyFrame(e, time) {
  const step = Math.floor((e.walkDist || 0) / 26) % 2;
  switch (e.type) {
    case "heffalump_calf":
      if (e.dying || e.staggerTimer > 0) return "enemy_calf_hurt";
      if (e.state === "telegraph" || e.state === "charge") return "enemy_calf_charge";
      return step === 0 ? "enemy_calf_walk1" : "enemy_calf_walk2";
    case "woozle":
      if (e.state === "telegraph" || e.state === "feint") return "enemy_woozle_windup";
      if (e.state === "lunge") return "enemy_woozle_attack";
      return step === 0 ? "enemy_woozle_walk1" : "enemy_woozle_walk2";
    case "wizzle":
      if (e.state === "telegraph") return "enemy_wizzle_windup";
      if (e.state === "swoop") return "enemy_wizzle_attack";
      return Math.floor(time * 10 + (e.homeX || 0) * 0.05) % 2 === 0 ? "enemy_wizzle_fly1" : "enemy_wizzle_fly2";
    case "jagular":
      if (e.dying || e.staggerTimer > 0 || e.state === "return") return "enemy_jagular_hurt";
      if (e.state === "drop") return "enemy_jagular_drop";
      if (e.state === "pounce") return "enemy_jagular_pounce";
      return "enemy_jagular_perch";
    case "scout_bee":
      if (e.state === "telegraph") return "enemy_bee_windup";
      if (e.state === "swoop") return "enemy_bee_attack";
      return Math.floor(time * 14 + (e.homeX || 0) * 0.07) % 2 === 0 ? "enemy_bee_fly1" : "enemy_bee_fly2";
    case "hive_lancer":
      if (e.state === "telegraph") return "enemy_lancer_windup";
      if (e.state === "swoop") return "enemy_lancer_attack";
      return Math.floor(time * 12 + (e.homeX || 0) * 0.05) % 2 === 0 ? "enemy_lancer_fly1" : "enemy_lancer_fly2";
    case "beetle":
      if (e.state === "tuck") return "enemy_beetle_tuck";
      if (e.state === "charge") return "enemy_beetle_charge";
      return step === 0 ? "enemy_beetle_walk1" : "enemy_beetle_walk2";
    default:
      return "enemy_beetle";
  }
}

const ENEMY_FALLBACK = {
  beetle: "enemy_beetle",
  scout_bee: "enemy_scout_bee",
  woozle: "enemy_woozle",
  wizzle: "enemy_wizzle",
  jagular: "enemy_jagular",
  heffalump_calf: "enemy_heffalump_calf",
  hive_lancer: "enemy_hive_lancer",
};

const ENEMY_DRAW_SIZE = {
  beetle: { size: 64, offY: 6, anchor: "bottom" },
  scout_bee: { size: 70, offY: 0, anchor: "center" },
  woozle: { size: 76, offY: 7, anchor: "bottom" },
  wizzle: { size: 78, offY: 0, anchor: "center" },
  jagular: { size: 78, offY: 7, anchor: "bottom" },
  heffalump_calf: { size: 84, offY: 8, anchor: "bottom" },
  hive_lancer: { size: 84, offY: 0, anchor: "center" },
};

function drawGlintStar(ctx, x, y, r, color = "#fff6c2") {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.24, -r * 0.24);
  ctx.lineTo(r, 0);
  ctx.lineTo(r * 0.24, r * 0.24);
  ctx.lineTo(0, r);
  ctx.lineTo(-r * 0.24, r * 0.24);
  ctx.lineTo(-r, 0);
  ctx.lineTo(-r * 0.24, -r * 0.24);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ---------- Hand-Animated Storybook Milne Enemies (4-frame sheets + biome rim light + smear ghosts) ----------
export function drawEnemy(ctx, e, assets, time = 0, biomeId = "meadow") {
  if (!e.alive) return;

  // Glowing ink footprints trailing behind Woozles!
  if (e.footprints && e.footprints.length > 0) {
    ctx.save();
    for (const fp of e.footprints) {
      ctx.globalAlpha = Math.max(0, fp.life / 1.6) * 0.65;
      ctx.fillStyle = "#b5a0ff";
      ctx.beginPath();
      ctx.ellipse(fp.x, fp.y, 7, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff4cc";
      ctx.beginPath();
      ctx.arc(fp.x + 5, fp.y - 2, 1.8, 0, Math.PI * 2);
      ctx.arc(fp.x - 4, fp.y - 2, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  const meta = ENEMY_DRAW_SIZE[e.type] || ENEMY_DRAW_SIZE.beetle;
  const frameKey = pickEnemyFrame(e, time);
  let rawImg = assets ? assets.get(frameKey) : null;
  let activeKey = frameKey;
  if (!rawImg && assets) {
    activeKey = ENEMY_FALLBACK[e.type] || "enemy_beetle";
    rawImg = assets.get(activeKey);
  }
  const img = rawImg ? getLitSprite(rawImg, activeKey, biomeId) : null;

  const isFlying = e.flying || e.type === "scout_bee" || e.type === "wizzle" || e.type === "hive_lancer";
  if (!isFlying && !e.dying) {
    drawContactShadow(ctx, e.cx, e.y + e.h, e.w * 0.56, 5.2, 0.28);
  }

  // Smear motion afterimage ghost during fast attack lunges!
  const isLunging = e.isParryable && e.isParryable();
  if (img && isLunging) {
    ctx.save();
    ctx.globalAlpha = 0.28;
    const ghostX = e.cx - e.facing * 18;
    const ghostY = meta.anchor === "bottom" ? e.y + e.h : e.cy;
    ctx.translate(ghostX, ghostY);
    ctx.scale(e.facing * (e.scaleX || 1), e.scaleY || 1);
    if (meta.anchor === "bottom") {
      ctx.drawImage(img, -meta.size * 0.5, -meta.size + meta.offY, meta.size, meta.size);
    } else {
      ctx.drawImage(img, -meta.size * 0.5, -meta.size * 0.5, meta.size, meta.size);
    }
    ctx.restore();
  }

  ctx.save();
  if (e.dying) {
    ctx.globalAlpha = Math.max(0, e.deathTimer / 0.42);
  }

  const hover = isFlying && !e.dying ? Math.sin(time * 10 + (e.homeX || e.x) * 0.04) * 4.5 : 0;
  const walkBob =
    !isFlying && !e.dying && e.state === "patrol" ? Math.abs(Math.sin((e.walkDist || 0) * 0.12)) * -3.5 : 0;
  const anchorY = e.dying || meta.anchor === "center" ? e.cy : e.y + e.h;

  ctx.translate(e.cx, anchorY + hover + walkBob);
  if (e.dying) {
    ctx.rotate(e.deathRot || 0);
  } else {
    ctx.rotate((e.tilt || 0) * e.facing);
  }
  ctx.scale(e.facing * (e.scaleX || 1), e.scaleY || 1);

  if (img) {
    const drawY = e.dying || meta.anchor === "center" ? -meta.size * 0.5 : -meta.size + meta.offY;
    ctx.drawImage(img, -meta.size * 0.5, drawY, meta.size, meta.size);
    if (e.hitFlash > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = 0.72;
      ctx.drawImage(img, -meta.size * 0.5, drawY, meta.size, meta.size);
      ctx.restore();
    }
  } else {
    ctx.fillStyle = "#516140";
    ctx.beginPath();
    ctx.ellipse(0, meta.anchor === "bottom" ? -18 : 0, 20, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Sharp 4-point telegraph glint star ahead of enemy (replaces flat yellow ring!)
  if (e.state === "telegraph" || e.state === "tuck") {
    const pulse = 13 + Math.sin(time * 36) * 4;
    drawGlintStar(ctx, e.cx + e.facing * (e.w * 0.55), e.cy - 10, pulse, e.isFrontArmored && e.isFrontArmored() ? "#dff2ff" : "#fff2a8");
  }

  // Orbiting dizzy golden stars while parried/staggered!
  if (e.staggerTimer > 0 && !e.dying) {
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const ang = time * 6.5 + (i * Math.PI * 2) / 3;
      const sx = e.cx + Math.cos(ang) * 20;
      const sy = e.y - 10 + Math.sin(ang) * 5;
      drawGlintStar(ctx, sx, sy, 6.5, "#ffe47c");
    }
    ctx.restore();
  }

  // Charming inked "Halloo!" speech puff above a Jagular ambush!
  if (e.hallooText) {
    ctx.save();
    ctx.font = "bold 14px Georgia, serif";
    const tx = e.cx;
    const ty = e.y - 28;
    ctx.fillStyle = "rgba(248, 238, 214, 0.96)";
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(tx - 38, ty - 16, 76, 26, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#8a4614";
    ctx.textAlign = "center";
    ctx.fillText("Halloo!", tx, ty + 2);
    ctx.restore();
  }
}

// ---------- Hand-Animated Boss: The Great Heffalump (4-frame sheet + sunset rim light) ----------
export function drawBoss(ctx, boss, assets, time = 0, biomeId = "hive") {
  if (!boss || boss.state === "defeated") return;

  if (boss.state === "stomp_telegraph") {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const colGrad = ctx.createLinearGradient(0, boss.y, 0, 700);
    colGrad.addColorStop(0, "rgba(182, 160, 255, 0.08)");
    colGrad.addColorStop(1, "rgba(255, 214, 118, 0.36)");
    ctx.fillStyle = colGrad;
    ctx.fillRect(boss.targetX - 88, boss.y, 176, 700 - boss.y);
    ctx.restore();
  }

  if (boss.state === "charge_telegraph") {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = "rgba(255, 224, 124, 0.72)";
    ctx.lineWidth = 5;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.moveTo(boss.cx, boss.y + boss.h - 24);
    ctx.lineTo(boss.cx + boss.facing * 420, boss.y + boss.h - 24);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const auraR = boss.phase === 2 ? 175 : 140;
  const aura = ctx.createRadialGradient(boss.cx, boss.cy, 24, boss.cx, boss.cy, auraR);
  aura.addColorStop(0, boss.phase === 2 ? "rgba(255, 210, 104, 0.44)" : "rgba(156, 138, 224, 0.32)");
  aura.addColorStop(1, "rgba(100, 82, 170, 0)");
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(boss.cx, boss.cy, auraR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  drawContactShadow(ctx, boss.cx, 700, 88, 10, 0.34);

  let frameKey = Math.floor((boss.walkDist || 0) / 36) % 2 === 0 ? "boss_hef_walk1" : "boss_hef_walk2";
  if (boss.state === "charge_telegraph" || boss.state === "charge_dash") {
    frameKey = "boss_hef_charge";
  } else if (
    boss.state === "trumpet_telegraph" ||
    boss.state === "trumpet_volley" ||
    boss.state === "stomp_telegraph" ||
    boss.state === "phase2_stagger"
  ) {
    frameKey = "boss_hef_trumpet";
  }
  let rawImg = assets ? assets.get(frameKey) : null;
  let activeKey = frameKey;
  if (!rawImg && assets) {
    activeKey = "boss_heffalump";
    rawImg = assets.get(activeKey);
  }
  const img = rawImg ? getLitSprite(rawImg, activeKey, biomeId) : null;
  const lumber = Math.sin(boss.bobPhase) * 4;
  const size = 256;

  // Motion smear ghost during charge dash!
  if (img && boss.state === "charge_dash") {
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.translate(boss.cx - boss.facing * 32, boss.y + boss.h + 10);
    ctx.scale(boss.facing * (boss.scaleX || 1), boss.scaleY || 1);
    ctx.drawImage(img, -size * 0.5, -size + 12, size, size);
    ctx.restore();
  }

  ctx.save();
  ctx.translate(boss.cx, boss.y + boss.h + lumber * 0.4);
  ctx.scale(boss.facing * (boss.scaleX || 1), (boss.scaleY || 1) * (1 + Math.sin(boss.bobPhase) * 0.02));

  if (img) {
    ctx.drawImage(img, -size * 0.5, -size + 12, size, size);
    if (boss.hitFlash > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = 0.72;
      ctx.drawImage(img, -size * 0.5, -size + 12, size, size);
      ctx.restore();
    }
  } else {
    ctx.fillStyle = "#5c517a";
    ctx.beginPath();
    ctx.ellipse(0, -90, 76, 82, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  if (boss.state === "charge_telegraph" || boss.state === "trumpet_telegraph") {
    drawGlintStar(ctx, boss.cx + boss.facing * 72, boss.y + 42, 22 + Math.sin(time * 28) * 5, "#fff4b4");
  }
}

// ---------- Hand-Painted Interactive World Props ----------
export function drawHoneyBell(ctx, bell, assets, time = 0) {
  const img = assets ? assets.get("prop_bell") : null;
  ctx.save();
  ctx.translate(bell.x, bell.y - 40);
  ctx.strokeStyle = "#8a683a";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(0, 6);
  ctx.stroke();

  ctx.rotate(bell.angle);

  // Luminous golden halo inviting acrobatic pogo!
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const glowA = 0.24 + bell.glow * 0.5 + Math.sin(time * 4 + bell.x * 0.05) * 0.08;
  const g = ctx.createRadialGradient(0, 40, 6, 0, 40, 48 + bell.glow * 14);
  g.addColorStop(0, `rgba(255, 224, 118, ${glowA})`);
  g.addColorStop(1, "rgba(255, 200, 72, 0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 40, 48 + bell.glow * 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (img) {
    const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
    const dh = 76;
    const dw = dh * aspect;
    ctx.drawImage(img, -dw * 0.5, 4, dw, dh);
    if (bell.glow > 0.1) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = bell.glow * 0.6;
      ctx.drawImage(img, -dw * 0.5, 4, dw, dh);
      ctx.restore();
    }
  } else {
    ctx.fillStyle = "#eab138";
    ctx.beginPath();
    ctx.arc(0, 40, 20, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawBench(ctx, bench, assets, isCurrentRespawn = false, time = 0) {
  const img = assets ? assets.get("prop_bench") : null;
  ctx.save();
  ctx.translate(bench.x, bench.y);

  // Warm sanctuary glow behind bench
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const a = 0.18 + Math.sin(time * 2.4) * 0.05 + (isCurrentRespawn ? 0.1 : 0);
  const g = ctx.createRadialGradient(0, -32, 8, 0, -32, 74);
  g.addColorStop(0, `rgba(255, 224, 130, ${a})`);
  g.addColorStop(1, "rgba(255, 224, 130, 0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, -32, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  drawContactShadow(ctx, 0, 0, 56, 6, 0.28);

  if (img) {
    const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
    const dh = 76;
    const dw = dh * aspect;
    ctx.drawImage(img, -dw * 0.5, -dh + 6, dw, dh);
  } else {
    ctx.fillStyle = "#8a623c";
    ctx.fillRect(-40, -32, 80, 12);
  }
  ctx.restore();
}

export function drawRelic(ctx, relic, assets, time = 0) {
  const bob = Math.sin(time * 3.1 + relic.x * 0.02) * 7;
  const img = assets ? assets.get("prop_relic") : null;
  ctx.save();
  ctx.translate(relic.x, relic.y + bob);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 50);
  g.addColorStop(0, "rgba(255, 234, 132, 0.78)");
  g.addColorStop(1, "rgba(255, 200, 72, 0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 50, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (img) {
    const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
    const dh = 46;
    const dw = dh * aspect;
    ctx.drawImage(img, -dw * 0.5, -dh * 0.5, dw, dh);
  } else {
    ctx.fillStyle = HONEY_LIGHT;
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      const px = Math.cos(a) * 16;
      const py = Math.sin(a) * 16;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export function drawProp(ctx, prop, assets, boilFrame = 0, time = 0) {
  ctx.save();
  if (prop.type === "cottage") {
    const img = assets ? assets.get("prop_cottage") : null;
    ctx.translate(prop.x, prop.y);
    drawContactShadow(ctx, 0, 0, 126, 9, 0.25);
    if (img) {
      const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
      const dh = 264;
      const dw = dh * aspect;
      // Soft glowing cottage window aura
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const lg = ctx.createRadialGradient(0, -108, 12, 0, -108, 130);
      lg.addColorStop(0, "rgba(255, 224, 136, 0.22)");
      lg.addColorStop(1, "rgba(255, 224, 136, 0)");
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(0, -108, 130, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.drawImage(img, -dw * 0.5, -dh + 12, dw, dh);
    }
  } else if (prop.type === "stick_house") {
    const img = assets ? assets.get("prop_stick_house") : null;
    ctx.translate(prop.x, prop.y);
    drawContactShadow(ctx, 0, 0, 74, 7, 0.26);
    if (img) {
      const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
      const dh = 152;
      const dw = dh * aspect;
      ctx.drawImage(img, -dw * 0.5, -dh + 8, dw, dh);
    }
  } else if (prop.type === "bridge_rail") {
    ctx.translate(prop.x, prop.y);
    // Warm timber arch bridge railing with rope lashings
    ctx.strokeStyle = "#3a2514";
    ctx.lineWidth = 8.5;
    ctx.lineCap = "round";
    for (let rx = 0; rx <= prop.w; rx += 76) {
      ctx.beginPath();
      ctx.moveTo(rx, 0);
      ctx.lineTo(rx, -48);
      ctx.stroke();
    }
    ctx.strokeStyle = "#7a5330";
    ctx.lineWidth = 5;
    for (let rx = 0; rx <= prop.w; rx += 76) {
      ctx.beginPath();
      ctx.moveTo(rx, 0);
      ctx.lineTo(rx, -48);
      ctx.stroke();
    }
    ctx.strokeStyle = "#3a2514";
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(-6, -42);
    ctx.quadraticCurveTo(prop.w * 0.5, -52, prop.w + 6, -42);
    ctx.stroke();
    ctx.strokeStyle = "#91653c";
    ctx.lineWidth = 5.2;
    ctx.stroke();
    ctx.strokeStyle = "#3a2514";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-6, -20);
    ctx.quadraticCurveTo(prop.w * 0.5, -26, prop.w + 6, -20);
    ctx.stroke();
  } else if (prop.type === "poohsticks") {
    ctx.strokeStyle = "#4d341f";
    ctx.lineWidth = 4.5;
    ctx.lineCap = "round";
    for (let i = 0; i < 6; i++) {
      const tx = prop.x + ((time * (30 + i * 5) + i * 210) % prop.w);
      const ty = prop.y + 8 + Math.sin(time * 2.2 + i * 1.4) * 4;
      ctx.beginPath();
      ctx.moveTo(tx - 18, ty + 2);
      ctx.lineTo(tx + 18, ty - 2);
      ctx.stroke();
    }
  } else if (prop.type === "lantern") {
    const img = assets ? assets.get("prop_lantern") : null;
    ctx.translate(prop.x, prop.y);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const flicker = 0.36 + Math.sin(time * 5.8 + prop.x * 0.1) * 0.08;
    const lg = ctx.createRadialGradient(-22, -60, 4, -22, -60, 68);
    lg.addColorStop(0, `rgba(255, 226, 134, ${flicker})`);
    lg.addColorStop(1, "rgba(255, 196, 86, 0)");
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(-22, -60, 68, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (img) {
      const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
      const dh = 122;
      const dw = dh * aspect;
      ctx.drawImage(img, -dw * 0.65, -dh + 4, dw, dh);
    } else {
      ctx.strokeStyle = INK_DARK;
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -78);
      ctx.stroke();
    }
  } else if (prop.type === "signpost") {
    const img = assets ? assets.get("prop_signpost") : null;
    ctx.translate(prop.x, prop.y);
    if (img) {
      const dh = 86;
      const dw = 158;
      ctx.drawImage(img, -dw * 0.5, -dh + 6, dw, dh);
      ctx.font = "bold 10.5px Georgia, serif";
      ctx.fillStyle = "#2e1f12";
      ctx.textAlign = "center";
      ctx.fillText(prop.text || "", -4, -48);
    } else {
      ctx.fillStyle = "#5c3f26";
      ctx.strokeStyle = INK_DARK;
      ctx.lineWidth = 2.2;
      ctx.fillRect(-4, -58, 8, 58);
      ctx.strokeRect(-4, -58, 8, 58);
      ctx.font = "bold 12px Georgia, serif";
      const tw = ctx.measureText(prop.text || "").width + 22;
      ctx.fillStyle = "#f2e3c2";
      traceWobblyRect(ctx, -tw * 0.5, -66, tw, 25, boilFrame, 0.9, 30);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK_DARK;
      ctx.textAlign = "center";
      ctx.fillText(prop.text || "", 0, -49);
    }
  } else if (prop.type === "flower_patch") {
    const img = assets ? assets.get("fg_fern") : null;
    ctx.translate(prop.x, prop.y);
    if (img) {
      const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
      const dh = 60;
      const dw = dh * aspect;
      const sway = Math.sin(time * 1.9 + prop.x * 0.04) * 0.03;
      ctx.rotate(sway);
      ctx.drawImage(img, -dw * 0.5, -dh + 10, dw, dh);
    } else {
      for (let i = -3; i <= 3; i++) {
        const fx = i * 13;
        const sway = Math.sin(time * 2.1 + i + prop.x * 0.03) * 3.5;
        ctx.strokeStyle = "#486b30";
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(fx, 0);
        ctx.lineTo(fx + sway, -18);
        ctx.stroke();
      }
    }
  } else if (prop.type === "mushroom") {
    ctx.translate(prop.x, prop.y);
    ctx.fillStyle = "#f0e3c8";
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 2;
    ctx.fillRect(-5, -18, 10, 18);
    ctx.strokeRect(-5, -18, 10, 18);
    ctx.fillStyle = "#c76c44";
    ctx.beginPath();
    ctx.arc(0, -16, 16, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fff3d6";
    ctx.beginPath();
    ctx.arc(-6, -23, 2.6, 0, Math.PI * 2);
    ctx.arc(6, -21, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop.type === "honey_arch") {
    ctx.translate(prop.x, prop.y);
    ctx.strokeStyle = "#5c3912";
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.arc(0, -10, 124, Math.PI, 0);
    ctx.stroke();
    ctx.strokeStyle = "#e5ac3c";
    ctx.lineWidth = 10;
    ctx.setLineDash([14, 10]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = "#fff0b0";
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  ctx.restore();
}
