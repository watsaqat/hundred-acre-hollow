// Core dimensions, physics tuning, and storybook biome palettes

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const STEP = 1 / 60;
export const MAX_DT = 0.05;

// Player hitbox & movement physics
export const PLAYER_W = 34;
export const PLAYER_H = 46;

export const RUN_SPEED = 325;
export const GROUND_ACCEL = 3600;
export const GROUND_DECEL = 4200;
export const AIR_ACCEL = 2600;
export const AIR_DECEL = 1600;

export const GRAVITY = 1580;
export const FALL_GRAVITY = 2150;
export const APEX_GRAVITY_MULT = 0.72;
export const APEX_VY_THRESHOLD = 90;
export const MAX_FALL_SPEED = 780;

export const JUMP_VEL = -635;
export const JUMP_CUT_MULT = 0.48;
export const COYOTE_TIME = 0.11;
export const JUMP_BUFFER = 0.12;

// Blue-Thread Dash (Piglet's gift)
export const DASH_SPEED = 760;
export const DASH_DURATION = 0.19;
export const DASH_COOLDOWN = 0.28;
export const DASH_IFRAMES = 0.16;

// Tigger's Spring-Cling (wall-slide & wall-jump + boosted pogo)
export const WALL_SLIDE_SPEED = 135;
export const WALL_JUMP_VX = 360;
export const WALL_JUMP_VY = -610;
export const WALL_JUMP_LOCK = 0.16;
export const WALL_COYOTE_TIME = 0.10;

// Climbable living tree trunks
export const CLIMB_SPEED = 185;
export const CLIMB_STRAFE_SPEED = 110;

// Pooh's Sky-Blue Balloon Glide & Blustery-Day Updrafts
export const GLIDE_MAX_FALL = 115;
export const UPDRAFT_ACCEL = 1180;
export const UPDRAFT_MAX_VY = -420;

// Honey-Dipper Needle Slash, Pogo, Parry & Silk Cast
export const SLASH_DURATION = 0.15;
export const SLASH_COOLDOWN = 0.23;
export const SWIFT_SLASH_COOLDOWN = 0.16;
export const SLASH_BUFFER = 0.11;
export const SLASH_RECOIL_X = 185;
export const POGO_FORWARD_BOOST = 85;
export const BASE_DAMAGE = 15;
export const EMPOWERED_DAMAGE = 22;
export const POGO_VY = -590;
export const POGO_VY_EMPOWERED = -655;
export const PARRY_IFRAMES = 0.30;
export const PARRY_SILK_GAIN = 18;
export const SILK_CAST_COST = 30;
export const SILK_CAST_COOLDOWN = 0.36;
export const SILK_CAST_SPEED = 920;
export const SILK_CAST_DAMAGE = 28;
export const SILK_CAST_EMPOWERED_DAMAGE = 36;
export const CORNER_CORRECTION_PX = 9;

// Honey-Thread Silk & Bind healing
export const MAX_SILK = 100;
export const BIND_COST = 55;
export const QUICK_BIND_COST = 42;
export const BIND_DURATION = 0.60;
export const QUICK_BIND_DURATION = 0.38;
export const BIND_HEAL = 2;
export const HIT_SILK_GAIN = 14;
export const BELL_SILK_GAIN = 5;
export const JAR_SILK_GAIN = 26;

export const START_MAX_HEARTS = 5;
export const HURT_IFRAMES = 1.2;
export const BOIL_FPS = 7;

export const INK_DARK = "#2d2118";
export const INK_SOFT = "#4d3a2c";
export const PARCHMENT = "#f5ead2";
export const PARCHMENT_SHADOW = "#d8c39b";
export const HONEY_GOLD = "#e6a62c";
export const HONEY_LIGHT = "#f8d573";
export const SCARF_BLUE = "#5c8cb4";
export const SCARF_LIGHT = "#88b2d3";
export const SCARF_DEEP = "#3b6182";

