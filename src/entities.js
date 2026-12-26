// Authentic A.A. Milne Enemy Cast + Boss: The Great Heffalump (Keeper of the Ink-Mist)
// Reactive enemy AI: telegraphs, parryable attacks, armor clinks, stagger windows & death tumbles.

import { clamp, lerp } from "./utils.js";

const ENEMY_SPECS = {
  beetle: { w: 44, h: 32, hp: 35, speed: 74, damage: 1, flying: false },
  scout_bee: { w: 42, h: 34, hp: 30, speed: 102, damage: 1, flying: true },
  woozle: { w: 50, h: 38, hp: 50, speed: 126, damage: 1, flying: false },
  wizzle: { w: 46, h: 34, hp: 42, speed: 136, damage: 1, flying: true },
  jagular: { w: 50, h: 36, hp: 55, speed: 150, damage: 1, flying: false },
  heffalump_calf: { w: 54, h: 40, hp: 55, speed: 94, damage: 1, flying: false, pogoBounceExtra: true },
  hive_lancer: { w: 48, h: 38, hp: 60, speed: 118, damage: 1, flying: true },
};

export class Enemy {
  constructor(def) {
    const spec = ENEMY_SPECS[def.type] || ENEMY_SPECS.beetle;
    this.id = def.id;
    this.type = def.type;
    this.x = def.x;
    this.y = def.y;
    this.w = spec.w;
    this.h = spec.h;
    this.hp = spec.hp;
    this.maxHp = spec.hp;
    this.speed = spec.speed;
    this.damage = spec.damage;
    this.flying = Boolean(spec.flying);
    this.pogoBounceExtra = Boolean(spec.pogoBounceExtra);

    this.minX = def.minX ?? def.x - 100;
    this.maxX = def.maxX ?? def.x + 100;
    this.homeX = def.homeX ?? def.x;
    this.homeY = def.homeY ?? def.y;
    this.baseY = def.y;
    this.perchY = def.perchY ?? def.y;
    this.groundY = def.groundY ?? def.y;

    this.vx = this.speed;
    this.vy = 0;
    this.facing = 1;
    this.alive = true;
    this.dying = false;
    this.deathTimer = 0;
    this.deathRot = 0;
    this.hitFlash = 0;
    this.knockTimer = 0;
    this.staggerTimer = 0;
    this.recoveryTimer = 0;
    this.time = Math.random() * 6;
    this.walkDist = Math.random() * 40;
    this.scaleX = 1;
    this.scaleY = 1;
    this.tilt = 0;
    this.state = def.type === "jagular" ? "perched" : "patrol";
    this.stateTimer = 0;
    this.telegraphTimer = 0;
    this.wizzleAttackCount = 0;
    this.hallooText = false;
    this.footprints = [];
    this.footprintTimer = 0;
    this.stepDustTimer = 0;
    this.pendingDust = false;
    this.pendingProjectile = null;
  }

  get cx() {
    return this.x + this.w * 0.5;
  }

  get cy() {
    return this.y + this.h * 0.5;
  }

  isActive() {
    return this.alive && !this.dying;
  }

  isParryable() {
    return (
      this.isActive() &&
      (this.state === "lunge" || this.state === "swoop" || this.state === "pounce" || this.state === "charge")
    );
  }

  isFrontArmored() {
    if (!this.isActive()) return false;
    if (this.type === "heffalump_calf" && (this.state === "charge" || this.state === "telegraph")) return true;
    if (this.type === "beetle" && this.state === "tuck") return true;
    return false;
  }

  getContactHurtbox() {
    if (!this.alive || this.dying || this.knockTimer > 0 || this.staggerTimer > 0) return null;
    const insetX = Math.min(8, Math.floor(this.w * 0.16));
    const insetTop = Math.min(7, Math.floor(this.h * 0.18));
    return {
      x: this.x + insetX,
      y: this.y + insetTop,
      w: Math.max(8, this.w - insetX * 2),
      h: Math.max(8, this.h - insetTop - 2),
    };
  }

