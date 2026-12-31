// Summit's intro runs on a small pixel grid. All positions are functions of
// elapsed time so low-refresh devices follow the same path as fast ones.
const HIT = 1.86
export const duration = 4.5
const TAU = Math.PI * 2
const { sin, cos, floor, round, min, max, abs, hypot, PI } = Math
const clamp = (x) => min(1, max(0, x))
const ramp = (t, a, b) => clamp((t - a) / (b - a))
const ease = (t, a, b) => {
  const u = ramp(t, a, b)
  return u * u * (3 - 2 * u)
}
function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function pixel(c, x, y, color, size = 1, alpha = 1) {
  if (alpha <= 0) return
  c.globalAlpha = min(1, alpha)
  c.fillStyle = color
  c.fillRect(round(x), round(y), size, size)
}
function glow(c, x, y, r, color, alpha = 1) {
  if (r <= 0 || alpha <= 0) return
  const light = c.createRadialGradient(x, y, 0, x, y, r)
  light.addColorStop(0, color)
  light.addColorStop(0.34, color + "82")
  light.addColorStop(1, color + "00")
  c.globalAlpha = min(1, alpha)
  c.fillStyle = light
  c.fillRect(x - r, y - r, r * 2, r * 2)
}
function flare(c, x, y, r, col, alpha = 1) {
  if (alpha <= 0 || r < 0.6) return
  glow(c, x, y, r * 2, col, 0.6 * alpha)
  const n = round(r)
  for (let i = -n; i <= n; i++) {
    const a = alpha * (1 - abs(i) / (n + 1))
    pixel(c, x, y + i, col, 1, a)
    pixel(c, x + i * 0.78, y, col, 1, a)
  }
  pixel(c, x, y, "#ffffff", 1, alpha)
}

// Cache the landscape once. Each ridge is traced in whole-pixel steps.
function night(c, w, h) {
  const rand = random(2311)
  const sky = c.createLinearGradient(0, 0, 0, h)
  ;[
    [0, "#04041a"],
    [0.32, "#100930"],
    [0.6, "#19104c"],
    [0.8, "#422077"],
    [0.897, "#cc5e99"],
    [0.96, "#fc9a80"],
    [1, "#362368"],
  ].forEach(([stop, color]) => sky.addColorStop(stop, color))
  c.fillStyle = sky
  c.fillRect(0, 0, w, h)
  const side = min(w, h)
  glow(c, w * 0.82, h * 0.37, side * 0.59, "#1345a1", 0.42)
  glow(c, w * 0.17, h * 0.69, side * 0.6, "#7a27ae", 0.34)
  glow(c, w * 0.49, h * 0.93, side * 0.42, "#ffa476", 0.58)
  for (let i = 0; i < (w * h) / 178; i++) {
    const x = rand() * w,
      y = rand() * h
    pixel(c, x, y, i % 4 ? "#a5bbff" : "#ffcfcb", 1, 0.12 + 0.72 * rand() ** 3)
  }
  // Flecks of light along a diagonal band of stars.
  for (let i = 0; i < w * 2; i++) {
    const x = rand() * w,
      y = (0.57 - (0.48 * x) / w + 0.23 * (rand() + rand() - 1)) * h
    pixel(c, x, y, "#c7a5ff", 1, rand() * 0.29)
  }
  for (let i = 0; i < 52; i++) {
    const y = round(h * (0.775 + rand() * 0.136))
    c.fillStyle = i % 2 ? "#ee8ea6" : "#9645b8"
    c.globalAlpha = 0.1 + rand() * 0.23
    c.fillRect(rand() * w, y, round(rand() * w * 0.18), 1 + floor(rand() * 2))
  }
  c.globalAlpha = 1
  const palettes = [
    ["#493483", "#9562bf"],
    ["#281e61", "#66469b"],
    ["#131333", "#302666"],
    ["#08091f", "#171137"],
  ]
  palettes.forEach(([base, edge], i) => {
    let noise = 0
    for (let x = 0; x < w; x++) {
      const k = x / w,
        slope = abs(k - 0.5)
      noise = 0.916 * noise + rand() * 2.7 - 1.35
      const y = round(
        h * (0.932 + i * 0.034 - slope * (0.26 - i * 0.023)) +
          side * (0.032 * sin(k * 12 + i * 4) + 0.013 * cos(k * 53 + i) + 0.013 * sin(k * 27)) +
          noise,
      )
      c.fillStyle = base
      c.fillRect(x, y, 1, h - y)
      c.fillStyle = edge
      if (i < 3 && rand() > 0.27) c.fillRect(x, y, 1, floor(rand() * 3) + 1)
      if (i === 3 && rand() < 0.18) {
        const size = round(side * (0.02 + rand() * 0.09) * (slope + 0.42))
        c.fillStyle = base
        for (let j = 0; j < size; j++) {
          const half = floor(j * (0.09 + 0.13 * rand()))
          c.fillRect(x - half, y - size + j, 2 * half + 1, 1)
        }
      }
    }
  })
}

