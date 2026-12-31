// Co-ordinates are in the two illustrations' pixel grids. A 12 s loop keeps
// the motion identical at any refresh rate, from a small phone to a monitor.
export const loopMs = 12000
export const peak = {
  width: 320,
  height: 400,
  planet: [224, 114, 92, 14],
  water: [121, 229, 153, 74],
  skyline: [157, 190],
  valley: [54, 194],
  visor: [221, 208],
  laptop: [215, 240],
  cat: [192, 235],
  flowers: [
    [299, 270],
    [284, 286],
    [257, 297],
    [273, 350],
    [256, 371],
  ],
  meteors: [
    [193, 22, 44, 127],
    [310, 17, 178, 66],
    [132, 69, 8, 132],
  ],
}
export const valley = {
  width: 352,
  height: 176,
  planet: [213, 48, 56, 8],
  water: [129, 126, 167, 33],
  skyline: [157, 99],
  valley: [70, 102],
  visor: [277, 79],
  laptop: [271, 100],
  cat: [255, 98],
  flowers: [
    [335, 119],
    [321, 130],
    [301, 137],
    [321, 159],
    [308, 168],
  ],
  meteors: [
    [198, 9, 98, 78],
    [348, 2, 245, 43],
    [141, 36, 36, 84],
  ],
}

const tau = Math.PI * 2
const wave = (u: number) => Math.sin(tau * u)
const frac = (u: number) => u - Math.floor(u)
// A stable star field. No flicker from a new random position each frame.
const hash = (n: number) => frac(Math.sin(123 + n * 73.1) * 43758.54)
const stars = Array.from({ length: 90 }, (_, i) => [hash(i), hash(i + 230), hash(i + 150)])
const gold = "#ffca6f",
  ice = "#75faff",
  white = "#fffde9"

// Hand-drawn sprite, facing right. The canopy and stabilisers have separate
// highlights so the ship stays legible against both the planet and the sky.
const ship = [
  "   xx                  ",
  "   xrrx                ",
  "    xrrxx   xxxxxx     ",
  "    xoorxxxxwccccbx    ",
  "  xxxwwwwwwwwbccbbxx   ",
  "  xbxxwyoowwwwbbbyyyxx ",
  "  xbbxppppwwwwwwwwwwwwx",
  "  xxxooorrrpppppbbbbbx ",
  "    xoorxxxxxxxxxxxxx  ",
  "   xrrx                ",
  "   xxx                 ",
]
const palette: Record<string, string> = {
  x: "#261345",
  b: "#474095",
  r: "#f34667",
  o: "#ff8a42",
  w: white,
  c: ice,
  p: "#a39ae5",
  y: "#ffde64",
}