  triggerParryStagger(dirX = 1) {
    if (!this.isActive()) return;
    this.state = "stagger";
    this.staggerTimer = 0.85;
    this.knockTimer = 0.22;
    this.hitFlash = 0.22;
    this.vx = dirX * 225;
    this.vy = this.flying ? -65 : -135;
    this.scaleX = 0.78;
    this.scaleY = 1.24;
  }

  takeDamage(amount, dirX = 1, opts = {}) {
    if (!this.alive || this.dying) return { hit: false, died: false, clinked: false };

    if (opts.isFrontHorizontal && this.isFrontArmored()) {
      this.hp = Math.max(1, this.hp - 4);
      this.hitFlash = 0.12;
      this.knockTimer = 0.12;
      this.vx = dirX * 145;
      this.scaleX = 0.86;
      this.scaleY = 1.16;
      return { hit: true, died: false, clinked: true };
    }

    this.hp -= amount;
    this.hitFlash = 0.16;
    this.knockTimer = 0.16;
    this.vx = dirX * 215;
    this.scaleX = 1.26;
    this.scaleY = 0.78;
    if (!this.flying) {
      this.vy = Math.min(this.vy, -140);
    }

    if (opts.breakStagger && this.hp > 0) {
      this.staggerTimer = 0.9;
      this.state = "stagger";
    }

    if (this.hp <= 0) {
      this.hp = 0;
      this.dying = true;
      this.deathTimer = 0.42;
      this.deathRot = 0;
      this.vx = dirX * 265;
      this.vy = -245;
      this.hallooText = false;
      return { hit: true, died: true, clinked: false };
    }
    return { hit: true, died: false, clinked: false };
  }

  _settleGrounded(dt, targetY) {
    if (this.y < targetY || this.vy < 0) {
      this.vy += 880 * dt;
      this.y += this.vy * dt;
      if (this.y >= targetY) {
        this.y = targetY;
        this.vy = 0;
      }
    } else {
      this.y = targetY;
      this.vy = 0;
    }
  }

  _clampFlyFloor(room) {
    if (!room || !room.platforms) return;
    for (const p of room.platforms) {
      if (p.oneWay) continue;
      if (this.x + this.w > p.x && this.x < p.x + p.w) {
        if (this.y + this.h > p.y - 6 && this.cy < p.y + 40) {
          this.y = p.y - this.h - 6;
          if (this.vy > 0) this.vy = -this.vy * 0.25;
        }
      }
    }
  }

  update(dt, player, room = null) {
    if (!this.alive) return;
    this.time += dt;
    this.hallooText = false;
    this.pendingDust = false;
    this.pendingProjectile = null;

    this.scaleX = lerp(this.scaleX, 1, Math.min(1, dt * 12));
    this.scaleY = lerp(this.scaleY, 1, Math.min(1, dt * 12));
    this.tilt = lerp(this.tilt, 0, Math.min(1, dt * 10));

    // Fade Woozle ink footprints
    for (let i = this.footprints.length - 1; i >= 0; i--) {
      this.footprints[i].life -= dt;
      if (this.footprints[i].life <= 0) this.footprints.splice(i, 1);
    }

    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);

    // Animated death knockback tumble!
    if (this.dying) {
      this.deathTimer -= dt;
      this.vy += 720 * dt;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.vx *= 0.96;
      this.deathRot += this.facing * 11 * dt;
      if (this.deathTimer <= 0) {
        this.alive = false;
      }
      return;
    }

    const groundTargetY = this.type === "jagular" ? this.groundY : this.baseY;

    if (this.knockTimer > 0) {
      this.knockTimer = Math.max(0, this.knockTimer - dt);
      this.x = clamp(this.x + this.vx * dt, this.minX - 28, this.maxX + 28);
      this.vx *= 0.86;
      if (!this.flying && this.state !== "perched" && this.state !== "return") {
        this._settleGrounded(dt, groundTargetY);
      } else if (this.flying) {
        this.y += this.vy * dt * 0.4;
        this.vy *= 0.88;
        this._clampFlyFloor(room);
      }
      return;
    }