// Chunky bevelled caps, drawn on the same grid as the mountain-and-book icon.
const lettering = {
  S: [
    "01111110",
    "11111111",
    "11000011",
    "11000000",
    "01111110",
    "00000011",
    "11000011",
    "11111111",
    "01111110",
  ],
  U: [
    "11000011",
    "11000011",
    "11000011",
    "11000011",
    "11000011",
    "11000011",
    "11000011",
    "11111111",
    "01111110",
  ],
  M: [
    "110000011",
    "111000111",
    "111101111",
    "111111111",
    "110111011",
    "110010011",
    "110000011",
    "110000011",
    "110000011",
  ],
  I: ["111111", "111111", "001100", "001100", "001100", "001100", "001100", "111111", "111111"],
  T: [
    "11111111",
    "11111111",
    "00011000",
    "00011000",
    "00011000",
    "00011000",
    "00011000",
    "00011000",
    "00011000",
  ],
}
function tilesForLogo(surface, icon, cx, cy, unit) {
  const c = surface.getContext("2d", { willReadFrequently: true })
  const size = round(unit * 23)
  const tiles = []
  if (icon?.width) {
    c.drawImage(icon, 0, 0, size, size)
    const data = c.getImageData(0, 0, size, size).data
    for (let j = 0; j < size; j += 2)
      for (let i = 0; i < size; i += 2) {
        const k = (j * size + i) * 4
        const r = data[k],
          g = data[k + 1],
          b = data[k + 2]
        if (max(r * 1.7, g * 1.7, b) < 101) continue
        tiles.push({
          x: floor(cx - size / 2) + i,
          y: floor(cy - unit * 16.7) + j,
          s: 2,
          c: "rgb(" + r + "," + g + "," + b + ")",
        })
      }
  }
  // Draw individual letter pixels so that every visible tile can break free.
  const word = Array.from("SUMMIT", (l) => lettering[l])
  const width = word.reduce((sum, rows) => sum + rows[0].length + 1, -1) * unit
  let x = round(cx - width / 2)
  const top = round(cy + unit * 6)
  for (const rows of word) {
    for (const depth of [2, 1, 0])
      rows.forEach((row, y) => {
        for (let j = 0; j < row.length; j++)
          if (row[j] === "1") {
            if (depth && rows[y + depth]?.[j] === "1") continue
            const color =
              depth === 2
                ? "#5223ab"
                : depth === 1
                  ? "#9666ff"
                  : y >= 8
                    ? "#cbbfff"
                    : y >= 6
                      ? "#ece5ff"
                      : "#fffdfb"
            const half = unit > 3 ? unit / 2 : unit
            for (let my = 0; my < unit; my += half)
              for (let mx = 0; mx < unit; mx += half)
                tiles.push({
                  x: x + j * unit + mx,
                  y: top + (y + depth) * unit + my,
                  s: half,
                  c: color,
                })
          }
      })
    x += (rows[0].length + 1) * unit
  }
  return tiles
}

