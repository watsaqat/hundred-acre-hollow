import assert from "node:assert/strict";
import test from "node:test";
import {
  BASE_DAMAGE,
  BIND_COST,
  PARRY_SILK_GAIN,
  PLAYER_H,
  PLAYER_W,
  QUICK_BIND_COST,
  SILK_CAST_COST,
  STEP,
} from "../src/constants.js";
import { Projectile } from "../src/entities.js";
import { Game } from "../src/game.js";
import { createEmptyInput } from "../src/input.js";
import { aabbOverlap } from "../src/utils.js";
import { ROOM_ORDER, createRooms } from "../src/world/rooms.js";

function stepTicks(game, count, inputFn) {
  for (let i = 0; i < count; i++) {
    const inp = inputFn ? inputFn(i) : createEmptyInput();
    game.update(STEP, inp);
  }
}

test("world integrity: 6 tree-integrated rooms, reciprocal doors, safe spawns & props", () => {
  const rooms = createRooms();
  assert.equal(Object.keys(rooms).length, 6);
  let totalCharms = 0;
  let totalTrees = 0;
  for (const id of ROOM_ORDER) {
    const room = rooms[id];
    assert.ok(room, `missing room ${id}`);
    assert.ok(room.doors.length > 0, `${id} should have at least one door`);
    totalCharms += room.relics.length;
    totalTrees += room.treeStructures.length;

    for (const door of room.doors) {
      const target = rooms[door.targetRoom];
      assert.ok(target, `${door.id} targets missing room ${door.targetRoom}`);
      assert.ok(target.spawns[door.targetSpawn], `${door.id} targets missing spawn ${door.targetSpawn}`);
      assert.ok(target.doors.some((d) => d.targetRoom === id), `reciprocal door missing for ${id} -> ${door.targetRoom}`);
    }

    for (const [key, sp] of Object.entries(room.spawns)) {
      const box = { x: sp.x, y: sp.y, w: PLAYER_W, h: PLAYER_H };
      assert.ok(sp.x >= 0 && sp.x + PLAYER_W <= room.width, `${id}.${key} X bounds`);
      assert.ok(sp.y >= 0 && sp.y + PLAYER_H <= room.height, `${id}.${key} Y bounds`);
      for (const p of room.platforms) {
        if (p.oneWay) continue;
        assert.ok(!aabbOverlap(box, p), `${id}.${key} overlaps solid platform ${JSON.stringify(p)}`);
      }
      for (const h of room.hazards) {
        assert.ok(!aabbOverlap(box, h), `${id}.${key} overlaps hazard`);
      }
      for (const d of room.doors) {
        assert.ok(!aabbOverlap(box, d), `${id}.${key} overlaps door ${d.id}`);
      }
    }
  }
  assert.equal(totalCharms, 4, "should have 4 meaningful Storybook Charms");
  assert.ok(totalTrees >= 15, `expected rich tree structures across world, got ${totalTrees}`);
});

test("physics & Metroidvania gating: glade west chasm requires Blue-Thread Dash", () => {
  const g1 = new Game({ audio: null });
  g1.startNewGame();
  g1.player.setPosition(545, 814);
  g1.flags.abilities.dash = false;
  let clearedWithoutDash = false;
  stepTicks(g1, 90, (i) => {
    const inp = createEmptyInput();
    inp.left = true;
    inp.jumpHeld = true;
    if (i === 0) inp.jumpPressed = true;
    if (g1.player.x + g1.player.w <= 242 && g1.player.y + g1.player.h <= 870) clearedWithoutDash = true;
    return inp;
  });
  assert.equal(clearedWithoutDash, false);

  const g2 = new Game({ audio: null });
  g2.startNewGame();
  g2.player.setPosition(545, 814);
  g2.flags.abilities.dash = true;
  let clearedWithDash = false;
  stepTicks(g2, 90, (i) => {
    const inp = createEmptyInput();
    inp.left = true;
    inp.jumpHeld = true;
    if (i === 0) inp.jumpPressed = true;
    if (i === 18) inp.dashPressed = true;
    if (g2.player.x + g2.player.w <= 240 && g2.player.y + g2.player.h <= 870) clearedWithDash = true;
    return inp;
  });
  assert.equal(clearedWithDash, true);
});

