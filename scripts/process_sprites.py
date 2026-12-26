#!/usr/bin/env python3
"""
Deterministic zero-dependency sprite & background processing pipeline.
Uses Python 3 stdlib + /opt/homebrew/bin/ffmpeg raw RGBA pipes (no PIL/numpy needed).
"""

import collections
import json
import os
import re
import subprocess

FFMPEG = "/opt/homebrew/bin/ffmpeg"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW_DIR = os.path.join(ROOT, "assets", "raw")
BG_DIR = os.path.join(ROOT, "assets", "bg")
SPRITE_DIR = os.path.join(ROOT, "assets", "sprites")
CONFIG_PATH = os.path.join(ROOT, "assets", "sprite_config.json")


def find_raw(stem):
    for ext in (".jpg", ".jpeg", ".png", ".webp"):
        p = os.path.join(RAW_DIR, stem + ext)
        if os.path.exists(p):
            return p
    return None


def get_image_size(path):
    out = subprocess.check_output(
        ["sips", "-g", "pixelWidth", "-g", "pixelHeight", path],
        text=True,
    )
    w = int(re.search(r"pixelWidth:\s*(\d+)", out).group(1))
    h = int(re.search(r"pixelHeight:\s*(\d+)", out).group(1))
    return w, h


def read_rgba(path):
    w, h = get_image_size(path)
    raw = subprocess.check_output(
        [FFMPEG, "-v", "error", "-i", path, "-f", "rawvideo", "-pix_fmt", "rgba", "-"]
    )
    buf = bytearray(raw)
    expected = w * h * 4
    if len(buf) != expected:
        raise RuntimeError(f"Size mismatch for {path}: got {len(buf)}, expected {expected}")
    return w, h, buf


def write_png(path, w, h, buf):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    subprocess.run(
        [
            FFMPEG,
            "-y",
            "-v",
            "error",
            "-f",
            "rawvideo",
            "-pix_fmt",
            "rgba",
            "-s",
            f"{w}x{h}",
            "-i",
            "-",
            path,
        ],
        input=bytes(buf),
        check=True,
    )


def process_bg(stem, dst_name):
    src = find_raw(stem)
    if not src:
        print(f"[SKIP BG] missing {stem}")
        return
    dst = os.path.join(BG_DIR, dst_name)
    os.makedirs(BG_DIR, exist_ok=True)
    subprocess.run(
        [
            FFMPEG,
            "-y",
            "-v",
            "error",
            "-i",
            src,
            "-vf",
            "scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720",
            "-q:v",
            "2",
            dst,
        ],
        check=True,
    )
    print(f"[BG OK] {dst_name}")


def crop_cell(w, h, buf, x0, y0, x1, y1):
    cw = x1 - x0
    ch = y1 - y0
    out = bytearray(cw * ch * 4)
    for y in range(ch):
        src_off = ((y0 + y) * w + x0) * 4
        dst_off = (y * cw) * 4
        out[dst_off : dst_off + cw * 4] = buf[src_off : src_off + cw * 4]
    return cw, ch, out


def is_bg_pixel(r, g, b, lum_thresh, sat_thresh):
    mn = min(r, g, b)
    mx = max(r, g, b)
    return mn >= lum_thresh and (mx - mn) <= sat_thresh