// Paint a turning, rough basalt sphere. The lighting is fixed to the direction
// of travel, while craters and the orange seams rotate with the rock.
function asteroid(c, x, y, r, time) {
  const a = 2.6 * time,
    ca = cos(a),
    sa = sin(a)
  const stone = ["#190f32", "#34203a", "#56243e", "#863044", "#bf4b43", "#ef7541", "#ffb660"]
  for (let j = -r; j <= r; j++)
    for (let i = -r; i <= r; i++) {
      const u = (i * ca - j * sa) / r,
        v = (j * ca + i * sa) / r
      const p = Math.atan2(v, u)
      const d = hypot(u, v) / (0.93 + 0.04 * sin(5 * p) + 0.043 * cos(8 * p) + 0.023 * sin(13 * p))
      if (d > 1) continue
      const z = Math.sqrt(1 - d * d)
      const heat = (j - i) / (r * 1.42)
      const fleck = sin(u * 13 + v * 8) + cos(17 * v - 6 * u) + cos(7 * v + 4 * u)
      const crater = min(
        hypot(u + 0.25, v + 0.23) - 0.32,
        hypot(u - 0.48, v + 0.16) - 0.17,
        hypot(u - 0.03, v - 0.49) - 0.2,
      )
      let shade =
        2.2 + z * 1.1 + heat * 1.9 + fleck * 0.58 + (crater < 0 ? -1.9 : crater < 0.06 ? 1.6 : 0)
      const seam = abs(sin(6 * u + cos(7 * v)) + v * 0.5) < 0.073 && d > 0.31
      let color = stone[floor(clamp(shade / 7) * 6.99)]
      if (seam) color = "#ff6d32"
      if (d > 0.84) color = d > 0.94 || heat > 0.66 ? "#fff8b6" : heat > 0.1 ? "#ffb331" : "#ff5422"
      pixel(c, x + i, y + j, color)
    }
}
function approach(c, x, y, sx, sy, r, t, amount) {
  const len = hypot(sx, sy),
    dx = sx / len,
    dy = sy / len
  glow(c, x, y, 4.2 * r, "#ff4c11", 0.55 * amount)
  glow(c, x, y, 2.2 * r, "#ffc33a", 0.94 * amount)
  const rand = random(388)
  // Plasma, with a hot core and longer, broken embers around the edge.
  for (let n = 0; n < 65; n++) {
    const v = rand() * 2 - 1
    const length = (3.7 + 6 * rand()) * r * (1 - abs(v) * 0.53)
    const color =
      abs(v) > 0.72 ? "#ff3268" : abs(v) > 0.48 ? "#ff5823" : abs(v) > 0.23 ? "#ffab28" : "#fff8ad"
    for (let k = 0; k < length; k += 2) {
      const q = k / length
      const side = r * (v * (0.84 + 0.48 * q) + 0.16 * sin(t * 21 + q * 11 + n * 0.28))
      const xx = x + k * dx - side * dy,
        yy = y + k * dy + side * dx
      const a = (1 - q) ** 1.6 * amount
      if (q > 0.33 && sin(k * 0.27 - t * 31 + n) > 0.52) continue
      pixel(c, xx, yy, q > 0.7 ? "#ec4a7c" : color, 2, a)
    }
  }
  for (let i = 0; i < 65; i++) {
    const q = (rand() + t * 1.4) % 1,
      dist = r * (1 + q * 7),
      side = (rand() - 0.5) * r * (2.3 + q * 3.2)
    pixel(
      c,
      x + dx * dist - dy * side,
      y + dy * dist + dx * side,
      i % 2 ? "#ff8054" : "#fff2b3",
      i % 4 ? 1 : 2,
      (1 - q) * amount,
    )
  }
  if (r > 3) asteroid(c, round(x), round(y), r, t)
  else flare(c, x, y, 7, "#ffd393", amount)
}