test("Sky-Blue Balloon glides gently and rises in Blustery-Day updrafts", () => {
  const g = new Game({ audio: null });
  g.startNewGame();
  g.loadRoom("canopy", "from_glade", { instantCamera: true, silentBanner: true });
  g.flags.abilities.balloon = true;

  // Position inside updraft x: 1080..1188, y: 230..600
  g.player.setPosition(1120, 480);
  g.player.grounded = false;
  g.player.vy = 140;
  const startY = g.player.y;

  stepTicks(g, 35, () => {
    const inp = createEmptyInput();
    inp.jumpHeld = true;
    return inp;
  });
  assert.equal(g.player.gliding, true, "balloon gliding activates when holding Space in midair");
  assert.ok(g.player.y < startY - 60, `updraft should lift Pooh skyward (start=${startY}, end=${g.player.y})`);
});

test("acrobatic mechanics: Honey-Bell pogo bounces and refreshes air-dash", () => {
  const g = new Game({ audio: null });
  g.startNewGame();
  const bell = g.room.bells[0];
  g.flags.abilities.dash = true;
  g.player.setPosition(bell.x - PLAYER_W * 0.5, bell.y - 68);
  g.player.vy = 140;
  g.player.grounded = false;
  g.player.canAirDash = false;

  stepTicks(g, 3, (i) => {
    const inp = createEmptyInput();
    inp.down = true;
    if (i === 0) inp.slashPressed = true;
    return inp;
  });

  assert.ok(g.player.vy < -500);
  assert.equal(g.player.canAirDash, true);
  assert.ok(g.player.pogoCombo >= 1);
});

test("Tigger's Spring-Cling gates wall-jumping", () => {
  const g1 = new Game({ audio: null });
  g1.startNewGame();
  g1.flags.abilities.walljump = false;
  g1.player.setPosition(1060 - PLAYER_W, 420);
  g1.player.grounded = false;
  g1.player.coyoteTimer = 0;
  g1.player.vy = 120;
  stepTicks(g1, 4, (i) => {
    const inp = createEmptyInput();
    inp.right = true;
    if (i === 1) inp.jumpPressed = true;
    inp.jumpHeld = true;
    return inp;
  });
  assert.ok(g1.player.vy > 0);

  const g2 = new Game({ audio: null });
  g2.startNewGame();
  g2.flags.abilities.walljump = true;
  g2.player.setPosition(1060 - PLAYER_W, 420);
  g2.player.grounded = false;
  g2.player.coyoteTimer = 0;
  g2.player.vy = 120;
  stepTicks(g2, 4, (i) => {
    const inp = createEmptyInput();
    inp.right = true;
    if (i === 1) inp.jumpPressed = true;
    inp.jumpHeld = true;
    return inp;
  });
  assert.ok(g2.player.vy < -450);
  assert.ok(g2.player.vx < -200);
});

test("Honey-Bind and Brave Acorn Quick-Bind charm work cleanly", () => {
  const g = new Game({ audio: null });
  g.startNewGame();
  g.player.hearts = 2;
  g.player.silk = BIND_COST + 10;
  stepTicks(g, 45, (i) => {
    const inp = createEmptyInput();
    if (i === 0) inp.bindPressed = true;
    inp.bindHeld = true;
    return inp;
  });
  assert.equal(g.player.hearts, 4);
  assert.equal(g.player.silk, 10);

  // Quick-Bind with Piglet's Brave Acorn charm
  g.flags.relics.add("brave_acorn");
  g.player.hearts = 2;
  g.player.silk = QUICK_BIND_COST;
  stepTicks(g, 28, (i) => {
    const inp = createEmptyInput();
    if (i === 0) inp.bindPressed = true;
    inp.bindHeld = true;
    return inp;
  });
  assert.equal(g.player.hearts, 4, "Quick-Bind heals faster with Brave Acorn");
  assert.equal(g.player.silk, 0, "Quick-Bind uses only 42% honey");
});