export const BIOMES = {
  meadow: {
    id: "meadow",
    skyTop: "#f3e3b8",
    skyMid: "#eed49b",
    skyBot: "#d9e3c6",
    sunColor: "#fff4cc",
    cloudColor: "rgba(255, 250, 236, 0.72)",
    rayColor: "rgba(255, 240, 186, 0.16)",
    farLayer: "#c3cea8",
    midLayer: "#9cb084",
    nearLayer: "#769062",
    groundFill: "#8e6c4b",
    groundShade: "#6d4f34",
    grassTop: "#7c9b52",
    grassLight: "#a7be6c",
    grassDark: "#536e36",
    ink: "#31241a",
    waterTop: "#77abc0",
    waterDeep: "#4a7a93",
    ambientParticle: "pollen",
    ambientTint: "#fff1b2",
    vignette: "rgba(62, 44, 24, 0.24)",
  },
  brook: {
    id: "brook",
    skyTop: "#d7e8ea",
    skyMid: "#e8e8cc",
    skyBot: "#c7dbbe",
    sunColor: "#fff9dd",
    cloudColor: "rgba(255, 253, 244, 0.78)",
    rayColor: "rgba(255, 252, 224, 0.14)",
    farLayer: "#adc3ba",
    midLayer: "#83a691",
    nearLayer: "#5e8669",
    groundFill: "#7c6551",
    groundShade: "#5b4736",
    grassTop: "#679458",
    grassLight: "#96be78",
    grassDark: "#45683d",
    ink: "#28221b",
    waterTop: "#6faec8",
    waterDeep: "#3f7491",
    ambientParticle: "dandelion",
    ambientTint: "#fcf8eb",
    vignette: "rgba(38, 52, 44, 0.24)",
  },
  thicket: {
    id: "thicket",
    skyTop: "#9eb3b4",
    skyMid: "#b7c4be",
    skyBot: "#8ea095",
    sunColor: "#dce6dc",
    cloudColor: "rgba(222, 232, 228, 0.52)",
    rayColor: "rgba(218, 234, 229, 0.08)",
    farLayer: "#7a8f88",
    midLayer: "#5c726b",
    nearLayer: "#42554f",
    groundFill: "#64564b",
    groundShade: "#483d35",
    grassTop: "#55715c",
    grassLight: "#769578",
    grassDark: "#384d3f",
    ink: "#222120",
    waterTop: "#688996",
    waterDeep: "#3d5664",
    ambientParticle: "rain",
    ambientTint: "rgba(215, 234, 240, 0.55)",
    vignette: "rgba(28, 36, 38, 0.34)",
  },
  hollow: {
    id: "hollow",
    skyTop: "#494037",
    skyMid: "#5b4c3d",
    skyBot: "#3a352e",
    sunColor: "#f3c77c",
    cloudColor: "rgba(182, 162, 130, 0.14)",
    rayColor: "rgba(246, 208, 128, 0.10)",
    farLayer: "#4e4438",
    midLayer: "#433a30",
    nearLayer: "#342d25",
    groundFill: "#68513c",
    groundShade: "#4b3828",
    grassTop: "#657d4d",
    grassLight: "#8ca46a",
    grassDark: "#415232",
    ink: "#211912",
    waterTop: "#5c858c",
    waterDeep: "#355359",
    ambientParticle: "firefly",
    ambientTint: "#f7de84",
    vignette: "rgba(22, 16, 11, 0.42)",
  },
  canopy: {
    id: "canopy",
    skyTop: "#f4cb86",
    skyMid: "#e9b66b",
    skyBot: "#d9d09c",
    sunColor: "#fff1c0",
    cloudColor: "rgba(255, 244, 208, 0.62)",
    rayColor: "rgba(255, 224, 140, 0.18)",
    farLayer: "#c7a368",
    midLayer: "#a3834a",
    nearLayer: "#7a6434",
    groundFill: "#8b6036",
    groundShade: "#634121",
    grassTop: "#b8903b",
    grassLight: "#ddb85f",
    grassDark: "#826120",
    ink: "#2e1f12",
    waterTop: "#d9a23b",
    waterDeep: "#9b6b1c",
    ambientParticle: "leaf",
    ambientTint: "#f0b950",
    vignette: "rgba(58, 34, 12, 0.25)",
  },
  hive: {
    id: "hive",
    skyTop: "#2c2f57",
    skyMid: "#7d5459",
    skyBot: "#e09c4d",
    sunColor: "#ffe49e",
    cloudColor: "rgba(255, 224, 178, 0.32)",
    rayColor: "rgba(255, 214, 130, 0.16)",
    farLayer: "#473b58",
    midLayer: "#3e374b",
    nearLayer: "#2e2835",
    groundFill: "#5c4a3c",
    groundShade: "#382c23",
    grassTop: "#7d8c52",
    grassLight: "#c4b264",
    grassDark: "#455231",
    ink: "#1f1712",
    waterTop: "#759cb8",
    waterDeep: "#3b5270",
    ambientParticle: "firefly",
    ambientTint: "#ffe99e",
    vignette: "rgba(24, 18, 36, 0.34)",
  },
};

export const RELIC_DEFS = {
  sun_comb: {
    id: "sun_comb",
    name: "Sun-Dappled Comb",
    subtitle: "+1 Max Heart · Warm honeycomb from Poohsticks Brook",
  },
  silver_thistle: {
    id: "silver_thistle",
    name: "Eeyore's Silver Thistle",
    subtitle: "Swift Dipper · Faster slashes & wider golden crescent",
  },
  brave_acorn: {
    id: "brave_acorn",
    name: "Piglet's Brave Acorn",
    subtitle: "Quick-Bind · Faster healing (0.38s) & costs 42% honey",
  },
  christopher_compass: {
    id: "christopher_compass",
    name: "Christopher's Compass",
    subtitle: "+1 Max Heart & empowered Honey-Dipper strikes (22 dmg)",
  },
};

export const GAME_DISCLAIMER =
  "Based on A.A. Milne's 1926 & 1928 public domain books (Winnie-the-Pooh & The House at Pooh Corner). Original art, music, and code — not affiliated with or endorsed by The Walt Disney Company.";
