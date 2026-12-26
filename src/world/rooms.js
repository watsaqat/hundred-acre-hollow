// Pure room definitions for Hundred Acre Hollow — The Great Expotition
// Playable living trees, bobbing Poohsticks rafts, Blustery updrafts, secret walls, levers & honey-jars.

import { seededRandom } from "../utils.js";

export const ROOM_ORDER = ["glade", "crossing", "hollow", "thicket", "canopy", "hive"];

export const WORLD_GRID = {
  minX: 0,
  maxX: 2,
  minY: 0,
  maxY: 2,
};

function generateGrassBlades(platforms, seed) {
  const rand = seededRandom(seed);
  const blades = [];
  for (const p of platforms) {
    if ((!p.grass && !p.bough) || p.w < 40) continue;
    const startX = p.x + 14;
    const endX = p.x + p.w - 14;
    for (let x = startX; x <= endX; x += 15 + rand() * 12) {
      blades.push({
        x,
        y: p.y,
        h: 9 + rand() * 10,
        lean: (rand() - 0.5) * 4,
        phase: rand() * Math.PI * 2,
        bend: 0,
        vel: 0,
        tint: rand(),
      });
    }
  }
  return blades;
}

function finalizeRoom(raw, seed) {
  return {
    ...raw,
    platforms: raw.platforms.map((p) => ({
      oneWay: false,
      grass: false,
      wood: false,
      bough: false,
      boughDir: null,
      skybridge: false,
      pineBough: false,
      bobbing: false,
      baseY: p.y,
      offsetY: 0,
      velY: 0,
      ...p,
    })),
    hazards: raw.hazards || [],
    waterfalls: raw.waterfalls || [],
    treeStructures: raw.treeStructures || [],
    climbTrunks: raw.climbTrunks || [],
    foregroundCanopies: raw.foregroundCanopies || [],
    updrafts: raw.updrafts || [],
    bells: (raw.bells || []).map((b, i) => ({
      id: b.id || `${raw.id}_bell_${i}`,
      x: b.x,
      y: b.y,
      baseY: b.y,
      radius: b.radius || 24,
      angle: 0,
      angVel: 0,
      glow: 0,
      temporary: false,
    })),
    enemies: (raw.enemies || []).map((e, i) => ({
      id: e.id || `${raw.id}_enemy_${i}`,
      ...e,
    })),
    npcs: raw.npcs || [],
    benches: raw.benches || [],
    relics: raw.relics || [],
    honeyJars: (raw.honeyJars || []).map((j, i) => ({
      id: j.id || `${raw.id}_jar_${i}`,
      x: j.x,
      y: j.y,
      broken: false,
    })),
    levers: (raw.levers || []).map((l) => ({
      pulled: false,
      ...l,
    })),
    brambleGates: (raw.brambleGates || []).map((g) => ({
      hp: 3,
      maxHp: 3,
      broken: false,
      shake: 0,
      secret: false,
      ...g,
    })),
    props: raw.props || [],
    grassBlades: generateGrassBlades(raw.platforms, seed),
  };
}