const sparks = ["#ffb547", "#fff6d3", "#f885e4", "#a785ff", "#83eaff", "#fffaff"]
function shock(c, cx, cy, radius, age) {
  if (age < 0 || age > 1.03) return
  const life = clamp(age / 0.86)
  const r = radius * (1 - (1 - life) ** 2.3)
  const power = (1 - life) ** 2
  glow(c, cx, cy, radius * 0.72, "#f13481", power * 0.85)
  glow(c, cx, cy, radius * 0.46, "#ff9c20", power * 0.95)
  glow(c, cx, cy, max(2, radius * 0.3 * (1 - life) ** 3), "#fffce2", power)
  for (let j = 0; j < 2; j++) {
    const rr = r * (j ? 0.79 : 1)
    const count = round(TAU * rr)
    for (let i = 0; i < count; i++) {
      const a = (TAU * i) / count
      const x = cx + cos(a) * rr,
        y = cy + sin(a) * rr
      const intensity = power * (0.8 + 0.22 * cos(a * 11))
      pixel(c, x, y, j ? "#75e5ff" : "#ffe7a6", 2, intensity)
    }
  }
  const rand = random(6521)
  for (let i = 0; i < 112; i++) {
    const a = rand() * TAU,
      speed = 0.37 + rand() * 0.9
    const length = radius * speed * 0.42 * power
    const travel = radius * (1 - (1 - clamp(age / 1.04)) ** 2.9) * speed
    const dx = cos(a),
      dy = sin(a)
    for (let k = 0; k < length; k += 2) {
      const distance = max(0, travel - k)
      pixel(
        c,
        cx + dx * distance,
        cy + dy * distance + age * age * 22,
        i % 4 ? sparks[i % 6] : "#ff742e",
        2,
        (1 - k / length) * power,
      )
    }
  }
  const v = clamp(1 - age / 0.49)
  if (v > 0) {
    const ray = round(radius * 1.05)
    for (let i = -ray; i < ray; i++) {
      const a = v * (1 - abs(i) / ray)
      pixel(c, cx + i, cy, "#ff9637", 3, a)
      pixel(c, cx + i, cy, "#fffdea", 1, a * 2)
      pixel(c, cx, cy + i * 0.63, "#fff2bc", 1, a)
    }
    flare(c, cx, cy, 32 * v, "#fffdeb")
  }
}

const inside = (x, y, rect) =>
  x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h
// Distribute landing points around the *actual* element perimeter, with
// round corners. No cloning, sampling or drawing of the form or its values.
function perimeter(rect, steps) {
  const { x, y, w, h, r } = rect,
    points = []
  const corners = [
    [x + w - r, y + r],
    [x + w - r, y + h - r],
    [x + r, y + h - r],
    [x + r, y + r],
  ]
  const sides = [w - 2 * r, h - 2 * r, w - 2 * r, h - 2 * r]
  corners.forEach(([u, v], i) => {
    const start = ((i - 1) * PI) / 2
    const dx = cos(start),
      dy = sin(start)
    for (let j = sides[i]; j > 0; j -= steps)
      points.push([u + r * dx + dy * j, v + r * dy - dx * j])
    for (let j = 0; j < PI / 2; j += steps / max(r, 1))
      points.push([u + r * cos(start + j), v + r * sin(start + j)])
  })
  return points
}

function buildMap(layout, w, h, tiles, cx, cy) {
  const rand = random(604)
  const { panel, art, fields } = layout
  const keylines = [panel, art, ...fields].filter((rect) => rect && rect.w > 2 && rect.h > 2)
  const targets = keylines.flatMap((box, index) =>
    perimeter(box, index <= 1 ? 2.2 : 1.55).map(([x, y]) => ({
      x,
      y,
      shade: index === 0 ? "#9687ff" : index === 1 ? "#ffb985" : index % 2 ? "#8bdafa" : "#c4a5ff",
      time: 1.06 + 0.15 * clamp(y / h) + 0.16 * clamp(x / w) + rand() * 0.14,
    })),
  )
  // Shuffle destinations, keeping the initial position of each logo tile.
  for (let i = targets.length - 1; i > 0; i--) {
    const j = floor(rand() * (i + 1))
    ;[targets[i], targets[j]] = [targets[j], targets[i]]
  }
  const count = max(targets.length, tiles.length)
  const pieces = []
  for (let i = 0; i < count; i++) {
    const tile = tiles[i % tiles.length]
    const a = Math.atan2(tile.y - cy, tile.x - cx) + (rand() - 0.5) * 2.4
    const distance = hypot(tile.x - cx, tile.y - cy)
    const delay = (0.12 * distance) / min(w, h) + rand() * 0.06
    const radius = 0.24 + rand() * 0.69
    pieces.push({
      tile,
      delay,
      target: targets[i % targets.length],
      dx: cos(a) * w * 0.51 * radius,
      dy: sin(a) * h * 0.49 * radius,
      spin: (rand() - 0.5) * 1.5,
      spark: sparks[i % 6],
      start: 0.29 + rand() * 0.35,
      k: rand(),
      extra: i >= tiles.length,
    })
  }

  // A wave of individual transparent tiles exposes the real controls, inside
  // their outlines first, then the surrounding card, then the night sky.
  const cells = []
  const size = max(5, round(min(w, h) / 42))
  for (let y = 0; y < h; y += size)
    for (let x = 0; x < w; x += size) {
      const u = x + size / 2,
        v = y + size / 2
      const box = fields.find((f) => inside(u, v, f))
      let start = 2.02 + (0.25 * v) / h + (0.1 * abs(u - cx)) / w
      if (inside(u, v, panel)) start = 1.7 + (0.28 * v) / h + (0.27 * u) / w
      if (art && inside(u, v, art))
        start = 1.55 + (0.45 * (v - art.y)) / art.h + (0.28 * (u - art.x)) / art.w
      if (box) start = 1.43 + (0.24 * v) / h + (0.32 * (u - box.x)) / box.w
      cells.push({ x, y, start: start + rand() * 0.15, bright: rand() > 0.72 })
    }
  return { pieces, keylines, cells, size }
}

