// Pure DOM-free Game coordinator — Hundred Acre Hollow: The Great Expotition
// Story: The Ink-Mist of Forgetting settles over the Wood as Christopher Robin prepares to leave.
// Features: 6 tree-integrated rooms, bobbing Poohsticks logs, Blustery updrafts, secret walls,
// shortcut bell-levers, breakable honey-jars, 4 charms, Blue Balloon Glide, Great Heffalump boss,
// safe localStorage auto-save/continue, and guaranteed hazard i-frame rescue.

import {
  BIOMES,
  BOIL_FPS,
  HIT_SILK_GAIN,
  JAR_SILK_GAIN,
  PARRY_IFRAMES,
  PARRY_SILK_GAIN,
  RELIC_DEFS,
  SILK_CAST_DAMAGE,
  SILK_CAST_EMPOWERED_DAMAGE,
  SILK_CAST_SPEED,
  VIEW_H,
  VIEW_W,
} from "./constants.js";
import { Enemy, GreatHeffalump, ParticleSystem, Projectile } from "./entities.js";
import { Player } from "./player.js";
import { aabbOverlap, circleRectOverlap, clamp, lerp } from "./utils.js";
import { createRooms } from "./world/rooms.js";

const SAVE_KEY = "hundred_acre_hollow_save_v2";

const DIALOGUES = {
  owl: (flags) => {
    if (flags.bossDefeated) {
      return [
        { speaker: "owl", name: "Owl", text: "Splendid Expotition! The Ink-Mist has parted over Galleons Lap, and every memory gleams like honey." },
        { speaker: "owl", name: "Owl", text: "A bear of very little brain has kept the whole Hundred Acre Wood from being forgotten." },
      ];
    }
    if (!flags.abilities.dash) {
      return [
        { speaker: "owl", name: "Owl", text: "Good day, Pooh! A strange twilight Ink-Mist is drifting down from Galleons Lap since Christopher Robin wrote his note." },
        { speaker: "owl", name: "Owl", text: "Woozles, Wizzles, and bewildered Heffalumps have wandered loose! Head east over Poohsticks Brook to Piglet's Root-Warrens." },
        { speaker: "owl", name: "Owl", text: "Tip: Slash downward (S + J or X) over hanging Honey-Bells to bounce — and break honey-jars for extra silk!" },
      ];
    }
    if (!flags.abilities.walljump) {
      return [
        { speaker: "owl", name: "Owl", text: "Ah! Piglet's blue thread suits you famously. Dash west across the bramble-brook toward the Six Pine Trees!" },
        { speaker: "owl", name: "Owl", text: "Mind the Jagulars perched high on the pine boughs — when one calls 'Halloo!', step aside before it drops!" },
      ];
    }
    if (!flags.abilities.balloon) {
      return [
        { speaker: "owl", name: "Owl", text: "Now spring right up this twin oak chimney to Rabbit's Garden & the Great Honey-Tree!" },
        { speaker: "owl", name: "Owl", text: "Kanga & Roo kept your sky-blue balloon safe for the Blustery-Day updrafts up there." },
      ];
    }
    return [
      { speaker: "owl", name: "Owl", text: "Ride the golden updrafts east across the Honey-Tree to Galleons Lap — the Enchanted Place." },
      { speaker: "owl", name: "Owl", text: "The Great Heffalump guards the Ink-Mist in a cracked honey-jar helmet. Be gentle, and be brave, Pooh!" },
    ];
  },
  piglet: (flags) => {
    if (!flags.abilities.dash) {
      return [
        { speaker: "piglet", name: "Piglet", text: "Oh d-d-dear, Pooh! Those tangled briars crept right across my doorway when the Ink-Mist began!" },
        { speaker: "piglet", name: "Piglet", text: "I knitted my very bravest spool of scarf-thread for you. Press Shift (or K) to dart cleanly through the air!" },
        { speaker: "piglet", name: "Piglet", text: "Psst... the cracked wax wall just behind me sounds hollow. Try giving it a tap with your honey-dipper!" },
      ];
    }
    return [
      { speaker: "piglet", name: "Piglet", text: "Dash right across the upper root bridges to return to Poohsticks Brook. I'll keep the lanterns lit!" },
    ];
  },
  eeyore: (flags) => {
    if (flags.abilities.walljump) {
      return [
        { speaker: "eeyore", name: "Eeyore", text: "Tigger bounced off your scarf already, did he? Suppose my stick house stayed upright, somehow." },
        { speaker: "eeyore", name: "Eeyore", text: "Look up in the Six Pines if you haven't — dropped a little silver thistle up there. Shiny sort of thing." },
      ];
    }
    return [
      { speaker: "eeyore", name: "Eeyore", text: "Hello, Pooh. Thanks for noticing me. The drizzle makes the Woozle footprints glow, which seems rather dramatic." },
      { speaker: "eeyore", name: "Eeyore", text: "Tigger went bouncing west past the Six Pine Trees. Watch out for Jagulars calling 'Halloo' overhead." },
    ];
  },
  tigger: (flags) => {
    if (!flags.abilities.walljump) {
      return [
        { speaker: "tigger", name: "Tigger", text: "Hoo-hoo-hoo! Caught me mid-bounce, buddy bear! The Ink-Mist can't slow down a proper springy tail!" },
        { speaker: "tigger", name: "Tigger", text: "Here's my secret Spring-Cling! Slide against steep tree trunks and tap Space to leap sky-high!" },
        { speaker: "tigger", name: "Tigger", text: "Your pogo bounces climb higher now too! Try bouncing up that pine chimney for Eeyore's shiny thistle!" },
      ];
    }
    return [
      { speaker: "tigger", name: "Tigger", text: "Hop back east to Mr. Sanders' Oak and spring right up into Rabbit's Garden!" },
    ];
  },
  rabbit: (flags) => {
    if (flags.abilities.balloon) {
      return [
        { speaker: "rabbit", name: "Rabbit", text: "My carrots are practically organized, thank you — now ride those Blustery updrafts straight to Galleons Lap!" },
      ];
    }
    return [
      { speaker: "rabbit", name: "Rabbit", text: "Honestly! First the Ink-Mist, then Wizzles scattering oak leaves over my garden path, and now a Heffalump on the hilltop!" },
      { speaker: "rabbit", name: "Rabbit", text: "Speak with Kanga & Roo right beside me — they stitched up your sky-blue balloon so you can glide across the gusts!" },
    ];
  },
  kanga: (flags) => {
    if (!flags.abilities.balloon) {
      return [
        { speaker: "kanga", name: "Kanga & Roo", text: "There you are, dear Pooh! Roo found your sky-blue balloon drifting near the Honey-Tree and tied the knot tight." },
        { speaker: "kanga", name: "Kanga & Roo", text: "Hold Space in midair to float softly — and whenever you enter a shimmering wind updraft, it'll carry you skyward!" },
        { speaker: "kanga", name: "Kanga & Roo", text: "Tell the Great Heffalump he doesn't have to be afraid of the Wood being forgotten. We'll always remember." },
      ];
    }
    return [
      { speaker: "kanga", name: "Kanga & Roo", text: "Hold Space in the golden gusts east of here to glide straight across to Galleons Lap. Be safe, Pooh!" },
    ];
  },
};

