// Entry point: DPR canvas scaling, fixed-timestep loop (60 Hz independent of refresh rate)

import { AssetStore } from "./assets.js";
import { AudioEngine } from "./audio.js";
import { MAX_DT, STEP, VIEW_H, VIEW_W } from "./constants.js";
import { Game } from "./game.js";
import { InputManager } from "./input.js";
import { Renderer } from "./renderer.js";

const canvas = document.getElementById("game-canvas");
const assets = new AssetStore();
const audio = new AudioEngine();
const input = new InputManager(window, canvas);
const game = new Game({ audio });
const renderer = new Renderer(canvas, assets);

function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = VIEW_W * dpr;
  canvas.height = VIEW_H * dpr;
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

resizeCanvas();
window.addEventListener("resize", resizeCanvas);

// Expose minimal read-only debug handle for playtesting inspection
window.__HAH_GAME__ = game;

let lastTime = performance.now();
let accumulator = 0;

function frame(now) {
  const dt = Math.min(MAX_DT, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;
  accumulator += dt;

  // Only consume edge-triggered inputs when at least one fixed physics step will run!
  // Prevents dropped clicks/jumps/slashes on 120Hz+ displays.
  if (accumulator >= STEP) {
    const snap = input.consume();
    let firstTick = true;

    while (accumulator >= STEP) {
      const tickInput = firstTick
        ? snap
        : {
            ...snap,
            jumpPressed: false,
            slashPressed: false,
            dashPressed: false,
            bindPressed: false,
            interactPressed: false,
            confirmPressed: false,
            mapPressed: false,
            pausePressed: false,
            mutePressed: false,
          };
      game.update(STEP, tickInput);
      firstTick = false;
      accumulator -= STEP;
    }
  }

  renderer.render(game);
  requestAnimationFrame(frame);
}

canvas.focus();
requestAnimationFrame(frame);