    if (this.staggerTimer > 0) {
      this.staggerTimer = Math.max(0, this.staggerTimer - dt);
      this.tilt = Math.sin(this.time * 24) * 0.14;
      if (!this.flying) {
        this._settleGrounded(dt, groundTargetY);
      }
      if (this.staggerTimer <= 0) {
        this.state = this.type === "jagular" ? "return" : "patrol";
        this.stateTimer = this.type === "jagular" ? 0.75 : 0.7;
      }
      return;
    }

    const dx = player.cx - this.cx;
    const dy = player.cy - this.cy;
    const dist = Math.hypot(dx, dy);

    // Acorn Beetle: lively scuttle -> defensive acorn tuck -> bouncy roll-charge -> recover
    if (this.type === "beetle") {
      this._settleGrounded(dt, this.baseY);
      if (this.state === "patrol") {
        const move = this.facing * this.speed * dt;
        this.x += move;
        this.walkDist += Math.abs(move);
        this.stepDustTimer -= dt;
        if (this.stepDustTimer <= 0) {
          this.stepDustTimer = 0.45;
          this.pendingDust = true;
        }
        if (this.x <= this.minX) {
          this.x = this.minX;
          this.facing = 1;
        } else if (this.x >= this.maxX) {
          this.x = this.maxX;
          this.facing = -1;
        }
        this.stateTimer -= dt;
        if (Math.abs(dx) < 185 && Math.abs(dy) < 68 && this.stateTimer <= 0) {
          this.facing = dx >= 0 ? 1 : -1;
          this.state = "tuck";
          this.telegraphTimer = 0.38;
          this.scaleX = 1.15;
          this.scaleY = 0.86;
        }
      } else if (this.state === "tuck") {
        this.telegraphTimer -= dt;
        if (this.telegraphTimer <= 0) {
          this.state = "charge";
          this.stateTimer = 0.42;
          this.vx = this.facing * 235;
          this.scaleX = 1.18;
          this.scaleY = 0.85;
        }
      } else if (this.state === "charge") {
        this.x = clamp(this.x + this.vx * dt, this.minX, this.maxX);
        this.walkDist += Math.abs(this.vx * dt) * 1.6;
        this.stateTimer -= dt;
        if (this.stateTimer <= 0 || this.x <= this.minX + 1 || this.x >= this.maxX - 1) {
          this.state = "recover";
          this.recoveryTimer = 0.55;
        }
      } else if (this.state === "recover") {
        this.recoveryTimer -= dt;
        if (this.recoveryTimer <= 0) {
          this.state = "patrol";
          this.stateTimer = 0.9;
        }
      }
      return;
    }

