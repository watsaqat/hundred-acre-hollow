// Graceful image asset loader (DOM-free safe no-op in Node tests)

const BG_MANIFEST = {
  title_hero: "./assets/bg/title_hero.jpg",
  bg_meadow: "./assets/bg/bg_meadow.jpg",
  bg_thicket: "./assets/bg/bg_thicket.jpg",
  bg_hollow: "./assets/bg/bg_hollow.jpg",
  bg_canopy: "./assets/bg/bg_canopy.jpg",
  bg_brook: "./assets/bg/bg_brook.jpg",
  bg_galleons_lap: "./assets/bg/bg_galleons_lap.jpg",
};

const SPRITE_MANIFEST = {
  pooh_idle: "./assets/sprites/pooh_idle.png",
  pooh_run1: "./assets/sprites/pooh_run1.png",
  pooh_run2: "./assets/sprites/pooh_run2.png",
  pooh_jump: "./assets/sprites/pooh_jump.png",
  pooh_pogo: "./assets/sprites/pooh_pogo.png",
  pooh_slash: "./assets/sprites/pooh_slash.png",
  npc_owl: "./assets/sprites/npc_owl.png",
  npc_piglet: "./assets/sprites/npc_piglet.png",
  npc_eeyore: "./assets/sprites/npc_eeyore.png",
  npc_tigger: "./assets/sprites/npc_tigger.png",
  enemy_beetle: "./assets/sprites/enemy_beetle.png",
  enemy_scout_bee: "./assets/sprites/enemy_scout_bee.png",
  enemy_woozle: "./assets/sprites/enemy_woozle.png",
  enemy_hive_lancer: "./assets/sprites/enemy_hive_lancer.png",
  boss_queen: "./assets/sprites/boss_queen.png",
  prop_cottage: "./assets/sprites/prop_cottage.png",
  prop_bench: "./assets/sprites/prop_bench.png",
  prop_bell: "./assets/sprites/prop_bell.png",
  prop_stick_house: "./assets/sprites/prop_stick_house.png",
  tile_turf: "./assets/sprites/tile_turf.png",
  tile_wood: "./assets/sprites/tile_wood.png",
  tile_bark: "./assets/sprites/tile_bark.png",
  tile_hive: "./assets/sprites/tile_hive.png",
  fg_bough: "./assets/sprites/fg_bough.png",
  fg_fern: "./assets/sprites/fg_fern.png",
  prop_brambles: "./assets/sprites/prop_brambles.png",
  prop_lantern: "./assets/sprites/prop_lantern.png",
  ui_honeypot: "./assets/sprites/ui_honeypot.png",
  ui_heart: "./assets/sprites/ui_heart.png",
  prop_signpost: "./assets/sprites/prop_signpost.png",
  prop_relic: "./assets/sprites/prop_relic.png",
  boss_heffalump: "./assets/sprites/boss_heffalump.png",
  tree_oak_trunk: "./assets/sprites/tree_oak_trunk.png",
  tree_bough: "./assets/sprites/tree_bough.png",
  tree_pine: "./assets/sprites/tree_pine.png",
  tree_root_arch: "./assets/sprites/tree_root_arch.png",
  enemy_jagular: "./assets/sprites/enemy_jagular.png",
  enemy_wizzle: "./assets/sprites/enemy_wizzle.png",
  enemy_heffalump_calf: "./assets/sprites/enemy_heffalump_calf.png",
  prop_balloon: "./assets/sprites/prop_balloon.png",
  npc_rabbit: "./assets/sprites/npc_rabbit.png",
  npc_kanga: "./assets/sprites/npc_kanga.png",
  prop_honeyjar: "./assets/sprites/prop_honeyjar.png",
  prop_lever: "./assets/sprites/prop_lever.png",
  pooh_run_contact: "./assets/sprites/pooh_run_contact.png",
  pooh_run_pass: "./assets/sprites/pooh_run_pass.png",
  pooh_run_opposite: "./assets/sprites/pooh_run_opposite.png",
  pooh_fall: "./assets/sprites/pooh_fall.png",
  pooh_wall_cling: "./assets/sprites/pooh_wall_cling.png",
  pooh_sit: "./assets/sprites/pooh_sit.png",
  pooh_climb1: "./assets/sprites/pooh_climb1.png",
  pooh_climb2: "./assets/sprites/pooh_climb2.png",
  tree_hero_oak_full: "./assets/sprites/tree_hero_oak_full.png",
  tree_hero_blossom: "./assets/sprites/tree_hero_blossom.png",
  tree_canopy_cluster: "./assets/sprites/tree_canopy_cluster.png",
  tree_vine_trunk: "./assets/sprites/tree_vine_trunk.png",
  bough_left: "./assets/sprites/bough_left.png",
  bough_right: "./assets/sprites/bough_right.png",
  bough_pine_wide: "./assets/sprites/bough_pine_wide.png",
  bough_arch_bridge: "./assets/sprites/bough_arch_bridge.png",
  enemy_calf_walk1: "./assets/sprites/enemy_calf_walk1.png",
  enemy_calf_walk2: "./assets/sprites/enemy_calf_walk2.png",
  enemy_calf_charge: "./assets/sprites/enemy_calf_charge.png",
  enemy_calf_hurt: "./assets/sprites/enemy_calf_hurt.png",
  enemy_woozle_walk1: "./assets/sprites/enemy_woozle_walk1.png",
  enemy_woozle_walk2: "./assets/sprites/enemy_woozle_walk2.png",
  enemy_woozle_windup: "./assets/sprites/enemy_woozle_windup.png",
  enemy_woozle_attack: "./assets/sprites/enemy_woozle_attack.png",
  enemy_wizzle_fly1: "./assets/sprites/enemy_wizzle_fly1.png",
  enemy_wizzle_fly2: "./assets/sprites/enemy_wizzle_fly2.png",
  enemy_wizzle_windup: "./assets/sprites/enemy_wizzle_windup.png",
  enemy_wizzle_attack: "./assets/sprites/enemy_wizzle_attack.png",
  enemy_jagular_perch: "./assets/sprites/enemy_jagular_perch.png",
  enemy_jagular_drop: "./assets/sprites/enemy_jagular_drop.png",
  enemy_jagular_pounce: "./assets/sprites/enemy_jagular_pounce.png",
  enemy_jagular_hurt: "./assets/sprites/enemy_jagular_hurt.png",
  enemy_bee_fly1: "./assets/sprites/enemy_bee_fly1.png",
  enemy_bee_fly2: "./assets/sprites/enemy_bee_fly2.png",
  enemy_bee_windup: "./assets/sprites/enemy_bee_windup.png",
  enemy_bee_attack: "./assets/sprites/enemy_bee_attack.png",
  enemy_lancer_fly1: "./assets/sprites/enemy_lancer_fly1.png",
  enemy_lancer_fly2: "./assets/sprites/enemy_lancer_fly2.png",
  enemy_lancer_windup: "./assets/sprites/enemy_lancer_windup.png",
  enemy_lancer_attack: "./assets/sprites/enemy_lancer_attack.png",
  enemy_beetle_walk1: "./assets/sprites/enemy_beetle_walk1.png",
  enemy_beetle_walk2: "./assets/sprites/enemy_beetle_walk2.png",
  enemy_beetle_tuck: "./assets/sprites/enemy_beetle_tuck.png",
  enemy_beetle_charge: "./assets/sprites/enemy_beetle_charge.png",
  boss_hef_walk1: "./assets/sprites/boss_hef_walk1.png",
  boss_hef_walk2: "./assets/sprites/boss_hef_walk2.png",
  boss_hef_charge: "./assets/sprites/boss_hef_charge.png",
  boss_hef_trumpet: "./assets/sprites/boss_hef_trumpet.png",
};

export class AssetStore {
  constructor() {
    this.images = new Map();
    this.readyCount = 0;
    this.totalCount = Object.keys(BG_MANIFEST).length + Object.keys(SPRITE_MANIFEST).length;

    if (typeof Image === "undefined") return;

    const loadAll = (manifest) => {
      for (const [key, src] of Object.entries(manifest)) {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => {
          this.readyCount += 1;
        };
        img.src = src;
        this.images.set(key, img);
      }
    };

    loadAll(BG_MANIFEST);
    loadAll(SPRITE_MANIFEST);
  }

  get(key) {
    const img = this.images.get(key);
    if (img && img.complete && img.naturalWidth > 0) {
      return img;
    }
    return null;
  }

  get progress() {
    return this.totalCount > 0 ? this.readyCount / this.totalCount : 1;
  }
}
