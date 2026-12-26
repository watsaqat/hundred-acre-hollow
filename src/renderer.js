// Formidable Storybook Canvas 2D Renderer
// Full-bleed hand-painted watercolor worlds, sculpted organic terrain, additive lighting,
// 1.22x foreground silhouette framing, and collector's-edition parchment UI.

import {
  createPaperPattern,
  createTerrainPatterns,
  drawBench,
  drawBoss,
  drawEnemy,
  drawHoneyBell,
  drawNPC,
  drawPooh,
  drawProp,
  drawRelic,
  drawSlashArc,
} from "./art.js";
import {
  BIND_COST,
  GAME_DISCLAIMER,
  HONEY_GOLD,
  HONEY_LIGHT,
  INK_DARK,
  INK_SOFT,
  MAX_SILK,
  PARCHMENT,
  PARCHMENT_SHADOW,
  SCARF_BLUE,
  SCARF_LIGHT,
  SILK_CAST_COST,
  VIEW_H,
  VIEW_W,
} from "./constants.js";
import { formatTime } from "./utils.js";
import { ROOM_ORDER } from "./world/rooms.js";

const BIOME_BG_KEY = {
  meadow: "bg_meadow",
  brook: "bg_brook",
  thicket: "bg_thicket",
  hollow: "bg_hollow",
  canopy: "bg_canopy",
  hive: "bg_galleons_lap",
};

const BIOME_GRADE = {
  meadow: "rgba(255, 240, 198, 0.05)",
  brook: "rgba(182, 224, 232, 0.06)",
  thicket: "rgba(72, 92, 112, 0.12)",
  hollow: "rgba(28, 20, 14, 0.14)",
  canopy: "rgba(255, 208, 120, 0.10)",
  hive: "rgba(62, 42, 82, 0.12)",
};

