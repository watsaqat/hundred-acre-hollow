// Pure Player class: acrobatic physics + Blue Balloon Glide + Updrafts + Verlet Scarf + Charms

import {
  AIR_ACCEL,
  AIR_DECEL,
  APEX_GRAVITY_MULT,
  APEX_VY_THRESHOLD,
  BASE_DAMAGE,
  BIND_COST,
  BIND_DURATION,
  BIND_HEAL,
  CLIMB_SPEED,
  CLIMB_STRAFE_SPEED,
  CORNER_CORRECTION_PX,
  COYOTE_TIME,
  DASH_COOLDOWN,
  DASH_DURATION,
  DASH_IFRAMES,
  DASH_SPEED,
  EMPOWERED_DAMAGE,
  FALL_GRAVITY,
  GLIDE_MAX_FALL,
  GRAVITY,
  GROUND_ACCEL,
  GROUND_DECEL,
  HURT_IFRAMES,
  JUMP_BUFFER,
  JUMP_CUT_MULT,
  JUMP_VEL,
  MAX_FALL_SPEED,
  MAX_SILK,
  PLAYER_H,
  PLAYER_W,
  POGO_FORWARD_BOOST,
  POGO_VY,
  POGO_VY_EMPOWERED,
  QUICK_BIND_COST,
  QUICK_BIND_DURATION,
  RUN_SPEED,
  SILK_CAST_COOLDOWN,
  SILK_CAST_COST,
  SLASH_BUFFER,
  SLASH_COOLDOWN,
  SLASH_DURATION,
  SLASH_RECOIL_X,
  START_MAX_HEARTS,
  SWIFT_SLASH_COOLDOWN,
  UPDRAFT_ACCEL,
  UPDRAFT_MAX_VY,
  WALL_COYOTE_TIME,
  WALL_JUMP_LOCK,
  WALL_JUMP_VX,
  WALL_JUMP_VY,
  WALL_SLIDE_SPEED,
} from "./constants.js";
import { aabbOverlap, approach, clamp, lerp } from "./utils.js";

const SCARF_COUNT = 7;
const SCARF_SEG_LEN = 7.5;

export class Player {
  constructor(x = 0, y = 0) {
    this.x = x;
    this.y = y;
    this.w = PLAYER_W;
    this.h = PLAYER_H;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;

    this.maxHearts = START_MAX_HEARTS;
    this.hearts = START_MAX_HEARTS;
    this.silk = 35;

    this.grounded = false;
    this.wasGrounded = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.dropThroughTimer = 0;

    // Wall-cling / wall-jump
    this.touchingWall = 0;
    this.wallSliding = false;
    this.wallCoyoteTimer = 0;
    this.wallCoyoteDir = 0;
    this.wallJumpLockTimer = 0;
    this.wallJumpTimer = 0;
    this.wallSlideDustTimer = 0;

    // Tree climbing
    this.climbing = false;
    this.climbTrunk = null;
    this.climbCooldown = 0;
    this.climbDist = 0;
    this.runDist = 0;
    this.visualTilt = 0;

    // Blue Balloon Glide
    this.gliding = false;
    this.inUpdraft = false;

    // Dash
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.dashDir = 1;
    this.canAirDash = true;
    this.dashGhosts = [];

    // Slash, Pogo, Parry & Silk Cast
    this.slashTimer = 0;
    this.slashCooldown = 0;
    this.slashBufferTimer = 0;
    this.slashRecoilTimer = 0;
    this.slashCombo = 0;
    this.slashDir = "right";
    this.slashHitIds = new Set();
    this.slashSeq = 0;
    this.silkCastCooldown = 0;
    this.silkCastTimer = 0;
    this.parryFlashTimer = 0;
    this.pogoCombo = 0;
    this.pogoFlip = 0;

    // Honey-Bind healing
    this.binding = false;
    this.bindTimer = 0;
    this.bindTargetDuration = BIND_DURATION;
    this.bindCostActive = BIND_COST;

    // Bench & damage
    this.sitting = false;
    this.sitBenchId = null;
    this.sitHealTimer = 0;
    this.invulnTimer = 0;
    this.hurtFlash = 0;
    this.knockbackTimer = 0;

    // Animation & comfy feel
    this.scaleX = 1;
    this.scaleY = 1;
    this.runCycle = 0;
    this.earAngle = 0;
    this.earVel = 0;
    this.blinkTimer = 2.6;
    this.blinking = false;
    this.time = 0;

    // Track bobbing log we're standing on
    this.standingBobPlatform = null;

    // Last safe footing for hazard recovery
    this.lastSafePos = { x, y };

    this.scarfNodes = [];
    this.resetScarf();
  }