    // Wrong Sort of Bee, Hive Lancer & Wizzle (clamped flight + Wizzle swirling leaf-darts!)
    if (this.type === "scout_bee" || this.type === "wizzle" || this.type === "hive_lancer") {
      const freq = this.type === "wizzle" ? 2.2 : 1.5;
      const ampX = this.type === "wizzle" ? 80 : this.type === "hive_lancer" ? 95 : 62;
      const ampY = this.type === "wizzle" ? 28 : 20;
      const hoverX = this.homeX + Math.sin(this.time * freq) * ampX;
      const hoverY = this.homeY + Math.cos(this.time * 2.5) * ampY;

      if (this.state === "patrol") {
        this.x = lerp(this.x, hoverX, Math.min(1, dt * 3.4));
        this.y = lerp(this.y, hoverY, Math.min(1, dt * 3.4));
        this.facing = dx >= 0 ? 1 : -1;
        this.stateTimer -= dt;
        const detectRange = this.type === "hive_lancer" ? 360 : 320;
        if (dist < detectRange && this.stateTimer <= 0) {
          this.state = "telegraph";
          this.telegraphTimer = this.type === "wizzle" ? 0.42 : this.type === "hive_lancer" ? 0.38 : 0.40;
          this.scaleX = 0.86;
          this.scaleY = 1.16;
        }
      } else if (this.state === "telegraph") {
        this.telegraphTimer -= dt;
        this.facing = dx >= 0 ? 1 : -1;
        this.x -= this.facing * 24 * dt; // anticipation pull-back!
        if (this.telegraphTimer <= 0) {
          if (this.type === "wizzle" && this.wizzleAttackCount % 2 === 0) {
            // Alternate casting a deflectable swirling autumn leaf dart!
            const ang = Math.atan2(dy, dx);
            this.pendingProjectile = new Projectile({
              x: this.cx + this.facing * 20,
              y: this.cy,
              vx: Math.cos(ang) * 280,
              vy: Math.sin(ang) * 280,
              radius: 11,
              kind: "leaf_dart",
              owner: "enemy",
              deflectable: true,
              life: 2.8,
            });
            this.wizzleAttackCount += 1;
            this.state = "recover";
            this.recoveryTimer = 0.65;
            this.scaleX = 1.24;
            this.scaleY = 0.82;
          } else {
            this.wizzleAttackCount += 1;
            const ang = Math.atan2(dy, dx);
            const spd = this.type === "wizzle" ? 330 : this.type === "hive_lancer" ? 345 : 275;
            this.vx = Math.cos(ang) * spd;
            this.vy = Math.sin(ang) * spd;
            this.state = "swoop";
            this.stateTimer = 0.44;
            this.scaleX = 1.24;
            this.scaleY = 0.82;
            this.tilt = Math.sin(ang) * 0.25;
          }
        }
      } else if (this.state === "swoop") {
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        if (this.type === "wizzle") {
          this.y = Math.min(this.y, this.homeY + 130);
        }
        this._clampFlyFloor(room);
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) {
          this.state = "recover";
          this.recoveryTimer = 0.65;
        }
      } else if (this.state === "recover") {
        this.x = lerp(this.x, this.homeX, Math.min(1, dt * 1.4));
        this.y = lerp(this.y, this.homeY, Math.min(1, dt * 1.6));
        this.recoveryTimer -= dt;
        if (this.recoveryTimer <= 0) {
          this.state = "patrol";
          this.stateTimer = 1.25;
        }
      }
      return;
    }

    // Jagular: perches high on bough, calls "Halloo!", drops with dust, pounces, recovers, leaps back up!
    if (this.type === "jagular") {
      if (this.state === "perched") {
        this.facing = dx >= 0 ? 1 : -1;
        this.y = lerp(this.y, this.perchY, Math.min(1, dt * 5));
        this.stateTimer -= dt;
        if (Math.abs(dx) < 230 && dy > -60 && dy < 560 && this.stateTimer <= 0) {
          this.state = "telegraph";
          this.telegraphTimer = 0.62;
          this.hallooText = true;
          this.scaleX = 1.18;
          this.scaleY = 0.84;
        }
      } else if (this.state === "telegraph") {
        this.hallooText = true;
        this.telegraphTimer -= dt;
        if (this.telegraphTimer <= 0) {
          this.state = "drop";
          this.vy = 280;
          this.scaleX = 0.82;
          this.scaleY = 1.22;
        }
      } else if (this.state === "drop") {
        this.vy += 940 * dt;
        this.y += this.vy * dt;
        if (this.y >= this.groundY) {
          this.y = this.groundY;
          this.vy = 0;
          this.pendingDust = true;
          this.state = "pounce";
          this.stateTimer = 0.48;
          this.facing = dx >= 0 ? 1 : -1;
          this.vx = this.facing * 275;
          this.scaleX = 1.28;
          this.scaleY = 0.76;
        }
      } else if (this.state === "pounce") {
        const prevX = this.x;
        this.x = clamp(this.x + this.vx * dt, this.minX, this.maxX);
        this.walkDist += Math.abs(this.x - prevX);
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) {
          this.state = "recover";
          this.recoveryTimer = 0.55;
        }
      } else if (this.state === "recover") {
        this.recoveryTimer -= dt;
        if (this.recoveryTimer <= 0) {
          this.state = "return";
          this.stateTimer = 0.85;
          this.scaleX = 0.82;
          this.scaleY = 1.22;
        }
      } else if (this.state === "return") {
        this.x = lerp(this.x, this.homeX, Math.min(1, dt * 3.6));
        this.y = lerp(this.y, this.perchY, Math.min(1, dt * 3.6));
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) {
          this.state = "perched";
          this.stateTimer = 1.8;
        }
      }
      return;
    }

    // Heffalump Calf (front jar-armored charge + dizzy recover) & Woozle (ink footprints + feint + lunge + recover)
    this._settleGrounded(dt, this.baseY);

    if (this.type === "woozle") {
      this.footprintTimer -= dt;
      if (this.footprintTimer <= 0) {
        this.footprintTimer = 0.28;
        this.footprints.push({ x: this.cx, y: this.y + this.h - 2, life: 1.6 });
      }
    }

    if (this.state === "patrol") {
      const move = this.facing * (this.speed * 0.68) * dt;
      this.x += move;
      this.walkDist += Math.abs(move);
      this.stepDustTimer -= dt;
      if (this.stepDustTimer <= 0) {
        this.stepDustTimer = 0.42;
        this.pendingDust = true;
      }
      if (this.x <= this.minX) {
        this.x = this.minX;
        this.facing = 1;
      } else if (this.x >= this.maxX) {
        this.x = this.maxX;
        this.facing = -1;
      }
      this.stateTimer -= dt;
      if (Math.abs(dx) < 275 && Math.abs(dy) < 96 && this.stateTimer <= 0) {
        this.facing = dx >= 0 ? 1 : -1;
        if (this.type === "woozle") {
          this.state = "feint";
          this.telegraphTimer = 0.18;
          this.vx = -this.facing * 135;
          this.vy = -125;
        } else {
          this.state = "telegraph";
          this.telegraphTimer = 0.48;
          this.scaleX = 1.18;
          this.scaleY = 0.84;
        }
      }
    } else if (this.state === "feint") {
      this.x = clamp(this.x + this.vx * dt, this.minX - 10, this.maxX + 10);
      this.telegraphTimer -= dt;
      if (this.telegraphTimer <= 0) {
        this.state = "telegraph";
        this.telegraphTimer = 0.36;
        this.scaleX = 1.22;
        this.scaleY = 0.80;
      }
    } else if (this.state === "telegraph") {
      this.telegraphTimer -= dt;
      if (this.telegraphTimer <= 0) {
        const isCalf = this.type === "heffalump_calf";
        this.state = isCalf ? "charge" : "lunge";
        this.stateTimer = isCalf ? 0.46 : 0.36;
        this.vx = this.facing * (isCalf ? 285 : 290);
        this.scaleX = 1.24;
        this.scaleY = 0.82;
        this.pendingDust = true;
      }
    } else if (this.state === "charge" || this.state === "lunge") {
      const prevX = this.x;
      this.x = clamp(this.x + this.vx * dt, this.minX, this.maxX);
      this.walkDist += Math.abs(this.x - prevX) * 1.4;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.state = "recover";
        this.recoveryTimer = this.type === "heffalump_calf" ? 0.65 : 0.55;
      }
    } else if (this.state === "recover") {
      this.recoveryTimer -= dt;
      if (this.recoveryTimer <= 0) {
        this.state = "patrol";
        this.stateTimer = 1.05;
      }
    }
  }
}

