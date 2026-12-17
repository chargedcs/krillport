#!/usr/bin/env python3
"""Render Krillport 96x96 world emblems and 1200x630 Open Graph preview cards."""

from __future__ import annotations

import json
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
DATA = ROOT / "data"
OG_DIR = PUBLIC / "og"
FONT_PATH = PUBLIC / "fonts" / "VT323.ttf"

WORLDS = {
    "clutchillion": {
        "name": "Clutchillion",
        "topic": "Counter-Strike 2",
        "colour": "#ffd272",
        "route": "From spawn and skin drops to the Major stage",
        "top_tier": "Major Champion",
    },
    "penguillion": {
        "name": "Penguillion",
        "topic": "Linux / FOSS",
        "colour": "#a8e6af",
        "route": "From the boot prompt to an upstream merge",
        "top_tier": "Upstream Accepted",
    },
    "808illion": {
        "name": "808illion",
        "topic": "Rage rap",
        "colour": "#fca4e1",
        "route": "From the bedroom studio to the main stage",
        "top_tier": "Blew the Speakers",
    },
    "maplellion": {
        "name": "Maplellion",
        "topic": "Canada",
        "colour": "#ffadad",
        "route": "Head north until the aurora fills the sky",
        "top_tier": "Northern Lights",
    },
    "dojangillion": {
        "name": "Dojangillion",
        "topic": "Taekwondo",
        "colour": "#9ae5f5",
        "route": "Across the dojang to the black belt",
        "top_tier": "Black Belt",
    },
    "wrldillion": {
        "name": "WRLDillion",
        "topic": "Juice WRLD",
        "colour": "#c99bff",
        "route": "From the SoundCloud sessions to 999 eternity",
        "top_tier": "999 Legend",
    },
}

SPRITE_COLOURS = {
    "k": "#182635",
    "w": "#f7eedb",
    "r": "#e25469",
    "g": "#99c99c",
    "b": "#e8ae74",
    "c": "#518f9d",
    "y": "#fac96c",
    "v": "#c99bff",
    "d": "#3b235a",
}

SPRITES = {
    "dojangillion": [
        "..kk...",
        "..bb...",
        ".www...",
        "wwwww..",
        "..rr...",
        ".w..w..",
        ".k..k..",
    ],
    "penguillion": [
        "..kk...",
        ".kkkk..",
        ".kyyk..",
        "kwwwkk.",
        "kwwwkk.",
        ".www...",
        ".y.yy..",
    ],
    "maplellion": [
        "..rr...",
        ".rrrr..",
        "..bb...",
        ".rcbr..",
        "..rr...",
        ".k..k..",
        ".k..k..",
    ],
    "clutchillion": [
        ".yyyyy.",
        "yywywyy",
        ".yyyyy.",
        "..yyy..",
        "...y...",
        "..yyy..",
        ".kkkkk.",
    ],
    "808illion": [
        "...kk..",
        "..kcck.",
        "..kcck.",
        "...kk..",
        "...k...",
        "..k....",
        ".kk....",
    ],
    "wrldillion": [
        "..kkk..",
        ".kbbbk.",
        ".kbkbk.",
        ".vvvvv.",
        ".vvyvv.",
        "..ddd..",
        ".k...k.",
    ],
}


def hex_rgba(h: str, alpha: int | None = None) -> tuple[int, int, int, int]:
    s = h.lstrip("#")
    if len(s) == 8:
        return (int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16), int(s[6:8], 16))
    a = 255 if alpha is None else alpha
    return (int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16), a)


def lerp_colour(c1: tuple[int, int, int, int], c2: tuple[int, int, int, int], f: float) -> tuple[int, int, int, int]:
    return tuple(round(c1[i] + (c2[i] - c1[i]) * f) for i in range(4))


def noise(i: float) -> float:
    n = math.sin(i * 127.1 + 84.2) * 43758.5453
    return n - math.floor(n)


def tile(i: int, space: float, shift: float, w: int) -> float:
    span = w + space
    return ((i * space - shift) % span + span) % span - space / 2.0