function readStorage() {
  try {
    if (typeof localStorage === "undefined") return null;
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeStorage(data) {
  try {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // Ignore private-mode / quota errors safely
  }
}

export class Game {
  constructor({ audio = null } = {}) {
    this.audio = audio;
    this.mode = "title"; // title | playing | paused | map | dialogue | victory
    this.rooms = createRooms();
    this.currentRoomId = "glade";
    this.enemies = [];
    this.projectiles = [];
    this.boss = null;
    this.bossLocked = false;
    this.waterRipples = [];
    this.callouts = [];
    this.hitSparks = [];

    this.player = new Player(700, 814);
    this.particles = new ParticleSystem();

    this.flags = this._defaultFlags();
    this.stats = { time: 0, deaths: 0, honeyDrops: 0 };
    this.hasSave = Boolean(readStorage());

    this.camX = 0;
    this.camY = 0;
    this.shake = 0;
    this.hitstop = 0;
    this.fadeAlpha = 0;
    this.transition = null;
    this.doorCooldown = 0;

    this.time = 0;
    this.boilFrame = 0;

    this.areaBanner = null;
    this.abilityBanner = null;
    this.dialogue = null;
    this.nearbyPrompt = null;
    this.bossDefeatTimer = 0;
    this.victoryReady = false;
    this.savedModeBeforePause = "playing";

    this.loadRoom("glade", "start", { instantCamera: true, silentBanner: true });
  }

  _defaultFlags() {
    return {
      abilities: { dash: false, walljump: false, balloon: false },
      relics: new Set(),
      gatesBroken: new Set(),
      jarsBroken: new Set(),
      leversPulled: new Set(),
      discoveredRooms: new Set(["glade"]),
      bossDefeated: false,
      respawnRoom: "glade",
      respawnBenchId: "bench_glade",
    };
  }

  serializeSave() {
    return {
      abilities: { ...this.flags.abilities },
      relics: Array.from(this.flags.relics),
      gatesBroken: Array.from(this.flags.gatesBroken),
      jarsBroken: Array.from(this.flags.jarsBroken),
      leversPulled: Array.from(this.flags.leversPulled),
      discoveredRooms: Array.from(this.flags.discoveredRooms),
      bossDefeated: this.flags.bossDefeated,
      respawnRoom: this.flags.respawnRoom,
      respawnBenchId: this.flags.respawnBenchId,
      honeyDrops: this.stats.honeyDrops,
      time: this.stats.time,
      deaths: this.stats.deaths,
    };
  }

  saveGame() {
    writeStorage(this.serializeSave());
    this.hasSave = true;
  }

  loadSaveData(data) {
    if (!data) return false;
    this.rooms = createRooms();
    this.flags = {
      abilities: {
        dash: Boolean(data.abilities && data.abilities.dash),
        walljump: Boolean(data.abilities && data.abilities.walljump),
        balloon: Boolean(data.abilities && data.abilities.balloon),
      },
      relics: new Set(data.relics || []),
      gatesBroken: new Set(data.gatesBroken || []),
      jarsBroken: new Set(data.jarsBroken || []),
      leversPulled: new Set(data.leversPulled || []),
      discoveredRooms: new Set(data.discoveredRooms || ["glade"]),
      bossDefeated: Boolean(data.bossDefeated),
      respawnRoom: data.respawnRoom || "glade",
      respawnBenchId: data.respawnBenchId || "bench_glade",
    };
    this.stats = {
      time: Number(data.time) || 0,
      deaths: Number(data.deaths) || 0,
      honeyDrops: Number(data.honeyDrops) || 0,
    };
    const extraHearts =
      (this.flags.relics.has("sun_comb") ? 1 : 0) +
      (this.flags.relics.has("christopher_compass") ? 1 : 0);
    this.player = new Player(700, 814);
    this.player.maxHearts = 5 + extraHearts;
    this.player.hearts = this.player.maxHearts;
    this.mode = "playing";
    const r = this.rooms[this.flags.respawnRoom] || this.rooms.glade;
    const bench = r.benches.find((b) => b.id === this.flags.respawnBenchId) || r.benches[0];
    this.loadRoom(r.id, "start", { instantCamera: true, silentBanner: false });
    if (bench) {
      this.player.setPosition(bench.x - this.player.w * 0.5, bench.y - this.player.h);
      this.snapCamera();
    }
    return true;
  }

  continueGame() {
    const data = readStorage();
    if (data) return this.loadSaveData(data);
    this.startNewGame();
    return false;
  }

  get room() {
    return this.rooms[this.currentRoomId];
  }

  get biome() {
    return BIOMES[this.room.biome] || BIOMES.meadow;
  }

  get completionPercent() {
    let score = 0;
    if (this.flags.abilities.dash) score += 15;
    if (this.flags.abilities.walljump) score += 15;
    if (this.flags.abilities.balloon) score += 15;
    score += this.flags.relics.size * 7.5; // up to 30
    if (this.flags.bossDefeated) score += 25;
    return Math.min(100, Math.round(score));
  }

  startNewGame() {
    this.rooms = createRooms();
    this.flags = this._defaultFlags();
    this.stats = { time: 0, deaths: 0, honeyDrops: 0 };
    this.player = new Player(700, 814);
    this.boss = null;
    this.bossLocked = false;
    this.bossDefeatTimer = 0;
    this.dialogue = null;
    this.abilityBanner = null;
    this.mode = "playing";
    this.loadRoom("glade", "start", { instantCamera: true, silentBanner: false });
    if (this.audio) this.audio.setTrack("glade");
  }

  loadRoom(roomId, spawnKey, opts = {}) {
    const room = this.rooms[roomId];
    if (!room) return;
    this.currentRoomId = roomId;
    this.flags.discoveredRooms.add(roomId);

    for (const g of room.brambleGates) {
      g.broken = this.flags.gatesBroken.has(g.id);
    }
    for (const j of room.honeyJars) {
      j.broken = this.flags.jarsBroken.has(j.id);
    }
    for (const l of room.levers) {
      l.pulled = this.flags.leversPulled.has(l.id);
    }
    room.bells = room.bells.filter((b) => !b.temporary);

    const spawn = room.spawns[spawnKey] || room.spawns.start || Object.values(room.spawns)[0];
    this.player.setPosition(spawn.x, spawn.y);
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.dashTimer = 0;
    this.player.slashTimer = 0;
    this.player.slashCooldown = 0;
    this.player.slashBufferTimer = 0;
    this.player.slashRecoilTimer = 0;
    this.player.gliding = false;
    this.player.binding = false;
    this.player.sitting = false;
    this.hitstop = 0;
    this.doorCooldown = 0.28;
    this.waterRipples = [];
    this.callouts = [];
    this.hitSparks = [];

    this.enemies = room.enemies.map((def) => new Enemy(def));
    this.projectiles = [];

    if (room.id === "hive" && !this.flags.bossDefeated) {
      this.boss = new GreatHeffalump(room.bossSpawn.x, room.bossSpawn.y);
      this.bossLocked = false;
    } else {
      this.boss = null;
      this.bossLocked = false;
    }

    this.particles.items = [];
    this.particles.seedAmbient(room, this.biome);

    if (opts.instantCamera) {
      this.snapCamera();
    }
    if (!opts.silentBanner) {
      this.areaBanner = { title: room.name, subtitle: room.subtitle, timer: 2.8, max: 2.8 };
    }
    if (this.audio) {
      const musicKey = room.id === "hive" && this.flags.bossDefeated ? "victory" : room.music;
      this.audio.setTrack(musicKey);
    }
  }

  snapCamera() {
    const room = this.room;
    const maxX = Math.max(0, room.width - VIEW_W);
    const maxY = Math.max(0, room.height - VIEW_H);
    this.camX = clamp(this.player.cx - VIEW_W * 0.5, 0, maxX);
    this.camY = clamp(this.player.cy - VIEW_H * 0.52, 0, maxY);
  }

  addWaterRipple(x, y, maxR = 46) {
    this.waterRipples.push({ x, y, r: 6, maxR, life: 0.75, maxLife: 0.75 });
    if (this.waterRipples.length > 24) this.waterRipples.shift();
  }

  addCallout(x, y, text, color = "#ffe58c") {
    this.callouts.push({ x, y, text, color, life: 0.65, maxLife: 0.65 });
    if (this.callouts.length > 16) this.callouts.shift();
  }

  addHitSpark(x, y, angle = 0, isParry = false) {
    this.hitSparks.push({
      x,
      y,
      angle,
      isParry,
      life: isParry ? 0.22 : 0.16,
      maxLife: isParry ? 0.22 : 0.16,
    });
    if (this.hitSparks.length > 20) this.hitSparks.shift();
  }

  update(dt, input) {
    this.time += dt;
    this.boilFrame = Math.floor(this.time * BOIL_FPS) % 3;

    if (input.mutePressed && this.audio) {
      this.audio.toggleMute();
    }
    if (this.audio) {
      this.audio.update(dt);
    }

    if (this.areaBanner) {
      this.areaBanner.timer -= dt;
      if (this.areaBanner.timer <= 0) this.areaBanner = null;
    }
    if (this.abilityBanner) {
      this.abilityBanner.timer -= dt;
      if (this.abilityBanner.timer <= 0) this.abilityBanner = null;
    }

    if (this.mode === "title") {
      this.updateAmbientWorld(dt);
      this.camX = lerp(this.camX, 340 + Math.sin(this.time * 0.2) * 140, dt * 0.5);
      this.camY = clamp(this.room.height - VIEW_H - 18, 0, Math.max(0, this.room.height - VIEW_H));
      if (input.confirmPressed || input.jumpPressed) {
        if (this.audio) this.audio.unlock();
        if (this.hasSave && input.shiftHeld) {
          this.continueGame();
        } else {
          this.startNewGame();
        }
      }
      return;
    }

    if (this.mode === "victory") {
      this.updateAmbientWorld(dt);
      if (input.confirmPressed || input.jumpPressed) {
        this.startNewGame();
      }
      return;
    }

    if (input.pausePressed) {
      if (this.mode === "paused" || this.mode === "map") {
        this.mode = this.savedModeBeforePause;
      } else if (this.mode === "playing") {
        this.savedModeBeforePause = "playing";
        this.mode = "paused";
      }
      return;
    }

    if (input.mapPressed && (this.mode === "playing" || this.mode === "map")) {
      this.mode = this.mode === "map" ? "playing" : "map";
      return;
    }

    if (this.mode === "paused" || this.mode === "map") return;

    if (this.mode === "dialogue") {
      this.updateAmbientWorld(dt);
      if (input.confirmPressed || input.interactPressed) {
        this.advanceDialogue();
      }
      return;
    }

    this.stats.time += dt;

    if (this.transition) {
      this.transition.timer += dt;
      if (this.transition.phase === "out") {
        this.fadeAlpha = clamp(this.transition.timer / 0.18, 0, 1);
        if (this.transition.timer >= 0.18) {
          this.loadRoom(this.transition.targetRoom, this.transition.targetSpawn, { instantCamera: true });
          this.transition.phase = "in";
          this.transition.timer = 0;
        }
      } else {
        this.fadeAlpha = clamp(1 - this.transition.timer / 0.22, 0, 1);
        if (this.transition.timer >= 0.22) {
          this.transition = null;
          this.fadeAlpha = 0;
        }
      }
      return;
    }

    if (this.hitstop > 0) {
      this.hitstop = Math.max(0, this.hitstop - dt);
      this.shake = Math.max(0, this.shake - dt * 28);
      return;
    }

    if (this.doorCooldown > 0) this.doorCooldown = Math.max(0, this.doorCooldown - dt);
    this.shake = Math.max(0, this.shake - dt * 32);

    // Update spring physics for bobbing Poohsticks rafts BEFORE player collision
    for (const p of this.room.platforms) {
      if (!p.bobbing) continue;
      const spring = -26 * p.offsetY;
      const damp = -4.2 * p.velY;
      p.velY += (spring + damp) * dt;
      p.offsetY += p.velY * dt;
      p.offsetY = clamp(p.offsetY, -10, 20);
      p.y = p.baseY + Math.sin(this.time * 1.9 + p.x * 0.01) * 3.5 + p.offsetY;
    }

    const events = this.player.update(dt, input, this.room, this.flags.abilities, true, this.flags.relics);
    this.handlePlayerEvents(events);

    this.resolveSlashHits();

    for (const e of this.enemies) {
      e.update(dt, this.player, this.room);
      if (e.pendingProjectile) {
        this.projectiles.push(e.pendingProjectile);
        e.pendingProjectile = null;
      }
      if (e.pendingDust) {
        this.particles.burst(e.cx, e.y + e.h, 3, "#d9c8a4", 58, { gravity: 80, size: 3.2 });
        e.pendingDust = false;
      }
    }
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      this.projectiles[i].update(dt, this.room);
      if (!this.projectiles[i].alive) this.projectiles.splice(i, 1);
    }
    this.resolvePlayerProjectiles();

    for (let i = this.callouts.length - 1; i >= 0; i--) {
      this.callouts[i].y -= 34 * dt;
      this.callouts[i].life -= dt;
      if (this.callouts[i].life <= 0) this.callouts.splice(i, 1);
    }
    for (let i = this.hitSparks.length - 1; i >= 0; i--) {
      this.hitSparks[i].life -= dt;
      if (this.hitSparks[i].life <= 0) this.hitSparks.splice(i, 1);
    }

    if (this.boss) {
      if (this.boss.state === "dormant" && this.player.cx > 320) {
        this.boss.activate();
        this.bossLocked = true;
        this.areaBanner = { title: this.boss.name, subtitle: this.boss.subtitle, timer: 2.6, max: 2.6 };
        if (this.audio) this.audio.playBossTelegraph();
      }
      this.boss.update(dt, this.player, this.room, {
        onTelegraph: () => {
          if (this.audio) this.audio.playBossTelegraph();
        },
        onSpawnProjectile: (proj) => this.projectiles.push(proj),
        onSlamImpact: (ix, iy) => {
          this.shake = 16;
          this.particles.burst(ix, iy - 6, 20, "#f3c766", 260, { gravity: 320, size: 6 });
        },
        onSummonBells: () => this.summonBossBells(),
      });
      if (this.boss.state === "defeated") {
        this.bossDefeatTimer += dt;
        if (this.bossDefeatTimer >= 1.6) {
          this.mode = "victory";
          this.victoryReady = true;
          this.saveGame();
          if (this.audio) this.audio.setTrack("victory");
        }
      }
    }

    this.resolveHazardsAndDamage();
    this.checkRelics();
    this.updateInteractions(input);
    this.checkDoors();
    this.updateAmbientWorld(dt);
    this.updateCamera(dt);
  }

  handlePlayerEvents(events) {
    if (events.jumped) {
      if (this.audio) this.audio.playJump();
      this.particles.burst(this.player.cx, this.player.y + this.player.h, 5, "#efe2c0", 90, { gravity: 90, size: 4 });
    }
    if (events.wallJumped) {
      if (this.audio) this.audio.playWallJump();
      this.particles.burst(this.player.cx, this.player.cy, 7, "#f7d98b", 120, { gravity: 110 });
    }
    if (events.wallSlideDust) {
      const wx = this.player.touchingWall === 1 ? this.player.x + this.player.w : this.player.x;
      this.particles.burst(wx, this.player.cy + 10, 2, "#8f9e6b", 55, { gravity: 90, size: 3.2, shape: "petal" });
    }
    if (events.landed) {
      if (this.audio) this.audio.playLand();
      this.particles.burst(this.player.cx, this.player.y + this.player.h, 4, "#e6d2a8", 75, { gravity: 70, size: 3.5 });
    }
    if (events.splashedLog) {
      this.addWaterRipple(this.player.cx, 980, 56);
      this.particles.burst(this.player.cx, this.player.y + this.player.h, 7, "#bfe4ec", 110, { gravity: 190, size: 3.5 });
    }
    if (events.dashed) {
      if (this.audio) this.audio.playDash();
      this.shake = Math.max(this.shake, 4);
      this.particles.burst(this.player.cx, this.player.cy, 10, "#88b2d3", 170, { gravity: 40, size: 4 });
    }
    if (events.slashed) {
      if (this.audio) this.audio.playSlash();
    }
    if (events.silkCast) {
      const empowered = this.flags.relics.has("christopher_compass");
      this.projectiles.push(
        new Projectile({
          x: events.silkCast.x,
          y: events.silkCast.y,
          vx: events.silkCast.dir * SILK_CAST_SPEED,
          vy: 0,
          w: 58,
          h: 18,
          radius: 16,
          kind: "honey_needle",
          owner: "player",
          deflectable: false,
          piercing: true,
          damage: empowered ? SILK_CAST_EMPOWERED_DAMAGE : SILK_CAST_DAMAGE,
          life: 0.72,
        })
      );
      if (this.audio) this.audio.playNeedleCast();
      this.shake = Math.max(this.shake, 5);
      this.particles.burst(events.silkCast.x, events.silkCast.y, 12, "#fff0ad", 180, {
        gravity: 0,
        size: 3.6,
        biasX: events.silkCast.dir * 160,
      });
    }
    if (events.bindStarted) {
      if (this.audio) this.audio.playBindStart();
    }
    if (events.bindCompleted) {
      if (this.audio) this.audio.playBindComplete();
      this.particles.burst(this.player.cx, this.player.cy, 18, "#f8d573", 190, { gravity: -40, size: 5 });
    }
    if (events.hurt) {
      if (this.audio) this.audio.playHurt();
      this.hitstop = 0.06;
      this.shake = 12;
      this.particles.burst(this.player.cx, this.player.cy, 12, "#f0b467", 200);
    }
    if (events.died) {
      this.respawnAtBench();
    }
  }

  resolveSlashHits() {
    const wideSlash = this.flags.relics.has("silver_thistle");
    const box = this.player.getSlashHitbox(wideSlash);
    if (!box) return;
    const isDown = this.player.slashDir === "down";
    const empowered = this.flags.relics.has("christopher_compass");
    const dmg = this.player.getDamage(empowered);
    const dirX = this.player.slashDir === "left" ? -1 : this.player.slashDir === "right" ? 1 : this.player.facing;

    // Honey-Bells
    for (const bell of this.room.bells) {
      const hitKey = `bell_${bell.id}_${this.player.slashSeq}`;
      if (this.player.slashHitIds.has(hitKey)) continue;
      if (circleRectOverlap(bell.x, bell.y, bell.radius + 10, box)) {
        this.player.slashHitIds.add(hitKey);
        bell.angVel += dirX * 7.2 + (Math.random() - 0.5) * 1.4;
        bell.glow = 1.0;
        if (isDown) this.player.triggerPogo(this.flags.abilities, true);
        else this.player.addSilk(5);
        this.hitstop = 0.032;
        this.shake = Math.max(this.shake, 4);
        if (this.audio) this.audio.playPogo(this.player.pogoCombo);
        this.particles.burst(bell.x, bell.y, 10, "#fae089", 150, { gravity: 120, size: 4 });
      }
    }

    // Breakable Ceramic Honey-Jars!
    for (const jar of this.room.honeyJars) {
      if (jar.broken) continue;
      const hitKey = `jar_${jar.id}_${this.player.slashSeq}`;
      if (this.player.slashHitIds.has(hitKey)) continue;
      const jRect = { x: jar.x - 18, y: jar.y - 24, w: 36, h: 42 };
      if (aabbOverlap(box, jRect)) {
        this.player.slashHitIds.add(hitKey);
        jar.broken = true;
        this.flags.jarsBroken.add(jar.id);
        this.player.addSilk(JAR_SILK_GAIN);
        this.stats.honeyDrops += 10;
        if (isDown) this.player.triggerPogo(this.flags.abilities, false);
        this.hitstop = 0.03;
        this.shake = Math.max(this.shake, 5);
        if (this.audio) this.audio.playPogo(3);
        this.particles.burst(jar.x, jar.y, 16, "#ffd662", 180, { gravity: 240, shape: "petal" });
      }
    }

    // Slashable Levers!
    for (const lever of this.room.levers) {
      if (lever.pulled) continue;
      const hitKey = `lever_${lever.id}_${this.player.slashSeq}`;
      if (this.player.slashHitIds.has(hitKey)) continue;
      const lRect = { x: lever.x - 24, y: lever.y - 60, w: 48, h: 62 };
      if (aabbOverlap(box, lRect)) {
        this.player.slashHitIds.add(hitKey);
        this.pullLever(lever);
      }
    }

    // Slashable Bramble Knot & Secret Wax Gates
    for (const gate of this.room.brambleGates) {
      if (gate.broken) continue;
      const hitKey = `gate_${gate.id}_${this.player.slashSeq}`;
      if (this.player.slashHitIds.has(hitKey)) continue;
      if (aabbOverlap(box, gate)) {
        this.player.slashHitIds.add(hitKey);
        gate.hp -= 1;
        gate.shake = 0.22;
        this.player.addSilk(6);
        if (isDown) this.player.triggerPogo(this.flags.abilities, false);
        this.hitstop = 0.04;
        this.shake = Math.max(this.shake, 6);
        this.particles.burst(gate.x + gate.w * 0.5, gate.y + gate.h * 0.5, 10, gate.secret ? "#f2c65e" : "#6c4f37", 170);
        if (gate.hp <= 0) {
          gate.broken = true;
          this.flags.gatesBroken.add(gate.id);
          if (this.audio) this.audio.playBrambleBreak();
          this.shake = 12;
          this.particles.burst(
            gate.x + gate.w * 0.5,
            gate.y + gate.h * 0.5,
            26,
            gate.secret ? "#ffd96b" : "#5d7442",
            240,
            { gravity: 280, shape: "petal" }
          );
          if (gate.secret) {
            this.areaBanner = { title: "Secret Passage Found!", subtitle: "Something precious glints within the wax", timer: 2.5, max: 2.5 };
          }
          this.saveGame();
        } else if (this.audio) {
          this.audio.playHit();
        }
      }
    }

    // Deflectable Enemy / Boss Projectiles!
    for (const p of this.projectiles) {
      if (p.owner !== "enemy" || !p.deflectable) continue;
      if (!aabbOverlap(box, p.rect)) continue;
      p.owner = "player";
      p.deflectable = false;
      p.damage = 24;
      p.life = 2.0;
      p.hitIds.clear();
      // Aim gently toward boss or nearest active enemy for juicy payoff!
      let aimTarget = this.boss && this.boss.alive && this.boss.state !== "dormant" ? this.boss : null;
      if (!aimTarget) {
        let bestDist = 480;
        for (const e of this.enemies) {
          if (!e.isActive()) continue;
          const d = Math.hypot(e.cx - p.x, e.cy - p.y);
          if (d < bestDist) {
            bestDist = d;
            aimTarget = e;
          }
        }
      }
      if (aimTarget) {
        const ang = Math.atan2(aimTarget.cy - p.y, aimTarget.cx - p.x);
        const spd = Math.max(500, Math.hypot(p.vx, p.vy) * 1.65);
        p.vx = Math.cos(ang) * spd;
        p.vy = Math.sin(ang) * spd;
      } else {
        p.vx = -p.vx * 1.65;
        p.vy = -p.vy * 1.35 - 40;
      }
      this.player.invulnTimer = Math.max(this.player.invulnTimer, PARRY_IFRAMES);
      this.player.parryFlashTimer = 0.18;
      this.player.addSilk(PARRY_SILK_GAIN);
      if (isDown) this.player.triggerPogo(this.flags.abilities, false);
      else if (this.player.slashDir !== "up") this.player.applySlashRecoil(dirX);
      this.hitstop = 0.072;
      this.shake = Math.max(this.shake, 10);
      if (this.audio) this.audio.playParry();
      this.addHitSpark(p.x, p.y, Math.random() * Math.PI, true);
      this.addCallout(p.x, p.y - 26, "DEFLECT!", "#fff4b8");
      this.particles.burst(p.x, p.y, 16, "#fff2ad", 220, { gravity: 40, size: 4.2 });
    }

    // Enemies (with Unified Parry Clash, Front-Armor Clink & Offensive Horizontal Recoil!)
    for (const enemy of this.enemies) {
      if (!enemy.isActive()) continue;
      const hitKey = `enemy_${enemy.id}_${this.player.slashSeq}`;
      if (this.player.slashHitIds.has(hitKey)) continue;
      if (aabbOverlap(box, enemy)) {
        this.player.slashHitIds.add(hitKey);

        if (enemy.isParryable()) {
          enemy.triggerParryStagger(dirX);
          const parryRes = enemy.takeDamage(Math.round(dmg * 1.15), dirX, { breakStagger: true });
          this.player.invulnTimer = Math.max(this.player.invulnTimer, PARRY_IFRAMES);
          this.player.parryFlashTimer = 0.18;
          this.player.addSilk(PARRY_SILK_GAIN);
          if (parryRes.died) this.stats.honeyDrops += 8;
          if (isDown) this.player.triggerPogo(this.flags.abilities, false, enemy.pogoBounceExtra);
          else if (this.player.slashDir !== "up") this.player.applySlashRecoil(dirX);
          this.hitstop = 0.078;
          this.shake = Math.max(this.shake, 11);
          if (this.audio) this.audio.playParry();
          this.addHitSpark(enemy.cx, enemy.cy, (Math.random() - 0.5) * 0.8, true);
          this.addCallout(enemy.cx, enemy.y - 18, "PARRY!", "#fff6c2");
          this.particles.burst(enemy.cx, enemy.cy, 20, "#fff2b0", 240, { gravity: 60, size: 4.5 });
          continue;
        }

        const isFrontHorizontal = !isDown && this.player.slashDir !== "up" && dirX === -enemy.facing;
        const wasArmored = enemy.isFrontArmored();
        const res = enemy.takeDamage(dmg, dirX, {
          isFrontHorizontal,
          breakStagger: isDown && wasArmored,
        });

        if (res.clinked) {
          this.player.applySlashRecoil(dirX);
          this.hitstop = 0.045;
          this.shake = Math.max(this.shake, 6);
          if (this.audio) this.audio.playClink();
          this.addHitSpark(enemy.cx - enemy.facing * 12, enemy.cy, 0.4, false);
          this.addCallout(enemy.cx, enemy.y - 16, "CLINK!", "#e8f0ff");
          this.particles.burst(enemy.cx, enemy.cy, 8, "#ffffff", 160, { gravity: 90, size: 3 });
          continue;
        }

        this.player.addSilk(HIT_SILK_GAIN);
        if (res.died) this.stats.honeyDrops += 6;
        if (isDown) {
          this.player.triggerPogo(this.flags.abilities, false, enemy.pogoBounceExtra);
          if (wasArmored && !res.died) {
            this.addCallout(enemy.cx, enemy.y - 22, "CRACK!", "#ffd96b");
          }
        } else if (this.player.slashDir !== "up") {
          this.player.applySlashRecoil(dirX);
        }
        this.hitstop = res.died ? 0.068 : 0.044;
        this.shake = Math.max(this.shake, res.died ? 10 : 6);
        if (this.audio) {
          if (res.died) this.audio.playEnemyDeath();
          else if (isDown && enemy.pogoBounceExtra) this.audio.playPogo(4);
          else this.audio.playHit();
        }
        this.addHitSpark(enemy.cx, enemy.cy, isDown ? Math.PI * 0.5 : (Math.random() - 0.5) * 0.7, false);
        this.particles.burst(enemy.cx, enemy.cy, res.died ? 20 : 9, res.died ? "#f8d573" : "#fce9b2", res.died ? 220 : 150, {
          shape: res.died ? "petal" : "circle",
        });
      }
    }

    // Boss (The Great Heffalump)
    if (this.boss && this.boss.alive && this.boss.state !== "dormant") {
      const hitKey = `boss_${this.player.slashSeq}`;
      if (!this.player.slashHitIds.has(hitKey) && aabbOverlap(box, this.boss)) {
        this.player.slashHitIds.add(hitKey);
        const res = this.boss.takeDamage(dmg);
        this.player.addSilk(HIT_SILK_GAIN);
        if (isDown) this.player.triggerPogo(this.flags.abilities, false, true);
        else if (this.player.slashDir !== "up") this.player.applySlashRecoil(dirX);
        this.hitstop = 0.044;
        this.shake = Math.max(this.shake, res.died ? 18 : res.phaseChanged ? 15 : 7);
        if (this.audio) {
          if (res.died) this.audio.playBossDefeat();
          else this.audio.playHit();
        }
        this.addHitSpark(this.boss.cx, this.boss.cy, isDown ? Math.PI * 0.5 : 0.25, res.phaseChanged);
        this.particles.burst(this.boss.cx, this.boss.cy, res.died ? 42 : 10, "#f9d66e", res.died ? 320 : 170, {
          shape: res.died ? "petal" : "circle",
        });
        if (res.phaseChanged) {
          this.areaBanner = { title: "The Jar Cracks!", subtitle: "Honey & starlight pour from the Great Heffalump", timer: 2.3, max: 2.3 };
        }
        if (res.died) {
          this.flags.bossDefeated = true;
          this.bossLocked = false;
          this.bossDefeatTimer = 0;
          this.projectiles = [];
          this.saveGame();
        }
      }
    }
  }

  resolvePlayerProjectiles() {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      if (!p.alive || p.owner !== "player") continue;
      const pRect = p.rect;
      const pDir = p.vx >= 0 ? 1 : -1;

      // Honey-jars
      for (const jar of this.room.honeyJars) {
        if (jar.broken) continue;
        const jRect = { x: jar.x - 18, y: jar.y - 24, w: 36, h: 42 };
        if (aabbOverlap(pRect, jRect)) {
          jar.broken = true;
          this.flags.jarsBroken.add(jar.id);
          this.player.addSilk(JAR_SILK_GAIN);
          this.stats.honeyDrops += 10;
          this.particles.burst(jar.x, jar.y, 14, "#ffd662", 160, { gravity: 220, shape: "petal" });
        }
      }

      // Levers
      for (const lever of this.room.levers) {
        if (lever.pulled) continue;
        const lRect = { x: lever.x - 24, y: lever.y - 60, w: 48, h: 62 };
        if (aabbOverlap(pRect, lRect)) {
          this.pullLever(lever);
        }
      }

      // Bramble & wax gates
      for (const gate of this.room.brambleGates) {
        if (gate.broken || p.hitIds.has(`gate_${gate.id}`)) continue;
        if (aabbOverlap(pRect, gate)) {
          p.hitIds.add(`gate_${gate.id}`);
          gate.hp -= 1;
          gate.shake = 0.22;
          this.particles.burst(gate.x + gate.w * 0.5, gate.y + gate.h * 0.5, 10, "#ffd96b", 170);
          if (gate.hp <= 0) {
            gate.broken = true;
            this.flags.gatesBroken.add(gate.id);
            if (this.audio) this.audio.playBrambleBreak();
            this.saveGame();
          }
          if (!p.piercing) p.alive = false;
        }
      }

      // Active enemies (piercing needles bypass front jar armor!)
      for (const enemy of this.enemies) {
        if (!enemy.isActive() || p.hitIds.has(`enemy_${enemy.id}`)) continue;
        if (aabbOverlap(pRect, enemy)) {
          p.hitIds.add(`enemy_${enemy.id}`);
          const res = enemy.takeDamage(p.damage, pDir, { isFrontHorizontal: false, breakStagger: true });
          if (res.died) this.stats.honeyDrops += 6;
          this.hitstop = Math.max(this.hitstop, res.died ? 0.06 : 0.036);
          this.shake = Math.max(this.shake, res.died ? 9 : 6);
          if (this.audio) {
            if (res.died) this.audio.playEnemyDeath();
            else this.audio.playHit();
          }
          this.addHitSpark(enemy.cx, enemy.cy, 0, true);
          this.particles.burst(enemy.cx, enemy.cy, res.died ? 18 : 10, "#ffe488", 190, { shape: res.died ? "petal" : "circle" });
          if (!p.piercing) {
            p.alive = false;
            break;
          }
        }
      }

      // Boss
      if (p.alive && this.boss && this.boss.alive && this.boss.state !== "dormant" && !p.hitIds.has("boss")) {
        if (aabbOverlap(pRect, this.boss)) {
          p.hitIds.add("boss");
          const res = this.boss.takeDamage(p.damage);
          this.hitstop = Math.max(this.hitstop, 0.048);
          this.shake = Math.max(this.shake, res.died ? 18 : 10);
          if (this.audio) {
            if (res.died) this.audio.playBossDefeat();
            else this.audio.playHit();
          }
          this.addHitSpark(p.x, p.y, 0, true);
          this.particles.burst(p.x, p.y, res.died ? 38 : 14, "#ffe488", 230, { shape: "petal" });
          if (res.phaseChanged) {
            this.areaBanner = { title: "The Jar Cracks!", subtitle: "Honey & starlight pour from the Great Heffalump", timer: 2.3, max: 2.3 };
          }
          if (res.died) {
            this.flags.bossDefeated = true;
            this.bossLocked = false;
            this.bossDefeatTimer = 0;
            this.projectiles = [];
            this.saveGame();
          }
          if (!p.piercing) p.alive = false;
        }
      }

      if (!p.alive) this.projectiles.splice(i, 1);
    }
  }

  pullLever(lever) {
    if (lever.pulled) return;
    lever.pulled = true;
    this.flags.leversPulled.add(lever.id);
    if (lever.opensGateId) {
      const gate = this.room.brambleGates.find((g) => g.id === lever.opensGateId);
      if (gate && !gate.broken) {
        gate.broken = true;
        this.flags.gatesBroken.add(gate.id);
      }
    }
    this.shake = 6;
    if (this.audio) this.audio.playPogo(5);
    this.particles.burst(lever.x, lever.y - 40, 14, "#ffd972", 160, { gravity: 120 });
    this.areaBanner = { title: lever.label || "Shortcut Opened!", subtitle: "A brass bell rings warmly through the Wood", timer: 2.2, max: 2.2 };
    this.saveGame();
  }

  summonBossBells() {
    const existing = this.room.bells.filter((b) => b.temporary).length;
    if (existing >= 3) return;
    const spots = [
      { x: 360, y: 400 },
      { x: 720, y: 315 },
      { x: 1080, y: 400 },
    ];
    spots.forEach((pt, idx) => {
      this.room.bells.push({
        id: `boss_bell_${Date.now()}_${idx}`,
        x: pt.x,
        y: pt.y,
        baseY: pt.y,
        radius: 23,
        angle: 0,
        angVel: (idx - 1) * 1.6,
        glow: 1,
        temporary: true,
      });
      this.particles.burst(pt.x, pt.y, 10, "#f9dc7a", 120, { gravity: 40 });
    });
  }

  resolveHazardsAndDamage() {
    // Hazards ALWAYS rescue Pooh back to lastSafePos (even during i-frames!)
    for (const h of this.room.hazards) {
      if (aabbOverlap(this.player, h)) {
        const hurt = this.player.takeDamage(1, this.player.cx, null);
        if (h.type === "water") this.addWaterRipple(this.player.cx, h.y + 4, 64);
        this.particles.burst(
          this.player.cx,
          this.player.y + this.player.h,
          12,
          h.type === "water" ? "#7fc0d8" : "#6f8e56",
          170
        );
        if (hurt) {
          if (this.audio) this.audio.playHurt();
          this.shake = 10;
        }
        if (this.player.hearts <= 0) {
          this.respawnAtBench();
        } else {
          this.player.x = this.player.lastSafePos.x;
          this.player.y = this.player.lastSafePos.y;
          this.player.vx = 0;
          this.player.vy = 0;
          this.player.dashTimer = 0;
          this.player.gliding = false;
          this.player.resetScarf();
        }
        return;
      }
    }

    // Out-of-bounds bottom safety net
    if (this.player.y > this.room.height + 90 && !this.transition) {
      this.player.x = this.player.lastSafePos.x;
      this.player.y = this.player.lastSafePos.y;
      this.player.vx = 0;
      this.player.vy = 0;
      this.player.dashTimer = 0;
      this.player.gliding = false;
      this.player.resetScarf();
      return;
    }

    // Enemy contact (fair inset hurtbox, disabled during knockback/stagger/death!)
    for (const e of this.enemies) {
      const hurtbox = e.getContactHurtbox();
      if (!hurtbox) continue;
      if (aabbOverlap(this.player, hurtbox)) {
        const ev = { hurt: false, died: false, bindCancelled: false };
        if (this.player.takeDamage(e.damage, e.cx, ev)) {
          this.handlePlayerEvents(ev);
          return;
        }
      }
    }

    // Boss contact
    if (this.boss && this.boss.alive && this.boss.state !== "dormant") {
      const bossHurtBox = { x: this.boss.x + 18, y: this.boss.y + 18, w: this.boss.w - 36, h: this.boss.h - 24 };
      if (aabbOverlap(this.player, bossHurtBox)) {
        const ev = { hurt: false, died: false, bindCancelled: false };
        if (this.player.takeDamage(1, this.boss.cx, ev)) {
          this.handlePlayerEvents(ev);
          return;
        }
      }
    }

    // Enemy / Boss projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      if (p.owner === "player") continue;
      if (aabbOverlap(this.player, p.rect)) {
        const ev = { hurt: false, died: false, bindCancelled: false };
        if (this.player.takeDamage(p.damage, p.x, ev)) {
          p.alive = false;
          this.projectiles.splice(i, 1);
          this.handlePlayerEvents(ev);
          return;
        }
      }
    }
  }

  respawnAtBench() {
    this.stats.deaths += 1;
    const roomId = this.flags.respawnRoom || "glade";
    const room = this.rooms[roomId] || this.rooms.glade;
    const bench = room.benches.find((b) => b.id === this.flags.respawnBenchId) || room.benches[0];
    this.player.hearts = this.player.maxHearts;
    this.player.silk = Math.max(this.player.silk, 35);
    this.player.invulnTimer = 1.0;
    this.loadRoom(room.id, "start", { instantCamera: true, silentBanner: false });
    if (bench) {
      this.player.setPosition(bench.x - this.player.w * 0.5, bench.y - this.player.h);
      this.snapCamera();
    }
    this.particles.burst(this.player.cx, this.player.cy, 16, "#f8d573", 160, { gravity: 60 });
  }

  checkRelics() {
    for (const r of this.room.relics) {
      if (this.flags.relics.has(r.id)) continue;
      const dx = this.player.cx - r.x;
      const dy = this.player.cy - r.y;
      if (dx * dx + dy * dy < 44 * 44) {
        this.flags.relics.add(r.id);
        const def = RELIC_DEFS[r.id];
        if (r.id === "sun_comb" || r.id === "christopher_compass") {
          this.player.maxHearts += 1;
          this.player.hearts = this.player.maxHearts;
        }
        if (this.audio) this.audio.playRelic();
        this.particles.burst(r.x, r.y, 26, "#ffd966", 210, { gravity: 80, shape: "petal" });
        this.abilityBanner = {
          title: def ? def.name : "Storybook Charm",
          subtitle: def ? def.subtitle : "Treasured keepsake found!",
          timer: 3.6,
          max: 3.6,
        };
        this.saveGame();
      }
    }
  }

  updateInteractions(input) {
    this.nearbyPrompt = null;

    // Benches
    for (const bench of this.room.benches) {
      if (Math.abs(this.player.cx - bench.x) < 62 && Math.abs(this.player.y + this.player.h - bench.y) < 36) {
        this.nearbyPrompt = { x: bench.x, y: bench.y - 72, text: "E / ↑  Rest" };
        if (input.interactPressed && !this.player.sitting && this.player.grounded) {
          this.player.sitting = true;
          this.player.sitBenchId = bench.id;
          this.player.x = bench.x - this.player.w * 0.5;
          this.player.y = bench.y - this.player.h;
          this.player.hearts = this.player.maxHearts;
          this.player.silk = Math.max(this.player.silk, 60);
          this.flags.respawnRoom = this.room.id;
          this.flags.respawnBenchId = bench.id;
          this.saveGame();
          if (this.audio) this.audio.playBenchSit();
          this.particles.burst(bench.x, bench.y - 26, 12, "#f8d573", 90, { gravity: -30 });
        }
        return;
      }
    }

    // Levers
    for (const lever of this.room.levers) {
      if (lever.pulled) continue;
      if (Math.abs(this.player.cx - lever.x) < 58 && Math.abs(this.player.y + this.player.h - lever.y) < 44) {
        this.nearbyPrompt = { x: lever.x, y: lever.y - 74, text: "E / Slash  Pull Latch" };
        if (input.interactPressed) {
          this.pullLever(lever);
        }
        return;
      }
    }

    // NPCs
    for (const npc of this.room.npcs) {
      if (Math.abs(this.player.cx - npc.x) < 76 && Math.abs(this.player.y + this.player.h - npc.y) < 52) {
        this.nearbyPrompt = { x: npc.x, y: npc.y - 84, text: `E / ↑  Talk to ${npc.name}` };
        if (input.interactPressed && this.player.grounded) {
          this.openDialogue(npc.id);
        }
        return;
      }
    }
  }

  openDialogue(npcId) {
    const fn = DIALOGUES[npcId];
    if (!fn) return;
    const lines = fn(this.flags);
    this.dialogue = { npcId, lines, index: 0, onCloseUnlock: null };
    if (npcId === "piglet" && !this.flags.abilities.dash) {
      this.dialogue.onCloseUnlock = "dash";
    } else if (npcId === "tigger" && !this.flags.abilities.walljump) {
      this.dialogue.onCloseUnlock = "walljump";
    } else if (npcId === "kanga" && !this.flags.abilities.balloon) {
      this.dialogue.onCloseUnlock = "balloon";
    }
    this.mode = "dialogue";
    if (this.audio) this.audio.playDialogueBlip(lines[0].speaker);
  }

  advanceDialogue() {
    if (!this.dialogue) {
      this.mode = "playing";
      return;
    }
    this.dialogue.index += 1;
    if (this.dialogue.index >= this.dialogue.lines.length) {
      const unlock = this.dialogue.onCloseUnlock;
      this.dialogue = null;
      this.mode = "playing";
      if (unlock === "dash") {
        this.flags.abilities.dash = true;
        this.player.canAirDash = true;
        if (this.audio) this.audio.playAbilityUnlock();
        this.abilityBanner = {
          title: "Blue-Thread Dash Unlocked!",
          subtitle: "Press Shift / K / Right-Click to dart across wide chasms",
          timer: 4.0,
          max: 4.0,
        };
        this.particles.burst(this.player.cx, this.player.cy, 24, "#88b2d3", 220, { gravity: 40 });
        this.saveGame();
      } else if (unlock === "walljump") {
        this.flags.abilities.walljump = true;
        if (this.audio) this.audio.playAbilityUnlock();
        this.abilityBanner = {
          title: "Tigger's Spring-Cling Unlocked!",
          subtitle: "Slide on steep trees & tap Space to climb · Stronger pogo!",
          timer: 4.0,
          max: 4.0,
        };
        this.particles.burst(this.player.cx, this.player.cy, 26, "#f0a24a", 240, { gravity: 60 });
        this.saveGame();
      } else if (unlock === "balloon") {
        this.flags.abilities.balloon = true;
        if (this.audio) this.audio.playAbilityUnlock();
        this.abilityBanner = {
          title: "Sky-Blue Balloon Unlocked!",
          subtitle: "Hold Space in midair to float & ride Blustery-Day updrafts!",
          timer: 4.2,
          max: 4.2,
        };
        this.particles.burst(this.player.cx, this.player.cy, 28, "#7cbbe0", 200, { gravity: -30 });
        this.saveGame();
      }
      return;
    }
    const line = this.dialogue.lines[this.dialogue.index];
    if (this.audio) this.audio.playDialogueBlip(line.speaker);
  }

  checkDoors() {
    if (this.doorCooldown > 0 || this.transition || this.bossLocked) return;
    for (const d of this.room.doors) {
      if (aabbOverlap(this.player, d)) {
        this.transition = {
          phase: "out",
          timer: 0,
          targetRoom: d.targetRoom,
          targetSpawn: d.targetSpawn,
        };
        return;
      }
    }
  }

  updateAmbientWorld(dt) {
    for (const b of this.room.bells) {
      const spring = -22 * b.angle;
      const damp = -3.8 * b.angVel;
      b.angVel += (spring + damp) * dt;
      b.angle += b.angVel * dt;
      b.glow = Math.max(0, b.glow - dt * 2.2);
      b.y = b.baseY + Math.sin(this.time * 2.1 + b.x * 0.02) * 3;
    }

    for (const g of this.room.brambleGates) {
      if (g.shake > 0) g.shake = Math.max(0, g.shake - dt);
    }

    for (let i = this.waterRipples.length - 1; i >= 0; i--) {
      const r = this.waterRipples[i];
      r.life -= dt;
      r.r = lerp(6, r.maxR, 1 - r.life / r.maxLife);
      if (r.life <= 0) this.waterRipples.splice(i, 1);
    }

    for (const blade of this.room.grassBlades) {
      const distX = this.player.cx - blade.x;
      const distY = Math.abs(this.player.y + this.player.h - blade.y);
      if (distY < 26 && Math.abs(distX) < 34) {
        const push = distX > 0 ? -1 : 1;
        blade.vel += (push * 65 + this.player.vx * 0.08) * dt * 8;
      }
      const breeze = Math.sin(this.time * 2.2 + blade.phase) * 3.8;
      blade.vel += ((breeze - blade.bend) * 48 - blade.vel * 6.5) * dt;
      blade.bend += blade.vel * dt;
      blade.bend = clamp(blade.bend, -16, 16);
    }

    this.particles.update(dt, this.room, this.biome);
  }

  updateCamera(dt) {
    const room = this.room;
    const lookX = this.player.facing * 75 + this.player.vx * 0.1;
    const targetX = clamp(this.player.cx + lookX - VIEW_W * 0.5, 0, Math.max(0, room.width - VIEW_W));
    const targetY = clamp(this.player.cy - VIEW_H * 0.54, 0, Math.max(0, room.height - VIEW_H));
    this.camX = lerp(this.camX, targetX, Math.min(1, dt * 6.2));
    this.camY = lerp(this.camY, targetY, Math.min(1, dt * 5.4));
  }
}