export class Projectile {
  constructor({
    x,
    y,
    vx,
    vy,
    radius = 11,
    kind = "pollen",
    owner = "enemy",
    deflectable = null,
    piercing = false,
    life = 4,
    damage = 1,
    w = 24,
    h = 24,
  }) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.radius = radius;
    this.w = w;
    this.h = h;
    this.kind = kind; // pollen | ink_bubble | leaf_dart | shockwave | honey_needle
    this.owner = owner; // enemy | player
    this.deflectable = deflectable !== null ? deflectable : kind === "ink_bubble" || kind === "leaf_dart";
    this.piercing = piercing;
    this.hitIds = new Set();
    this.life = life;
    this.maxLife = life;
    this.damage = damage;
    this.rot = Math.atan2(vy, vx);
    this.alive = true;
  }

  get rect() {
    if (this.kind === "shockwave") {
      return { x: this.x - this.w * 0.5, y: this.y - this.h, w: this.w, h: this.h };
    }
    if (this.kind === "honey_needle") {
      return { x: this.x - this.w * 0.5, y: this.y - this.h * 0.5, w: this.w, h: this.h };
    }
    return { x: this.x - this.radius, y: this.y - this.radius, w: this.radius * 2, h: this.radius * 2 };
  }

  update(dt, room) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.kind === "leaf_dart") {
      this.rot += dt * 14;
    } else if (this.kind !== "shockwave") {
      this.rot = Math.atan2(this.vy, this.vx);
    }
    this.life -= dt;
    if (this.life <= 0 || this.x < -80 || this.x > room.width + 80 || this.y < -80 || this.y > room.height + 80) {
      this.alive = false;
    }
  }
}