function debris(c, map, cx, cy, age, unit) {
  const drawPlate = ease(age, 0.85, 1.33)
  if (drawPlate > 0) {
    map.keylines.forEach((box, index) => {
      const { x, y, w, h, r } = box
      c.globalAlpha = drawPlate
      c.beginPath()
      c.roundRect(x, y, w, h, r)
      c.fillStyle = index === 0 ? "#10132bee" : index === 1 ? "#211947" : "#242141"
      c.fill()
      c.lineWidth = 1
      c.strokeStyle = index === 1 ? "#f79789" : "#8876ea"
      c.stroke()
    })
  }

  for (const part of map.pieces) {
    const { tile, delay, target, dx, dy, start, spin, k, spark, extra } = part
    const life = age - delay
    if (life < 0) {
      if (!extra) pixel(c, tile.x, tile.y, tile.c, tile.s)
      continue
    }
    const gather = ease(life, start, target.time - delay)
    const speed = 1 - (1 - clamp(life / 0.93)) ** 3.2
    const orbit = spin * (speed * 0.59 + gather * 0.95)
    const x = cx + (tile.x - cx) * (1 - speed) + speed * (dx * cos(orbit) - dy * sin(orbit))
    const y =
      cy +
      (tile.y - cy) * (1 - speed) +
      speed * (dy * cos(orbit) + dx * sin(orbit)) +
      life * life * 9
    const px = x + (target.x - x) * gather
    const py = y + (target.y - y) * gather
    if (k > 0.78 && life < 0.54) {
      const d = 1 - speed
      for (let j = 1; j <= 6; j++) {
        pixel(
          c,
          px - (px - cx) * d * j * 0.064,
          py - (py - cy) * d * j * 0.064,
          j > 3 ? "#ff8756" : "#ffda76",
          1,
          (1 - j / 7) * 0.9,
        )
      }
    }
    const lit =
      gather > 0.93 ? target.shade : life < 0.21 ? (k > 0.55 ? "#fffec7" : "#ff9837") : spark
    const size = gather > 0.92 ? 1 : life < 0.13 ? tile.s : k > 0.85 ? 2 : 1
    const alpha = gather > 0.995 ? 0.64 + 0.36 * k : 0.77 + 0.23 * k
    pixel(c, px, py, lit, size, alpha)
    if (k > 0.82 && gather > 0.02 && gather < 0.985) {
      for (let j = 1; j <= 4; j++) {
        const q = (min(0.1, gather) * j) / 4
        pixel(c, px + (x - target.x) * q, py + (y - target.y) * q, lit, 1, 0.65 - j * 0.12)
      }
    }
    if (k > 0.953 && abs(age - target.time) < 0.21)
      flare(c, px, py, 5 * (1 - abs(age - target.time) / 0.21), lit)
  }
  if (age < 0.86) shock(c, cx, cy, unit * 37, age)
  // A travelling highlight follows the front of the assembling fields.
  if (age > 1.15 && age < 2.06) {
    for (const b of map.keylines.slice(2)) {
      const u = ramp(
        age,
        1.15 + (0.22 * b.y) / c.canvas.height,
        1.85 + (0.22 * b.y) / c.canvas.height,
      )
      const x = b.x + b.r + u * (b.w - 2 * b.r)
      const a = sin(u * PI)
      for (const y of [b.y, b.y + b.h]) {
        glow(c, x, y, 13, "#75bcff", a * 0.7)
        flare(c, x, y, 5 * a, "#cefbff", a)
      }
    }
  }
  if (age < 1.41) return
  for (const cell of map.cells) {
    if (age < cell.start) continue
    const life = age - cell.start
    if (life >= 0.095) {
      c.clearRect(cell.x, cell.y, map.size, map.size)
    } else {
      // Pixels briefly catch the light as the solid face replaces the wireframe.
      const p = life / 0.095
      pixel(c, cell.x, cell.y, cell.bright ? "#b3dbff" : "#937dff", map.size, (1 - p) * 0.34)
      const n = floor(map.size * p),
        gap = floor((map.size - n) / 2)
      c.clearRect(cell.x + gap, cell.y + gap, n, n)
    }
  }
}