export function paintSky(ctx: CanvasRenderingContext2D, scene: typeof peak, elapsed: number) {
  const { width: w, height: h, water, skyline, cat, planet, flowers } = scene
  const t = frac(elapsed / loopMs)
  ctx.clearRect(0, 0, w, h)

  function dot(x: number, y: number, color: string, alpha = 1, width = 1, height = 1) {
    if (alpha <= 0) return
    ctx.globalAlpha = Math.min(1, alpha)
    ctx.fillStyle = color
    ctx.fillRect(Math.round(x), Math.round(y), width, height)
  }
  function glow(x: number, y: number, color: string, radius: number, alpha: number) {
    if (alpha <= 0.01) return
    const shade = ctx.createRadialGradient(x, y, 0, x, y, radius)
    shade.addColorStop(0, color)
    shade.addColorStop(1, color + "00")
    ctx.fillStyle = shade
    ctx.globalAlpha = Math.min(1, alpha)
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2)
  }
  function glint(x: number, y: number, color: string, a: number, span = 2) {
    const n = Math.floor(span * a)
    if (n > 0) {
      glow(x, y, color, n * 3, a * 0.44)
      dot(x - n, y, color, a, 2 * n + 1)
      dot(x, y - n - 1, color, a, 1, 2 * n + 3)
    }
    dot(x, y, white, 0.12 + 0.88 * a)
  }

  const [px, py, rx, ry] = planet
  stars.forEach(([u, v, phase], i) => {
    const x = u * w,
      y = v * h * (scene === peak ? 0.35 : 0.46)
    if (Math.hypot(x - px, y - py) < rx * 0.59 || (x < 0.46 * w && y < 0.28 * h)) return
    const a = 0.5 + 0.49 * wave(phase + t * (2 + (i % 4)))
    if (i % 7 === 0) glint(x, y, i % 2 ? ice : gold, a, 3)
    else dot(x, y, i % 3 ? "#d6d8ff" : "#7aafff", 0.18 + 0.8 * a)
  })

  // A point of light traces the tilted ellipse in front of the planet.
  const angle = Math.PI * frac(t * 2 + 0.06)
  const dx = -rx * Math.cos(angle),
    dy = ry * Math.sin(angle)
  glint(px + 0.946 * dx + 0.324 * dy, py - 0.324 * dx + 0.946 * dy, gold, Math.sin(angle), 4)

  scene.meteors.forEach(([x, y, endX, endY], i) => {
    const progress = frac(t - i / 3 + 0.022) * 7
    if (progress > 1) return
    const opacity = Math.sin(Math.PI * progress)
    for (let step = 38; step >= 0; step--) {
      const u = progress - step / (x - endX)
      if (u < 0) continue
      const xx = x + (endX - x) * u,
        yy = y + (endY - y) * u
      const power = opacity * (1 - step / 39)
      dot(xx, yy, step > 15 ? "#9981ff" : ice, power)
      if (step < 17) dot(xx, yy + 1, white, power * 0.8)
      if (!step) glint(xx, yy, ice, opacity, 3)
    }
  })

  // A small shuttle banks over the ridge, then climbs out of the scene.
  const fly = frac(t + 0.03) * 1.52
  if (fly < 1) {
    const x = Math.round((w + 90) * fly - 32)
    const y = Math.round(
      (scene === peak ? 111 - 65 * fly : 76 - 40 * fly * fly) + wave(2 * fly) * 3,
    )
    const burn = 8 + Math.round(2 * wave(t * 50))
    glow(x - 3, y + 6, ice, 10, 0.55)
    for (let n = 0; n < 24; n++) {
      const exhaust = n / 24
      dot(
        x + 2 - n,
        y + 6 + Math.round(exhaust * 2 * wave(t * 12 + exhaust)),
        ice,
        0.55 * (1 - exhaust),
      )
      if (n < burn) {
        dot(x + 2 - n, y + 5, n < 5 ? white : ice, 0.94, 1, n < 5 ? 3 : 2)
      }
    }
    ship.forEach((row, j) => {
      for (let k = 0; k < row.length; k++) {
        const c = palette[row[k]]
        if (c) dot(x + k, y + j, c)
      }
    })
    if (wave(t * 9) > 0.78) glint(x + 4, y + 1, gold, 0.78)
  }

  // A flock crosses the sunset. Wing poses alternate at different times.
  for (let i = 0; i < 5; i++) {
    const flight = frac(t + 0.04)
    const x = scene.valley[0] + flight * 138 - i * 9
    const y =
      scene.valley[1] - 12 * Math.sin(flight * 3.7) + [0, 4, -4, 8, 2][i] + wave(3 * t + i / 6)
    const flap = Math.round(wave(t * 24 - i / 7))
    const a = Math.min(1, flight * 10, (1 - flight) * 12) * 0.9
    for (let j = -2; j <= 2; j++) dot(x + j, y + Math.abs(j) * flap * 0.7, "#321f54", a)
  }

  // City beacons, sunset and golden ripples. Keep the reflection on the lake.
  const [tower, top] = skyline
  glint(tower, top, gold, 0.58 + 0.42 * wave(5 * t), 3)
  for (let i = 0; i < 16; i++) {
    const x = tower - 61 + hash(i + 8) * 107
    const y = water[1] - 3 - hash(i + 4) * (scene === peak ? 7 : 3)
    dot(x, y, white, 0.5 + 0.48 * wave(i + t * 4), 2)
  }
  const [sun, line, edge, depth] = water
  for (let i = 0; i < 84; i++) {
    const [r, s, phase] = stars[i]
    const level = s * s
    const center = i % 3 ? sun : tower
    const x = center + (r - 0.5) * (35 + 64 * level) + wave(t * 2 + phase) * 6
    const y = line + level * depth
    if (x > edge && level > 0.45) continue
    const a = 0.5 + 0.5 * wave(phase + (3 + (i % 5)) * t)
    if (i % 14 === 1 && a > 0.75) glint(x, y, gold, (a - 0.75) * 4)
    else dot(x, y, i % 2 ? white : gold, a * 0.76, 1 + Math.round(phase * a * 10))
  }
  const [vx, vy] = scene.visor
  glint(vx, vy, "#ffc9e9", (0.5 + 0.5 * wave(3 * t)) ** 4, 3)
  glow(scene.laptop[0], scene.laptop[1], ice, 11, 0.19 + 0.14 * wave(6 * t))
  flowers.forEach(([x, y], i) =>
    glint(x, y, i % 2 ? gold : ice, 0.5 + 0.5 * wave(t * 4 + i * 0.3), 3),
  )
  for (let i = 0; i < 19; i++) {
    const [x, y] = flowers[i % flowers.length]
    const u = frac(i * 0.271 + t * (2 + (i % 2)))
    const fx = x + wave(t * 2 + i * 0.53) * 11 + hash(i) * 28 - 14,
      fy = y - u * (21 + hash(i) * 26)
    const a = Math.sin(Math.PI * u) ** 2
    glow(fx, fy, i % 2 ? gold : ice, 5, a * 0.6)
    dot(fx, fy, i % 2 ? "#fff898" : ice, a, 2, 2)
  }

  // An occasional tiny heart rises above the cat and dissolves.
  const beat = frac(t * 2 + 0.04) * 3.25
  if (beat < 1) {
    const opacity = Math.min(beat * 9, 1, (1 - beat) * 4)
    const x = cat[0] + Math.round(1.5 * wave(beat)) - 4,
      y = cat[1] - 9 * beat - 6
    const heart = ["01100110", "11111111", "11111111", "01111110", "00111100", "00011000"]
    heart.forEach((row, j) => {
      for (let k = 0; k < row.length; k++)
        if (row[k] === "1") {
          dot(x + k, y + j + 1, "#76144e", opacity)
          dot(x + k, y + j, k === 1 && j === 1 ? white : j < 2 ? "#ff9db6" : "#ff4279", opacity)
        }
    })
  }
  ctx.globalAlpha = 1
}