  get cx() {
    return this.x + this.w * 0.5;
  }

  get cy() {
    return this.y + this.h * 0.5;
  }

  setPosition(x, y) {
    this.x = x;
    this.y = y;
    this.lastSafePos = { x, y };
    this.resetScarf();
  }

  resetScarf() {
    this.scarfNodes = [];
    const ax = this.cx - this.facing * 4;
    const ay = this.y + 18;
    for (let i = 0; i < SCARF_COUNT; i++) {
      this.scarfNodes.push({
        x: ax - this.facing * i * SCARF_SEG_LEN,
        y: ay + i * 1.2,
        ox: ax - this.facing * i * SCARF_SEG_LEN,
        oy: ay + i * 1.2,
      });
    }
  }

  getSlashHitbox(wideSlash = false) {
    if (this.slashTimer <= 0) return null;
    const reach = wideSlash ? 88 : 74;
    const thickness = wideSlash ? 66 : 56;
    switch (this.slashDir) {
      case "right":
        return { x: this.x + this.w - 4, y: this.y - 8, w: reach, h: thickness + 6 };
      case "left":
        return { x: this.x - reach + 4, y: this.y - 8, w: reach, h: thickness + 6 };
      case "up":
        return { x: this.x - 18, y: this.y - (wideSlash ? 86 : 72), w: this.w + 36, h: wideSlash ? 88 : 74 };
      case "down":
      default:
        return { x: this.x - 24, y: this.y + this.h - 10, w: this.w + 48, h: wideSlash ? 92 : 80 };
    }
  }

  applySlashRecoil(dirX) {
    this.vx = -dirX * SLASH_RECOIL_X;
    this.slashRecoilTimer = 0.085;
  }

  getDamage(empowered) {
    return empowered ? EMPOWERED_DAMAGE : BASE_DAMAGE;
  }

  addSilk(amount) {
    this.silk = clamp(this.silk + amount, 0, MAX_SILK);
  }

  triggerPogo(abilities, isBell = false, extraBoost = false) {
    const base = abilities && abilities.walljump ? POGO_VY_EMPOWERED : POGO_VY;
    const bounce = extraBoost ? base - 45 : base;
    this.vy = bounce;
    this.grounded = false;
    this.gliding = false;
    this.canAirDash = true;
    this.dashTimer = 0;
    this.pogoCombo = Math.min(8, this.pogoCombo + 1);
    this.pogoFlip = Math.PI * 2;
    this.scaleX = 0.78;
    this.scaleY = 1.26;
    if (isBell) {
      this.addSilk(5);
    }
    return bounce;
  }

  takeDamage(amount, sourceX, events) {
    if (this.invulnTimer > 0) return false;
    this.hearts = Math.max(0, this.hearts - amount);
    this.invulnTimer = HURT_IFRAMES;
    this.hurtFlash = 0.25;
    this.knockbackTimer = 0.2;
    this.sitting = false;
    this.sitBenchId = null;
    this.gliding = false;

    if (this.binding) {
      this.binding = false;
      this.bindTimer = 0;
      if (events) events.bindCancelled = true;
    }

    const pushDir = sourceX <= this.cx ? 1 : -1;
    this.vx = pushDir * 290;
    this.vy = -340;
    this.scaleX = 1.25;
    this.scaleY = 0.78;
    this.dashTimer = 0;
    if (events) {
      events.hurt = true;
      events.died = this.hearts <= 0;
    }
    return true;
  }