export function createRooms() {
  const glade = finalizeRoom(
    {
      id: "glade",
      name: "Mr. Sanders' Oak",
      subtitle: "Thoughtful Glade — heart of the unraveling wood",
      biome: "meadow",
      music: "glade",
      gridX: 1,
      gridY: 1,
      width: 2000,
      height: 1100,
      treeStructures: [
        { type: "pine", x: 130, y: 868, w: 260, h: 420 },
        { type: "hero_oak", x: 1185, y: 868, w: 620, h: 660 },
        { type: "hero_blossom", x: 1715, y: 868, w: 500, h: 580 },
      ],
      climbTrunks: [
        { id: "glade_climb_oak", x: 1152, y: 495, w: 66, h: 365 },
        { id: "glade_climb_blossom", x: 1682, y: 500, w: 64, h: 360 },
      ],
      foregroundCanopies: [
        { x: 1090, y: 390, w: 260, h: 210 },
        { x: 1310, y: 355, w: 270, h: 215 },
        { x: 1685, y: 395, w: 250, h: 195 },
      ],
      platforms: [
        // Left shore (west side of 305px dash-gated chasm: x 240..545)
        { x: 0, y: 860, w: 240, h: 240, grass: true },
        // Main glade floor
        { x: 545, y: 860, w: 1455, h: 240, grass: true },
        // Outer walls & ceiling around door openings
        { x: 0, y: 0, w: 40, h: 660 },
        { x: 1960, y: 0, w: 40, h: 660 },
        { x: 0, y: 0, w: 860, h: 56 },
        { x: 1060, y: 0, w: 940, h: 56 },
        // Twin mossy oak chimney (200px wide: inner x 860..1060, requires wall-jump)
        { x: 800, y: 56, w: 60, h: 604 },
        { x: 1060, y: 56, w: 60, h: 604 },
        // Walkable curved living boughs & treetop woven sky-bridge!
        { x: 650, y: 762, w: 150, h: 22, oneWay: true, bough: true, boughDir: "left" },
        { x: 880, y: 740, w: 160, h: 20, oneWay: true, bough: true },
        { x: 890, y: 155, w: 140, h: 20, oneWay: true, bough: true },
        { x: 1210, y: 700, w: 195, h: 22, oneWay: true, bough: true, boughDir: "right" },
        { x: 1030, y: 552, w: 175, h: 22, oneWay: true, bough: true, boughDir: "left" },
        { x: 1355, y: 548, w: 265, h: 22, oneWay: true, skybridge: true },
        { x: 1620, y: 555, w: 175, h: 22, oneWay: true, bough: true, boughDir: "right" },
        { x: 1710, y: 748, w: 160, h: 22, oneWay: true, bough: true, boughDir: "right" },
      ],
      hazards: [
        { x: 240, y: 1000, w: 305, h: 100, type: "water" },
        { x: 248, y: 984, w: 289, h: 16, type: "brambles" },
      ],
      doors: [
        {
          id: "glade_to_thicket",
          x: 0,
          y: 660,
          w: 48,
          h: 200,
          targetRoom: "thicket",
          targetSpawn: "from_glade",
          side: "left",
          label: "Six Pine Trees",
        },
        {
          id: "glade_to_crossing",
          x: 1952,
          y: 660,
          w: 48,
          h: 200,
          targetRoom: "crossing",
          targetSpawn: "from_glade",
          side: "right",
          label: "Poohsticks Brook",
        },
        {
          id: "glade_to_canopy",
          x: 860,
          y: 0,
          w: 200,
          h: 52,
          targetRoom: "canopy",
          targetSpawn: "from_glade",
          side: "top",
          label: "Rabbit's Garden",
        },
      ],
      spawns: {
        start: { x: 700, y: 814 },
        from_thicket: { x: 110, y: 814 },
        from_crossing: { x: 1860, y: 814 },
        from_canopy: { x: 943, y: 108 },
      },
      benches: [{ id: "bench_glade", x: 960, y: 860, name: "Thoughtful Bench" }],
      npcs: [{ id: "owl", name: "Owl", x: 1255, y: 860, facing: -1 }],
      bells: [{ id: "glade_bell_1", x: 1620, y: 745 }],
      honeyJars: [
        { id: "glade_jar_1", x: 1300, y: 678 },
        { id: "glade_jar_2", x: 1785, y: 726 },
        { id: "glade_jar_3", x: 165, y: 838 },
        { id: "glade_jar_4", x: 1735, y: 530 },
      ],
      props: [
        { type: "cottage", x: 1185, y: 860 },
        { type: "lantern", x: 895, y: 860 },
        { type: "lantern", x: 1025, y: 860 },
        { type: "signpost", x: 590, y: 860, text: "← Six Pines" },
        { type: "signpost", x: 1475, y: 860, text: "Poohsticks →" },
        { type: "flower_patch", x: 780, y: 860 },
        { type: "flower_patch", x: 1365, y: 860 },
        { type: "flower_patch", x: 1740, y: 860 },
        { type: "mushroom", x: 120, y: 860 },
      ],
    },
    101
  );

  const crossing = finalizeRoom(
    {
      id: "crossing",
      name: "Poohsticks Brook",
      subtitle: "Cascading falls and bobbing rafts",
      biome: "brook",
      music: "glade",
      gridX: 2,
      gridY: 1,
      width: 2200,
      height: 1100,
      waterfalls: [{ x: 470, y: 48, w: 160, h: 942 }],
      treeStructures: [
        { type: "hero_blossom", x: 165, y: 868, w: 460, h: 540 },
        { type: "oak_trunk", x: 810, y: 868, w: 220, h: 300 },
        { type: "hero_oak", x: 1290, y: 868, w: 540, h: 610 },
        { type: "pine", x: 1815, y: 868, w: 250, h: 390 },
      ],
      climbTrunks: [
        { id: "crossing_climb_oak", x: 1260, y: 560, w: 62, h: 300 },
      ],
      foregroundCanopies: [
        { x: 1180, y: 410, w: 260, h: 205 },
        { x: 120, y: 425, w: 230, h: 185 },
      ],
      platforms: [
        // Left shore
        { x: 0, y: 860, w: 340, h: 240, grass: true },
        // One-way Poohsticks bridge
        { x: 340, y: 860, w: 380, h: 22, oneWay: true, wood: true },
        // Stepping islet 1
        { x: 720, y: 860, w: 180, h: 240, grass: true },
        // Bobbing Poohsticks log raft 1
        { x: 990, y: 884, w: 96, h: 20, oneWay: true, wood: true, bobbing: true },
        // Stepping islet 2
        { x: 1180, y: 860, w: 220, h: 240, grass: true },
        // Bobbing Poohsticks log raft 2
        { x: 1495, y: 884, w: 96, h: 20, oneWay: true, wood: true, bobbing: true },
        // Right shore (stops at 1880 so 1880..2080 drops to Hollow)
        { x: 1690, y: 860, w: 190, h: 240, grass: true },
        // Far right wall forming shaft
        { x: 2080, y: 0, w: 120, h: 1100 },
        // Ceiling & left wall above door
        { x: 0, y: 0, w: 2200, h: 48 },
        { x: 0, y: 0, w: 40, h: 660 },
        // Living oak boughs reaching toward Sun-Dappled Comb relic
        { x: 1020, y: 700, w: 120, h: 22, oneWay: true, bough: true, boughDir: "left" },
        { x: 1360, y: 600, w: 190, h: 22, oneWay: true, bough: true, boughDir: "right" },
      ],
      hazards: [{ x: 340, y: 980, w: 1350, h: 120, type: "water" }],
      doors: [
        {
          id: "crossing_to_glade",
          x: 0,
          y: 660,
          w: 48,
          h: 200,
          targetRoom: "glade",
          targetSpawn: "from_crossing",
          side: "left",
          label: "Mr. Sanders' Oak",
        },
        {
          id: "crossing_to_hollow",
          x: 1880,
          y: 1044,
          w: 200,
          h: 56,
          targetRoom: "hollow",
          targetSpawn: "from_crossing",
          side: "bottom",
          label: "Piglet's Root-Warrens",
        },
      ],
      spawns: {
        from_glade: { x: 105, y: 814 },
        from_hollow: { x: 1755, y: 814 },
      },
      bells: [
        { id: "cross_bell_1", x: 980, y: 785 },
        { id: "cross_bell_2", x: 1105, y: 785 },
        { id: "cross_bell_3", x: 1490, y: 785 },
        { id: "cross_bell_4", x: 1605, y: 785 },
      ],
      enemies: [
        { type: "heffalump_calf", x: 780, y: 820, minX: 735, maxX: 850 },
        { type: "beetle", x: 1270, y: 828, minX: 1195, maxX: 1370 },
        { type: "scout_bee", x: 1370, y: 695, homeX: 1370, homeY: 695 },
      ],
      relics: [{ id: "sun_comb", x: 1455, y: 556 }],
      honeyJars: [
        { id: "cross_jar_1", x: 1080, y: 678 },
        { id: "cross_jar_2", x: 1510, y: 578 },
      ],
      props: [
        { type: "bridge_rail", x: 340, y: 860, w: 380 },
        { type: "poohsticks", x: 380, y: 986, w: 1260 },
        { type: "signpost", x: 245, y: 860, text: "S+Space to drop" },
        { type: "signpost", x: 1812, y: 860, text: "↓ Root-Warrens" },
        { type: "lantern", x: 1712, y: 860 },
        { type: "flower_patch", x: 140, y: 860 },
        { type: "mushroom", x: 855, y: 860 },
      ],
    },
    202
  );

  const hollow = finalizeRoom(
    {
      id: "hollow",
      name: "Piglet's Root-Warrens",
      subtitle: "Lantern-lit oak arches beneath the brook",
      biome: "hollow",
      music: "thicket",
      gridX: 2,
      gridY: 2,
      width: 2000,
      height: 1150,
      treeStructures: [
        { type: "root_arch", x: 640, y: 906, w: 330, h: 280 },
        { type: "root_arch", x: 1140, y: 906, w: 340, h: 290 },
        { type: "root_arch", x: 1710, y: 906, w: 300, h: 260 },
      ],
      platforms: [
        // Main hollow floor
        { x: 0, y: 900, w: 2000, h: 250, grass: true },
        // Outer walls & ceiling with top-left shaft x 160..360
        { x: 0, y: 0, w: 60, h: 1150 },
        { x: 1940, y: 0, w: 60, h: 1150 },
        { x: 0, y: 0, w: 160, h: 52 },
        { x: 360, y: 0, w: 1640, h: 52 },
        // Root overhang above Piglet's bramble knot gate
        { x: 1430, y: 560, w: 66, h: 180 },
        // Root overhang above secret wax wall on far east hiding Piglet's Brave Acorn!
        { x: 1804, y: 630, w: 46, h: 110 },
        // Right-side Dash return climb (steps <= 95px vertical; upper gaps 250-260px)
        { x: 1740, y: 805, w: 170, h: 22, oneWay: true, wood: true },
        { x: 1580, y: 710, w: 160, h: 22, oneWay: true, wood: true },
        { x: 1740, y: 615, w: 170, h: 22, oneWay: true, wood: true },
        { x: 1540, y: 520, w: 200, h: 22, oneWay: true, wood: true },
        { x: 1320, y: 430, w: 180, h: 22, oneWay: true, bough: true },
        { x: 900, y: 420, w: 170, h: 22, oneWay: true, bough: true },
        { x: 460, y: 400, w: 180, h: 22, oneWay: true, bough: true },
        { x: 240, y: 315, w: 160, h: 22, oneWay: true, wood: true },
        { x: 140, y: 225, w: 170, h: 22, oneWay: true, wood: true },
        { x: 240, y: 140, w: 140, h: 22, oneWay: true, wood: true },
        // Lower-left descent perch
        { x: 140, y: 665, w: 150, h: 20, oneWay: true, wood: true },
      ],
      hazards: [{ x: 760, y: 878, w: 130, h: 22, type: "brambles" }],
      doors: [
        {
          id: "hollow_to_crossing",
          x: 160,
          y: 0,
          w: 200,
          h: 52,
          targetRoom: "crossing",
          targetSpawn: "from_hollow",
          side: "top",
          label: "Poohsticks Brook",
        },
      ],
      spawns: {
        from_crossing: { x: 260, y: 88 },
      },
      benches: [{ id: "bench_hollow", x: 340, y: 900, name: "Mossy Nook" }],
      npcs: [{ id: "piglet", name: "Piglet", x: 1675, y: 900, facing: -1 }],
      brambleGates: [
        { id: "gate_piglet", x: 1436, y: 740, w: 54, h: 160, hp: 3, maxHp: 3, secret: false },
        { id: "secret_hollow_acorn", x: 1808, y: 740, w: 40, h: 160, hp: 2, maxHp: 2, secret: true },
      ],
      levers: [
        { id: "lever_hollow", x: 1565, y: 900, opensGateId: "gate_piglet", label: "Root Latch" },
      ],
      relics: [{ id: "brave_acorn", x: 1898, y: 855 }],
      honeyJars: [
        { id: "hollow_jar_1", x: 1898, y: 782 },
        { id: "hollow_jar_2", x: 985, y: 398 },
      ],
      enemies: [
        { type: "woozle", x: 610, y: 862, minX: 480, maxX: 730 },
        { type: "heffalump_calf", x: 1120, y: 860, minX: 930, maxX: 1365 },
        { type: "wizzle", x: 1090, y: 690, homeX: 1090, homeY: 690 },
      ],
      props: [
        { type: "lantern", x: 270, y: 900 },
        { type: "lantern", x: 410, y: 900 },
        { type: "lantern", x: 1595, y: 900 },
        { type: "lantern", x: 1765, y: 900 },
        { type: "signpost", x: 1320, y: 900, text: "Slash the Knot!" },
        { type: "signpost", x: 1465, y: 520, text: "← Dash Home" },
        { type: "mushroom", x: 520, y: 900 },
        { type: "mushroom", x: 1210, y: 900 },
      ],
    },
    303
  );

  const thicket = finalizeRoom(
    {
      id: "thicket",
      name: "Eeyore's Bog & Six Pines",
      subtitle: "Silver drizzle, lurking Woozles, and tall pines",
      biome: "thicket",
      music: "thicket",
      gridX: 0,
      gridY: 1,
      width: 2100,
      height: 1150,
      treeStructures: [
        { type: "pine", x: 150, y: 868, w: 280, h: 660 },
        { type: "pine", x: 470, y: 868, w: 240, h: 580 },
        { type: "pine", x: 750, y: 868, w: 250, h: 540 },
        { type: "pine", x: 1190, y: 868, w: 250, h: 520 },
        { type: "pine", x: 1480, y: 868, w: 240, h: 460 },
        { type: "pine", x: 1920, y: 868, w: 260, h: 560 },
      ],
      climbTrunks: [
        { id: "thicket_climb_pine_1", x: 1160, y: 455, w: 62, h: 405 },
        { id: "thicket_climb_pine_2", x: 720, y: 410, w: 62, h: 450 },
      ],
      platforms: [
        // East shore (Eeyore & exit back to Glade)
        { x: 1580, y: 860, w: 520, h: 290, grass: true },
        // Bog Island A
        { x: 1100, y: 860, w: 220, h: 290, grass: true },
        // Bog Island B
        { x: 640, y: 860, w: 210, h: 290, grass: true },
        // West glade (Tigger & Willow Chimney)
        { x: 0, y: 860, w: 420, h: 290, grass: true },
        // Outer walls & ceiling
        { x: 0, y: 0, w: 60, h: 1150 },
        { x: 2060, y: 0, w: 40, h: 660 },
        { x: 0, y: 0, w: 2100, h: 52 },
        // Wall-Jump Willow Chimney inner pillar (gap x 60..250 = 190px wide, 120px headroom)
        { x: 250, y: 260, w: 56, h: 480 },
        // Upper Relic Perch & high Six Pine evergreen boughs
        { x: 60, y: 260, w: 190, h: 22, oneWay: true, pineBough: true },
        { x: 306, y: 260, w: 220, h: 22, oneWay: true, pineBough: true },
        { x: 740, y: 390, w: 200, h: 22, oneWay: true, pineBough: true },
        { x: 1180, y: 450, w: 200, h: 22, oneWay: true, pineBough: true },
        { x: 1620, y: 540, w: 220, h: 22, oneWay: true, pineBough: true },
      ],
      hazards: [{ x: 420, y: 1015, w: 1160, h: 135, type: "water" }],
      doors: [
        {
          id: "thicket_to_glade",
          x: 2052,
          y: 660,
          w: 48,
          h: 200,
          targetRoom: "glade",
          targetSpawn: "from_thicket",
          side: "right",
          label: "Mr. Sanders' Oak",
        },
      ],
      spawns: {
        from_glade: { x: 1970, y: 814 },
      },
      npcs: [
        { id: "eeyore", name: "Eeyore", x: 1740, y: 860, facing: 1 },
        { id: "tigger", name: "Tigger", x: 345, y: 860, facing: 1 },
      ],
      bells: [
        { id: "thicket_bell_1", x: 1450, y: 775 },
        { id: "thicket_bell_2", x: 975, y: 775 },
        { id: "thicket_bell_3", x: 530, y: 775 },
      ],
      enemies: [
        { type: "woozle", x: 1200, y: 822, minX: 1118, maxX: 1292 },
        { type: "jagular", x: 760, y: 356, minX: 660, maxX: 825, perchY: 356, groundY: 824 },
        { type: "wizzle", x: 1050, y: 630, homeX: 1050, homeY: 630 },
      ],
      relics: [{ id: "silver_thistle", x: 420, y: 215 }],
      honeyJars: [
        { id: "thicket_jar_1", x: 845, y: 368 },
        { id: "thicket_jar_2", x: 1280, y: 428 },
      ],
      props: [
        { type: "stick_house", x: 1850, y: 860 },
        { type: "signpost", x: 155, y: 860, text: "↑ Wall-Jump Pine" },
        { type: "mushroom", x: 1140, y: 860 },
        { type: "mushroom", x: 690, y: 860 },
        { type: "lantern", x: 1640, y: 860 },
      ],
    },
    404
  );

  const canopy = finalizeRoom(
    {
      id: "canopy",
      name: "Rabbit's Garden & Honey-Tree",
      subtitle: "Blustery updrafts rising toward Galleons Lap",
      biome: "canopy",
      music: "canopy",
      gridX: 1,
      gridY: 0,
      width: 2400,
      height: 1150,
      treeStructures: [
        { type: "hero_oak", x: 520, y: 988, w: 540, h: 610 },
        { type: "hero_blossom", x: 980, y: 988, w: 560, h: 650 },
        { type: "pine", x: 1520, y: 706, w: 260, h: 480 },
        { type: "hero_oak", x: 2080, y: 1150, w: 560, h: 690 },
      ],
      climbTrunks: [
        { id: "canopy_climb_garden", x: 492, y: 530, w: 62, h: 450 },
      ],
      foregroundCanopies: [
        { x: 470, y: 350, w: 260, h: 210 },
        { x: 910, y: 320, w: 260, h: 205 },
      ],
      updrafts: [
        { x: 1080, y: 230, w: 108, h: 370 },
        { x: 1680, y: 390, w: 140, h: 350 },
      ],
      platforms: [
        // Entry bottom bases around drop shaft x 180..380
        { x: 0, y: 980, w: 180, h: 170, grass: true },
        { x: 380, y: 980, w: 300, h: 170, grass: true },
        // Outer walls & ceiling
        { x: 0, y: 0, w: 60, h: 1150 },
        { x: 2360, y: 0, w: 40, h: 460 },
        { x: 0, y: 0, w: 2400, h: 48 },
        // Golden Bark Wall-Jump Chimney (gap x 680..880 = 200px wide, 110px headroom)
        { x: 620, y: 580, w: 60, h: 290 },
        { x: 880, y: 560, w: 64, h: 480 },
        // Landing bough atop chimney
        { x: 880, y: 560, w: 200, h: 26, grass: true },
        // Secret upper relic route (Christopher's Compass)
        { x: 600, y: 465, w: 160, h: 22, oneWay: true, bough: true, boughDir: "left" },
        { x: 860, y: 365, w: 160, h: 22, oneWay: true, skybridge: true },
        { x: 1180, y: 270, w: 210, h: 24, oneWay: true, bough: true, boughDir: "right" },
        // Sky-crossing combat islands
        { x: 1140, y: 740, w: 160, h: 36, grass: true },
        { x: 1410, y: 660, w: 220, h: 42, grass: true },
        // Eastern Royal Porch & Boss ante-chamber
        { x: 1900, y: 660, w: 500, h: 490, grass: true },
      ],
      hazards: [{ x: 680, y: 1050, w: 1220, h: 100, type: "brambles" }],
      doors: [
        {
          id: "canopy_to_glade",
          x: 180,
          y: 1094,
          w: 200,
          h: 56,
          targetRoom: "glade",
          targetSpawn: "from_canopy",
          side: "bottom",
          label: "Mr. Sanders' Oak",
        },
        {
          id: "canopy_to_hive",
          x: 2352,
          y: 460,
          w: 48,
          h: 200,
          targetRoom: "hive",
          targetSpawn: "from_canopy",
          side: "right",
          label: "Galleons Lap",
        },
      ],
      spawns: {
        from_glade: { x: 420, y: 934 },
        from_hive: { x: 2260, y: 614 },
      },
      npcs: [
        { id: "rabbit", name: "Rabbit", x: 470, y: 980, facing: -1 },
        { id: "kanga", name: "Kanga & Roo", x: 585, y: 980, facing: -1 },
      ],
      benches: [{ id: "bench_canopy", x: 2120, y: 660, name: "Canopy Perch" }],
      bells: [
        { id: "canopy_bell_relic", x: 1105, y: 315 },
        { id: "canopy_bell_1", x: 1200, y: 505 },
        { id: "canopy_bell_2", x: 1340, y: 495 },
        { id: "canopy_bell_3", x: 1480, y: 505 },
        { id: "canopy_bell_4", x: 1760, y: 575 },
      ],
      enemies: [
        { type: "heffalump_calf", x: 1205, y: 700, minX: 1152, maxX: 1255 },
        { type: "hive_lancer", x: 1510, y: 622, minX: 1422, maxX: 1598 },
        { type: "jagular", x: 940, y: 332, minX: 875, maxX: 990, perchY: 332, groundY: 524 },
        { type: "wizzle", x: 1680, y: 455, homeX: 1680, homeY: 455 },
      ],
      relics: [{ id: "christopher_compass", x: 1285, y: 226 }],
      honeyJars: [
        { id: "canopy_jar_1", x: 650, y: 443 },
        { id: "canopy_jar_2", x: 1990, y: 638 },
      ],
      props: [
        { type: "lantern", x: 2055, y: 660 },
        { type: "lantern", x: 2185, y: 660 },
        { type: "honey_arch", x: 2320, y: 660 },
        { type: "signpost", x: 645, y: 980, text: "↑ Climb & Glide" },
        { type: "signpost", x: 1965, y: 660, text: "Galleons Lap →" },
        { type: "flower_patch", x: 960, y: 560 },
      ],
    },
    505
  );

  const hive = finalizeRoom(
    {
      id: "hive",
      name: "Galleons Lap",
      subtitle: "The Enchanted Place — sunset of sixty pines",
      biome: "hive",
      music: "boss",
      gridX: 2,
      gridY: 0,
      width: 1440,
      height: 840,
      treeStructures: [
        { type: "pine", x: 150, y: 708, w: 235, h: 520 },
        { type: "pine", x: 1290, y: 708, w: 235, h: 520 },
      ],
      updrafts: [
        { x: 90, y: 180, w: 105, h: 490 },
        { x: 1245, y: 180, w: 105, h: 490 },
      ],
      platforms: [
        // Arena floor
        { x: 0, y: 700, w: 1440, h: 140, grass: true },
        // Ceiling & side walls (left opening y 500..700)
        { x: 0, y: 0, w: 1440, h: 52 },
        { x: 0, y: 0, w: 60, h: 500 },
        { x: 1380, y: 0, w: 60, h: 840 },
        // Two flanking evergreen pine bough balconies
        { x: 220, y: 520, w: 230, h: 22, oneWay: true, pineBough: true },
        { x: 990, y: 520, w: 230, h: 22, oneWay: true, pineBough: true },
      ],
      hazards: [],
      doors: [
        {
          id: "hive_to_canopy",
          x: 0,
          y: 500,
          w: 48,
          h: 200,
          targetRoom: "canopy",
          targetSpawn: "from_hive",
          side: "left",
          label: "Rabbit's Garden",
        },
      ],
      spawns: {
        from_canopy: { x: 120, y: 654 },
      },
      bells: [
        { id: "hive_bell_1", x: 540, y: 385 },
        { id: "hive_bell_2", x: 900, y: 385 },
      ],
      bossSpawn: { x: 980, y: 490 },
      props: [
        { type: "lantern", x: 185, y: 700 },
        { type: "lantern", x: 1255, y: 700 },
        { type: "flower_patch", x: 520, y: 700 },
        { type: "flower_patch", x: 920, y: 700 },
      ],
    },
    606
  );

  return {
    glade,
    crossing,
    hollow,
    thicket,
    canopy,
    hive,
  };
}