export class Renderer {
  constructor(canvas, assets = null) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.assets = assets;
    this.paperPattern = createPaperPattern(this.ctx);
    this.terrainPatterns = createTerrainPatterns(this.ctx);
  }

  render(game) {
    const ctx = this.ctx;
    const room = game.room;
    const biome = game.biome;
    const shakeX = game.shake > 0.2 ? (Math.random() - 0.5) * game.shake : 0;
    const shakeY = game.shake > 0.2 ? (Math.random() - 0.5) * game.shake : 0;

    ctx.save();
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);

    // 1. Title screen renders full-bleed key art painting directly
    if (game.mode === "title") {
      this.drawTitleScreen(ctx, game);
      if (game.fadeAlpha > 0.01) {
        ctx.fillStyle = `rgba(34, 24, 16, ${game.fadeAlpha})`;
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      }
      ctx.restore();
      return;
    }

    // 2. Full-bleed hand-painted watercolor backdrop with gentle parallax
    this.drawPaintedBackdrop(ctx, biome, game.camX, game.camY, game.time);

    // 3. Additive diagonal golden god-rays & drifting soft fog band
    this.drawSunbeamsAndMist(ctx, biome, game.time, game.camX);

    // --- World Space ---
    ctx.save();
    ctx.translate(Math.round(-game.camX + shakeX), Math.round(-game.camY + shakeY));

    // Animated cascading waterfall behind the bridge!
    this.drawWaterfalls(ctx, room, game.time);

    // Living playable tree architecture (gnarled oaks, Six Pines, braided root arches!)
    this.drawTreeStructures(ctx, room, game.time);

    // Backdrop props (cottage, stick house, bridge rail, lanterns, signposts)
    for (const prop of room.props) {
      drawProp(ctx, prop, this.assets, game.boilFrame, game.time);
    }

    // Shimmering Blustery-Day wind updraft ribbons
    this.drawUpdrafts(ctx, room, game.time);

    // Gentle glowing doorway exit indicators
    this.drawDoorCues(ctx, room, game.bossLocked, game.time);

    // Sculpted organic platforms, living mossy boughs & bobbing Poohsticks rafts
    this.drawPlatforms(ctx, room, biome, game.boilFrame);

    // Studio Ghibli living reflective water, underwater stones, reeds & brambles
    this.drawHazards(ctx, room, biome, game.time, game.boilFrame, game.waterRipples);

    // Dense reactive physics grass blades
    this.drawGrassBlades(ctx, room, biome);

    // Slashable bramble knot & secret honey-wax gates
    this.drawBrambleGates(ctx, room, game.time);

    // Breakable Ceramic Honey-Jars & Shortcut Bell-Levers
    this.drawHoneyJars(ctx, room, game.time);
    this.drawLevers(ctx, room, game.time);

    // Benches, Honey-Bells, and Relics
    for (const bench of room.benches) {
      drawBench(ctx, bench, this.assets, game.flags.respawnBenchId === bench.id, game.time);
    }
    for (const bell of room.bells) {
      drawHoneyBell(ctx, bell, this.assets, game.time);
    }
    for (const relic of room.relics) {
      if (!game.flags.relics.has(relic.id)) {
        drawRelic(ctx, relic, this.assets, game.time);
      }
    }

    // NPCs
    for (const npc of room.npcs) {
      drawNPC(ctx, npc, this.assets, game.time, biome.id);
    }

    // Enemies
    for (const enemy of game.enemies) {
      drawEnemy(ctx, enemy, this.assets, game.time, biome.id);
    }

    // Boss (The Great Heffalump)
    if (game.boss) {
      drawBoss(ctx, game.boss, this.assets, game.time, biome.id);
    }

    // Projectiles
    this.drawProjectiles(ctx, game.projectiles, game.time);

    // Pooh & Additive Honey-Thread Slash Arc
    drawPooh(ctx, game.player, this.assets, game.boilFrame, game.time, biome.id);
    drawSlashArc(ctx, game.player, game.flags.relics.has("christopher_compass"));

    // Crisp directional impact sparks & tactical combat callouts ("PARRY!", "CLINK!", "DEFLECT!")
    this.drawHitSparks(ctx, game.hitSparks);
    this.drawCallouts(ctx, game.callouts);

    // 3rd Tree Layer: Foreground translucent canopy leaf tufts (fade softly when Pooh climbs behind!)
    this.drawForegroundCanopies(ctx, room, game.player, game.time);

    // Ambient motes, rain, fireflies & impact particles
    this.drawParticles(ctx, game.particles, biome);

    // In-world floating prompt over benches / NPCs
    if (game.mode === "playing" && game.nearbyPrompt && !game.player.sitting) {
      this.drawPromptBubble(ctx, game.nearbyPrompt, game.time);
    }

    ctx.restore();

    // 4. 1.22x Foreground Parallax Silhouette Framing (leaves & ferns in corners)
    this.drawForegroundFraming(ctx, biome, game.camX, game.time);

    // 5. Cold-press paper grain & warm cinematic vignette
    if (this.paperPattern) {
      ctx.save();
      ctx.fillStyle = this.paperPattern;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.restore();
    }
    const vig = ctx.createRadialGradient(VIEW_W * 0.5, VIEW_H * 0.5, VIEW_H * 0.34, VIEW_W * 0.5, VIEW_H * 0.5, VIEW_W * 0.74);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, biome.vignette);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // 6. Collector's-Edition Storybook HUD & Overlays
    this.drawHUD(ctx, game);
    if (game.boss && game.boss.alive && game.boss.state !== "dormant") {
      this.drawBossBar(ctx, game.boss);
    }
    if (game.areaBanner) this.drawFiligreeBanner(ctx, game.areaBanner, 134, false);
    if (game.abilityBanner) this.drawFiligreeBanner(ctx, game.abilityBanner, 214, true);
    if (game.mode === "dialogue" && game.dialogue) this.drawDialogueBox(ctx, game.dialogue, game.time);
    if (game.mode === "map") this.drawFullMap(ctx, game);
    if (game.mode === "paused") this.drawPauseOverlay(ctx, game);
    if (game.mode === "victory") this.drawVictoryOverlay(ctx, game);

    if (game.fadeAlpha > 0.01) {
      ctx.fillStyle = `rgba(34, 24, 16, ${game.fadeAlpha})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    ctx.restore();
  }

  drawPaintedBackdrop(ctx, biome, camX, camY, time) {
    const bgKey = BIOME_BG_KEY[biome.id] || "bg_meadow";
    const img = this.assets ? this.assets.get(bgKey) : null;
    if (img) {
      // Gentle overscan so parallax shifting never reveals an edge
      const scale = 1.12;
      const dw = VIEW_W * scale;
      const dh = VIEW_H * scale;
      const maxOffX = dw - VIEW_W;
      const maxOffY = dh - VIEW_H;
      const px = Math.min(maxOffX, Math.max(0, maxOffX * 0.5 + camX * 0.08 - 40 + Math.sin(time * 0.08) * 6));
      const py = Math.min(maxOffY, Math.max(0, maxOffY * 0.45 + camY * 0.04));
      ctx.drawImage(img, -px, -py, dw, dh);
      // Subtle atmospheric biome color grade
      ctx.fillStyle = BIOME_GRADE[biome.id] || "rgba(0,0,0,0)";
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
      grad.addColorStop(0, biome.skyTop);
      grad.addColorStop(0.55, biome.skyMid);
      grad.addColorStop(1, biome.skyBot);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
  }

  drawSunbeamsAndMist(ctx, biome, time, camX) {
    // Low drifting mist veil separating background painting from playable platforms
    const mist = ctx.createLinearGradient(0, VIEW_H * 0.52, 0, VIEW_H);
    mist.addColorStop(0, "rgba(255, 248, 226, 0)");
    mist.addColorStop(1, biome.id === "hollow" ? "rgba(26, 20, 14, 0.28)" : biome.id === "thicket" ? "rgba(195, 212, 214, 0.24)" : "rgba(248, 238, 208, 0.26)");
    ctx.fillStyle = mist;
    ctx.fillRect(0, VIEW_H * 0.52, VIEW_W, VIEW_H * 0.48);

    // Subtle additive moving light shafts
    if (biome.id !== "thicket") {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = biome.rayColor;
      for (let i = 0; i < 3; i++) {
        const rx = ((i * 460 - camX * 0.14) % (VIEW_W + 460)) + Math.sin(time * 0.25 + i) * 32;
        ctx.beginPath();
        ctx.moveTo(rx, 0);
        ctx.lineTo(rx + 115, 0);
        ctx.lineTo(rx - 105, VIEW_H);
        ctx.lineTo(rx - 220, VIEW_H);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  drawForegroundFraming(ctx, biome, camX, time) {
    const bough = this.assets ? this.assets.get("fg_bough") : null;
    const fern = this.assets ? this.assets.get("fg_fern") : null;
    const sway = Math.sin(time * 0.95) * 6;
    const par = -(camX * 0.16) % 120;

    ctx.save();
    if (bough) {
      // Painted overhanging oak bough upper-left corner (soft subtle parallax)
      ctx.globalAlpha = biome.id === "hollow" ? 0.52 : 0.72;
      ctx.save();
      ctx.translate(-34 + par * 0.08, -26 + sway * 0.35);
      ctx.rotate(Math.sin(time * 0.7) * 0.015);
      ctx.drawImage(bough, 0, 0, 290, 240);
      ctx.restore();

      // Mirrored overhanging oak bough upper-right corner
      ctx.save();
      ctx.translate(VIEW_W + 34 - par * 0.08, -26 - sway * 0.3);
      ctx.scale(-1, 1);
      ctx.rotate(Math.sin(time * 0.65 + 1.4) * 0.015);
      ctx.drawImage(bough, 0, 0, 290, 240);
      ctx.restore();
    }

    if (fern) {
      // Painted botanical fern & daisy clusters anchoring bottom corners
      ctx.globalAlpha = biome.id === "hollow" ? 0.45 : 0.68;
      ctx.drawImage(fern, -42, VIEW_H - 122, 186, 140);
      ctx.save();
      ctx.translate(VIEW_W + 42, VIEW_H - 122);
      ctx.scale(-1, 1);
      ctx.drawImage(fern, 0, 0, 186, 140);
      ctx.restore();
    }

    // 1.25x Foreground soft golden bokeh motes for cinema depth
    if (biome.id !== "thicket") {
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < 8; i++) {
        const bx = (((i * 210 - camX * 1.15 + time * 18) % (VIEW_W + 120)) + (VIEW_W + 120)) % (VIEW_W + 120) - 60;
        const by = 110 + ((i * 89 + Math.sin(time * 0.8 + i) * 35) % (VIEW_H - 180));
        const r = 8 + (i % 3) * 5;
        const bg = ctx.createRadialGradient(bx, by, 1, bx, by, r);
        bg.addColorStop(0, "rgba(255, 240, 184, 0.24)");
        bg.addColorStop(1, "rgba(255, 224, 130, 0)");
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(bx, by, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  drawDoorCues(ctx, room, bossLocked, time) {
    if (bossLocked) {
      for (const d of room.doors) {
        ctx.fillStyle = "rgba(218, 146, 36, 0.78)";
        ctx.strokeStyle = INK_DARK;
        ctx.lineWidth = 3;
        ctx.fillRect(d.x, d.y, 18, d.h);
        ctx.strokeRect(d.x, d.y, 18, d.h);
      }
      return;
    }

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const d of room.doors) {
      const pulse = 0.28 + Math.sin(time * 3.2) * 0.12;
      const gx = d.x + d.w * 0.5;
      const gy = d.y + d.h * 0.5;
      const r = ctx.createRadialGradient(gx, gy, 10, gx, gy, Math.max(d.w, d.h) * 0.78);
      r.addColorStop(0, `rgba(255, 240, 178, ${pulse})`);
      r.addColorStop(1, "rgba(255, 240, 178, 0)");
      ctx.fillStyle = r;
      ctx.beginPath();
      ctx.arc(gx, gy, Math.max(d.w, d.h) * 0.78, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawWaterfalls(ctx, room, time) {
    if (!room.waterfalls || room.waterfalls.length === 0) return;
    ctx.save();
    for (const wf of room.waterfalls) {
      // Translucent multi-stream cascade
      const g = ctx.createLinearGradient(wf.x, wf.y, wf.x + wf.w, wf.y);
      g.addColorStop(0, "rgba(182, 232, 238, 0.0)");
      g.addColorStop(0.22, "rgba(218, 246, 250, 0.42)");
      g.addColorStop(0.5, "rgba(244, 254, 255, 0.62)");
      g.addColorStop(0.78, "rgba(218, 246, 250, 0.38)");
      g.addColorStop(1, "rgba(182, 232, 238, 0.0)");
      ctx.fillStyle = g;
      ctx.fillRect(wf.x, wf.y, wf.w, wf.h);

      // Animated falling white foam ribbons
      ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
      ctx.lineCap = "round";
      for (let i = 0; i < 10; i++) {
        const sx = wf.x + 18 + (i / 9) * (wf.w - 36);
        const speed = 260 + (i % 3) * 65;
        const offset = (time * speed + i * 113) % wf.h;
        ctx.lineWidth = 2 + (i % 3) * 1.4;
        ctx.beginPath();
        ctx.moveTo(sx, wf.y + offset);
        ctx.lineTo(sx, Math.min(wf.y + wf.h, wf.y + offset + 54 + (i % 2) * 32));
        ctx.stroke();
      }

      // Luminous misty spray clouds billowing where waterfall meets the brook
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < 5; i++) {
        const mx = wf.x + wf.w * 0.5 + Math.sin(time * 1.6 + i * 1.3) * 42;
        const my = wf.y + wf.h - 10 + Math.cos(time * 2.1 + i) * 14;
        const mg = ctx.createRadialGradient(mx, my, 8, mx, my, 76);
        mg.addColorStop(0, "rgba(232, 252, 255, 0.48)");
        mg.addColorStop(1, "rgba(210, 244, 248, 0)");
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(mx, my, 76, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";
    }
    ctx.restore();
  }

  drawTreeStructures(ctx, room, time) {
    const keyMap = {
      hero_oak: "tree_hero_oak_full",
      hero_blossom: "tree_hero_blossom",
      oak_trunk: "tree_oak_trunk",
      pine: "tree_pine",
      root_arch: "tree_root_arch",
    };
    ctx.save();
    for (const t of room.treeStructures || []) {
      const img = this.assets ? this.assets.get(keyMap[t.type]) : null;
      if (!img) continue;
      ctx.save();
      ctx.globalAlpha = t.type === "root_arch" ? 0.94 : 0.96;
      const sway = t.type === "pine" || t.type === "hero_blossom" ? Math.sin(time * 0.85 + t.x * 0.01) * 0.006 : 0;
      ctx.translate(t.x, t.y);
      ctx.rotate(sway);
      ctx.drawImage(img, -t.w * 0.5, -t.h, t.w, t.h);
      ctx.restore();
    }

    // Climbable vine-wrapped oak trunks (readable visual affordance!)
    const vineImg = this.assets ? this.assets.get("tree_vine_trunk") : null;
    for (const tr of room.climbTrunks || []) {
      ctx.save();
      if (vineImg) {
        const iw = vineImg.naturalWidth;
        const ih = vineImg.naturalHeight;
        const tileH = 140;
        for (let ty = tr.y; ty < tr.y + tr.h; ty += tileH) {
          const drawH = Math.min(tileH + 2, tr.y + tr.h - ty);
          ctx.drawImage(
            vineImg,
            0,
            ih * 0.04,
            iw,
            ih * 0.92 * Math.min(1, drawH / tileH),
            tr.x - 10,
            ty,
            tr.w + 20,
            drawH
          );
        }
      }
      // Subtle floating golden glint cue showing the trunk is climbable with Up/W!
      ctx.globalCompositeOperation = "lighter";
      const pulse = 0.16 + Math.sin(time * 3.0 + tr.x) * 0.08;
      const g = ctx.createRadialGradient(tr.x + tr.w * 0.5, tr.y + tr.h * 0.5, 4, tr.x + tr.w * 0.5, tr.y + tr.h * 0.5, tr.w * 0.85);
      g.addColorStop(0, `rgba(218, 246, 168, ${pulse})`);
      g.addColorStop(1, "rgba(218, 246, 168, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(tr.x + tr.w * 0.5, tr.y + tr.h * 0.5, tr.w * 0.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  drawForegroundCanopies(ctx, room, player, time) {
    if (!room.foregroundCanopies || room.foregroundCanopies.length === 0) return;
    const img = this.assets ? this.assets.get("tree_canopy_cluster") : null;
    if (!img) return;
    ctx.save();
    for (const fc of room.foregroundCanopies) {
      const dx = Math.abs(player.cx - (fc.x + fc.w * 0.5));
      const dy = Math.abs(player.cy - (fc.y + fc.h * 0.5));
      const near = dx < fc.w * 0.58 && dy < fc.h * 0.62;
      const alpha = near ? 0.28 : 0.72;
      const sway = Math.sin(time * 1.15 + fc.x * 0.02) * 0.015;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(fc.x + fc.w * 0.5, fc.y + fc.h * 0.5);
      ctx.rotate(sway);
      ctx.drawImage(img, -fc.w * 0.5, -fc.h * 0.5, fc.w, fc.h);
      ctx.restore();
    }
    ctx.restore();
  }

  drawUpdrafts(ctx, room, time) {
    if (!room.updrafts || room.updrafts.length === 0) return;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const u of room.updrafts) {
      const g = ctx.createLinearGradient(0, u.y + u.h, 0, u.y);
      g.addColorStop(0, "rgba(255, 240, 186, 0.04)");
      g.addColorStop(0.5, "rgba(232, 248, 255, 0.16)");
      g.addColorStop(1, "rgba(255, 246, 208, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(u.x, u.y, u.w, u.h);

      // Rising swirling wind ribbons
      ctx.strokeStyle = "rgba(255, 250, 224, 0.55)";
      ctx.lineWidth = 2.2;
      ctx.lineCap = "round";
      for (let i = 0; i < 6; i++) {
        const sy = u.y + u.h - ((time * 210 + i * (u.h / 6)) % u.h);
        const sx = u.x + u.w * 0.5 + Math.sin(time * 3.5 + i * 1.4 + sy * 0.02) * (u.w * 0.34);
        ctx.beginPath();
        ctx.moveTo(sx, sy + 28);
        ctx.quadraticCurveTo(sx + Math.sin(time * 4 + i) * 14, sy + 12, sx, sy - 10);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  drawHoneyJars(ctx, room, time) {
    const img = this.assets ? this.assets.get("prop_honeyjar") : null;
    for (const j of room.honeyJars) {
      if (j.broken) continue;
      ctx.save();
      ctx.translate(j.x, j.y);
      ctx.globalCompositeOperation = "lighter";
      const glow = 0.22 + Math.sin(time * 3.8 + j.x) * 0.07;
      const rg = ctx.createRadialGradient(0, -6, 3, 0, -6, 32);
      rg.addColorStop(0, `rgba(255, 224, 118, ${glow})`);
      rg.addColorStop(1, "rgba(255, 200, 72, 0)");
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(0, -6, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = "source-over";
      if (img) {
        const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
        const dh = 46;
        const dw = dh * aspect;
        ctx.drawImage(img, -dw * 0.5, -dh + 22, dw, dh);
      } else {
        ctx.fillStyle = "#e6b44c";
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  drawLevers(ctx, room, time) {
    const img = this.assets ? this.assets.get("prop_lever") : null;
    for (const l of room.levers) {
      ctx.save();
      ctx.translate(l.x, l.y);
      if (l.pulled) {
        ctx.scale(-1, 1);
      }
      if (img) {
        const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
        const dh = 70;
        const dw = dh * aspect;
        ctx.drawImage(img, -dw * 0.5, -dh + 4, dw, dh);
      } else {
        ctx.fillStyle = "#7a5330";
        ctx.fillRect(-6, -50, 12, 50);
      }
      if (!l.pulled) {
        ctx.globalCompositeOperation = "lighter";
        const g = ctx.createRadialGradient(14, -44, 2, 14, -44, 24);
        g.addColorStop(0, `rgba(255, 224, 122, ${0.35 + Math.sin(time * 5) * 0.14})`);
        g.addColorStop(1, "rgba(255, 224, 122, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(14, -44, 24, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  drawPlatforms(ctx, room, biome, boilFrame) {
    const earthPat = this.terrainPatterns[biome.id] || this.terrainPatterns.meadow;
    const barkPat = this.terrainPatterns.bark;
    const woodPat = this.terrainPatterns.wood;
    const turfImg = this.assets ? this.assets.get("tile_turf") : null;
    const woodImg = this.assets ? this.assets.get("tile_wood") : null;
    const barkImg = this.assets ? this.assets.get("tile_bark") : null;
    const hiveImg = this.assets ? this.assets.get("tile_hive") : null;
    const boughImg = this.assets ? this.assets.get("tree_bough") : null;
    const boughLeftImg = this.assets ? this.assets.get("bough_left") : null;
    const boughRightImg = this.assets ? this.assets.get("bough_right") : null;
    const pineBoughImg = this.assets ? this.assets.get("bough_pine_wide") : null;
    const skybridgeImg = this.assets ? this.assets.get("bough_arch_bridge") : null;
    const useHiveCap = biome.id === "canopy";

    for (const p of room.platforms) {
      ctx.save();
      const isPillar = !p.oneWay && !p.grass && p.h > p.w * 1.4 && p.w <= 80;

      if (p.skybridge && skybridgeImg) {
        // Enchanting living woven branch & vine treetop sky-bridge!
        ctx.drawImage(skybridgeImg, p.x - 14, p.y - 22, p.w + 28, Math.max(76, p.h + 62));
      } else if (p.pineBough && pineBoughImg) {
        // Plush mist-dusted evergreen pine bough platform!
        ctx.drawImage(pineBoughImg, p.x - 18, p.y - 22, p.w + 36, Math.max(70, p.h + 54));
      } else if (p.bough) {
        const chosen =
          p.boughDir === "left" && boughLeftImg
            ? boughLeftImg
            : p.boughDir === "right" && boughRightImg
              ? boughRightImg
              : boughImg;
        if (chosen) {
          ctx.drawImage(chosen, p.x - 18, p.y - 22, p.w + 36, Math.max(72, p.h + 56));
        }
      } else if (p.wood) {
        if (woodImg && p.h <= 42) {
          if (p.w <= 240) {
            ctx.drawImage(woodImg, p.x - 4, p.y - 6, p.w + 8, p.h + 16);
          } else {
            const iw = woodImg.naturalWidth;
            const ih = woodImg.naturalHeight;
            ctx.drawImage(woodImg, iw * 0.08, 0, iw * 0.84, ih, p.x - 4, p.y - 6, p.w + 8, p.h + 18);
          }
        } else {
          ctx.fillStyle = woodPat || "#8a6037";
          ctx.strokeStyle = biome.ink;
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.roundRect(p.x, p.y, p.w, p.h, 6);
          ctx.fill();
          ctx.stroke();
        }
      } else if (isPillar && barkImg) {
        const iw = barkImg.naturalWidth;
        const ih = barkImg.naturalHeight;
        const srcTop = ih * 0.05;
        const srcH = ih * 0.9;
        const tileH = 148;
        for (let ty = p.y; ty < p.y + p.h; ty += tileH) {
          const drawH = Math.min(tileH + 2, p.y + p.h - ty);
          ctx.drawImage(barkImg, 0, srcTop, iw, srcH * Math.min(1, drawH / tileH), p.x - 4, ty, p.w + 8, drawH);
        }
        ctx.fillStyle = "rgba(214, 232, 162, 0.22)";
        ctx.fillRect(p.x, p.y, 4, p.h);
        ctx.fillRect(p.x + p.w - 4, p.y, 4, p.h);
        // Natural mossy bough cap softening hanging bottom ends of vertical chimney trunks
        if (boughImg && p.y + p.h < room.height - 160) {
          ctx.drawImage(boughImg, p.x - 16, p.y + p.h - 24, p.w + 32, 42);
        }
      } else if (p.oneWay && p.grass && (turfImg || hiveImg)) {
        const capImg = useHiveCap && hiveImg ? hiveImg : turfImg;
        const capH = Math.max(46, p.h + 30);
        ctx.drawImage(capImg, p.x - 10, p.y - 10, p.w + 20, capH);
      } else {
        ctx.fillStyle = (isPillar ? barkPat : earthPat) || biome.groundFill;
        ctx.strokeStyle = biome.ink;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(p.x, p.y + (p.grass ? 6 : 0), p.w, Math.max(8, p.h - (p.grass ? 6 : 0)), 6);
        ctx.fill();

        ctx.save();
        ctx.clip();
        const sg = ctx.createLinearGradient(p.x, p.y, p.x, p.y + Math.min(p.h, 210));
        sg.addColorStop(0, "rgba(255, 235, 190, 0.08)");
        sg.addColorStop(0.28, "rgba(0,0,0,0)");
        sg.addColorStop(1, "rgba(20, 12, 6, 0.56)");
        ctx.fillStyle = sg;
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.restore();
        ctx.stroke();

        if (p.grass) {
          const capImg = useHiveCap && hiveImg ? hiveImg : turfImg;
          if (capImg) {
            const iw = capImg.naturalWidth;
            const ih = capImg.naturalHeight;
            const capH = 74;
            const segW = 260;
            const count = Math.max(1, Math.ceil((p.w + 16) / segW));
            const exactSegW = (p.w + 16) / count;
            for (let i = 0; i < count; i++) {
              const sx = i === 0 ? 0 : iw * 0.14;
              const sw = i === 0 && count === 1 ? iw : i === 0 || i === count - 1 ? iw * 0.86 : iw * 0.72;
              const dx = p.x - 8 + i * exactSegW - (i > 0 ? 10 : 0);
              const dw = exactSegW + (i > 0 ? 14 : 4);
              ctx.drawImage(capImg, sx, 0, sw, ih, dx, p.y - 16, dw, capH);
            }
          } else {
            ctx.fillStyle = biome.grassTop;
            ctx.fillRect(p.x - 2, p.y - 3, p.w + 4, 14);
          }
        }
      }
      ctx.restore();
    }
  }

  drawGrassBlades(ctx, room, biome) {
    ctx.save();
    ctx.lineCap = "round";
    for (const b of room.grassBlades) {
      ctx.strokeStyle = b.tint > 0.6 ? biome.grassLight : b.tint > 0.25 ? biome.grassTop : biome.grassDark;
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.quadraticCurveTo(b.x + b.bend * 0.4, b.y - b.h * 0.6, b.x + b.lean + b.bend, b.y - b.h);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawHazards(ctx, room, biome, time, boilFrame, ripples = []) {
    for (const h of room.hazards) {
      ctx.save();
      if (h.type === "water") {
        // Studio Ghibli translucent water body: emerald-teal -> deep blue-teal
        ctx.beginPath();
        ctx.moveTo(h.x, h.y + h.h);
        ctx.lineTo(h.x, h.y);
        for (let wx = h.x; wx <= h.x + h.w; wx += 18) {
          const wave = Math.sin(wx * 0.032 + time * 2.8) * 4 + Math.cos(wx * 0.075 - time * 1.9) * 1.8;
          ctx.lineTo(wx, h.y + wave);
        }
        ctx.lineTo(h.x + h.w, h.y + h.h);
        ctx.closePath();

        ctx.save();
        ctx.clip();

        const wg = ctx.createLinearGradient(h.x, h.y, h.x, h.y + h.h);
        wg.addColorStop(0, biome.id === "thicket" ? "rgba(104, 140, 152, 0.72)" : "rgba(116, 186, 196, 0.68)");
        wg.addColorStop(0.45, biome.id === "thicket" ? "rgba(64, 96, 112, 0.84)" : "rgba(62, 134, 156, 0.80)");
        wg.addColorStop(1, biome.id === "thicket" ? "rgba(32, 48, 58, 0.94)" : "rgba(34, 78, 98, 0.92)");
        ctx.fillStyle = wg;
        ctx.fillRect(h.x, h.y - 10, h.w, h.h + 10);

        // Submerged smooth riverbed pebbles & swaying pondweed!
        ctx.globalAlpha = 0.42;
        for (let px = h.x + 28; px < h.x + h.w - 20; px += 46) {
          const py = h.y + h.h - 14 - ((px * 7) % 18);
          ctx.fillStyle = (px % 92 === 0) ? "#3b4d49" : "#5a665b";
          ctx.beginPath();
          ctx.ellipse(px, py, 14 + (px % 9), 7, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = biome.id === "thicket" ? "rgba(56, 86, 72, 0.6)" : "rgba(68, 128, 90, 0.6)";
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        for (let kx = h.x + 42; kx < h.x + h.w - 30; kx += 78) {
          const sway = Math.sin(time * 1.9 + kx * 0.03) * 8;
          ctx.beginPath();
          ctx.moveTo(kx, h.y + h.h);
          ctx.quadraticCurveTo(kx + sway, h.y + h.h * 0.55, kx + sway * 1.5, h.y + 24);
          ctx.stroke();
        }

        // Dancing sunlit caustic light meshes!
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = "rgba(218, 250, 255, 0.24)";
        ctx.lineWidth = 2.2;
        for (let cx = h.x; cx < h.x + h.w; cx += 64) {
          const shift = Math.sin(time * 2.2 + cx * 0.04) * 14;
          ctx.beginPath();
          ctx.moveTo(cx + shift, h.y + 6);
          ctx.quadraticCurveTo(cx + 22 - shift * 0.6, h.y + 34, cx + 8 + shift, h.y + 66);
          ctx.stroke();
        }

        // Shimmering reflected bands of sky & golden sun
        ctx.fillStyle = "rgba(255, 248, 214, 0.22)";
        for (let i = 0; i < Math.floor(h.w / 82); i++) {
          const rx = h.x + ((i * 88 + time * 18) % Math.max(20, h.w - 40));
          const ry = h.y + 12 + (i % 4) * 18;
          const rw = 26 + Math.sin(time * 3 + i) * 10;
          ctx.fillRect(rx, ry, rw, 2.5);
        }

        ctx.restore();

        // Bright dual wave crest shoreline foam
        ctx.strokeStyle = "rgba(246, 254, 255, 0.88)";
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        for (let wx = h.x; wx <= h.x + h.w; wx += 18) {
          const wave = Math.sin(wx * 0.032 + time * 2.8) * 4 + Math.cos(wx * 0.075 - time * 1.9) * 1.8;
          if (wx === h.x) ctx.moveTo(wx, h.y + wave);
          else ctx.lineTo(wx, h.y + wave);
        }
        ctx.stroke();

        // Soft shoreline cattails / river reeds at water edges
        ctx.strokeStyle = "#3f5c36";
        ctx.lineWidth = 2.6;
        for (const edgeX of [h.x + 14, h.x + h.w - 14]) {
          for (const d of [-8, 0, 8]) {
            const sway = Math.sin(time * 1.8 + edgeX + d) * 4;
            ctx.beginPath();
            ctx.moveTo(edgeX + d, h.y + 16);
            ctx.quadraticCurveTo(edgeX + d + sway * 0.5, h.y - 18, edgeX + d + sway, h.y - 46 - Math.abs(d));
            ctx.stroke();
            if (d === 0) {
              ctx.fillStyle = "#5c3d24";
              ctx.beginPath();
              ctx.ellipse(edgeX + sway * 0.85, h.y - 38, 3.8, 10, 0.08, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }

        // Expanding interactive splash ripple rings
        for (const r of ripples) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, r.life / r.maxLife) * 0.85;
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.ellipse(r.x, r.y + 4, r.r, r.r * 0.22, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      } else {
        const brambleImg = this.assets ? this.assets.get("prop_brambles") : null;
        if (brambleImg) {
          const tileW = 148;
          const stepW = 122; // overlap briar tiles so zero gaps appear across wide chasms
          for (let bx = h.x - 10; bx < h.x + h.w + 6; bx += stepW) {
            const drawW = Math.min(tileW, h.x + h.w + 10 - bx);
            ctx.drawImage(
              brambleImg,
              0,
              0,
              (drawW / tileW) * brambleImg.naturalWidth,
              brambleImg.naturalHeight,
              bx,
              h.y - 28,
              drawW,
              h.h + 36
            );
          }
        } else {
          ctx.fillStyle = "#36462b";
          ctx.strokeStyle = INK_DARK;
          ctx.lineWidth = 2.2;
          for (let bx = h.x; bx < h.x + h.w; bx += 22) {
            const peak = h.y - 8 - ((bx + boilFrame * 5) % 10);
            ctx.beginPath();
            ctx.moveTo(bx, h.y + h.h);
            ctx.lineTo(bx + 11, peak);
            ctx.lineTo(bx + 22, h.y + h.h);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    }
  }

  drawBrambleGates(ctx, room, time) {
    const brambleImg = this.assets ? this.assets.get("prop_brambles") : null;
    for (const g of room.brambleGates) {
      if (g.broken) continue;
      ctx.save();
      const jx = g.shake > 0 ? Math.sin(time * 90) * 5 : 0;
      ctx.translate(g.x + jx, g.y);
      if (g.secret) {
        // Subtle cracked golden honey-wax secret wall inviting curious slashes!
        ctx.fillStyle = "#8a622c";
        ctx.strokeStyle = "#3a2510";
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.roundRect(0, 0, g.w, g.h, 6);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = `rgba(255, 226, 122, ${0.55 + Math.sin(time * 4) * 0.25})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(g.w * 0.2, 20);
        ctx.lineTo(g.w * 0.65, 62);
        ctx.lineTo(g.w * 0.3, 108);
        ctx.lineTo(g.w * 0.72, 146);
        ctx.stroke();
      } else if (brambleImg) {
        ctx.save();
        ctx.translate(g.w * 0.5, g.h * 0.5);
        ctx.rotate(Math.PI * 0.5);
        ctx.drawImage(brambleImg, -g.h * 0.56, -g.w * 0.85, g.h * 1.12, g.w * 1.7);
        ctx.restore();
      } else {
        ctx.fillStyle = "#4d3c28";
        ctx.strokeStyle = INK_DARK;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(0, 0, g.w, g.h, 8);
        ctx.fill();
        ctx.stroke();
      }
      for (let i = 0; i < g.hp; i++) {
        ctx.fillStyle = "#ffe082";
        ctx.strokeStyle = INK_DARK;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(g.w * 0.5, g.h * 0.34 + i * 24, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  drawProjectiles(ctx, projectiles, time) {
    for (const p of projectiles) {
      ctx.save();
      if (p.kind === "honey_needle") {
        const dir = p.vx >= 0 ? 1 : -1;
        ctx.translate(p.x, p.y);
        ctx.scale(dir, 1);
        // Braided sky-blue & honey silk wake trail
        const trail = ctx.createLinearGradient(-86, 0, 12, 0);
        trail.addColorStop(0, "rgba(136, 178, 211, 0)");
        trail.addColorStop(0.55, "rgba(136, 178, 211, 0.55)");
        trail.addColorStop(1, "rgba(255, 240, 176, 0.92)");
        ctx.strokeStyle = trail;
        ctx.lineWidth = 6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-84, 0);
        ctx.lineTo(10, 0);
        ctx.stroke();

        // Luminous piercing needle blade
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = "#fff8dc";
        ctx.strokeStyle = "#f2c14e";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(32, 0);
        ctx.lineTo(-10, -7);
        ctx.lineTo(-22, 0);
        ctx.lineTo(-10, 7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (p.kind === "leaf_dart") {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot || time * 14);
        const deflected = p.owner === "player";
        ctx.fillStyle = deflected ? "#ffe98c" : "#c76c2a";
        ctx.strokeStyle = deflected ? "#ffffff" : INK_DARK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(15, 0);
        ctx.quadraticCurveTo(0, -10, -15, 0);
        ctx.quadraticCurveTo(0, 10, 15, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (p.kind === "shockwave") {
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = "rgba(255, 224, 118, 0.9)";
        ctx.strokeStyle = "#fff8dc";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(p.x - p.w * 0.5, p.y);
        ctx.quadraticCurveTo(p.x, p.y - p.h * 1.35, p.x + p.w * 0.5, p.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (p.kind === "ink_bubble") {
        const deflected = p.owner === "player";
        const pulse = 1 + Math.sin(time * 16) * 0.12;
        const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.radius * 2.2);
        if (deflected) {
          g.addColorStop(0, "rgba(255, 250, 214, 0.98)");
          g.addColorStop(0.55, "rgba(136, 198, 240, 0.72)");
          g.addColorStop(1, "rgba(136, 198, 240, 0)");
        } else {
          g.addColorStop(0, "rgba(232, 214, 255, 0.95)");
          g.addColorStop(0.5, "rgba(116, 86, 184, 0.76)");
          g.addColorStop(1, "rgba(74, 48, 130, 0)");
        }
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * 2.2 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = "source-over";
        ctx.strokeStyle = deflected ? "#fff8d6" : "#dfd0ff";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * 0.9, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.globalCompositeOperation = "lighter";
        const pulse = 1 + Math.sin(time * 16) * 0.14;
        const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.radius * 2.2);
        g.addColorStop(0, "rgba(255, 246, 196, 0.95)");
        g.addColorStop(0.5, "rgba(255, 198, 66, 0.65)");
        g.addColorStop(1, "rgba(255, 180, 32, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * 2.2 * pulse, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  drawHitSparks(ctx, sparks) {
    if (!sparks || sparks.length === 0) return;
    for (const s of sparks) {
      const t = 1 - s.life / s.maxLife;
      const alpha = Math.max(0, 1 - t);
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = alpha;
      const len = (s.isParry ? 46 : 32) + t * 28;
      ctx.strokeStyle = s.isParry ? "#fffbe0" : "#ffea9e";
      ctx.lineWidth = (s.isParry ? 5 : 3.5) * alpha;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-len, 0);
      ctx.lineTo(len, 0);
      ctx.stroke();
      if (s.isParry) {
        ctx.beginPath();
        ctx.moveTo(0, -len * 0.72);
        ctx.lineTo(0, len * 0.72);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  drawCallouts(ctx, callouts) {
    if (!callouts || callouts.length === 0) return;
    for (const c of callouts) {
      const alpha = Math.min(1, (c.life / c.maxLife) * 1.4);
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = "bold 14px Georgia, serif";
      ctx.textAlign = "center";
      ctx.strokeStyle = "rgba(32, 20, 10, 0.9)";
      ctx.lineWidth = 4;
      ctx.strokeText(c.text, c.x, c.y);
      ctx.fillStyle = c.color || "#fff4c2";
      ctx.fillText(c.text, c.x, c.y);
      ctx.restore();
    }
  }

  drawParticles(ctx, particles, biome) {
    ctx.save();
    for (const a of particles.ambient) {
      if (biome.ambientParticle === "rain") {
        ctx.strokeStyle = biome.ambientTint;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(a.x - 4, a.y + a.size);
        ctx.stroke();
      } else {
        ctx.fillStyle = biome.ambientTint;
        ctx.globalAlpha = biome.ambientParticle === "firefly" ? 0.55 + Math.sin(a.phase * 2) * 0.4 : 0.72;
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    for (const p of particles.items) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      if (p.shape === "petal") {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.life * 7);
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 1.4, p.size * 0.7, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  drawPromptBubble(ctx, prompt, time) {
    const bob = Math.sin(time * 4) * 3;
    ctx.save();
    ctx.font = "bold 13px Georgia, serif";
    const w = ctx.measureText(prompt.text).width + 26;
    const x = prompt.x - w * 0.5;
    const y = prompt.y + bob;
    ctx.fillStyle = "rgba(247, 238, 214, 0.96)";
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(x, y - 20, w, 28, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK_DARK;
    ctx.textAlign = "center";
    ctx.fillText(prompt.text, prompt.x, y - 2);
    ctx.restore();
  }

  // ---------- Collector's-Edition Storybook HUD ----------
  drawHUD(ctx, game) {
    const p = game.player;
    ctx.save();

    const potX = 56;
    const potY = 56;
    const canBind = p.silk >= BIND_COST;

    if (canBind) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const pg = ctx.createRadialGradient(potX, potY, 16, potX, potY, 46);
      pg.addColorStop(0, "rgba(255, 224, 118, 0.55)");
      pg.addColorStop(1, "rgba(255, 200, 64, 0)");
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(potX, potY, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Ornate Painted Ceramic Honey-Pot vessel + golden silk ring meter
    const potImg = this.assets ? this.assets.get("ui_honeypot") : null;
    const pct = p.silk / MAX_SILK;

    // Circular liquid arc ring framing the honey-pot
    ctx.strokeStyle = "rgba(42, 28, 16, 0.38)";
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.arc(potX, potY, 33, -Math.PI * 0.5, Math.PI * 1.5);
    ctx.stroke();
    ctx.strokeStyle = canBind ? "#ffe47c" : "#d99b34";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(potX, potY, 33, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * pct);
    ctx.stroke();

    // Subtle golden notch marking 30% Silk Cast threshold
    const castAng = -Math.PI * 0.5 + Math.PI * 2 * (SILK_CAST_COST / MAX_SILK);
    ctx.strokeStyle = p.silk >= SILK_CAST_COST ? "#fff8d6" : "rgba(42, 28, 16, 0.55)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(potX + Math.cos(castAng) * 29, potY + Math.sin(castAng) * 29);
    ctx.lineTo(potX + Math.cos(castAng) * 37, potY + Math.sin(castAng) * 37);
    ctx.stroke();

    if (potImg) {
      ctx.drawImage(potImg, potX - 28, potY - 30, 56, 60);
    } else {
      ctx.fillStyle = PARCHMENT;
      ctx.strokeStyle = canBind ? HONEY_LIGHT : INK_DARK;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(potX, potY, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Clean parchment pill below honey pot
    const silkLabel = canBind ? "H: BIND" : p.silk >= SILK_CAST_COST ? "F: CAST" : `${Math.round(p.silk)}%`;
    ctx.fillStyle = "rgba(247, 236, 212, 0.94)";
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(potX - 28, potY + 35, 56, 18, 9);
    ctx.fill();
    ctx.stroke();
    ctx.font = "bold 10.5px Georgia, serif";
    ctx.fillStyle = INK_DARK;
    ctx.textAlign = "center";
    ctx.fillText(silkLabel, potX, potY + 48);

    // Ornate Painted Embroidered Plush Hearts
    for (let i = 0; i < p.maxHearts; i++) {
      this.drawHeartIcon(ctx, 114 + i * 35, 45, i < p.hearts);
    }

    // Badges row (Dash, Cling, Balloon, Charms & Honey Drops!)
    let bx = 100;
    if (game.flags.abilities.dash) {
      this.drawBadge(ctx, bx, 72, "Dash", SCARF_BLUE);
      bx += 58;
    }
    if (game.flags.abilities.walljump) {
      this.drawBadge(ctx, bx, 72, "Cling", "#d98236");
      bx += 60;
    }
    if (game.flags.abilities.balloon) {
      this.drawBadge(ctx, bx, 72, "Float", "#5ea4d1");
      bx += 60;
    }
    this.drawBadge(ctx, bx, 72, `★ ${game.flags.relics.size}/4`, "#a67521");
    bx += 58;
    if (game.stats.honeyDrops > 0) {
      this.drawBadge(ctx, bx, 72, `🍯 ${game.stats.honeyDrops}`, "#8c5c19");
    }

    // Vellum Minimap with connecting lines
    this.drawCornerMinimap(ctx, game);

    // Control hint bottom-right (hidden during dialogue so it never collides with box!)
    if (game.mode !== "dialogue") {
      ctx.fillStyle = "rgba(38, 26, 18, 0.78)";
      ctx.strokeStyle = "rgba(242, 224, 182, 0.28)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(VIEW_W - 274, VIEW_H - 36, 258, 26, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PARCHMENT;
      ctx.font = "11.5px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText("Tab: Map   Esc: Controls   M: Audio", VIEW_W - 145, VIEW_H - 19);
    }

    ctx.restore();
  }

  drawHeartIcon(ctx, x, y, filled) {
    const heartImg = this.assets ? this.assets.get("ui_heart") : null;
    ctx.save();
    ctx.translate(x, y);
    if (heartImg) {
      ctx.globalAlpha = filled ? 1.0 : 0.28;
      ctx.drawImage(heartImg, -17, -17, 34, 34);
    } else {
      ctx.beginPath();
      ctx.moveTo(0, 8);
      ctx.bezierCurveTo(-13, -2, -13, -13, 0, -5);
      ctx.bezierCurveTo(13, -13, 13, -2, 0, 8);
      ctx.closePath();
      ctx.fillStyle = filled ? "#c95b45" : "rgba(245, 234, 210, 0.42)";
      ctx.strokeStyle = INK_DARK;
      ctx.lineWidth = 2.2;
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  drawBadge(ctx, x, y, label, bg) {
    ctx.save();
    ctx.font = "bold 11px Georgia, serif";
    const w = ctx.measureText(label).width + 16;
    ctx.fillStyle = bg;
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(x, y, w, 21, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fff9eb";
    ctx.textAlign = "center";
    ctx.fillText(label, x + w * 0.5, y + 14.5);
    ctx.restore();
  }

  drawCornerMinimap(ctx, game) {
    const mx = VIEW_W - 168;
    const my = 18;
    const mw = 150;
    const mh = 98;
    ctx.save();
    ctx.fillStyle = "rgba(245, 234, 210, 0.90)";
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(mx, my, mw, mh, 10);
    ctx.fill();
    ctx.stroke();

    const cw = 36;
    const ch = 22;
    const gx = 7;
    const gy = 6;
    const ox = mx + 14;
    const oy = my + 11;

    // Dotted connecting paths
    ctx.strokeStyle = "rgba(76, 56, 36, 0.45)";
    ctx.lineWidth = 1.6;
    const links = [
      ["thicket", "glade"],
      ["glade", "crossing"],
      ["crossing", "hollow"],
      ["glade", "canopy"],
      ["canopy", "hive"],
    ];
    for (const [a, b] of links) {
      const ra = game.rooms[a];
      const rb = game.rooms[b];
      ctx.beginPath();
      ctx.moveTo(ox + ra.gridX * (cw + gx) + cw * 0.5, oy + ra.gridY * (ch + gy) + ch * 0.5);
      ctx.lineTo(ox + rb.gridX * (cw + gx) + cw * 0.5, oy + rb.gridY * (ch + gy) + ch * 0.5);
      ctx.stroke();
    }

    for (const id of ROOM_ORDER) {
      const r = game.rooms[id];
      const known = game.flags.discoveredRooms.has(id);
      const isCur = id === game.currentRoomId;
      const rx = ox + r.gridX * (cw + gx);
      const ry = oy + r.gridY * (ch + gy);
      ctx.fillStyle = isCur ? HONEY_GOLD : known ? "#cbb38a" : "rgba(180, 160, 128, 0.35)";
      ctx.strokeStyle = known || isCur ? INK_DARK : "rgba(80, 62, 42, 0.35)";
      ctx.lineWidth = isCur ? 2.4 : 1.3;
      ctx.beginPath();
      ctx.roundRect(rx, ry, cw, ch, 4);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Luminous ornate floating serif banner with filigree rules
  drawFiligreeBanner(ctx, banner, y, isGold = false) {
    const prog = banner.timer / banner.max;
    const alpha = prog > 0.85 ? (1 - prog) / 0.15 : prog < 0.2 ? prog / 0.2 : 1;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

    // Soft radial shadow scrim (strong enough to stay crisp over sunlit leaves!)
    const sg = ctx.createRadialGradient(VIEW_W * 0.5, y, 30, VIEW_W * 0.5, y, 390);
    sg.addColorStop(0, isGold ? "rgba(48, 30, 10, 0.72)" : "rgba(26, 18, 12, 0.68)");
    sg.addColorStop(0.6, isGold ? "rgba(48, 30, 10, 0.36)" : "rgba(26, 18, 12, 0.34)");
    sg.addColorStop(1, "rgba(26, 18, 12, 0)");
    ctx.fillStyle = sg;
    ctx.fillRect(VIEW_W * 0.5 - 410, y - 62, 820, 126);

    // Top & bottom filigree rule with diamond finials
    ctx.strokeStyle = isGold ? "#ffdf78" : "rgba(248, 232, 188, 0.86)";
    ctx.lineWidth = 1.6;
    for (const ry of [y - 34, y + 36]) {
      ctx.beginPath();
      ctx.moveTo(VIEW_W * 0.5 - 210, ry);
      ctx.lineTo(VIEW_W * 0.5 + 210, ry);
      ctx.stroke();
      ctx.fillStyle = isGold ? "#ffdf78" : "#f5e4be";
      ctx.beginPath();
      ctx.moveTo(VIEW_W * 0.5, ry - 4.5);
      ctx.lineTo(VIEW_W * 0.5 + 5.5, ry);
      ctx.lineTo(VIEW_W * 0.5, ry + 4.5);
      ctx.lineTo(VIEW_W * 0.5 - 5.5, ry);
      ctx.closePath();
      ctx.fill();
    }

    ctx.textAlign = "center";
    ctx.shadowColor = "rgba(22, 14, 8, 0.85)";
    ctx.shadowBlur = 10;
    ctx.fillStyle = isGold ? "#ffe488" : "#fff7e2";
    ctx.font = "bold 30px Georgia, serif";
    ctx.fillText(banner.title, VIEW_W * 0.5, y + 4);
    ctx.shadowBlur = 6;
    ctx.fillStyle = "#f2e1b8";
    ctx.font = "italic 15px Georgia, serif";
    ctx.fillText(banner.subtitle, VIEW_W * 0.5, y + 26);
    ctx.restore();
  }

  drawBossBar(ctx, boss) {
    const bw = 620;
    const bh = 18;
    const bx = (VIEW_W - bw) * 0.5;
    const by = VIEW_H - 64;
    ctx.save();
    ctx.textAlign = "center";
    ctx.shadowColor = "rgba(22, 12, 6, 0.9)";
    ctx.shadowBlur = 8;
    ctx.fillStyle = "#fff1c9";
    ctx.font = "bold 16px Georgia, serif";
    ctx.fillText(boss.name, VIEW_W * 0.5, by - 10);
    ctx.shadowBlur = 0;

    ctx.fillStyle = "rgba(38, 22, 12, 0.85)";
    ctx.beginPath();
    ctx.roundRect(bx - 4, by - 4, bw + 8, bh + 8, 12);
    ctx.fill();
    const pct = Math.max(0, boss.hp / boss.maxHp);
    const barGrad = ctx.createLinearGradient(bx, by, bx + bw, by);
    barGrad.addColorStop(0, boss.phase === 2 ? "#e85d22" : "#d98d24");
    barGrad.addColorStop(1, boss.phase === 2 ? "#ffaa44" : "#ffe078");
    ctx.fillStyle = barGrad;
    ctx.beginPath();
    ctx.roundRect(bx, by, Math.max(0, bw * pct), bh, 9);
    ctx.fill();
    ctx.strokeStyle = HONEY_LIGHT;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(bx - 2, by - 2, bw + 4, bh + 4, 11);
    ctx.stroke();
    ctx.restore();
  }

  drawDialogueBox(ctx, dialogue, time) {
    const line = dialogue.lines[dialogue.index];
    if (!line) return;
    const bw = 840;
    const bh = 152;
    const bx = (VIEW_W - bw) * 0.5;
    const by = VIEW_H - bh - 26;
    ctx.save();
    ctx.fillStyle = "rgba(247, 238, 214, 0.97)";
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 14);
    ctx.fill();
    ctx.stroke();

    // Inner filigree border
    ctx.strokeStyle = "rgba(138, 96, 42, 0.45)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(bx + 7, by + 7, bw - 14, bh - 14, 10);
    ctx.stroke();

    // Painted portrait frame
    ctx.save();
    ctx.fillStyle = PARCHMENT_SHADOW;
    ctx.strokeStyle = INK_SOFT;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx + 20, by + 20, 112, 112, 10);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(bx + 20, by + 20, 112, 112, 10);
    ctx.clip();
    drawNPC(ctx, { id: line.speaker, x: bx + 76, y: by + 120, facing: 1 }, this.assets, time);
    ctx.restore();

    ctx.fillStyle = "#8a561a";
    ctx.font = "bold 20px Georgia, serif";
    ctx.textAlign = "left";
    ctx.fillText(line.name, bx + 154, by + 46);

    ctx.fillStyle = INK_DARK;
    ctx.font = "18px Georgia, serif";
    this.wrapText(ctx, line.text, bx + 154, by + 78, bw - 188, 26);

    ctx.fillStyle = INK_SOFT;
    ctx.font = "italic 12.5px Georgia, serif";
    ctx.textAlign = "right";
    ctx.fillText("Press Enter / Space / E to continue ▸", bx + bw - 26, by + bh - 18);
    ctx.restore();
  }

  wrapText(ctx, text, x, y, maxW, lineH) {
    const words = text.split(" ");
    let line = "";
    let cy = y;
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, cy);
        line = w;
        cy += lineH;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, cy);
  }

  drawFullMap(ctx, game) {
    ctx.save();
    ctx.fillStyle = "rgba(24, 16, 10, 0.72)";
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    const mw = 820;
    const mh = 476;
    const mx = (VIEW_W - mw) * 0.5;
    const my = (VIEW_H - mh) * 0.5;
    ctx.fillStyle = PARCHMENT;
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(mx, my, mw, mh, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = INK_DARK;
    ctx.font = "bold 28px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("Atlas of the Hundred Acre Hollow", VIEW_W * 0.5, my + 50);

    const cw = 214;
    const ch = 104;
    const ox = mx + 56;
    const oy = my + 88;
    for (const id of ROOM_ORDER) {
      const r = game.rooms[id];
      const known = game.flags.discoveredRooms.has(id);
      const isCur = id === game.currentRoomId;
      const rx = ox + r.gridX * (cw + 34);
      const ry = oy + r.gridY * (ch + 28);
      ctx.fillStyle = isCur ? "#f6cf6e" : known ? "#dfd0b0" : "rgba(180, 164, 134, 0.35)";
      ctx.strokeStyle = isCur ? "#8a5a14" : INK_DARK;
      ctx.lineWidth = isCur ? 3.5 : 2;
      ctx.beginPath();
      ctx.roundRect(rx, ry, cw, ch, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = known || isCur ? INK_DARK : "rgba(90, 72, 52, 0.5)";
      ctx.font = "bold 14.5px Georgia, serif";
      ctx.fillText(known || isCur ? r.name : "Uncharted", rx + cw * 0.5, ry + 48);
      if (isCur) {
        ctx.font = "italic 12px Georgia, serif";
        ctx.fillText("• You are here", rx + cw * 0.5, ry + 72);
      }
    }

    ctx.fillStyle = INK_SOFT;
    ctx.font = "14px Georgia, serif";
    ctx.fillText("Press Tab or Esc to close", VIEW_W * 0.5, my + mh - 24);
    ctx.restore();
  }

  drawPauseOverlay(ctx, game) {
    ctx.save();
    ctx.fillStyle = "rgba(24, 16, 10, 0.72)";
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    const bw = 640;
    const bh = 468;
    const bx = (VIEW_W - bw) * 0.5;
    const by = (VIEW_H - bh) * 0.5;
    ctx.fillStyle = PARCHMENT;
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = INK_DARK;
    ctx.textAlign = "center";
    ctx.font = "bold 28px Georgia, serif";
    ctx.fillText("Paused — Field Notes", VIEW_W * 0.5, by + 52);

    const rows = [
      ["Move", "A / D or Left / Right"],
      ["Jump / Wall-Jump", "Space or Z"],
      ["Slash / Pogo (in air)", "J / X / Left-Click  (+ W/S for Up/Down)"],
      ["Parry / Deflect", "Slash enemy lunges or orbs!"],
      ["Thread-Needle Cast", "F / V / Middle-Click  (30% honey)"],
      ["Blue-Thread Dash", "Shift / K / L / Right-Click"],
      ["Honey-Bind Heal", "H / C / Q  (uses 55% honey)"],
      ["Talk / Rest on Bench", "E or Up"],
      ["Atlas Map / Mute", "Tab / M"],
    ];
    ctx.font = "15px Georgia, serif";
    rows.forEach(([k, v], i) => {
      const ry = by + 104 + i * 32;
      ctx.textAlign = "left";
      ctx.fillStyle = "#7a5221";
      ctx.fillText(k, bx + 64, ry);
      ctx.textAlign = "right";
      ctx.fillStyle = INK_DARK;
      ctx.fillText(v, bx + bw - 64, ry);
    });

    ctx.textAlign = "center";
    ctx.fillStyle = INK_DARK;
    ctx.font = "bold 16px Georgia, serif";
    ctx.fillText(
      `Progress: ${game.completionPercent}%   •   Charms: ${game.flags.relics.size}/4   •   Drops: ${game.stats.honeyDrops}   •   Time: ${formatTime(game.stats.time)}`,
      VIEW_W * 0.5,
      by + bh - 54
    );
    ctx.fillText("Press Esc / P to resume", VIEW_W * 0.5, by + bh - 26);
    ctx.restore();
  }

  // ---------- Breathtaking Full-Bleed Key Art Title Screen ----------
  drawTitleScreen(ctx, game) {
    ctx.save();
    const hero = this.assets ? this.assets.get("title_hero") : null;
    if (hero) {
      // Gentle living Ken Burns breathing zoom
      const zoom = 1.03 + Math.sin(game.time * 0.28) * 0.02;
      const dw = VIEW_W * zoom;
      const dh = VIEW_H * zoom;
      ctx.drawImage(hero, (VIEW_W - dw) * 0.5, (VIEW_H - dh) * 0.5, dw, dh);
    } else {
      ctx.fillStyle = "#eedcb0";
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }

    // Floating warm golden pollen motes over painting
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 26; i++) {
      const px = ((i * 89 + game.time * (14 + (i % 5) * 3)) % (VIEW_W + 40)) - 20;
      const py = ((i * 57 + Math.sin(game.time * 0.8 + i) * 32) % VIEW_H + VIEW_H) % VIEW_H;
      const r = 1.8 + (i % 3) * 1.1;
      ctx.fillStyle = `rgba(255, 240, 178, ${0.35 + Math.sin(game.time * 2 + i) * 0.22})`;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Subtle soft atmospheric wash behind upper-left title area (leaving Pooh & valley completely vivid!)
    const scrim = ctx.createRadialGradient(390, 215, 60, 390, 215, 440);
    scrim.addColorStop(0, "rgba(252, 240, 206, 0.55)");
    scrim.addColorStop(1, "rgba(252, 240, 206, 0)");
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, 860, 480);

    // Bottom dark gradient grounding disclaimer legibly
    const botGrad = ctx.createLinearGradient(0, VIEW_H - 120, 0, VIEW_H);
    botGrad.addColorStop(0, "rgba(24, 16, 10, 0)");
    botGrad.addColorStop(1, "rgba(24, 16, 10, 0.82)");
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, VIEW_H - 120, VIEW_W, 120);

    // Title Typography in upper-left/center open golden sky
    const titleX = 372;
    ctx.textAlign = "center";
    ctx.shadowColor = "rgba(255, 246, 216, 0.85)";
    ctx.shadowBlur = 16;
    ctx.fillStyle = "#2b1d12";
    ctx.font = "bold 56px Georgia, serif";
    ctx.fillText("HUNDRED ACRE", titleX, 168);
    ctx.fillText("HOLLOW", titleX, 228);

    ctx.shadowBlur = 8;
    ctx.fillStyle = "#5d3f1d";
    ctx.font = "italic 23px Georgia, serif";
    ctx.fillText("A Honey-Thread Metroidvania", titleX, 268);
    ctx.shadowBlur = 0;

    // Knitted blue-thread flourish
    ctx.strokeStyle = SCARF_BLUE;
    ctx.lineWidth = 3.5;
    ctx.setLineDash([9, 6]);
    ctx.beginPath();
    ctx.moveTo(titleX - 170, 290);
    ctx.lineTo(titleX + 170, 290);
    ctx.stroke();
    ctx.setLineDash([]);

    // Tactile Begin Expedition button
    const pulse = 1 + Math.sin(game.time * 3.4) * 0.025;
    ctx.save();
    ctx.translate(titleX, 348);
    ctx.scale(pulse, pulse);
    ctx.shadowColor = "rgba(26, 16, 8, 0.4)";
    ctx.shadowBlur = 18;
    ctx.fillStyle = "rgba(247, 237, 212, 0.96)";
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-156, -27, 312, 54, 27);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.stroke();
    ctx.fillStyle = INK_DARK;
    ctx.font = "bold 21px Georgia, serif";
    ctx.fillText("Begin Expedition", 0, 7);
    ctx.restore();

    ctx.fillStyle = "#2e2014";
    ctx.font = "bold 13px Georgia, serif";
    ctx.fillText(
      game.hasSave ? "Enter: New  ·  Shift+Enter: Continue" : "Enter / Space / Click to Play",
      titleX,
      404
    );

    // Centered, completely unclipped Public-Domain Disclaimer
    ctx.fillStyle = "rgba(26, 18, 12, 0.84)";
    ctx.strokeStyle = "rgba(245, 226, 182, 0.30)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(76, VIEW_H - 74, VIEW_W - 152, 54, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#f2e3c0";
    ctx.font = "13px Georgia, serif";
    ctx.textAlign = "center";
    this.wrapText(ctx, GAME_DISCLAIMER, VIEW_W * 0.5, VIEW_H - 50, 1060, 19);

    ctx.restore();
  }

  drawVictoryOverlay(ctx, game) {
    ctx.save();
    ctx.fillStyle = "rgba(26, 16, 10, 0.72)";
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    const bw = 690;
    const bh = 402;
    const bx = (VIEW_W - bw) * 0.5;
    const by = (VIEW_H - bh) * 0.5;
    ctx.fillStyle = PARCHMENT;
    ctx.strokeStyle = HONEY_GOLD;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 18);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = "#8a5a14";
    ctx.font = "bold 36px Georgia, serif";
    ctx.fillText("The Honey-Thread is Mended!", VIEW_W * 0.5, by + 64);

    ctx.fillStyle = INK_SOFT;
    ctx.font = "italic 17px Georgia, serif";
    ctx.fillText("The Great Heffalump smiles — the Ink-Mist clears, and the Wood remembers.", VIEW_W * 0.5, by + 100);

    // Full public-domain celebratory picnic cast row!
    const cast = ["owl", "piglet", "eeyore", "tigger", "rabbit", "kanga"];
    cast.forEach((id, i) => {
      drawNPC(ctx, { id, x: bx + 115 + i * 92, y: by + 228, facing: 1 }, this.assets, game.time);
    });

    ctx.fillStyle = INK_DARK;
    ctx.font = "bold 17px Georgia, serif";
    ctx.fillText(
      `Completion: ${game.completionPercent}%   •   Charms: ${game.flags.relics.size}/4   •   Drops: ${game.stats.honeyDrops}   •   Time: ${formatTime(game.stats.time)}`,
      VIEW_W * 0.5,
      by + 294
    );

    ctx.fillStyle = SCARF_LIGHT;
    ctx.strokeStyle = INK_DARK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(VIEW_W * 0.5 - 125, by + 322, 250, 44, 22);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK_DARK;
    ctx.font = "bold 17px Georgia, serif";
    ctx.fillText("Play Again  (Enter)", VIEW_W * 0.5, by + 350);
    ctx.restore();
  }
}