/** A deterministic scene, also used to render frames for review. */
export function createImpact(canvas, makeSurface, icon) {
  const w = canvas.width,
    h = canvas.height,
    c = canvas.getContext("2d")
  const unit = max(2, floor(min(w, h) / 65 / 2) * 2)
  const cx = round(w / 2),
    cy = round(h * 0.46)
  const bg = makeSurface(w, h)
  night(bg.getContext("2d"), w, h)
  const tiles = tilesForLogo(makeSurface(23 * unit, 23 * unit), icon, cx, cy, unit)
  const rand = random(5432)
  const stars = Array.from({ length: 36 }, () => [
    rand() * w,
    rand() * h * 0.8,
    rand() * TAU,
    rand() * 4 + 1,
  ])
  let map
  return {
    setLayout(layout) {
      map = buildMap(layout, w, h, tiles, cx, cy)
    },
    paint(t) {
      c.globalAlpha = 1
      c.clearRect(0, 0, w, h)
      if (t >= duration) return
      c.drawImage(bg, 0, 0)
      const age = t - HIT
      for (const [x, y, p, size] of stars) {
        const s = (1 + sin(p + t * 3)) * 0.5
        flare(c, x, y, size * s, "#a7eaff", 0.36 + 0.62 * s)
      }
      glow(c, cx, cy + unit * 4, unit * 35, "#5c31c8", 0.43 * (1 - ease(age, 0, 0.75)))
      if (age < 0 || !map) {
        const intro = ease(t, 0, 0.51)
        const scale = 0.86 + 0.14 * intro
        const rise = (1 - intro) * unit * 4
        glow(c, cx, cy - unit * 6, unit * 17, "#3954e3", intro * 0.47)
        // Hold the fully lit title for a beat before the rock arrives.
        for (const tile of tiles) {
          const x = cx + (tile.x - cx) * scale
          const y = cy + (tile.y - cy) * scale + rise
          const al = 0.22 + 0.78 * intro
          pixel(c, x, y, tile.c, tile.s, al)
        }
        flare(c, cx, cy - unit * 12.6 + rise, unit * (2.6 + sin(6 * t)), "#ffe49e", intro)
        const flight = ramp(t, 0.79, HIT)
        if (flight > 0) {
          const p = 0.31 * flight + 0.69 * flight * flight
          const sx = min(w * 0.47, h * 0.55),
            sy = -min(h * 0.47, w * 0.76)
          const r = max(1, round(unit * (0.28 + 5.6 * p)))
          const x = cx + (1 - p) * sx
          const y = cy + (1 - p) * sy
          approach(c, x, y, sx, sy, r, t, min(1, flight * 5))
        }
      } else {
        debris(c, map, cx, cy, age, unit)
      }
      c.globalAlpha = 1
    },
  }
}
