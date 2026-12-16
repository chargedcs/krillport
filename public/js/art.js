// Landscapes are drawn at a small logical resolution, then enlarged by CSS.
export function drawScene(canvas, id, progress, time) {
  const cw = canvas.clientWidth || 320,
    ch = canvas.clientHeight || 180;
  const scale = Math.max(1, Math.min(cw / 240, ch / 150));
  const w = Math.min(580, Math.round(cw / scale)),
    h = Math.max(42, Math.round((w * ch) / cw));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const p = Math.max(0, Math.min(1, progress)),
    t = time;
  function rect(x, y, ww, hh, col) {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(x), Math.round(y), Math.ceil(ww), Math.ceil(hh));
  }
  function sky(top, bottom) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  function poly(pts, col) {
    ctx.fillStyle = col;
    ctx.beginPath();
    pts.forEach(([x, y], i) =>
      ctx[i ? "lineTo" : "moveTo"](Math.round(x), Math.round(y)),
    );
    ctx.closePath();
    ctx.fill();
  }
  function noise(i) {
    const n = Math.sin(i * 127.1 + 84.2) * 43758.5453;
    return n - Math.floor(n);
  }
  function tile(i, space, shift) {
    return (
      ((((i * space - shift) % (w + space)) + (w + space)) % (w + space)) -
      space / 2
    );
  }
  function cloud(x, y) {
    rect(x, y, 28, 3, "#c6e7ed");
    rect(x + 4, y - 3, 21, 5, "#eff9f1");
    rect(x + 9, y - 6, 9, 6, "#f8fff0");
  }
  function trees(y, col, space, shift) {
    for (let i = 0; i < w / space + 2; i++) {
      const x = tile(i, space, shift),
        s = 8 + noise(i) * 19;
      rect(x, y - s * 0.2, 2, s * 0.22, col);
      poly(
        [
          [x - s * 0.32, y - 2],
          [x + 1, y - s],
          [x + s * 0.34, y - 2],
        ],
        col,
      );
    }
  }
  function sprite(x, y, rows, palette, size = 1) {
    rows.forEach((row, j) =>
      [...row].forEach((c, i) => {
        if (palette[c])
          rect(x + i * size, y + j * size, size, size, palette[c]);
      }),
    );
  }
  function lamp(x, y, lit) {
    rect(x, y, 2, 12, "#232f42");
    rect(x - 2, y - 2, 6, 3, lit);
  }
  const water = h * 0.55,
    horizon = h * 0.6;
  if (id === "harbour") {
    sky("#62b6d9", "#e6f5e9");
    const sunX = w * 0.73;
    rect(sunX, water * 0.27, 13, 13, "#ffdf8c");
    rect(sunX + 2, water * 0.27 - 2, 9, 17, "#ffdf8c");
    for (let i = 0; i < 8; i++)
      cloud(tile(i, 73, t * 1.4), 7 + noise(i) * water * 0.69);
    for (let i = 0; i < w; i += 3)
      rect(i, water - 4 - noise(Math.floor(i / 9)) * 4, 3, 9, "#729ba3");
    rect(0, water, w, h - water, "#287294");
    for (let y = 0; y < h - water; y++)
      rect(
        0,
        water + y,
        w,
        1,
        "rgb(" +
          Math.round(40 - (32 * y) / (h - water)) +
          "," +
          Math.round(114 - (92 * y) / (h - water)) +
          "," +
          Math.round(148 - (105 * y) / (h - water)) +
          ")",
      );
    const x = w * 0.14;
    poly(
      [
        [0, water],
        [x - 7, water - 5],
        [x + 12, water - 5],
        [x + 38, water],
        [0, water + 3],
      ],
      "#314a56",
    );
    rect(x, water - 34, 9, 29, "#eee6cf");
    rect(x, water - 25, 9, 6, "#d95857");
    rect(x - 2, water - 37, 13, 4, "#28394c");
    rect(x, water - 42, 9, 5, "#ffe49d");
    rect(x + 3, water - 42, 2, 5, "#344959");
    poly(
      [
        [x - 3, water - 42],
        [x + 4, water - 48],
        [x + 12, water - 42],
      ],
      "#be514d",
    );
    const bx = w * 0.78,
      by = water + Math.sin(t * 1.5);
    poly(
      [
        [bx - 16, by - 3],
        [bx + 18, by - 3],
        [bx + 12, by + 2],
        [bx - 9, by + 2],
      ],
      "#1c3447",
    );
    rect(bx - 5, by - 8, 13, 5, "#fcf2c9");
    rect(bx, by - 18, 1, 12, "#222f45");
    rect(bx - 6, by - 18, 6, 3, "#f6778c");
    for (let i = 0; i < 105; i++) {
      const x = (noise(i + 1) * w + t * ((i % 3) + 1)) % w,
        y = water + noise(i + 101) * (h - water);
      rect(x, y, 2 + noise(i) * 6, 1, "#83c7cc44");
    }
    for (let i = 0; i < 12; i++) {
      const x = (noise(i + 77) * w + t * (3 + (i % 3))) % w,
        y = water + (h - water) * (0.2 + 0.7 * noise(i + 5)) + Math.sin(t + i);
      rect(x, y, 5, 2, "#18394d");
      rect(x - 2, y - 1, 2, 4, "#203c50");
    }
    for (let i = 0; i < w / 3; i++) {
      const x = i * 4,
        s = 3 + noise(i) * 13;
      rect(x, h - s, 2, s, "#0c2433");
      rect(x - 2, h - s + 3, 2, 4, "#0c2433");
    }
    return;
  }
  if (id === "maplellion") {
    sky(p > 0.5 ? "#172747" : "#628ea7", "#b8d6c7");
    for (let x = 0; x < w; x += 2) {
      let y =
        h *
        (0.12 + 0.07 * Math.sin(x / 38 + t * 0.15) + 0.04 * Math.sin(x / 14));
      rect(x, y, 2, 3 + 8 * noise(x), "#91e5bb");
    }
    for (let i = 0; i < 9; i++) {
      const x = tile(i, 58, p * 60);
      poly(
        [
          [x - 55, horizon],
          [x, horizon - h * (0.18 + noise(i) * 0.13)],
          [x + 50, horizon],
        ],
        "#647f92",
      );
      poly(
        [
          [x - 8, horizon - h * (0.18 + noise(i) * 0.13) + 6],
          [x, horizon - h * (0.18 + noise(i) * 0.13)],
          [x + 9, horizon - h * (0.18 + noise(i) * 0.13) + 8],
        ],
        "#d9ecea",
      );
    }
    rect(0, horizon, w, h, "#79b1bf");
    trees(horizon, "#315c69", 8, p * 95);
    trees(h * 0.86, "#214751", 19, p * 188);
    rect(0, h * 0.86, w, h * 0.14, "#183948");
  } else if (id === "tickrillion") {
    sky("#729baa", "#f0ca90");
    rect(0, horizon, w, h, "#ad8e66");
    for (let i = 0; i < w / 40 + 3; i++) {
      const x = tile(i, 43, p * 210),
        hh = h * (0.17 + noise(i) * 0.23);
      rect(x, horizon - hh, 41, hh, "#ba9166");
      rect(x - 2, horizon - hh, 44, 3, "#ead3a1");
      rect(x + 4, horizon - hh + 5, 7, 9, "#334554");
      rect(x + 16, horizon - hh + 5, 7, 9, "#3e5057");
      rect(x + 27, horizon - 14, 9, 14, "#715647");
    }
    for (let i = 0; i < 5; i++) {
      const x = tile(i, 85, p * 280),
        y = h * 0.77;
      rect(x, y - 15, 20, 16, "#6e654d");
      rect(x + 2, y - 13, 16, 12, "#a89565");
      rect(x + 3, y - 8, 15, 2, "#6e654d");
    }
  } else if (id === "dojangillion") {
    sky("#947f74", "#dbbe9e");
    const floor = h * 0.68;
    rect(0, floor, w, h - floor, "#58798b");
    for (let i = 0; i < w / 48 + 3; i++) {
      const x = tile(i, 49, p * 180);
      rect(x, floor - h * 0.54, 39, h * 0.31, "#443d42");
      rect(x + 2, floor - h * 0.54 + 2, 35, h * 0.31 - 4, "#cbe2de");
      rect(x + 19, floor - h * 0.54, 2, h * 0.31, "#826e62");
      rect(x, floor - h * 0.39, 39, 2, "#826e62");
      rect(x + 41, 0, 4, floor, "#745a50");
    }
    rect(0, floor - 5, w, 5, "#604951");
    for (let i = 0; i < 8; i++) {
      const y = floor + (i * i) / 2;
      rect(0, y, w, 1, "#405c74");
    }
    for (let i = 0; i < 12; i++)
      poly(
        [
          [i * 38 - p * 30, floor],
          [i * 38 - p * 30 + 1, floor],
          [i * 57 - p * 30 - 48, h],
          [i * 57 - p * 30 - 50, h],
        ],
        "#425f74",
      );
    const flag = w * 0.77 - p * 38;
    rect(flag, h * 0.18, 28, 18, "#f2ede0");
    rect(flag + 11, h * 0.18 + 5, 7, 4, "#c24c62");
    rect(flag + 11, h * 0.18 + 9, 7, 4, "#50769d");
    for (const dx of [3, 21])
      for (const dy of [3, 12]) rect(flag + dx, h * 0.18 + dy, 4, 2, "#293749");
  } else if (id === "penguillion") {
    sky("#244654", "#557a72");
    rect(0, h * 0.71, w, h * 0.29, "#273f4c");
    for (let i = 0; i < w / 37 + 2; i++) {
      const x = tile(i, 39, p * 160);
      rect(x, h * 0.21, 33, h * 0.49, "#192d36");
      for (let j = 0; j < 5; j++) {
        const y = h * 0.23 + j * h * 0.088;
        rect(x + 2, y, 29, h * 0.065, "#3f5660");
        rect(x + 5, y + 2, 13, 1, "#182b35");
        rect(
          x + 25,
          y + 2,
          2,
          2,
          (i + j + Math.floor(t)) % 4 ? "#a0d69b" : "#f6c26e",
        );
      }
    }
    const mx = w * 0.72;
    rect(mx, h * 0.3, 32, 24, "#102533");
    rect(mx + 2, h * 0.3 + 2, 28, 19, "#5ea593");
    rect(mx + 5, h * 0.3 + 6, 8, 2, "#d8f1bd");
    rect(mx + 14, h * 0.3 + 10, 5, 2, "#d8f1bd");
    rect(mx + 13, h * 0.3 + 24, 6, 5, "#233741");
  } else if (id === "wrldillion") {
    sky(p > 0.5 ? "#1b1136" : "#42215c", p > 0.5 ? "#69388c" : "#de7a72");
    for (let i = 0; i < 24; i++) {
      const sx = noise(i + 11) * w,
        sy = noise(i + 41) * h * 0.48;
      if ((i + Math.floor(t * 2)) % 5 !== 0) rect(sx, sy, 1, 1, "#f7e8ff");
    }
    const moonX = w * 0.78,
      moonY = h * 0.2;
    rect(moonX, moonY, 12, 12, "#ffe19e");
    rect(moonX + 2, moonY - 2, 8, 16, "#ffe19e");
    rect(moonX + 4, moonY + 1, 8, 10, p > 0.5 ? "#261747" : "#51286b");
    const road = h * 0.72;
    for (let i = 0; i < w / 34 + 3; i++) {
      const x = tile(i, 36, p * 80),
        bh = h * (0.18 + noise(i + 7) * 0.32),
        bw = 24 + Math.floor(noise(i + 19) * 10);
      rect(x, road - bh, bw, bh, "#18102b");
      for (let wy = 4; wy < bh - 6; wy += 5)
        for (let wx = 3; wx < bw - 5; wx += 6)
          if (noise(i * 13 + wx + wy) > 0.45)
            rect(
              x + wx,
              road - bh + wy,
              2,
              3,
              (i + wx + wy) % 3 === 0 ? "#ffd47e" : "#c99bff",
            );
    }
    const signX = tile(2, 140, p * 140);
    rect(signX + 12, road - 18, 2, 18, "#291a45");
    rect(signX, road - 29, 26, 12, "#24133d");
    rect(signX + 1, road - 28, 24, 10, "#3b235a");
    for (const dx of [3, 10, 17]) {
      rect(signX + dx, road - 26, 4, 1, "#c99bff");
      rect(signX + dx, road - 26, 1, 4, "#c99bff");
      rect(signX + dx + 3, road - 26, 1, 6, "#c99bff");
      rect(signX + dx, road - 23, 4, 1, "#c99bff");
      rect(signX + dx, road - 20, 4, 1, "#c99bff");
    }
    rect(0, road, w, h - road, "#150e24");
    rect(0, road, w, 2, "#c99bff");
    for (let i = 0; i < w / 26 + 3; i++)
      rect(tile(i, 28, p * 220), road + (h - road) * 0.46, 12, 2, "#f3c977");
  } else {
    const rap = id === "808illion";
    sky(rap ? "#34263e" : "#1d3450", rap ? "#9d5e88" : "#466a91");
    const floor = h * 0.73;
    for (let i = 0; i < 7; i++) {
      const x = tile(i, 55, p * 100);
      poly(
        [
          [x, 0],
          [x + 4, 0],
          [x + 25 + Math.sin(t * 0.6 + i) * 10, floor],
          [x - 5, floor],
        ],
        rap ? "#b895bb42" : "#8ddbed48",
      );
      lamp(x, 2, rap ? "#f2a0dc" : "#a2e6e6");
    }
    rect(0, floor, w, h - floor, rap ? "#443044" : "#203045");
    rect(0, floor, w, 3, rap ? "#e689d0" : "#69c4d4");
    for (let i = 0; i < w / 44 + 2; i++) {
      const x = tile(i, 46, p * 150);
      if (rap) {
        rect(x, floor - 27, 17, 27, "#262639");
        for (const dy of [7, 18]) {
          rect(x + 3, floor - 27 + dy - 4, 11, 8, "#735574");
          rect(x + 6, floor - 27 + dy - 2, 5, 4, "#242537");
        }
      } else {
        rect(x, floor - 21, 30, 16, "#152432");
        rect(x + 2, floor - 19, 26, 11, "#428390");
        rect(x + 9, floor - 17, 12, 2, "#aee3cb");
        rect(x + 13, floor - 5, 5, 5, "#192938");
      }
    }
    for (let i = 0; i < w / 4; i++) {
      const x = i * 5,
        y = h - 4 - noise(i) * h * 0.09;
      rect(x, y, 3, 3, "#121b30");
      rect(x - 1, y + 3, 5, h - y, "#141d2e");
    }
  }
  const colours = {
    k: "#182635",
    w: "#f7eedb",
    r: "#e25469",
    g: "#99c99c",
    b: "#e8ae74",
    c: "#518f9d",
    y: "#fac96c",
    v: "#c99bff",
    d: "#3b235a",
  };
  const sprites = {
    dojangillion: [
      "..kk...",
      "..bb...",
      ".www...",
      "wwwww..",
      "..rr...",
      ".w..w..",
      ".k..k..",
    ],
    penguillion: [
      "..kk...",
      ".kkkk..",
      ".kyyk..",
      "kwwwkk.",
      "kwwwkk.",
      ".www...",
      ".y.yy..",
    ],
    maplellion: [
      "..rr...",
      ".rrrr..",
      "..bb...",
      ".rcbr..",
      "..rr...",
      ".k..k..",
      ".k..k..",
    ],
    tickrillion: [
      "..gg...",
      ".gggg..",
      "..bb...",
      ".ggcg..",
      "..gg...",
      ".k..k..",
      ".k..k..",
    ],
    clutchillion: [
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
    wrldillion: [
      "..kkk..",
      ".kbbbk.",
      ".kbkbk.",
      ".vvvvv.",
      ".vvyvv.",
      "..ddd..",
      ".k...k.",
    ],
  };
  const char = sprites[id] ?? sprites.penguillion,
    size = h < 84 ? 1 : 2;
  sprite(
    w * (0.15 + p * 0.62),
    h * 0.81 - char.length * size + Math.sin(t * 3),
    char,
    colours,
    size,
  );
}