test("Honey-jars break for silk & drops, secret wax wall opens, lever pulls", () => {
  const g = new Game({ audio: null });
  g.startNewGame();
  const jar = g.room.honeyJars[0];
  g.player.setPosition(jar.x - PLAYER_W - 14, jar.y - 12);
  g.player.facing = 1;
  const silkBefore = g.player.silk;
  stepTicks(g, 4, (i) => {
    const inp = createEmptyInput();
    if (i === 0) inp.slashPressed = true;
    return inp;
  });
  assert.equal(jar.broken, true, "honey-jar shatters when slashed");
  assert.ok(g.player.silk > silkBefore, "honey-jar refills silk");
  assert.equal(g.stats.honeyDrops, 10, "honey-jar drops 10 honey drops");

  // Hollow secret wax wall + lever
  g.loadRoom("hollow", "from_crossing", { instantCamera: true, silentBanner: true });
  const secret = g.room.brambleGates.find((x) => x.secret);
  assert.ok(secret && !secret.broken);
  g.player.setPosition(secret.x - PLAYER_W - 12, secret.y + 80);
  g.player.facing = 1;
  for (let s = 0; s < 2; s++) {
    stepTicks(g, 18, (i) => {
      const inp = createEmptyInput();
      if (i === 0) inp.slashPressed = true;
      return inp;
    });
  }
  assert.equal(secret.broken, true, "secret cracked wax wall breaks in 2 slashes");

  // Lever opens Piglet gate
  const lever = g.room.levers[0];
  g.pullLever(lever);
  assert.equal(lever.pulled, true);
  assert.ok(g.room.brambleGates.find((x) => x.id === lever.opensGateId).broken);
});

test("Milne enemies: Jagular calls Halloo! before dropping onto target", () => {
  const g = new Game({ audio: null });
  g.startNewGame();
  g.loadRoom("thicket", "from_glade", { instantCamera: true, silentBanner: true });
  const jag = g.enemies.find((e) => e.type === "jagular");
  assert.ok(jag, "jagular present in Six Pine Trees");
  assert.equal(jag.state, "perched");

  g.player.setPosition(jag.x - 10, jag.groundY);
  stepTicks(g, 3);
  assert.equal(jag.state, "telegraph");
  assert.equal(jag.hallooText, true, "jagular calls Halloo! during telegraph");
});

test("The Great Heffalump multi-phase fight transitions to phase 2 and victory", () => {
  const g = new Game({ audio: null });
  g.startNewGame();
  g.loadRoom("hive", "from_canopy", { instantCamera: true, silentBanner: true });
  assert.ok(g.boss, "Great Heffalump should spawn at Galleons Lap");
  assert.equal(g.boss.name, "The Great Heffalump");

  g.player.setPosition(420, 654);
  stepTicks(g, 2);
  assert.notEqual(g.boss.state, "dormant");
  assert.equal(g.bossLocked, true);

  const p2 = g.boss.takeDamage(210);
  assert.equal(p2.phaseChanged, true);
  assert.equal(g.boss.phase, 2);

  g.boss.hp = 10;
  g.player.setPosition(g.boss.x - PLAYER_W - 10, g.boss.y + 60);
  g.player.facing = 1;
  stepTicks(g, 115, (i) => {
    const inp = createEmptyInput();
    if (i === 0) inp.slashPressed = true;
    return inp;
  });
  assert.equal(g.flags.bossDefeated, true);
  assert.equal(g.bossLocked, false);
  assert.equal(g.mode, "victory");
});

test("save/load serialization round-trips abilities, charms, and honey drops", () => {
  const g1 = new Game({ audio: null });
  g1.startNewGame();
  g1.flags.abilities.dash = true;
  g1.flags.abilities.balloon = true;
  g1.flags.relics.add("sun_comb");
  g1.stats.honeyDrops = 42;
  const saved = g1.serializeSave();

  const g2 = new Game({ audio: null });
  g2.loadSaveData(saved);
  assert.equal(g2.flags.abilities.dash, true);
  assert.equal(g2.flags.abilities.balloon, true);
  assert.equal(g2.flags.relics.has("sun_comb"), true);
  assert.equal(g2.player.maxHearts, 6, "sun_comb grants +1 max heart on load");
  assert.equal(g2.stats.honeyDrops, 42);
});

