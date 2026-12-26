// Input snapshot factory and browser keyboard/mouse InputManager

export function createEmptyInput() {
  return {
    left: false,
    right: false,
    up: false,
    down: false,
    jumpHeld: false,
    jumpPressed: false,
    slashPressed: false,
    dashPressed: false,
    silkCastPressed: false,
    bindHeld: false,
    bindPressed: false,
    interactPressed: false,
    confirmPressed: false,
    mapPressed: false,
    pausePressed: false,
    mutePressed: false,
    shiftHeld: false,
  };
}

const PREVENT_DEFAULT_CODES = new Set([
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "Space",
  "Tab",
]);

export class InputManager {
  constructor(target = window, canvas = null) {
    this.target = target;
    this.canvas = canvas;
    this.keys = new Set();
    this.mouseDown = new Set();
    this.queued = {
      jump: false,
      slash: false,
      dash: false,
      silkCast: false,
      bind: false,
      interact: false,
      confirm: false,
      map: false,
      pause: false,
      mute: false,
    };

    this._onKeyDown = (e) => this.handleKeyDown(e);
    this._onKeyUp = (e) => this.handleKeyUp(e);
    this._onMouseDown = (e) => this.handleMouseDown(e);
    this._onMouseUp = (e) => this.handleMouseUp(e);
    this._onContextMenu = (e) => e.preventDefault();
    this._onBlur = () => {
      this.keys.clear();
      this.mouseDown.clear();
    };

    if (this.target && this.target.addEventListener) {
      this.target.addEventListener("keydown", this._onKeyDown, { passive: false });
      this.target.addEventListener("keyup", this._onKeyUp);
      this.target.addEventListener("blur", this._onBlur);
    }
    if (this.canvas && this.canvas.addEventListener) {
      this.canvas.addEventListener("mousedown", this._onMouseDown);
      this.canvas.addEventListener("contextmenu", this._onContextMenu);
      window.addEventListener("mouseup", this._onMouseUp);
    }
  }

  handleKeyDown(e) {
    const code = e.code;
    if (PREVENT_DEFAULT_CODES.has(code)) {
      e.preventDefault();
    }
    if (e.repeat) {
      return;
    }

    this.keys.add(code);

    if (code === "Space" || code === "KeyZ") {
      this.queued.jump = true;
      this.queued.confirm = true;
    }
    if (code === "KeyJ" || code === "KeyX") {
      this.queued.slash = true;
      this.queued.confirm = true;
    }
    if (code === "ShiftLeft" || code === "ShiftRight" || code === "KeyK" || code === "KeyL") {
      this.queued.dash = true;
    }
    if (code === "KeyF" || code === "KeyV" || code === "KeyU") {
      this.queued.silkCast = true;
    }
    if (code === "KeyH" || code === "KeyC" || code === "KeyQ") {
      this.queued.bind = true;
    }
    if (code === "KeyE" || code === "ArrowUp" || code === "KeyW") {
      this.queued.interact = true;
      if (code === "KeyE") {
        this.queued.confirm = true;
      }
    }
    if (code === "Enter") {
      this.queued.confirm = true;
    }
    if (code === "Tab" || code === "KeyI") {
      this.queued.map = true;
    }
    if (code === "Escape" || code === "KeyP") {
      this.queued.pause = true;
    }
    if (code === "KeyM") {
      this.queued.mute = true;
    }
  }

  handleKeyUp(e) {
    this.keys.delete(e.code);
  }

  handleMouseDown(e) {
    if (this.canvas && typeof this.canvas.focus === "function") {
      this.canvas.focus();
    }
    this.mouseDown.add(e.button);
    if (e.button === 0) {
      this.queued.slash = true;
      this.queued.confirm = true;
    } else if (e.button === 1) {
      e.preventDefault();
      this.queued.silkCast = true;
    } else if (e.button === 2) {
      e.preventDefault();
      this.queued.dash = true;
    }
  }

  handleMouseUp(e) {
    this.mouseDown.delete(e.button);
  }

  hasAny(...codes) {
    for (let i = 0; i < codes.length; i++) {
      if (this.keys.has(codes[i])) {
        return true;
      }
    }
    return false;
  }

  consume() {
    const snap = {
      left: this.hasAny("ArrowLeft", "KeyA"),
      right: this.hasAny("ArrowRight", "KeyD"),
      up: this.hasAny("ArrowUp", "KeyW"),
      down: this.hasAny("ArrowDown", "KeyS"),
      jumpHeld: this.hasAny("Space", "KeyZ"),
      jumpPressed: this.queued.jump,
      slashPressed: this.queued.slash,
      dashPressed: this.queued.dash,
      silkCastPressed: this.queued.silkCast,
      bindHeld: this.hasAny("KeyH", "KeyC", "KeyQ"),
      bindPressed: this.queued.bind,
      interactPressed: this.queued.interact,
      confirmPressed: this.queued.confirm,
      mapPressed: this.queued.map,
      pausePressed: this.queued.pause,
      mutePressed: this.queued.mute,
      shiftHeld: this.hasAny("ShiftLeft", "ShiftRight"),
    };

    this.queued.jump = false;
    this.queued.slash = false;
    this.queued.dash = false;
    this.queued.silkCast = false;
    this.queued.bind = false;
    this.queued.interact = false;
    this.queued.confirm = false;
    this.queued.map = false;
    this.queued.pause = false;
    this.queued.mute = false;

    return snap;
  }

  destroy() {
    if (this.target && this.target.removeEventListener) {
      this.target.removeEventListener("keydown", this._onKeyDown);
      this.target.removeEventListener("keyup", this._onKeyUp);
      this.target.removeEventListener("blur", this._onBlur);
    }
    if (this.canvas && this.canvas.removeEventListener) {
      this.canvas.removeEventListener("mousedown", this._onMouseDown);
      this.canvas.removeEventListener("contextmenu", this._onContextMenu);
      window.removeEventListener("mouseup", this._onMouseUp);
    }
  }
}