def remove_white_bg(w, h, buf, lum_thresh=222, sat_thresh=34, hole_lum=244, hole_sat=14, min_island=120):
    total = w * h
    bg_mask = bytearray(total)
    q = collections.deque()

    def try_seed(idx):
        if bg_mask[idx]:
            return
        o = idx * 4
        if is_bg_pixel(buf[o], buf[o + 1], buf[o + 2], lum_thresh, sat_thresh):
            bg_mask[idx] = 1
            q.append(idx)

    for x in range(w):
        try_seed(x)
        try_seed((h - 1) * w + x)
    for y in range(h):
        try_seed(y * w)
        try_seed(y * w + (w - 1))

    while q:
        idx = q.popleft()
        x = idx % w
        y = idx // w
        if x > 0:
            try_seed(idx - 1)
        if x + 1 < w:
            try_seed(idx + 1)
        if y > 0:
            try_seed(idx - w)
        if y + 1 < h:
            try_seed(idx + w)

    # Strip trapped pure-white paper holes between legs/armrests/twigs/ropes
    if hole_lum is not None:
        visited = bytearray(total)
        for start in range(total):
            if bg_mask[start] or visited[start]:
                continue
            o = start * 4
            if not is_bg_pixel(buf[o], buf[o + 1], buf[o + 2], hole_lum, hole_sat):
                continue
            comp = []
            hq = collections.deque([start])
            visited[start] = 1
            while hq:
                ci = hq.popleft()
                comp.append(ci)
                cx = ci % w
                cy = ci // w
                for ni in (
                    ci - 1 if cx > 0 else -1,
                    ci + 1 if cx + 1 < w else -1,
                    ci - w if cy > 0 else -1,
                    ci + w if cy + 1 < h else -1,
                ):
                    if ni < 0 or bg_mask[ni] or visited[ni]:
                        continue
                    no = ni * 4
                    if is_bg_pixel(buf[no], buf[no + 1], buf[no + 2], hole_lum, hole_sat):
                        visited[ni] = 1
                        hq.append(ni)
            if len(comp) >= 24:
                for ci in comp:
                    bg_mask[ci] = 1

    for i in range(total):
        if bg_mask[i]:
            buf[i * 4 + 3] = 0

    # Soft anti-halo feather & sepia de-fringe along 1-2px outer edges
    for _pass in range(2):
        updates = []
        for y in range(h):
            row = y * w
            for x in range(w):
                idx = row + x
                if buf[idx * 4 + 3] == 0:
                    continue
                touches_bg = (
                    (x > 0 and buf[(idx - 1) * 4 + 3] == 0)
                    or (x + 1 < w and buf[(idx + 1) * 4 + 3] == 0)
                    or (y > 0 and buf[(idx - w) * 4 + 3] == 0)
                    or (y + 1 < h and buf[(idx + w) * 4 + 3] == 0)
                )
                if not touches_bg:
                    continue
                o = idx * 4
                r, g, b, a = buf[o], buf[o + 1], buf[o + 2], buf[o + 3]
                mn = min(r, g, b)
                mx = max(r, g, b)
                sat = mx - mn
                lum = (r + g + b) / 3.0
                if mn >= 200 and sat <= 46:
                    new_a = 0 if mn >= 228 else int(a * (228 - mn) / 28.0 * 0.65)
                    updates.append((o, int(r * 0.6), int(g * 0.54), int(b * 0.46), new_a))
                elif lum >= 186 and sat <= 34:
                    updates.append((o, int(r * 0.72), int(g * 0.66), int(b * 0.58), int(a * 0.66)))
        for o, nr, ng, nb, na in updates:
            buf[o] = nr
            buf[o + 1] = ng
            buf[o + 2] = nb
            buf[o + 3] = na

    # Remove tiny noise specks
    seen = bytearray(total)
    for start in range(total):
        if seen[start] or buf[start * 4 + 3] < 20:
            continue
        comp = []
        cq = collections.deque([start])
        seen[start] = 1
        while cq:
            ci = cq.popleft()
            comp.append(ci)
            cx = ci % w
            cy = ci // w
            for ni in (
                ci - 1 if cx > 0 else -1,
                ci + 1 if cx + 1 < w else -1,
                ci - w if cy > 0 else -1,
                ci + w if cy + 1 < h else -1,
            ):
                if ni < 0 or seen[ni] or buf[ni * 4 + 3] < 20:
                    continue
                seen[ni] = 1
                cq.append(ni)
        if len(comp) < min_island:
            for ci in comp:
                buf[ci * 4 + 3] = 0

    return buf


def trim_alpha(w, h, buf, pad=4):
    min_x, min_y = w, h
    max_x, max_y = -1, -1
    for y in range(h):
        row = y * w
        for x in range(w):
            if buf[(row + x) * 4 + 3] > 20:
                if x < min_x:
                    min_x = x
                if x > max_x:
                    max_x = x
                if y < min_y:
                    min_y = y
                if y > max_y:
                    max_y = y
    if max_x < min_x:
        return w, h, buf
    x0 = max(0, min_x - pad)
    y0 = max(0, min_y - pad)
    x1 = min(w, max_x + 1 + pad)
    y1 = min(h, max_y + 1 + pad)
    return crop_cell(w, h, buf, x0, y0, x1, y1)