// ---------- Boss: The Great Heffalump (Keeper of the Ink-Mist) ----------
export class GreatHeffalump {
  constructor(x, y) {
    this.name = "The Great Heffalump";
    this.subtitle = "Keeper of the Ink-Mist at Galleons Lap";
    this.x = x;
    this.y = y;
    this.w = 180;
    this.h = 190;
    this.hp = 380;
    this.maxHp = 380;
    this.phase = 1;
    this.state = "dormant";
    this.stateTimer = 0;
    this.attackIndex = 0;
    this.targetX = x;
    this.targetY = y;
    this.dashVx = 0;
    this.facing = -1;
    this.hitFlash = 0;
    this.bobPhase = 0;
    this.walkDist = 0;
    this.scaleX = 1;
    this.scaleY = 1;
    this.hurtRecoil = 0;
    this.alive = true;
    this.phase2Triggered = false;
  }

  get cx() {
    return this.x + this.w * 0.5;
  }

  get cy() {
    return this.y + this.h * 0.5;
  }

  activate() {
    if (this.state === "dormant") {
      this.state = "intro";
      this.stateTimer = 1.1;
    }
  }

  takeDamage(amount) {
    if (!this.alive || this.state === "defeated" || this.state === "dormant") {
      return { died: false, phaseChanged: false };
    }
    this.hp = Math.max(0, this.hp - amount);
    this.hitFlash = 0.14;
    this.scaleX = 1.07;
    this.scaleY = 0.94;
    this.hurtRecoil = 0.1;

    if (this.hp <= 0) {
      this.state = "defeated";
      this.stateTimer = 1.8;
      this.alive = false;
      return { died: true, phaseChanged: false };
    }

    if (!this.phase2Triggered && this.hp <= this.maxHp * 0.5) {
      this.phase = 2;
      this.phase2Triggered = true;
      this.state = "phase2_stagger";
      this.stateTimer = 1.15;
      return { died: false, phaseChanged: true };
    }

    return { died: false, phaseChanged: false };
  }

  update(dt, player, room, callbacks) {
    this.bobPhase += dt * (this.phase === 2 ? 11 : 7);
    this.scaleX = lerp(this.scaleX, 1, Math.min(1, dt * 10));
    this.scaleY = lerp(this.scaleY, 1, Math.min(1, dt * 10));
    if (this.hurtRecoil > 0) this.hurtRecoil = Math.max(0, this.hurtRecoil - dt);
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);
    if (this.state === "dormant" || this.state === "defeated") return;

    this.stateTimer -= dt;
    const speedMult = this.phase === 2 ? 1.24 : 1.0;