  update(dt, input, room, abilities, canControl = true, charms = null) {
    const hasQuickBind = charms && charms.has && charms.has("brave_acorn");
    const hasSwiftSlash = charms && charms.has && charms.has("silver_thistle");
    const bindCost = hasQuickBind ? QUICK_BIND_COST : BIND_COST;
    const bindDur = hasQuickBind ? QUICK_BIND_DURATION : BIND_DURATION;
    const slashCd = hasSwiftSlash ? SWIFT_SLASH_COOLDOWN : SLASH_COOLDOWN;

    const events = {
      jumped: false,
      wallJumped: false,
      landed: false,
      slashed: false,
      dashed: false,
      silkCast: null,
      bindStarted: false,
      bindCompleted: false,
      bindCancelled: false,
      hurt: false,
      died: false,
      splashedLog: false,
      wallSlideDust: false,
    };

    this.time += dt;
    this.wasGrounded = this.grounded;
    this.inUpdraft = false;

    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.hurtFlash > 0) this.hurtFlash = Math.max(0, this.hurtFlash - dt);
    if (this.knockbackTimer > 0) this.knockbackTimer = Math.max(0, this.knockbackTimer - dt);
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.slashCooldown > 0) this.slashCooldown = Math.max(0, this.slashCooldown - dt);
    if (this.slashBufferTimer > 0) this.slashBufferTimer = Math.max(0, this.slashBufferTimer - dt);
    if (this.slashRecoilTimer > 0) this.slashRecoilTimer = Math.max(0, this.slashRecoilTimer - dt);
    if (this.silkCastCooldown > 0) this.silkCastCooldown = Math.max(0, this.silkCastCooldown - dt);
    if (this.silkCastTimer > 0) this.silkCastTimer = Math.max(0, this.silkCastTimer - dt);
    if (this.parryFlashTimer > 0) this.parryFlashTimer = Math.max(0, this.parryFlashTimer - dt);
    if (this.wallJumpLockTimer > 0) this.wallJumpLockTimer = Math.max(0, this.wallJumpLockTimer - dt);
    if (this.wallJumpTimer > 0) this.wallJumpTimer = Math.max(0, this.wallJumpTimer - dt);
    if (this.climbCooldown > 0) this.climbCooldown = Math.max(0, this.climbCooldown - dt);
    if (this.dropThroughTimer > 0) this.dropThroughTimer = Math.max(0, this.dropThroughTimer - dt);
    if (this.slashTimer > 0) this.slashTimer = Math.max(0, this.slashTimer - dt);
    if (this.jumpBufferTimer > 0) this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    if (this.wallCoyoteTimer > 0) this.wallCoyoteTimer = Math.max(0, this.wallCoyoteTimer - dt);

    for (let i = this.dashGhosts.length - 1; i >= 0; i--) {
      this.dashGhosts[i].life -= dt;
      if (this.dashGhosts[i].life <= 0) this.dashGhosts.splice(i, 1);
    }

    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      if (this.blinking) {
        this.blinking = false;
        this.blinkTimer = 2.4 + Math.sin(this.time * 7.1) * 0.9;
      } else {
        this.blinking = true;
        this.blinkTimer = 0.14;
      }
    }

    this.scaleX = lerp(this.scaleX, 1, Math.min(1, dt * 14));
    this.scaleY = lerp(this.scaleY, 1, Math.min(1, dt * 14));
    if (this.pogoFlip > 0) {
      this.pogoFlip = Math.max(0, this.pogoFlip - dt * 17);
    }

    if (this.sitting) {
      this.vx = 0;
      this.vy = 0;
      this.gliding = false;
      this.sitHealTimer += dt;
      if (this.sitHealTimer >= 0.4) {
        this.sitHealTimer = 0;
        if (this.hearts < this.maxHearts) this.hearts += 1;
        this.addSilk(18);
      }
      if (canControl && (input.left || input.right || input.jumpPressed || input.dashPressed || input.slashPressed)) {
        this.sitting = false;
        this.sitBenchId = null;
      } else {
        this.updateScarf(dt, false);
        this.updateEars(dt);
        return events;
      }
    }

    const moveX = canControl ? (input.right ? 1 : 0) - (input.left ? 1 : 0) : 0;
    if (canControl && input.jumpPressed) {
      this.jumpBufferTimer = JUMP_BUFFER;
    }
    if (canControl && input.slashPressed) {
      this.slashBufferTimer = SLASH_BUFFER;
    }

    // Honey-Thread Needle Cast (offensive honey-thread skill!)
    if (
      canControl &&
      input.silkCastPressed &&
      this.silk >= SILK_CAST_COST &&
      this.silkCastCooldown <= 0 &&
      !this.binding &&
      !this.sitting &&
      this.dashTimer <= 0
    ) {
      if (moveX !== 0) this.facing = moveX;
      this.silk = Math.max(0, this.silk - SILK_CAST_COST);
      this.silkCastCooldown = SILK_CAST_COOLDOWN;
      this.silkCastTimer = 0.14;
      this.vx = -this.facing * 145;
      this.slashRecoilTimer = 0.085;
      if (!this.grounded) this.vy = Math.min(this.vy, 30);
      this.gliding = false;
      this.scaleX = 1.24;
      this.scaleY = 0.82;
      events.silkCast = {
        x: this.cx + this.facing * 20,
        y: this.cy - 4,
        dir: this.facing,
      };
    }

    // Honey-Bind Heal
    if (this.binding) {
      this.gliding = false;
      this.vx = approach(this.vx, 0, 2600 * dt);
      this.vy = Math.sin(this.time * 10) * 14;
      this.bindTimer += dt;
      if (this.bindTimer >= this.bindTargetDuration) {
        this.binding = false;
        this.bindTimer = 0;
        this.silk = Math.max(0, this.silk - this.bindCostActive);
        this.hearts = Math.min(this.maxHearts, this.hearts + BIND_HEAL);
        this.scaleX = 1.24;
        this.scaleY = 0.82;
        events.bindCompleted = true;
      }
      this.updateScarf(dt, true);
      this.updateEars(dt);
      return events;
    }

    if (
      canControl &&
      (input.bindPressed || input.bindHeld) &&
      this.silk >= bindCost &&
      this.hearts < this.maxHearts &&
      this.dashTimer <= 0 &&
      this.knockbackTimer <= 0
    ) {
      this.binding = true;
      this.bindTimer = 0;
      this.bindTargetDuration = bindDur;
      this.bindCostActive = bindCost;
      this.vx *= 0.25;
      this.vy = 0;
      events.bindStarted = true;
      this.updateScarf(dt, true);
      return events;
    }

    // Blue-Thread Dash
    if (
      canControl &&
      input.dashPressed &&
      abilities.dash &&
      this.dashCooldown <= 0 &&
      this.dashTimer <= 0 &&
      (this.grounded || this.wallSliding || this.canAirDash)
    ) {
      const dir = moveX !== 0 ? moveX : this.wallSliding && this.touchingWall !== 0 ? -this.touchingWall : this.facing;
      this.facing = dir;
      this.dashDir = dir;
      this.dashTimer = DASH_DURATION;
      this.dashCooldown = DASH_COOLDOWN;
      this.invulnTimer = Math.max(this.invulnTimer, DASH_IFRAMES);
      this.vy = 0;
      this.vx = dir * DASH_SPEED;
      this.gliding = false;
      this.canAirDash = this.grounded ? true : false;
      this.scaleX = 1.32;
      this.scaleY = 0.72;
      events.dashed = true;
    }

    // Check Blustery-Day Updraft overlap
    if (room.updrafts && room.updrafts.length > 0) {
      for (const u of room.updrafts) {
        if (aabbOverlap(this, u)) {
          this.inUpdraft = true;
          break;
        }
      }
    }

    // Tree Trunk Climbing (grab vine-wrapped climbTrunks with Up or airborne Down!)
    if (!this.climbing && canControl && this.climbCooldown <= 0 && room.climbTrunks && room.climbTrunks.length > 0 && this.dashTimer <= 0) {
      const canGrabUp = input.up && (this.grounded || this.vy > -260);
      if (canGrabUp || (!this.grounded && input.down)) {
        for (const tr of room.climbTrunks) {
          if (aabbOverlap(this, tr)) {
            this.climbing = true;
            this.climbTrunk = tr;
            this.gliding = false;
            this.wallSliding = false;
            this.vx = 0;
            this.vy = 0;
            this.canAirDash = true;
            break;
          }
        }
      }
    }

    if (this.climbing) {
      const tr = this.climbTrunk;
      const stillOn = tr && aabbOverlap(this, { x: tr.x - 10, y: tr.y - 10, w: tr.w + 20, h: tr.h + 18 });
      if (!stillOn || !canControl) {
        this.climbing = false;
        this.climbTrunk = null;
      } else if (input.jumpPressed) {
        this.climbing = false;
        this.climbTrunk = null;
        this.climbCooldown = 0.2;
        this.vy = JUMP_VEL;
        if (moveX !== 0) {
          this.vx = moveX * RUN_SPEED;
          this.facing = moveX;
        }
        this.canAirDash = true;
        this.scaleX = 0.78;
        this.scaleY = 1.24;
        events.jumped = true;
      } else if (input.dashPressed && abilities.dash && this.dashCooldown <= 0) {
        this.climbing = false;
        this.climbTrunk = null;
        this.climbCooldown = 0.2;
      } else if (input.slashPressed && this.slashCooldown <= 0) {
        this.climbing = false;
        this.climbTrunk = null;
        this.climbCooldown = 0.2;
      } else {
        const climbY = (input.down ? 1 : 0) - (input.up ? 1 : 0);
        this.vx = moveX * CLIMB_STRAFE_SPEED;
        this.vy = climbY * CLIMB_SPEED;
        if (moveX !== 0) this.facing = moveX;
        this.x = clamp(this.x + this.vx * dt, tr.x - 6, tr.x + tr.w - this.w + 6);
        this.y += this.vy * dt;
        this.climbDist += Math.hypot(this.vx * 0.4, this.vy) * dt;
        // Clean dismount at top of trunk onto canopy or bottom ground
        if (this.y + this.h <= tr.y + 8 && input.up) {
          this.y = tr.y - this.h;
          this.climbing = false;
          this.climbTrunk = null;
          this.climbCooldown = 0.22;
          this.vy = -190;
        } else if (this.y + this.h >= tr.y + tr.h && input.down) {
          this.y = tr.y + tr.h - this.h;
          this.climbing = false;
          this.climbTrunk = null;
          this.climbCooldown = 0.18;
          this.grounded = true;
        }
        this.updateScarf(dt, false);
        this.updateEars(dt);
        this.visualTilt = lerp(this.visualTilt, 0, Math.min(1, dt * 14));
        return events;
      }
    }

    // Active Dash vs regular motion
    if (this.dashTimer > 0) {
      this.dashTimer = Math.max(0, this.dashTimer - dt);
      this.vx = this.dashDir * DASH_SPEED;
      this.vy = 0;
      this.dashGhosts.push({
        x: this.x,
        y: this.y,
        facing: this.facing,
        life: 0.16,
        maxLife: 0.16,
      });
    } else {
      if (this.knockbackTimer <= 0 && this.wallJumpLockTimer <= 0 && this.slashRecoilTimer <= 0) {
        if (moveX !== 0) {
          this.facing = moveX;
          const accel = this.grounded ? GROUND_ACCEL : AIR_ACCEL;
          this.vx = approach(this.vx, moveX * RUN_SPEED, accel * dt);
        } else {
          const decel = this.grounded ? GROUND_DECEL : AIR_DECEL;
          this.vx = approach(this.vx, 0, decel * dt);
        }
      } else if (this.slashRecoilTimer > 0) {
        this.vx = approach(this.vx, 0, (this.grounded ? 620 : 340) * dt);
      } else if (this.wallJumpLockTimer > 0 && moveX !== 0) {
        this.vx = approach(this.vx, moveX * RUN_SPEED, AIR_ACCEL * 0.4 * dt);
      }

      if (canControl && input.down && input.jumpPressed && this.grounded) {
        if (this.isStandingOnOneWay(room.platforms)) {
          this.dropThroughTimer = 0.24;
          this.y += 4;
          this.vy = 110;
          this.grounded = false;
          this.coyoteTimer = 0;
          this.jumpBufferTimer = 0;
        }
      }

      if (this.jumpBufferTimer > 0) {
        if (this.coyoteTimer > 0) {
          this.vy = JUMP_VEL;
          this.grounded = false;
          this.coyoteTimer = 0;
          this.jumpBufferTimer = 0;
          this.scaleX = 0.78;
          this.scaleY = 1.24;
          events.jumped = true;
        } else if (
          abilities.walljump &&
          (this.wallSliding || this.touchingWall !== 0 || this.wallCoyoteTimer > 0)
        ) {
          const wDir = this.touchingWall !== 0 ? this.touchingWall : this.wallCoyoteDir;
          this.vx = -wDir * WALL_JUMP_VX;
          this.vy = WALL_JUMP_VY;
          this.facing = -wDir;
          this.wallJumpLockTimer = WALL_JUMP_LOCK;
          this.wallJumpTimer = 0.26;
          this.wallCoyoteTimer = 0;
          this.wallSliding = false;
          this.gliding = false;
          this.jumpBufferTimer = 0;
          this.canAirDash = true;
          this.scaleX = 0.78;
          this.scaleY = 1.24;
          events.wallJumped = true;
        }
      }

      // Blue Balloon Glide (hold Space in midair!) & Blustery-Day Updraft lift!
      const wantsGlide =
        canControl &&
        Boolean(abilities.balloon) &&
        !this.grounded &&
        !this.wallSliding &&
        input.jumpHeld &&
        (this.vy > 15 || this.inUpdraft);

      this.gliding = wantsGlide;

      if (this.gliding && this.inUpdraft) {
        this.vy = Math.max(UPDRAFT_MAX_VY, this.vy - UPDRAFT_ACCEL * dt);
        this.canAirDash = true;
      } else {
        if (canControl && !input.jumpHeld && this.vy < -180 && this.wallJumpLockTimer <= 0) {
          this.vy = Math.max(this.vy, this.vy * Math.pow(JUMP_CUT_MULT, dt * 16));
        }
        let g = this.vy < 0 ? GRAVITY : FALL_GRAVITY;
        if (Math.abs(this.vy) < APEX_VY_THRESHOLD && !this.grounded) {
          g *= APEX_GRAVITY_MULT;
        }
        this.vy = Math.min(MAX_FALL_SPEED, this.vy + g * dt);
        if (this.gliding && this.vy > GLIDE_MAX_FALL) {
          this.vy = GLIDE_MAX_FALL;
        }
      }

      if (this.wallSliding && this.vy > WALL_SLIDE_SPEED) {
        this.vy = WALL_SLIDE_SPEED;
      }
    }

    // Honey-Dipper 4-directional buffered combo slash
    if (canControl && this.slashBufferTimer > 0 && this.slashCooldown <= 0 && !this.binding && !this.sitting) {
      if (input.down && !this.grounded) {
        this.slashDir = "down";
        if (moveX !== 0) {
          this.vx = approach(this.vx, moveX * (RUN_SPEED + POGO_FORWARD_BOOST), 220);
        }
      } else if (input.up) {
        this.slashDir = "up";
      } else if (input.left) {
        this.slashDir = "left";
        this.facing = -1;
      } else if (input.right) {
        this.slashDir = "right";
        this.facing = 1;
      } else {
        this.slashDir = this.facing >= 0 ? "right" : "left";
      }
      if (this.grounded && (this.slashDir === "left" || this.slashDir === "right") && this.slashRecoilTimer <= 0) {
        const sDir = this.slashDir === "right" ? 1 : -1;
        this.vx = clamp(this.vx + sDir * 65, -RUN_SPEED - 65, RUN_SPEED + 65);
      }
      this.slashBufferTimer = 0;
      this.slashCombo = 1 - this.slashCombo;
      this.slashTimer = SLASH_DURATION;
      this.slashCooldown = slashCd;
      this.slashHitIds.clear();
      this.slashSeq += 1;
      this.gliding = false;
      events.slashed = true;
    }

    const solids = this.collectSolids(room);
    this.moveAndCollide(dt, solids, events);
    this.updateWallSensor(solids, abilities, input);

    if (this.grounded) {
      this.coyoteTimer = COYOTE_TIME;
      this.canAirDash = true;
      this.gliding = false;
      this.pogoCombo = 0;
      if (!this.wasGrounded) {
        this.scaleX = 1.24;
        this.scaleY = 0.78;
        events.landed = true;
      }
      if (this.isSafeToCheckpoint(room)) {
        this.lastSafePos = { x: this.x, y: this.y };
      }
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (this.wallSliding) {
      this.wallSlideDustTimer -= dt;
      if (this.wallSlideDustTimer <= 0) {
        this.wallSlideDustTimer = 0.11;
        events.wallSlideDust = true;
      }
    } else {
      this.wallSlideDustTimer = 0;
    }

    if (this.grounded && Math.abs(this.vx) > 22) {
      this.runCycle += dt * (Math.abs(this.vx) / 34);
      this.runDist += Math.abs(this.vx) * dt;
    } else {
      this.runCycle += dt * 1.4;
    }

    // Smoothly interpolated visual tilt (eliminates snapping during wall-jump/dash/fall!)
    const targetTilt = this.dashTimer > 0
      ? 0.22
      : this.wallSliding
        ? -0.05
        : this.wallJumpTimer > 0
          ? 0.12
          : this.gliding
            ? clamp(this.vx * 0.00035, -0.1, 0.1) * this.facing
            : this.grounded && Math.abs(this.vx) > 22
              ? 0.045 + Math.sin(this.runDist * 0.09) * 0.03
              : 0;
    this.visualTilt = lerp(this.visualTilt, targetTilt, Math.min(1, dt * 13));

    this.x = clamp(this.x, 0, Math.max(0, room.width - this.w));
    this.updateScarf(dt, false);
    this.updateEars(dt);
    return events;
  }

  collectSolids(room) {
    const out = room.platforms.slice();
    if (room.brambleGates) {
      for (const g of room.brambleGates) {
        if (!g.broken) {
          out.push({ x: g.x, y: g.y, w: g.w, h: g.h, oneWay: false });
        }
      }
    }
    return out;
  }

  isStandingOnOneWay(platforms) {
    const footBox = { x: this.x + 2, y: this.y + this.h - 2, w: this.w - 4, h: 6 };
    for (const p of platforms) {
      if (p.oneWay && aabbOverlap(footBox, p)) return true;
    }
    return false;
  }

  isSafeToCheckpoint(room) {
    const centerFoot = { x: this.x + this.w * 0.5 - 4, y: this.y + this.h, w: 8, h: 8 };
    let supported = false;
    for (const p of room.platforms) {
      if (p.oneWay) continue;
      if (aabbOverlap(centerFoot, p)) {
        supported = true;
        break;
      }
    }
    if (!supported) return false;
    const expanded = { x: this.x - 16, y: this.y - 4, w: this.w + 32, h: this.h + 16 };
    for (const h of room.hazards) {
      if (aabbOverlap(expanded, h)) return false;
    }
    return true;
  }

  moveAndCollide(dt, solids, events) {
    this.x += this.vx * dt;
    for (const s of solids) {
      if (s.oneWay) continue;
      if (aabbOverlap(this, s)) {
        if (this.vx > 0) {
          this.x = s.x - this.w;
          this.vx = 0;
        } else if (this.vx < 0) {
          this.x = s.x + s.w;
          this.vx = 0;
        }
      }
    }

    const prevBottom = this.y + this.h;
    this.y += this.vy * dt;
    this.grounded = false;
    let landedBob = null;

    for (const s of solids) {
      if (s.oneWay) {
        if (
          this.dropThroughTimer <= 0 &&
          this.vy >= 0 &&
          prevBottom <= s.y + 10 &&
          aabbOverlap(this, s)
        ) {
          if (s.bobbing && this.standingBobPlatform !== s) {
            s.velY += Math.min(260, Math.max(90, this.vy * 0.55));
            if (events) events.splashedLog = true;
          }
          this.y = s.y - this.h;
          this.vy = 0;
          this.grounded = true;
          if (s.bobbing) landedBob = s;
        }
        continue;
      }
      if (aabbOverlap(this, s)) {
        if (this.vy > 0) {
          this.y = s.y - this.h;
          this.vy = 0;
          this.grounded = true;
        } else if (this.vy < 0) {
          // Celeste / Hollow Knight Corner-Correction: gently nudge past platform edge on narrow head-bonk!
          const overlapLeft = s.x + s.w - this.x;
          const overlapRight = this.x + this.w - s.x;
          let corrected = false;
          if (overlapRight > 0 && overlapRight <= CORNER_CORRECTION_PX) {
            const testBox = { x: s.x - this.w, y: this.y, w: this.w, h: this.h };
            if (!solids.some((other) => !other.oneWay && other !== s && aabbOverlap(testBox, other))) {
              this.x = s.x - this.w;
              corrected = true;
            }
          } else if (overlapLeft > 0 && overlapLeft <= CORNER_CORRECTION_PX) {
            const testBox = { x: s.x + s.w, y: this.y, w: this.w, h: this.h };
            if (!solids.some((other) => !other.oneWay && other !== s && aabbOverlap(testBox, other))) {
              this.x = s.x + s.w;
              corrected = true;
            }
          }
          if (!corrected) {
            this.y = s.y + s.h;
            this.vy = 0;
          }
        }
      }
    }
    this.standingBobPlatform = landedBob;
  }

  updateWallSensor(solids, abilities, input) {
    this.touchingWall = 0;
    this.wallSliding = false;
    if (this.grounded) return;

    const leftProbe = { x: this.x - 4, y: this.y + 8, w: 5, h: this.h - 16 };
    const rightProbe = { x: this.x + this.w - 1, y: this.y + 8, w: 5, h: this.h - 16 };

    for (const s of solids) {
      if (s.oneWay) continue;
      if (aabbOverlap(leftProbe, s)) {
        this.touchingWall = -1;
        break;
      }
      if (aabbOverlap(rightProbe, s)) {
        this.touchingWall = 1;
        break;
      }
    }

    if (this.touchingWall !== 0) {
      this.wallCoyoteTimer = WALL_COYOTE_TIME;
      this.wallCoyoteDir = this.touchingWall;
      if (abilities.walljump && this.vy >= -40) {
        const pushing =
          (this.touchingWall === -1 && input.left) ||
          (this.touchingWall === 1 && input.right) ||
          this.vy > 0;
        if (pushing) {
          this.wallSliding = true;
          // Face OUTWARD away from the wall so wall-cling brace matches wall-jump direction!
          this.facing = -this.touchingWall;
          this.canAirDash = true;
        }
      }
    }
  }

  updateEars(dt) {
    const target = clamp(-this.vy * 0.00055 - this.vx * 0.0004 * this.facing, -0.45, 0.45);
    this.earVel += ((target - this.earAngle) * 140 - this.earVel * 12) * dt;
    this.earAngle += this.earVel * dt;
  }

  updateScarf(dt, swirling) {
    if (!this.scarfNodes || this.scarfNodes.length === 0) return;

    const anchorX = this.cx - this.facing * 4;
    const anchorY = this.y + 19 + (this.grounded ? Math.sin(this.runCycle * 2) * 1.2 : 0);
    this.scarfNodes[0].x = anchorX;
    this.scarfNodes[0].y = anchorY;
    this.scarfNodes[0].ox = anchorX;
    this.scarfNodes[0].oy = anchorY;

    const windX = swirling
      ? Math.cos(this.time * 16) * 260
      : -this.facing * 78 + Math.sin(this.time * 2.8) * 32;
    const gravityY = swirling ? Math.sin(this.time * 16) * 200 : this.gliding ? -40 : 72;

    for (let i = 1; i < this.scarfNodes.length; i++) {
      const n = this.scarfNodes[i];
      const vx = (n.x - n.ox) * 0.86;
      const vy = (n.y - n.oy) * 0.86;
      n.ox = n.x;
      n.oy = n.y;
      const flutter = Math.sin(this.time * 8 + i * 0.9) * 38;
      n.x += vx + (windX + flutter * 0.35) * dt * dt * 16;
      n.y += vy + (gravityY + flutter) * dt * dt * 12;
    }

    for (let iter = 0; iter < 3; iter++) {
      this.scarfNodes[0].x = anchorX;
      this.scarfNodes[0].y = anchorY;
      for (let i = 1; i < this.scarfNodes.length; i++) {
        const a = this.scarfNodes[i - 1];
        const b = this.scarfNodes[i];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 0.0001;
        const diff = (dist - SCARF_SEG_LEN) / dist;
        if (i === 1) {
          b.x -= dx * diff;
          b.y -= dy * diff;
        } else {
          a.x += dx * diff * 0.25;
          a.y += dy * diff * 0.25;
          b.x -= dx * diff * 0.75;
          b.y -= dy * diff * 0.75;
        }
      }
    }
  }
}