def draw_rect(draw: ImageDraw.ImageDraw, x: float, y: float, ww: float, hh: float, col: str | tuple[int, int, int, int]) -> None:
    rgba = hex_rgba(col) if isinstance(col, str) else col
    x0 = round(x)
    y0 = round(y)
    w0 = max(0, math.ceil(ww))
    h0 = max(0, math.ceil(hh))
    if w0 == 0 or h0 == 0:
        return
    draw.rectangle([x0, y0, x0 + w0 - 1, y0 + h0 - 1], fill=rgba)


def draw_poly(draw: ImageDraw.ImageDraw, pts: list[tuple[float, float]], col: str | tuple[int, int, int, int]) -> None:
    rgba = hex_rgba(col) if isinstance(col, str) else col
    draw.polygon([(round(x), round(y)) for x, y in pts], fill=rgba)


def draw_sky(img: Image.Image, top: str, bottom: str) -> None:
    c_top = hex_rgba(top)
    c_bot = hex_rgba(bottom)
    w, h = img.size
    draw = ImageDraw.Draw(img, "RGBA")
    for y in range(h):
        f = y / max(1, h - 1)
        col = lerp_colour(c_top, c_bot, f)
        draw.line([(0, y), (w - 1, y)], fill=col)


def draw_sprite(draw: ImageDraw.ImageDraw, x: float, y: float, rows: list[str], size: int = 1, shadow: bool = False) -> None:
    if shadow:
        for j, row in enumerate(rows):
            for i, c in enumerate(row):
                if c in SPRITE_COLOURS:
                    draw_rect(draw, x + i * size + max(1, size // 5), y + j * size + max(1, size // 5), size, size, (7, 22, 38, 170))
    for j, row in enumerate(rows):
        for i, c in enumerate(row):
            if c in SPRITE_COLOURS:
                draw_rect(draw, x + i * size, y + j * size, size, size, SPRITE_COLOURS[c])


def render_scene(scene_id: str, w: int = 300, h: int = 158, p: float = 0.72, t: float = 1.2) -> Image.Image:
    """Port of public/js/art.js drawScene rendered crisp at logical pixels."""
    img = Image.new("RGBA", (w, h), (7, 22, 38, 255))
    draw = ImageDraw.Draw(img, "RGBA")

    def cloud(cx: float, cy: float) -> None:
        draw_rect(draw, cx, cy, 28, 3, "#c6e7ed")
        draw_rect(draw, cx + 4, cy - 3, 21, 5, "#eff9f1")
        draw_rect(draw, cx + 9, cy - 6, 9, 6, "#f8fff0")

    def trees(ty: float, col: str, space: float, shift: float) -> None:
        for i in range(int(w / space) + 3):
            x = tile(i, space, shift, w)
            s = 8 + noise(i) * 19
            draw_rect(draw, x, ty - s * 0.2, 2, s * 0.22, col)
            draw_poly(draw, [(x - s * 0.32, ty - 2), (x + 1, ty - s), (x + s * 0.34, ty - 2)], col)

    def lamp(lx: float, ly: float, lit: str) -> None:
        draw_rect(draw, lx, ly, 2, 12, "#232f42")
        draw_rect(draw, lx - 2, ly - 2, 6, 3, lit)

    def sky(top: str, bottom: str) -> None:
        draw_sky(img, top, bottom)

    water = h * 0.55
    horizon = h * 0.6

    if scene_id == "harbour":
        sky("#62b6d9", "#e6f5e9")
        sun_x = w * 0.80
        draw_rect(draw, sun_x, water * 0.24, 13, 13, "#ffdf8c")
        draw_rect(draw, sun_x + 2, water * 0.24 - 2, 9, 17, "#ffdf8c")
        for i in range(8):
            cloud(tile(i, 73, t * 1.4, w), 7 + noise(i) * water * 0.65)
        for i in range(0, w, 3):
            draw_rect(draw, i, water - 4 - noise(i // 9) * 4, 3, 9, "#729ba3")
        draw_rect(draw, 0, water, w, h - water, "#287294")
        span_y = max(1.0, h - water)
        for y in range(int(h - water)):
            col = (
                round(40 - (32 * y) / span_y),
                round(114 - (92 * y) / span_y),
                round(148 - (105 * y) / span_y),
                255,
            )
            draw_rect(draw, 0, water + y, w, 1, col)
        # Position harbour lighthouse prominently on the visible right-centre pier
        x = w * 0.72
        draw_poly(draw, [(x - 24, water), (x - 7, water - 5), (x + 12, water - 5), (x + 42, water), (x - 24, water + 3)], "#314a56")
        draw_rect(draw, x, water - 34, 9, 29, "#eee6cf")
        draw_rect(draw, x, water - 25, 9, 6, "#d95857")
        draw_rect(draw, x - 2, water - 37, 13, 4, "#28394c")
        draw_rect(draw, x, water - 42, 9, 5, "#ffe49d")
        draw_rect(draw, x + 3, water - 42, 2, 5, "#344959")
        draw_poly(draw, [(x - 3, water - 42), (x + 4, water - 48), (x + 12, water - 42)], "#be514d")

        bx = w * 0.88
        by = water + math.sin(t * 1.5)
        draw_poly(draw, [(bx - 16, by - 3), (bx + 18, by - 3), (bx + 12, by + 2), (bx - 9, by + 2)], "#1c3447")
        draw_rect(draw, bx - 5, by - 8, 13, 5, "#fcf2c9")
        draw_rect(draw, bx, by - 18, 1, 12, "#222f45")
        draw_rect(draw, bx - 6, by - 18, 6, 3, "#f6778c")

        for i in range(105):
            rx = (noise(i + 1) * w + t * ((i % 3) + 1)) % w
            ry = water + noise(i + 101) * (h - water)
            draw_rect(draw, rx, ry, 2 + noise(i) * 6, 1, "#83c7cc44")
        for i in range(12):
            rx = (noise(i + 77) * w + t * (3 + (i % 3))) % w
            ry = water + (h - water) * (0.2 + 0.7 * noise(i + 5)) + math.sin(t + i)
            draw_rect(draw, rx, ry, 5, 2, "#18394d")
            draw_rect(draw, rx - 2, ry - 1, 2, 4, "#203c50")
        for i in range(w // 3):
            px = i * 4
            s = 3 + noise(i) * 13
            draw_rect(draw, px, h - s, 2, s, "#0c2433")
            draw_rect(draw, px - 2, h - s + 3, 2, 4, "#0c2433")
        return img

    if scene_id == "maplellion":
        sky("#172747", "#b8d6c7")
        for x in range(0, w, 2):
            y = h * (0.12 + 0.07 * math.sin(x / 38.0 + t * 0.15) + 0.04 * math.sin(x / 14.0))
            draw_rect(draw, x, y, 2, 3 + 8 * noise(x), "#91e5bb")
        for i in range(9):
            x = tile(i, 58, p * 60, w)
            peak = h * (0.18 + noise(i) * 0.13)
            draw_poly(draw, [(x - 55, horizon), (x, horizon - peak), (x + 50, horizon)], "#647f92")
            draw_poly(draw, [(x - 8, horizon - peak + 6), (x, horizon - peak), (x + 9, horizon - peak + 8)], "#d9ecea")
        draw_rect(draw, 0, horizon, w, h, "#79b1bf")
        trees(horizon, "#315c69", 8, p * 95)
        trees(h * 0.86, "#214751", 19, p * 188)
        draw_rect(draw, 0, h * 0.86, w, h * 0.14, "#183948")

    elif scene_id == "dojangillion":
        sky("#947f74", "#dbbe9e")
        floor = h * 0.68
        draw_rect(draw, 0, floor, w, h - floor, "#58798b")
        for i in range(int(w / 48) + 4):
            x = tile(i, 49, p * 180, w)
            draw_rect(draw, x, floor - h * 0.54, 39, h * 0.31, "#443d42")
            draw_rect(draw, x + 2, floor - h * 0.54 + 2, 35, h * 0.31 - 4, "#cbe2de")
            draw_rect(draw, x + 19, floor - h * 0.54, 2, h * 0.31, "#826e62")
            draw_rect(draw, x, floor - h * 0.39, 39, 2, "#826e62")
            draw_rect(draw, x + 41, 0, 4, floor, "#745a50")
        draw_rect(draw, 0, floor - 5, w, 5, "#604951")
        for i in range(8):
            y = floor + (i * i) / 2.0
            draw_rect(draw, 0, y, w, 1, "#405c74")
        for i in range(12):
            draw_poly(
                draw,
                [
                    (i * 38 - p * 30, floor),
                    (i * 38 - p * 30 + 1, floor),
                    (i * 57 - p * 30 - 48, h),
                    (i * 57 - p * 30 - 50, h),
                ],
                "#425f74",
            )
        flag = w * 0.80
        draw_rect(draw, flag, h * 0.16, 28, 18, "#f2ede0")
        draw_rect(draw, flag + 11, h * 0.16 + 5, 7, 4, "#c24c62")
        draw_rect(draw, flag + 11, h * 0.16 + 9, 7, 4, "#50769d")
        for dx in (3, 21):
            for dy in (3, 12):
                draw_rect(draw, flag + dx, h * 0.16 + dy, 4, 2, "#293749")

    elif scene_id == "penguillion":
        sky("#244654", "#557a72")
        draw_rect(draw, 0, h * 0.71, w, h * 0.29, "#273f4c")
        for i in range(int(w / 37) + 3):
            x = tile(i, 39, p * 160, w)
            draw_rect(draw, x, h * 0.21, 33, h * 0.49, "#192d36")
            for j in range(5):
                y = h * 0.23 + j * h * 0.088
                draw_rect(draw, x + 2, y, 29, h * 0.065, "#3f5660")
                draw_rect(draw, x + 5, y + 2, 13, 1, "#182b35")
                led = "#a0d69b" if (i + j + int(t)) % 4 else "#f6c26e"
                draw_rect(draw, x + 25, y + 2, 2, 2, led)
        mx = w * 0.77
        draw_rect(draw, mx, h * 0.27, 32, 24, "#102533")
        draw_rect(draw, mx + 2, h * 0.27 + 2, 28, 19, "#5ea593")
        draw_rect(draw, mx + 5, h * 0.27 + 6, 8, 2, "#d8f1bd")
        draw_rect(draw, mx + 14, h * 0.27 + 10, 5, 2, "#d8f1bd")
        draw_rect(draw, mx + 13, h * 0.27 + 24, 6, 5, "#233741")

    elif scene_id == "wrldillion":
        sky("#1b1136", "#69388c")
        for i in range(24):
            sx = noise(i + 11) * w
            sy = noise(i + 41) * h * 0.48
            if (i + int(t * 2)) % 5 != 0:
                draw_rect(draw, sx, sy, 1, 1, "#f7e8ff")
        moon_x = w * 0.84
        moon_y = h * 0.18
        draw_rect(draw, moon_x, moon_y, 12, 12, "#ffe19e")
        draw_rect(draw, moon_x + 2, moon_y - 2, 8, 16, "#ffe19e")
        draw_rect(draw, moon_x + 4, moon_y + 1, 8, 10, "#261747")
        road = h * 0.72
        for i in range(int(w / 34) + 4):
            x = tile(i, 36, p * 80, w)
            bh = h * (0.18 + noise(i + 7) * 0.32)
            bw = 24 + int(noise(i + 19) * 10)
            draw_rect(draw, x, road - bh, bw, bh, "#18102b")
            for wy in range(4, int(bh) - 6, 5):
                for wx in range(3, bw - 5, 6):
                    if noise(i * 13 + wx + wy) > 0.45:
                        wc = "#ffd47e" if (i + wx + wy) % 3 == 0 else "#c99bff"
                        draw_rect(draw, x + wx, road - bh + wy, 2, 3, wc)
        sign_x = w * 0.67
        draw_rect(draw, sign_x + 12, road - 18, 2, 18, "#291a45")
        draw_rect(draw, sign_x, road - 29, 26, 12, "#24133d")
        draw_rect(draw, sign_x + 1, road - 28, 24, 10, "#3b235a")
        for dx in (3, 10, 17):
            draw_rect(draw, sign_x + dx, road - 26, 4, 1, "#c99bff")
            draw_rect(draw, sign_x + dx, road - 26, 1, 4, "#c99bff")
            draw_rect(draw, sign_x + dx + 3, road - 26, 1, 6, "#c99bff")
            draw_rect(draw, sign_x + dx, road - 23, 4, 1, "#c99bff")
            draw_rect(draw, sign_x + dx, road - 20, 4, 1, "#c99bff")
        draw_rect(draw, 0, road, w, h - road, "#150e24")
        draw_rect(draw, 0, road, w, 2, "#c99bff")
        for i in range(int(w / 26) + 4):
            draw_rect(draw, tile(i, 28, p * 220, w), road + (h - road) * 0.46, 12, 2, "#f3c977")

    else:
        rap = scene_id == "808illion"
        sky("#34263e" if rap else "#1d3450", "#9d5e88" if rap else "#466a91")
        floor = h * 0.73
        for i in range(7):
            x = tile(i, 55, p * 100, w)
            beam = "#b895bb42" if rap else "#8ddbed48"
            draw_poly(draw, [(x, 0), (x + 4, 0), (x + 25 + math.sin(t * 0.6 + i) * 10, floor), (x - 5, floor)], beam)
            lamp(x, 2, "#f2a0dc" if rap else "#a2e6e6")
        draw_rect(draw, 0, floor, w, h - floor, "#443044" if rap else "#203045")
        draw_rect(draw, 0, floor, w, 3, "#e689d0" if rap else "#69c4d4")
        for i in range(int(w / 44) + 3):
            x = tile(i, 46, p * 150, w)
            if rap:
                draw_rect(draw, x, floor - 27, 17, 27, "#262639")
                for dy in (7, 18):
                    draw_rect(draw, x + 3, floor - 27 + dy - 4, 11, 8, "#735574")
                    draw_rect(draw, x + 6, floor - 27 + dy - 2, 5, 4, "#242537")
            else:
                draw_rect(draw, x, floor - 21, 30, 16, "#152432")
                draw_rect(draw, x + 2, floor - 19, 26, 11, "#428390")
                draw_rect(draw, x + 9, floor - 17, 12, 2, "#aee3cb")
                draw_rect(draw, x + 13, floor - 5, 5, 5, "#192938")
        for i in range(w // 4):
            x = i * 5
            y = h - 4 - noise(i) * h * 0.09
            draw_rect(draw, x, y, 3, 3, "#121b30")
            draw_rect(draw, x - 1, y + 3, 5, h - y, "#141d2e")

    return img


def wrap_lines(draw: ImageDraw.ImageDraw, text: str, font: ImageFont.FreeTypeFont, max_w: int) -> list[str]:
    words = text.split()
    lines: list[str] = []
    cur = ""
    for word in words:
        cand = f"{cur} {word}".strip()
        bbox = draw.textbbox((0, 0), cand, font=font)
        if bbox[2] - bbox[0] <= max_w or not cur:
            cur = cand
        else:
            lines.append(cur)
            cur = word
    if cur:
        lines.append(cur)
    return lines


def render_world_icon(world_id: str, meta: dict[str, str]) -> Path:
    size = 96
    img = Image.new("RGBA", (size, size), hex_rgba("#071626"))
    draw = ImageDraw.Draw(img, "RGBA")
    accent = hex_rgba(meta["colour"])
    # Subtle gradient-like inner pixel backdrop + crisp retro border
    draw.rectangle([0, 0, size - 1, size - 1], outline=accent, width=4)
    draw.rectangle([4, 4, size - 5, size - 5], outline=hex_rgba("#122c44"), width=4)
    draw.rectangle([8, 8, size - 9, size - 9], fill=hex_rgba("#0c2135"))
    # Ground band for world sprite
    draw.rectangle([8, 66, size - 9, size - 9], fill=hex_rgba("#15324a"))
    draw.rectangle([8, 66, size - 9, 68], fill=accent)

    rows = SPRITES[world_id]
    pix = 8  # 7 * 8 = 56px tall/wide
    sx = (size - 7 * pix) // 2
    sy = 18
    draw_sprite(draw, sx, sy, rows, size=pix, shadow=True)

    out_path = PUBLIC / world_id / "icon.png"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    img.convert("RGB").save(out_path, format="PNG", optimize=True)
    return out_path


def render_og_card(
    card_id: str,
    eyebrow: str,
    title: str,
    route: str,
    chips: list[str],
    footer_url: str,
    accent_hex: str,
    sprite_id: str | None = None,
) -> Path:
    W, H = 1200, 630
    scene_small = render_scene(card_id, w=300, h=158, p=0.72, t=1.2)
    bg = scene_small.resize((W, 632), Image.Resampling.NEAREST).crop((0, 0, W, H))

    # Left scrim so panel stands out against bright sky while leaving right skyline/harbour crisp
    scrim = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    scrim_draw = ImageDraw.Draw(scrim, "RGBA")
    for x in range(W):
        if x < 640:
            alpha = 115
        elif x < 920:
            alpha = round(115 * (1.0 - (x - 640) / 280.0))
        else:
            alpha = 0
        if alpha > 0:
            scrim_draw.line([(x, 0), (x, H)], fill=(7, 22, 38, alpha))
    # Subtle CRT scanlines every 4px
    for y in range(0, H, 4):
        scrim_draw.line([(0, y), (W, y)], fill=(4, 10, 18, 36))
    bg = Image.alpha_composite(bg, scrim)

    draw = ImageDraw.Draw(bg, "RGBA")
    accent = hex_rgba(accent_hex)

    # Render oversized character sprite cleanly on the right side for worlds
    if sprite_id and sprite_id in SPRITES:
        rows = SPRITES[sprite_id]
        draw_sprite(draw, 932, 388, rows, size=14, shadow=True)

    # Retro Krillport card panel on the left
    px0, py0, px1, py1 = 56, 68, 796, 562
    draw.rectangle([px0 + 8, py0 + 8, px1 + 8, py1 + 8], fill=(4, 12, 22, 185))
    draw.rectangle([px0, py0, px1, py1], fill=(7, 22, 38, 232))
    draw.rectangle([px0, py0, px1, py1], outline=accent, width=4)
    draw.rectangle([px0 + 8, py0 + 8, px1 - 8, py1 - 8], outline=(24, 52, 78, 255), width=2)

    f_eyebrow = ImageFont.truetype(str(FONT_PATH), 34)
    f_title = ImageFont.truetype(str(FONT_PATH), 96)
    f_route = ImageFont.truetype(str(FONT_PATH), 38)
    f_chip = ImageFont.truetype(str(FONT_PATH), 30)
    f_url = ImageFont.truetype(str(FONT_PATH), 30)
    f_badge = ImageFont.truetype(str(FONT_PATH), 26)

    inner_x = px0 + 36
    max_text_w = px1 - px0 - 72

    # Accent beacon flag + eyebrow
    draw.rectangle([inner_x, py0 + 40, inner_x + 12, py0 + 58], fill=accent)
    draw.text((inner_x + 24, py0 + 32), eyebrow, font=f_eyebrow, fill=accent)

    # Title with hard pixel shadow
    draw.text((inner_x + 4, py0 + 82), title, font=f_title, fill=(4, 10, 18, 255))
    draw.text((inner_x, py0 + 78), title, font=f_title, fill=hex_rgba("#f7eedb"))

    # Wrapped route/tagline
    route_lines = wrap_lines(draw, route, f_route, max_text_w)[:2]
    ry = py0 + 188
    for line in route_lines:
        draw.text((inner_x, ry), line, font=f_route, fill=hex_rgba("#d9ecea"))
        ry += 40

    # Pixel-bordered stat chips (2 rows x 2 cols max or wrapped flow)
    cx = inner_x
    cy = 342
    row_h = 46
    for chip in chips:
        tw = draw.textbbox((0, 0), chip, font=f_chip)[2]
        cw = tw + 28
        if cx + cw > px1 - 32:
            cx = inner_x
            cy += row_h + 12
        draw.rectangle([cx, cy, cx + cw, cy + row_h], fill=(15, 39, 62, 255), outline=accent, width=2)
        draw.text((cx + 14, cy + 7), chip, font=f_chip, fill=hex_rgba("#f7eedb"))
        cx += cw + 14

    # Bottom footer URL bar (with guaranteed spacing between URL and right badge)
    draw.line([(inner_x, py1 - 68), (px1 - 36, py1 - 68)], fill=(28, 62, 92, 255), width=2)
    draw.text((inner_x, py1 - 52), footer_url, font=f_url, fill=hex_rgba("#99c99c"))
    url_right = inner_x + draw.textbbox((0, 0), footer_url, font=f_url)[2]
    badge = "7 PROMPTS · 25S · FREE PLAY"
    bw = draw.textbbox((0, 0), badge, font=f_badge)[2]
    if url_right + 32 > px1 - 36 - bw:
        badge = "7 PROMPTS · 25S"
        bw = draw.textbbox((0, 0), badge, font=f_badge)[2]
    assert url_right + 28 <= px1 - 36 - bw, f"Footer text collision on {card_id}"
    draw.text((px1 - 36 - bw, py1 - 49), badge, font=f_badge, fill=hex_rgba("#9cb4c9"))

    OG_DIR.mkdir(parents=True, exist_ok=True)
    out_path = OG_DIR / f"{card_id}.png"
    bg.convert("RGB").save(out_path, format="PNG", optimize=True)
    return out_path


def main() -> None:
    if not FONT_PATH.exists():
        raise FileNotFoundError(f"Missing required font: {FONT_PATH}")

    counts: dict[str, tuple[int, int]] = {}
    for world_id in WORLDS:
        pack = json.loads((DATA / f"{world_id}.json").read_text(encoding="utf-8"))
        prompts = len(pack["prompts"])
        answers = sum(len(p["answers"]) for p in pack["prompts"])
        counts[world_id] = (prompts, answers)

    total_prompts = sum(p for p, _ in counts.values())
    total_answers = sum(a for _, a in counts.values())

    generated_icons: list[Path] = []
    for world_id, meta in WORLDS.items():
        icon_path = render_world_icon(world_id, meta)
        generated_icons.append(icon_path)

    generated_cards: list[Path] = []
    generated_cards.append(
        render_og_card(
            card_id="harbour",
            eyebrow="KRILLPORT · RARE-ANSWER ARCADE",
            title="KRILLPORT",
            route="Six worlds. Seven questions. The rarer your answer, the farther you go.",
            chips=[
                f"{len(WORLDS)} WORLDS",
                f"{total_prompts:,} PROMPTS",
                f"{total_answers:,} ANSWERS",
                "700 PT MAX",
            ],
            footer_url="krillport.pages.dev",
            accent_hex="#62b6d9",
            sprite_id=None,
        )
    )

    for world_id, meta in WORLDS.items():
        prompts, answers = counts[world_id]
        days = prompts // 7
        generated_cards.append(
            render_og_card(
                card_id=world_id,
                eyebrow=f"KRILLPORT · {meta['topic'].upper()}",
                title=meta["name"],
                route=meta["route"],
                chips=[
                    f"{prompts:,} PROMPTS",
                    f"{days} DAYS / CYCLE",
                    f"{answers:,} ANSWERS",
                    f"TOP: {meta['top_tier'].upper()}",
                ],
                footer_url=f"krillport.pages.dev/{world_id}/",
                accent_hex=meta["colour"],
                sprite_id=world_id,
            )
        )

    for path in generated_icons:
        with Image.open(path) as im:
            assert im.size == (96, 96), f"{path} has unexpected size {im.size}"
    for path in generated_cards:
        with Image.open(path) as im:
            assert im.size == (1200, 630), f"{path} has unexpected size {im.size}"

    print(f"Rendered {len(generated_icons)} world icons (96x96) and {len(generated_cards)} OG cards (1200x630).")


if __name__ == "__main__":
    main()