def flip_x(w, h, buf):
    out = bytearray(w * h * 4)
    for y in range(h):
        for x in range(w):
            so = (y * w + x) * 4
            do = (y * w + (w - 1 - x)) * 4
            out[do : do + 4] = buf[so : so + 4]
    return out


def scale_bilinear(sw, sh, sbuf, dw, dh):
    out = bytearray(dw * dh * 4)
    for y in range(dh):
        fy = (y + 0.5) * sh / dh - 0.5
        y0 = max(0, min(sh - 1, int(fy)))
        y1 = min(sh - 1, y0 + 1)
        wy = max(0.0, fy - y0)
        for x in range(dw):
            fx = (x + 0.5) * sw / dw - 0.5
            x0 = max(0, min(sw - 1, int(fx)))
            x1 = min(sw - 1, x0 + 1)
            wx = max(0.0, fx - x0)
            i00 = (y0 * sw + x0) * 4
            i10 = (y0 * sw + x1) * 4
            i01 = (y1 * sw + x0) * 4
            i11 = (y1 * sw + x1) * 4
            do = (y * dw + x) * 4
            for c in range(4):
                v = (
                    sbuf[i00 + c] * (1 - wx) * (1 - wy)
                    + sbuf[i10 + c] * wx * (1 - wy)
                    + sbuf[i01 + c] * (1 - wx) * wy
                    + sbuf[i11 + c] * wx * wy
                )
                out[do + c] = int(round(v))
    return out


def fit_on_canvas(sw, sh, sbuf, cw, ch, anchor="bottom", target_scale=None, max_fill=0.88):
    scale = target_scale if target_scale is not None else min((cw * max_fill) / max(1, sw), (ch * max_fill) / max(1, sh))
    dw = max(1, int(round(sw * scale)))
    dh = max(1, int(round(sh * scale)))
    scaled = scale_bilinear(sw, sh, sbuf, dw, dh)
    canvas = bytearray(cw * ch * 4)
    ox = (cw - dw) // 2
    oy = ch - dh - 4 if anchor == "bottom" else (ch - dh) // 2
    for y in range(dh):
        ty = oy + y
        if ty < 0 or ty >= ch:
            continue
        for x in range(dw):
            tx = ox + x
            if tx < 0 or tx >= cw:
                continue
            so = (y * dw + x) * 4
            do = (ty * cw + tx) * 4
            canvas[do : do + 4] = scaled[so : so + 4]
    return cw, ch, canvas


def composite_onto(dst_w, dst_h, dst, src_w, src_h, src, ox, oy):
    for y in range(src_h):
        ty = oy + y
        if ty < 0 or ty >= dst_h:
            continue
        for x in range(src_w):
            tx = ox + x
            if tx < 0 or tx >= dst_w:
                continue
            so = (y * src_w + x) * 4
            sa = src[so + 3] / 255.0
            if sa <= 0.0:
                continue
            do = (ty * dst_w + tx) * 4
            inv = 1.0 - sa
            dst[do] = int(src[so] * sa + dst[do] * inv)
            dst[do + 1] = int(src[so + 1] * sa + dst[do + 1] * inv)
            dst[do + 2] = int(src[so + 2] * sa + dst[do + 2] * inv)
            dst[do + 3] = 255