    switch (this.state) {
      case "intro":
        this.y = lerp(this.y, 700 - this.h, Math.min(1, dt * 4));
        if (this.stateTimer <= 0) {
          this.state = "idle";
          this.stateTimer = 0.85;
        }
        break;

      case "phase2_stagger":
        this.y = lerp(this.y, 700 - this.h, Math.min(1, dt * 5));
        if (this.stateTimer <= 0) {
          if (callbacks && callbacks.onSummonBells) callbacks.onSummonBells();
          this.state = "idle";
          this.stateTimer = 0.58;
        }
        break;

      case "idle": {
        this.y = lerp(this.y, 700 - this.h, Math.min(1, dt * 6));
        this.facing = player.cx >= this.cx ? 1 : -1;
        this.walkDist += dt * 46;
        if (this.stateTimer <= 0) {
          const seq = this.phase === 2 ? ["charge", "trumpet", "stomp", "charge", "bells"] : ["charge", "trumpet", "stomp"];
          const next = seq[this.attackIndex % seq.length];
          this.attackIndex += 1;
          if (next === "charge") {
            this.state = "charge_telegraph";
            this.stateTimer = this.phase === 2 ? 0.5 : 0.68;
            this.scaleX = 1.12;
            this.scaleY = 0.90;
            if (callbacks && callbacks.onTelegraph) callbacks.onTelegraph();
          } else if (next === "trumpet") {
            this.state = "trumpet_telegraph";
            this.stateTimer = 0.56;
            this.scaleX = 0.92;
            this.scaleY = 1.12;
            if (callbacks && callbacks.onTelegraph) callbacks.onTelegraph();
          } else if (next === "stomp") {
            this.state = "stomp_telegraph";
            this.stateTimer = 0.55;
            this.targetX = clamp(player.cx, 240, room.width - 240);
            if (callbacks && callbacks.onTelegraph) callbacks.onTelegraph();
          } else {
            this.state = "summon_bells";
            this.stateTimer = 0.55;
            if (callbacks && callbacks.onSummonBells) callbacks.onSummonBells();
          }
        }
        break;
      }

      case "charge_telegraph": {
        this.facing = player.cx >= this.cx ? 1 : -1;
        if (this.stateTimer <= 0) {
          this.dashVx = this.facing * 520 * speedMult;
          this.state = "charge_dash";
          this.stateTimer = 0.85;
        }
        break;
      }

      case "charge_dash": {
        const prevX = this.x;
        this.x = clamp(this.x + this.dashVx * dt, 90, room.width - this.w - 90);
        this.walkDist += Math.abs(this.x - prevX);
        if (this.x <= 92 || this.x >= room.width - this.w - 92) {
          if (callbacks && callbacks.onSlamImpact) callbacks.onSlamImpact(this.cx, 700);
          this.state = "idle";
          this.stateTimer = this.phase === 2 ? 0.58 : 0.85;
        } else if (this.stateTimer <= 0) {
          this.state = "idle";
          this.stateTimer = this.phase === 2 ? 0.58 : 0.85;
        }
        break;
      }

      case "trumpet_telegraph": {
        this.facing = player.cx >= this.cx ? 1 : -1;
        if (this.stateTimer <= 0) {
          this.state = "trumpet_volley";
          this.stateTimer = 0.48;
          const count = this.phase === 2 ? 5 : 3;
          const spread = this.phase === 2 ? 1.15 : 0.78;
          const baseAng = Math.atan2(player.cy - (this.cy - 20), player.cx - this.cx);
          if (callbacks && callbacks.onSpawnProjectile) {
            for (let i = 0; i < count; i++) {
              const frac = count === 1 ? 0 : i / (count - 1) - 0.5;
              const ang = baseAng + frac * spread;
              callbacks.onSpawnProjectile(
                new Projectile({
                  x: this.cx + this.facing * 65,
                  y: this.cy - 18,
                  vx: Math.cos(ang) * 305 * speedMult,
                  vy: Math.sin(ang) * 305 * speedMult,
                  radius: 13,
                  kind: "ink_bubble",
                  owner: "enemy",
                  deflectable: true,
                  life: 3.6,
                })
              );
            }
          }
        }
        break;
      }

      case "trumpet_volley": {
        if (this.stateTimer <= 0) {
          this.state = "idle";
          this.stateTimer = this.phase === 2 ? 0.58 : 0.85;
        }
        break;
      }

      case "stomp_telegraph": {
        this.y = lerp(this.y, 190, Math.min(1, dt * 6));
        this.x = lerp(this.x, this.targetX - this.w * 0.5, Math.min(1, dt * 5));
        if (this.stateTimer <= 0) {
          this.state = "stomp_drop";
          this.stateTimer = 1.2;
        }
        break;
      }

      case "stomp_drop": {
        this.y += 980 * speedMult * dt;
        if (this.y + this.h >= 700) {
          this.y = 700 - this.h;
          this.scaleX = 1.22;
          this.scaleY = 0.80;
          if (callbacks && callbacks.onSlamImpact) callbacks.onSlamImpact(this.cx, 700);
          if (callbacks && callbacks.onSpawnProjectile) {
            callbacks.onSpawnProjectile(
              new Projectile({ x: this.cx - 34, y: 700, vx: -430 * speedMult, vy: 0, w: 36, h: 48, kind: "shockwave", owner: "enemy", deflectable: false, life: 2.3 })
            );
            callbacks.onSpawnProjectile(
              new Projectile({ x: this.cx + 34, y: 700, vx: 430 * speedMult, vy: 0, w: 36, h: 48, kind: "shockwave", owner: "enemy", deflectable: false, life: 2.3 })
            );
          }
          this.state = "idle";
          this.stateTimer = this.phase === 2 ? 0.58 : 0.85;
        }
        break;
      }

      case "summon_bells": {
        if (this.stateTimer <= 0) {
          this.state = "idle";
          this.stateTimer = 0.6;
        }
        break;
      }
    }
  }
}