test("hazard rescue during i-frames and out-of-bounds safety net prevent brook softlock", () => {
  const g = new Game({ audio: null });
  g.startNewGame();
  g.loadRoom("crossing", "from_glade", { instantCamera: true, silentBanner: true });
  const safe = { x: g.player.lastSafePos.x, y: g.player.lastSafePos.y };

  g.player.hearts = 4;
  g.player.invulnTimer = 1.0;
  g.player.x = 760;
  g.player.y = 995;
  g.player.vy = 320;
  g.resolveHazardsAndDamage();

  assert.equal(g.player.hearts, 4);
  assert.equal(g.player.x, safe.x);
  assert.equal(g.player.y, safe.y);
  assert.equal(g.player.vy, 0);

  g.player.x = 1200;
  g.player.y = g.room.height + 100;
  g.player.vy = 400;
  g.resolveHazardsAndDamage();
  assert.equal(g.player.x, safe.x);
  assert.equal(g.player.y, safe.y);
});

test("tree climbing: grab vine trunk with Up, climb smoothly onto upper boughs, and jump off", () => {
  const g = new Game({ audio: null });
  g.startNewGame();
  const trunk = g.room.climbTrunks[0];
  assert.ok(trunk, "glade should have a climbable vine trunk");
  g.player.setPosition(trunk.x + 12, trunk.y + trunk.h - PLAYER_H);
  g.player.grounded = true;
  const startY = g.player.y;

  // Hold Up to grab & climb upward
  stepTicks(g, 35, () => {
    const inp = createEmptyInput();
    inp.up = true;
    return inp;
  });
  assert.equal(g.player.climbing, true, "holding Up on vine trunk enters climbing state");
  assert.ok(g.player.y < startY - 60, `Pooh should climb upward (start=${startY}, now=${g.player.y})`);
  assert.ok(g.player.climbDist > 60, "climbDist advances for hand-over-hand pose swap");

  // Jump cleanly off trunk
  stepTicks(g, 4, (i) => {
    const inp = createEmptyInput();
    inp.right = true;
    if (i === 0) inp.jumpPressed = true;
    inp.jumpHeld = true;
    return inp;
  });
  assert.equal(g.player.climbing, false, "jumping exits climbing state");
  assert.ok(g.player.vy < -350, "jumping off trunk launches upward");
});

test("wall-slide faces outward and wall-jump sets smooth lock & burst timer", () => {
  const g = new Game({ audio: null });
  g.startNewGame();
  g.flags.abilities.walljump = true;
  // Press against right inner chimney wall (x = 1060)
  g.player.setPosition(1060 - PLAYER_W, 420);
  g.player.grounded = false;
  g.player.coyoteTimer = 0;
  g.player.vy = 120;

  stepTicks(g, 3, () => {
    const inp = createEmptyInput();
    inp.right = true;
    return inp;
  });
  assert.equal(g.player.wallSliding, true);
  assert.equal(g.player.touchingWall, 1);
  assert.equal(g.player.facing, -1, "wall-slide faces OUTWARD away from right wall");

  stepTicks(g, 2, (i) => {
    const inp = createEmptyInput();
    inp.right = true;
    if (i === 0) inp.jumpPressed = true;
    inp.jumpHeld = true;
    return inp;
  });
  assert.ok(g.player.wallJumpTimer > 0, "wallJumpTimer activates smooth wind-ribbon burst");
  assert.ok(g.player.wallJumpLockTimer > 0.08, "wallJumpLockTimer prevents immediate snap-back");
});

test("offensive horizontal slash recoil & enemy hitstun immunity prevent cheap overlap trades", () => {
  const g = new Game({ audio: null });
  g.startNewGame();
  g.loadRoom("crossing", "from_glade", { instantCamera: true, silentBanner: true });
  const beetle = g.enemies.find((e) => e.type === "beetle");
  assert.ok(beetle);
  beetle.state = "patrol";
  beetle.facing = -1;
  g.player.setPosition(beetle.x - PLAYER_W - 14, beetle.y + beetle.h - PLAYER_H);
  g.player.facing = 1;
  const heartsBefore = g.player.hearts;

  stepTicks(g, 2, (i) => {
    const inp = createEmptyInput();
    if (i === 0) inp.slashPressed = true;
    return inp;
  });

  assert.ok(g.player.vx < -100, `horizontal hit applies recoil pushback (vx=${g.player.vx})`);
  assert.ok(g.player.slashRecoilTimer > 0);
  assert.ok(beetle.hp < beetle.maxHp);
  assert.ok(beetle.knockTimer > 0);
  assert.equal(beetle.getContactHurtbox(), null, "hitstunned enemy disables contact hurtbox");

  // Even overlapping directly during hitstun cannot hurt Pooh
  g.player.setPosition(beetle.x, beetle.y);
  g.resolveHazardsAndDamage();
  assert.equal(g.player.hearts, heartsBefore);
});