def main():
    cfg = {}
    if os.path.exists(CONFIG_PATH):
        with open(CONFIG_PATH, "r", encoding="utf-8") as f:
            cfg = json.load(f)

    # 1. Backgrounds
    for stem, dst in [
        ("title_hero", "title_hero.jpg"),
        ("bg_meadow", "bg_meadow.jpg"),
        ("bg_thicket", "bg_thicket.jpg"),
        ("bg_hollow", "bg_hollow.jpg"),
        ("bg_canopy", "bg_canopy.jpg"),
        ("bg_brook", "bg_brook.jpg"),
        ("bg_galleons_lap", "bg_galleons_lap.jpg"),
    ]:
        process_bg(stem, dst)

    sheets = [
        {
            "stem": "pooh_sheet",
            "cols": 3,
            "rows": 2,
            "names": ["pooh_idle", "pooh_run1", "pooh_run2", "pooh_jump", "pooh_pogo", "pooh_slash"],
            "normalize_pooh": True,
            "hole_lum": 244,
        },
        {
            "stem": "foes_sheet",
            "cols": 2,
            "rows": 2,
            "names": ["enemy_beetle", "enemy_scout_bee", "enemy_woozle", "enemy_hive_lancer"],
            "hole_lum": 246,
        },
        {
            "stem": "props_sheet",
            "cols": 2,
            "rows": 2,
            "names": ["prop_cottage", "prop_bench", "prop_bell", "prop_stick_house"],
            "hole_lum": 245,
        },
        {"stem": "npc_owl", "cols": 1, "rows": 1, "names": ["npc_owl"], "hole_lum": 244},
        {"stem": "npc_piglet", "cols": 1, "rows": 1, "names": ["npc_piglet"], "hole_lum": 244},
        {"stem": "npc_eeyore", "cols": 1, "rows": 1, "names": ["npc_eeyore"], "hole_lum": 244},
        {"stem": "npc_tigger", "cols": 1, "rows": 1, "names": ["npc_tigger"], "hole_lum": 244},
        {"stem": "boss_queen", "cols": 1, "rows": 1, "names": ["boss_queen"], "hole_lum": 248},
        {
            "stem": "terrain_sheet",
            "cols": 2,
            "rows": 2,
            "names": ["tile_turf", "tile_wood", "tile_bark", "tile_hive"],
            "hole_lum": None,
        },
        {
            "stem": "fg_foliage_sheet",
            "cols": 2,
            "rows": 2,
            "names": ["fg_bough", "fg_fern", "prop_brambles", "prop_lantern"],
            "hole_lum": 245,
        },
        {
            "stem": "ui_sheet",
            "cols": 2,
            "rows": 2,
            "names": ["ui_honeypot", "ui_heart", "prop_signpost", "prop_relic"],
            "hole_lum": None,
        },
        {"stem": "boss_heffalump", "cols": 1, "rows": 1, "names": ["boss_heffalump"], "hole_lum": 246},
        {
            "stem": "trees_sheet",
            "cols": 2,
            "rows": 2,
            "names": ["tree_oak_trunk", "tree_bough", "tree_pine", "tree_root_arch"],
            "hole_lum": 246,
        },
        {
            "stem": "milne_foes_sheet",
            "cols": 2,
            "rows": 2,
            "names": ["enemy_jagular", "enemy_wizzle", "enemy_heffalump_calf", "prop_balloon"],
            "hole_lum": 246,
        },
        {
            "stem": "milne_npcs_sheet",
            "cols": 2,
            "rows": 2,
            "names": ["npc_rabbit", "npc_kanga", "prop_honeyjar", "prop_lever"],
            "hole_lum": 246,
        },
        {
            "stem": "pooh_anim_sheet",
            "cols": 3,
            "rows": 2,
            "names": [
                "pooh_run_contact",
                "pooh_run_pass",
                "pooh_run_opposite",
                "pooh_fall",
                "pooh_wall_cling",
                "pooh_sit",
            ],
            "normalize_pooh": True,
            "hole_lum": 245,
        },
        {
            "stem": "pooh_climb_sheet",
            "cols": 2,
            "rows": 1,
            "names": ["pooh_climb1", "pooh_climb2"],
            "normalize_pooh": True,
            "hole_lum": 245,
        },
        {
            "stem": "pretty_trees_sheet",
            "cols": 2,
            "rows": 2,
            "names": ["tree_hero_oak_full", "tree_hero_blossom", "tree_canopy_cluster", "tree_vine_trunk"],
            "hole_lum": 246,
        },
        {
            "stem": "pretty_boughs_sheet",
            "cols": 2,
            "rows": 2,
            "names": ["bough_left", "bough_right", "bough_pine_wide", "bough_arch_bridge"],
            "hole_lum": 246,
        },
        {
            "stem": "anim_heffalump_calf",
            "cols": 2,
            "rows": 2,
            "names": ["enemy_calf_walk1", "enemy_calf_walk2", "enemy_calf_charge", "enemy_calf_hurt"],
            "normalize_group": True,
            "canvas_size": 160,
            "anchor": "bottom",
            "hole_lum": 246,
        },
        {
            "stem": "anim_woozle",
            "cols": 2,
            "rows": 2,
            "names": ["enemy_woozle_walk1", "enemy_woozle_walk2", "enemy_woozle_windup", "enemy_woozle_attack"],
            "normalize_group": True,
            "canvas_size": 160,
            "anchor": "bottom",
            "hole_lum": 246,
        },
        {
            "stem": "anim_wizzle",
            "cols": 2,
            "rows": 2,
            "names": ["enemy_wizzle_fly1", "enemy_wizzle_fly2", "enemy_wizzle_windup", "enemy_wizzle_attack"],
            "normalize_group": True,
            "canvas_size": 160,
            "anchor": "center",
            "hole_lum": 246,
        },
        {
            "stem": "anim_jagular",
            "cols": 2,
            "rows": 2,
            "names": ["enemy_jagular_perch", "enemy_jagular_drop", "enemy_jagular_pounce", "enemy_jagular_hurt"],
            "normalize_group": True,
            "canvas_size": 160,
            "anchor": "bottom",
            "hole_lum": 246,
        },
        {
            "stem": "anim_bee",
            "cols": 2,
            "rows": 2,
            "names": ["enemy_bee_fly1", "enemy_bee_fly2", "enemy_bee_windup", "enemy_bee_attack"],
            "normalize_group": True,
            "canvas_size": 152,
            "anchor": "center",
            "hole_lum": 248,
        },
        {
            "stem": "anim_hive_lancer",
            "cols": 2,
            "rows": 2,
            "names": ["enemy_lancer_fly1", "enemy_lancer_fly2", "enemy_lancer_windup", "enemy_lancer_attack"],
            "normalize_group": True,
            "canvas_size": 168,
            "anchor": "center",
            "hole_lum": 248,
        },
        {
            "stem": "anim_beetle",
            "cols": 2,
            "rows": 2,
            "names": ["enemy_beetle_walk1", "enemy_beetle_walk2", "enemy_beetle_tuck", "enemy_beetle_charge"],
            "normalize_group": True,
            "canvas_size": 148,
            "anchor": "bottom",
            "hole_lum": 246,
        },
        {
            "stem": "anim_boss_heffalump",
            "cols": 2,
            "rows": 2,
            "names": ["boss_hef_walk1", "boss_hef_walk2", "boss_hef_charge", "boss_hef_trumpet"],
            "normalize_group": True,
            "canvas_size": 256,
            "anchor": "bottom",
            "hole_lum": 246,
        },
    ]

    extracted = []
    enemy_extracted = []
    flip_set = set(cfg.get("flip_x", []))
    custom_boxes = cfg.get("boxes", {})

    for sh in sheets:
        path = find_raw(sh["stem"])
        if not path:
            print(f"[SKIP SHEET] missing {sh['stem']}")
            continue
        w, h, buf = read_rgba(path)
        cols, rows = sh["cols"], sh["rows"]
        cell_w = w // cols
        cell_h = h // rows

        raw_sprites = []
        for idx, name in enumerate(sh["names"]):
            col = idx % cols
            row = idx // cols
            if name in custom_boxes:
                fx0, fy0, fx1, fy1 = custom_boxes[name]
                x0, y0, x1, y1 = int(w * fx0), int(h * fy0), int(w * fx1), int(h * fy1)
            else:
                x0 = col * cell_w
                y0 = row * cell_h
                x1 = w if col == cols - 1 else (col + 1) * cell_w
                y1 = h if row == rows - 1 else (row + 1) * cell_h

            cw, ch, cbuf = crop_cell(w, h, buf, x0, y0, x1, y1)
            cbuf = remove_white_bg(
                cw,
                ch,
                cbuf,
                lum_thresh=cfg.get("lum_thresh", {}).get(name, 222),
                sat_thresh=cfg.get("sat_thresh", {}).get(name, 34),
                hole_lum=cfg.get("hole_lum", {}).get(name, sh.get("hole_lum", 244)),
            )
            cw, ch, cbuf = trim_alpha(cw, ch, cbuf, pad=4)
            if name in flip_set:
                cbuf = flip_x(cw, ch, cbuf)
            raw_sprites.append((name, cw, ch, cbuf))

        if sh.get("normalize_group") or sh.get("normalize_pooh"):
            csize = sh.get("canvas_size", 160)
            anchor = sh.get("anchor", "bottom")
            fill_span = csize - 12
            max_h = max(ch for _, _, ch, _ in raw_sprites)
            max_w = max(cw for _, cw, _, _ in raw_sprites)
            uniform_scale = min(float(fill_span) / max(1, max_w), float(fill_span) / max(1, max_h))
            for name, cw, ch, cbuf in raw_sprites:
                nw, nh, nbuf = fit_on_canvas(cw, ch, cbuf, csize, csize, anchor=anchor, target_scale=uniform_scale)
                out_path = os.path.join(SPRITE_DIR, f"{name}.png")
                write_png(out_path, nw, nh, nbuf)
                extracted.append((name, nw, nh, nbuf))
                if sh["stem"].startswith("anim_"):
                    enemy_extracted.append((name, nw, nh, nbuf))
                print(f"[SPRITE OK] {name}.png ({cw}x{ch} -> {nw}x{nh})")
        else:
            for name, cw, ch, cbuf in raw_sprites:
                max_dim = (
                    520
                    if name in ("tree_hero_oak_full", "tree_hero_blossom")
                    else 440
                    if name in (
                        "tree_oak_trunk",
                        "tree_bough",
                        "tree_pine",
                        "tree_root_arch",
                        "boss_heffalump",
                        "bough_left",
                        "bough_right",
                        "bough_pine_wide",
                        "bough_arch_bridge",
                    )
                    else 420
                    if name in ("tile_turf", "tile_wood", "tile_hive", "fg_bough", "prop_brambles", "tree_canopy_cluster")
                    else 380
                    if name in ("boss_queen", "prop_cottage", "tile_bark", "fg_fern", "tree_vine_trunk")
                    else 240
                )
                if max(cw, ch) > max_dim:
                    sc = max_dim / max(cw, ch)
                    nw, nh = max(1, int(round(cw * sc))), max(1, int(round(ch * sc)))
                    nbuf = scale_bilinear(cw, ch, cbuf, nw, nh)
                    cw, ch, cbuf = nw, nh, nbuf
                out_path = os.path.join(SPRITE_DIR, f"{name}.png")
                write_png(out_path, cw, ch, cbuf)
                extracted.append((name, cw, ch, cbuf))
                print(f"[SPRITE OK] {name}.png ({cw}x{ch})")

    if extracted:
        cols = 5
        cell = 176
        rows = (len(extracted) + cols - 1) // cols
        qw, qh = cols * cell, rows * cell
        qbuf = bytearray(qw * qh * 4)
        for y in range(qh):
            for x in range(qw):
                checker = ((x // 16) + (y // 16)) % 2 == 0
                o = (y * qw + x) * 4
                qbuf[o : o + 4] = bytes((38, 44, 50, 255) if checker else (52, 60, 68, 255))
        for idx, (name, cw, ch, cbuf) in enumerate(extracted):
            col = idx % cols
            row = idx // cols
            tw, th, tbuf = fit_on_canvas(cw, ch, cbuf, cell - 16, cell - 16, anchor="center", max_fill=0.92)
            composite_onto(qw, qh, qbuf, tw, th, tbuf, col * cell + 8, row * cell + 8)
        qa_path = os.path.join(ROOT, "assets", "qa_sprites_contact.png")
        write_png(qa_path, qw, qh, qbuf)
        print(f"[QA OK] {qa_path}")

    if enemy_extracted:
        cols = 4
        cell = 192
        rows = (len(enemy_extracted) + cols - 1) // cols
        qw, qh = cols * cell, rows * cell
        qbuf = bytearray(qw * qh * 4)
        for y in range(qh):
            for x in range(qw):
                checker = ((x // 16) + (y // 16)) % 2 == 0
                o = (y * qw + x) * 4
                qbuf[o : o + 4] = bytes((38, 44, 50, 255) if checker else (52, 60, 68, 255))
        for idx, (name, cw, ch, cbuf) in enumerate(enemy_extracted):
            col = idx % cols
            row = idx // cols
            tw, th, tbuf = fit_on_canvas(cw, ch, cbuf, cell - 16, cell - 16, anchor="center", max_fill=0.92)
            composite_onto(qw, qh, qbuf, tw, th, tbuf, col * cell + 8, row * cell + 8)
        qa_enemies = os.path.join(ROOT, "assets", "qa_enemies_contact.png")
        write_png(qa_enemies, qw, qh, qbuf)
        print(f"[QA ENEMIES OK] {qa_enemies}")


if __name__ == "__main__":
    main()