export const QueenBombus = GreatHeffalump;

export class ParticleSystem {
  constructor(limit = 260) {
    this.limit = limit;
    this.items = [];
    this.ambient = [];
  }

  emit(p) {
    if (this.items.length >= this.limit) {
      this.items.shift();
    }
    this.items.push({
      x: p.x,
      y: p.y,
      vx: p.vx ?? 0,
      vy: p.vy ?? 0,
      size: p.size ?? 4,
      color: p.color ?? "#f7d774",
      life: p.life ?? 0.5,
      maxLife: p.life ?? 0.5,
      gravity: p.gravity ?? 0,
      shape: p.shape ?? "circle", // circle | petal | ripple | text
      text: p.text ?? "",
    });
  }

  burst(x, y, count, color, speed = 150, opts = {}) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.6;
      const spd = speed * (0.45 + Math.random() * 0.75);
      this.emit({
        x,
        y,
        vx: Math.cos(ang) * spd + (opts.biasX || 0),
        vy: Math.sin(ang) * spd + (opts.biasY || 0),
        size: (opts.size || 4) * (0.7 + Math.random() * 0.7),
        color,
        life: (opts.life || 0.45) * (0.7 + Math.random() * 0.6),
        gravity: opts.gravity ?? 240,
        shape: opts.shape || "circle",
      });
    }
  }

  seedAmbient(room, biome) {
    this.ambient = [];
    const count = biome.ambientParticle === "rain" ? 58 : 38;
    for (let i = 0; i < count; i++) {
      this.ambient.push({
        x: Math.random() * room.width,
        y: Math.random() * room.height,
        size: biome.ambientParticle === "rain" ? 13 + Math.random() * 11 : 2.5 + Math.random() * 3.5,
        speedX: biome.ambientParticle === "rain" ? -68 : (Math.random() - 0.5) * 26,
        speedY:
          biome.ambientParticle === "rain"
            ? 430 + Math.random() * 160
            : biome.ambientParticle === "leaf"
              ? 28 + Math.random() * 24
              : -8 + Math.random() * 22,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  update(dt, room, biome) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const p = this.items[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.items.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    for (const a of this.ambient) {
      a.phase += dt * 1.8;
      a.x += (a.speedX + (biome.ambientParticle === "rain" ? 0 : Math.sin(a.phase) * 16)) * dt;
      a.y += a.speedY * dt;
      if (a.y > room.height + 20) a.y = -20;
      if (a.y < -20) a.y = room.height + 20;
      if (a.x > room.width + 20) a.x = -20;
      if (a.x < -20) a.x = room.width + 20;
    }
  }
}