test("unified parry staggers lunging enemies and deflects projectiles back for bonus damage", () => {
  const g = new Game({ audio: null });
  g.startNewGame();
  g.loadRoom("hollow", "from_crossing", { instantCamera: true, silentBanner: true });
  const woozle = g.enemies.find((e) => e.type === "woozle");
  assert.ok(woozle);
  woozle.state = "lunge";
  woozle.facing = -1;
  woozle.vx = -250;
  g.player.setPosition(woozle.x - PLAYER_W - 14, woozle.y + woozle.h - PLAYER_H);
  g.player.facing = 1;
  g.player.silk = 10;

  stepTicks(g, 2, (i) => {
    const inp = createEmptyInput();
    if (i === 0) inp.slashPressed = true;
    return inp;
  });

  assert.equal(woozle.state, "stagger");
  assert.ok(woozle.staggerTimer > 0);
  assert.ok(g.player.invulnTimer >= 0.25);
  assert.equal(g.player.silk, 10 + PARRY_SILK_GAIN);
  assert.ok(g.callouts.some((c) => c.text === "PARRY!"));

  // Projectile deflection in Galleons Lap
  g.loadRoom("hive", "from_canopy", { instantCamera: true, silentBanner: true });
  g.boss.activate();
  g.boss.x = 900;
  g.boss.y = 510;
  const startBossHp = g.boss.hp;
  g.player.setPosition(520, 654);
  g.player.facing = 1;
  g.projectiles.push(
    new Projectile({
      x: 585,
      y: 672,
      vx: -260,
      vy: 0,
      radius: 13,
      kind: "ink_bubble",
      owner: "enemy",
      deflectable: true,
      life: 3.0,
    })
  );
  stepTicks(g, 2, (i) => {
    const inp = createEmptyInput();
    if (i === 0) inp.slashPressed = true;
    return inp;
  });
  const orb = g.projectiles.find((p) => p.kind === "ink_bubble");
  assert.ok(orb, "deflected ink_bubble stays alive");
  assert.equal(orb.owner, "player");
  assert.ok(orb.vx > 0, "deflected orb reverses toward boss");
  assert.equal(orb.damage, 24);
  assert.ok(g.callouts.some((c) => c.text === "DEFLECT!"));

  stepTicks(g, 60);
  assert.ok(g.boss.hp < startBossHp, "deflected orb hits Great Heffalump for bonus damage");
});

test("Honey-Thread Needle Cast spends 30 silk and fires piercing projectile", () => {
  const g = new Game({ audio: null });
  g.startNewGame();
  g.loadRoom("hollow", "from_crossing", { instantCamera: true, silentBanner: true });
  const e1 = g.enemies[0];
  const e2 = g.enemies[1];
  e1.x = 580;
  e1.y = 862;
  e1.baseY = 862;
  e1.minX = 480;
  e1.maxX = 1365;
  e2.x = 690;
  e2.y = 862;
  e2.baseY = 862;
  e2.minX = 480;
  e2.maxX = 1365;
  const hp1 = e1.hp;
  const hp2 = e2.hp;

  g.player.setPosition(480, 900 - PLAYER_H);
  g.player.facing = 1;
  g.player.silk = 60;

  stepTicks(g, 1, () => {
    const inp = createEmptyInput();
    inp.silkCastPressed = true;
    return inp;
  });

  assert.equal(g.player.silk, 60 - SILK_CAST_COST);
  const needle = g.projectiles.find((p) => p.kind === "honey_needle");
  assert.ok(needle, "honey_needle projectile spawned");
  assert.equal(needle.owner, "player");
  assert.equal(needle.piercing, true);

  stepTicks(g, 25);
  assert.ok(e1.hp < hp1, "needle pierces first enemy");
  assert.ok(e2.hp < hp2, "needle pierces second enemy");
});

test("Heffalump Calf front jar-helmet clinks horizontal strikes while down-pogo breaks posture", () => {
  const g = new Game({ audio: null });
  g.startNewGame();
  g.loadRoom("crossing", "from_glade", { instantCamera: true, silentBanner: true });
  const calf = g.enemies.find((e) => e.type === "heffalump_calf");
  assert.ok(calf);
  const startHp = calf.hp;
  calf.state = "telegraph";
  calf.telegraphTimer = 0.5;
  calf.facing = -1;
  g.player.setPosition(calf.x - PLAYER_W - 14, calf.y + calf.h - PLAYER_H);
  g.player.facing = 1;

  stepTicks(g, 2, (i) => {
    const inp = createEmptyInput();
    if (i === 0) inp.slashPressed = true;
    return inp;
  });
  assert.equal(calf.hp, startHp - 4, "frontal jar-helmet strike only deals 4 chip dmg");
  assert.ok(g.callouts.some((c) => c.text === "CLINK!"));
  assert.ok(g.player.vx < -100, "clink strongly recoils Pooh backward");

  // Reset hitstun/hitstop & pogo from above to break posture!
  g.hitstop = 0;
  calf.knockTimer = 0;
  calf.state = "charge";
  calf.telegraphTimer = 0.5;
  calf.stateTimer = 0.5;
  calf.vx = 0;
  const hpBeforePogo = calf.hp;
  g.player.slashCooldown = 0;
  g.player.slashTimer = 0;
  g.player.slashRecoilTimer = 0;
  g.player.setPosition(calf.cx - PLAYER_W * 0.5, calf.y - PLAYER_H - 12);
  g.player.grounded = false;
  g.player.vy = 120;

  stepTicks(g, 2, (i) => {
    const inp = createEmptyInput();
    inp.down = true;
    if (i === 0) inp.slashPressed = true;
    return inp;
  });

  assert.ok(calf.hp <= hpBeforePogo - BASE_DAMAGE, "down-pogo bypasses jar armor for full damage");
  assert.equal(calf.state, "stagger", "down-pogo cracks helmet posture and staggers calf");
  assert.ok(g.player.vy < -500, "pogo bounces Pooh high");
});

test("Celeste corner-correction nudges Pooh around corner & enemy death tumble plays cleanly", () => {
  const g = new Game({ audio: null });
  g.startNewGame();
  // Chimney left pillar x:800..860, y:56..660 (bottom=660, right=860)
  // Overlap right edge by 6px (<= CORNER_CORRECTION_PX = 9)
  g.player.setPosition(854, 661);
  g.player.grounded = false;
  g.player.vy = -300;
  stepTicks(g, 1);
  assert.equal(g.player.x, 860, "corner-correction nudges Pooh right past corner");
  assert.ok(g.player.vy < 0, "corner-correction preserves upward jump momentum");

  // Death tumble animation lifecycle
  g.loadRoom("crossing", "from_glade", { instantCamera: true, silentBanner: true });
  const beetle = g.enemies.find((e) => e.type === "beetle");
  const res = beetle.takeDamage(100, 1);
  assert.equal(res.died, true);
  assert.equal(beetle.dying, true);
  assert.equal(beetle.alive, true, "enemy stays alive briefly while tumbling");
  assert.equal(beetle.isActive(), false);
  assert.equal(beetle.getContactHurtbox(), null);

  for (let i = 0; i < 30; i++) beetle.update(STEP, g.player, g.room);
  assert.equal(beetle.alive, false, "enemy despawns cleanly after death tumble");
});

test("strict IP safety checks: no Gopher and disclaimer present", async () => {
  const fs = await import("node:fs");
  for (const f of ["src/constants.js", "src/world/rooms.js", "src/game.js", "src/art.js", "src/renderer.js", "src/player.js", "src/entities.js", "package.json", "README.md"]) {
    const text = fs.readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
    assert.ok(!/gopher/i.test(text), `${f} must not reference Gopher`);
    assert.ok(!/silksong/i.test(text), `${f} must not reference restricted title`);
  }
  const constantsText = fs.readFileSync(new URL("../src/constants.js", import.meta.url), "utf8");
  assert.ok(/not affiliated with or endorsed by The Walt Disney Company/i.test(constantsText));
});
