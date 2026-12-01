/**
 * SEASONAL SCENES
 *
 * A quiet, layered landscape at the foot of the hero, one per season: misty
 * snow-capped mountains and pines in winter, blossom trees in spring, a low
 * sun over the sea in summer, amber trees in autumn, a moonlit night at
 * Halloween, a skyline with fireworks at New Year, sky lanterns at Chinese New
 * Year. Drawn in muted tones mixed from the theme's own colours, far layers
 * paler than near ones (atmospheric perspective), so the page reads as a place
 * at a glance without anything shouting.
 *
 * Everything is generated from a fixed seed per season, so a season always
 * looks the same.
 */

import { getRelativeLuminance, mixHex, normalizeHex } from '../../../utils/color'

export const SCENE_W = 1600
export const SCENE_H = 360
// Where the sea meets the sky in the summer scene (scene units)
export const SUMMER_SEA = 228

/* ── Small helpers ── */

function prng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const r1 = (v) => Math.round(v * 10) / 10

function heightAt(points, x) {
  let lo = 0
  let hi = points.length - 1
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (points[mid][0] <= x) lo = mid
    else hi = mid
  }
  const [x0, y0] = points[lo]
  const [x1, y1] = points[hi]
  const t = x1 === x0 ? 0 : (x - x0) / (x1 - x0)
  return y0 + (y1 - y0) * t
}

// Closed shape under a ridge line, down to the bottom of the scene
function landPath(points, smooth) {
  let d = `M${r1(points[0][0])} ${SCENE_H + 2}L${r1(points[0][0])} ${r1(points[0][1])}`
  if (smooth) {
    for (let i = 1; i < points.length - 1; i++) {
      const [x, y] = points[i]
      const [nx, ny] = points[i + 1]
      d += `Q${r1(x)} ${r1(y)} ${r1((x + nx) / 2)} ${r1((y + ny) / 2)}`
    }
    const [lx, ly] = points[points.length - 1]
    d += `L${r1(lx)} ${r1(ly)}`
  } else {
    for (let i = 1; i < points.length; i++) d += `L${r1(points[i][0])} ${r1(points[i][1])}`
  }
  return `${d}L${r1(points[points.length - 1][0])} ${SCENE_H + 2}Z`
}

/* ── Ridge lines ── */

function hills(rand, base, amp) {
  const waves = [
    [1.4 + rand() * 0.6, 0.58],
    [3.2 + rand() * 0.8, 0.28],
    [7 + rand() * 1.5, 0.14],
  ].map(([f, w]) => [(f / SCENE_W) * Math.PI * 2, w, rand() * Math.PI * 2])
  const points = []
  for (let x = -60; x <= SCENE_W + 60; x += 24) {
    let s = 0
    for (const [f, w, p] of waves) s += w * Math.sin(x * f + p)
    points.push([x, base - amp * (0.5 + 0.5 * s)])
  }
  return points
}

// Sharp ridges: alternating peaks and saddles refined by midpoint displacement
function mountains(rand, base, amp, roughness = 0.5) {
  let x = -80
  let up = rand() < 0.5
  let points = [[x, base - amp * 0.25]]
  while (x < SCENE_W + 80) {
    x += 110 + rand() * 190
    const h = up ? amp * (0.55 + rand() * 0.45) : amp * (0.08 + rand() * 0.3)
    points.push([x, base - h])
    up = !up
  }
  for (let pass = 0; pass < 4; pass++) {
    const next = [points[0]]
    for (let i = 1; i < points.length; i++) {
      const [x0, y0] = points[i - 1]
      const [x2, y2] = points[i]
      const span = x2 - x0
      const my = (y0 + y2) / 2 + (rand() - 0.5) * span * roughness * 0.32
      next.push([(x0 + x2) / 2, Math.min(base + 6, my)], [x2, y2])
    }
    points = next
  }
  return points
}

// Tall rounded peaks, like the karst hills of a Chinese ink-wash painting
function karst(rand, base, amp) {
  const peaks = Array.from({ length: 11 }, (_, k) => ({
    c: (k / 10) * SCENE_W + (rand() - 0.5) * 120,
    w: 46 + rand() * 70,
    h: amp * (0.3 + rand() * 0.7),
  }))
  const points = []
  for (let x = -60; x <= SCENE_W + 60; x += 12) {
    let y = amp * 0.08 * (0.5 + 0.5 * Math.sin(x / 140))
    for (const p of peaks) {
      const d = (x - p.c) / p.w
      y = Math.max(y, p.h * Math.exp(-d * d * 1.6))
    }
    points.push([x, base - y])
  }
  return points
}

function dunes(rand, base, amp) {
  const f = ((1.6 + rand() * 0.5) / SCENE_W) * Math.PI * 2
  const p = rand() * Math.PI * 2
  const g = ((4.2 + rand()) / SCENE_W) * Math.PI * 2
  const q = rand() * Math.PI * 2
  const points = []
  for (let x = -60; x <= SCENE_W + 60; x += 20) {
    // A skewed sine: long gentle windward slopes, short steeper lee sides
    const t = x * f + p
    const s = Math.sin(t + 0.55 * Math.sin(t)) * 0.75 + Math.sin(x * g + q) * 0.25
    points.push([x, base - amp * (0.5 + 0.5 * s)])
  }
  return points
}

function skyline(rand, base, low, high) {
  const blocks = []
  let x = -20
  while (x < SCENE_W + 20) {
    const w = 26 + rand() * 54
    // Taller towards the middle of the city
    const centre = 1 - Math.abs(x / SCENE_W - 0.55) * 1.3
    const h = low + (high - low) * Math.max(0.15, centre) * (0.45 + rand() * 0.55)
    blocks.push({ x, w, h, spire: rand() < 0.14 })
    x += w + (rand() < 0.25 ? rand() * 8 : 0)
  }
  let d = ''
  for (const b of blocks) {
    const top = base - b.h
    d += `M${r1(b.x)} ${SCENE_H + 2}L${r1(b.x)} ${r1(top)}L${r1(b.x + b.w)} ${r1(top)}L${r1(b.x + b.w)} ${SCENE_H + 2}Z`
    if (b.spire) d += `M${r1(b.x + b.w / 2 - 1.2)} ${r1(top)}L${r1(b.x + b.w / 2)} ${r1(top - 18 - rand() * 22)}L${r1(b.x + b.w / 2 + 1.2)} ${r1(top)}Z`
  }
  return { d, blocks }
}

/* ── Trees ── */

function pine(x, y, h) {
  const w = h * 0.52
  return (
    `M${r1(x - w / 2)} ${r1(y + 2)}L${r1(x)} ${r1(y - h * 0.62)}L${r1(x + w / 2)} ${r1(y + 2)}Z` +
    `M${r1(x - w * 0.36)} ${r1(y - h * 0.34)}L${r1(x)} ${r1(y - h)}L${r1(x + w * 0.36)} ${r1(y - h * 0.34)}Z`
  )
}

function roundTree(x, y, h, rand) {
  const r = h * 0.32
  const cy = y - h + r
  let d = `M${r1(x - 1.4)} ${r1(y + 2)}L${r1(x - 1.4)} ${r1(cy)}L${r1(x + 1.4)} ${r1(cy)}L${r1(x + 1.4)} ${r1(y + 2)}Z`
  const blob = (cx, cy2, rr) =>
    `M${r1(cx + rr)} ${r1(cy2)}A${r1(rr)} ${r1(rr)} 0 1 0 ${r1(cx - rr)} ${r1(cy2)}A${r1(rr)} ${r1(rr)} 0 1 0 ${r1(cx + rr)} ${r1(cy2)}Z`
  d += blob(x, cy, r)
  d += blob(x - r * 0.55, cy + r * 0.3, r * 0.72)
  d += blob(x + r * 0.6, cy + r * 0.25, r * (0.6 + rand() * 0.2))
  return d
}

function bareTree(x, y, h, rand) {
  const lean = (rand() - 0.5) * 8
  let d = `M${r1(x)} ${r1(y + 2)}Q${r1(x + lean)} ${r1(y - h * 0.5)} ${r1(x + lean * 1.4)} ${r1(y - h)}`
  for (let i = 0; i < 4; i++) {
    const at = 0.38 + i * 0.15
    const bx = x + lean * at * 1.2
    const by = y - h * at
    const side = i % 2 === 0 ? -1 : 1
    const len = h * (0.42 - i * 0.06)
    d += `M${r1(bx)} ${r1(by)}Q${r1(bx + side * len * 0.5)} ${r1(by - len * 0.2)} ${r1(bx + side * len)} ${r1(by - len * 0.55)}`
  }
  return d
}

// Trees placed along a ridge, in loose clusters
function forest(rand, points, kind, { from = 0, to = SCENE_W, min = 18, max = 42, gap = [10, 34], cluster = 0.7 }) {
  const trees = []
  let x = from + rand() * 40
  while (x < to) {
    if (rand() < cluster) {
      const y = heightAt(points, x)
      const h = min + rand() * (max - min)
      trees.push({ x, y, h })
      x += gap[0] + rand() * (gap[1] - gap[0])
    } else {
      x += 60 + rand() * 140
    }
  }
  return trees.map((t) => ({
    ...t,
    d: kind === 'pine' ? pine(t.x, t.y, t.h) : kind === 'bare' ? bareTree(t.x, t.y, t.h, rand) : roundTree(t.x, t.y, t.h, rand),
  }))
}

/* ── Seasons ── */

// What each season's place is made of
const SEASON_SCENES = {
  winter: { sky: 'aurora', land: [['mountains', 300, 220, 0.55], ['mountains', 322, 150, 0.5], ['hills', 338, 64]], trees: 'pine', snow: true },
  christmas: { sky: 'warm', land: [['mountains', 304, 200, 0.5], ['hills', 326, 96], ['hills', 340, 58]], trees: 'pine', snow: true, lights: true },
  spring: { sky: 'morning', land: [['hills', 300, 130], ['hills', 324, 96], ['hills', 340, 60]], trees: 'blossom' },
  easter: { sky: 'morning', land: [['hills', 302, 120], ['hills', 326, 86], ['hills', 342, 52]], trees: 'blossom' },
  summer: { sky: 'sun', land: [['sea', SUMMER_SEA], ['dunes', 346, 46], ['dunes', 356, 26]] },
  autumn: { sky: 'haze', land: [['hills', 296, 140], ['hills', 324, 100], ['hills', 340, 62]], trees: 'round' },
  fall: { sky: 'haze', land: [['hills', 296, 140], ['hills', 324, 100], ['hills', 340, 62]], trees: 'round' },
  thanksgiving: { sky: 'haze', land: [['hills', 300, 120], ['hills', 326, 86], ['hills', 342, 54]], trees: 'round', fields: true },
  halloween: { sky: 'moon', land: [['hills', 300, 150], ['hills', 326, 104], ['hills', 342, 60]], trees: 'bare', stars: true },
  valentine: { sky: 'dusk', land: [['hills', 300, 120], ['hills', 324, 90], ['hills', 340, 56]], trees: 'round' },
  new_year: { sky: 'fireworks', land: [['city', 316, 70, 210], ['city', 344, 40, 120]], stars: true, windows: true },
  newyear: { sky: 'fireworks', land: [['city', 316, 70, 210], ['city', 344, 40, 120]], stars: true, windows: true },
  cny: { sky: 'lanterns', land: [['karst', 296, 230], ['karst', 324, 140], ['hills', 342, 50]] },
  default: { sky: 'none', land: [['hills', 312, 90], ['hills', 334, 64], ['hills', 348, 40]] },
}

// The colour of each season's land, blended with the theme's own tone
const LAND_HUES = {
  spring: '#7d9e74',
  easter: '#93a882',
  autumn: '#a8743e',
  fall: '#a8743e',
  thanksgiving: '#a88a4e',
  valentine: '#b07a88',
  cny: '#6d7e8c',
}
const SEA = '#4f8a99'
const SAND = '#d4b386'

// Depth of each layer: how far it shifts with the pointer and on scroll
const DEPTHS = [0.18, 0.4, 0.7]

/**
 * Everything needed to draw a season's scene in a theme's colours.
 * Light themes get pale far layers deepening towards the front; night themes
 * get hazy far hills and near-black foregrounds.
 */
export function buildScene(season, colors = {}) {
  const spec = SEASON_SCENES[season] || SEASON_SCENES.default
  const bg = normalizeHex(colors.background, '#ffffff')
  const accent = normalizeHex(colors.accent, '#6b7b8c')
  const primary = normalizeHex(colors.primary, accent)
  const dark = (getRelativeLuminance(bg) ?? 1) < 0.2
  const rand = prng([...season].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261))

  // A muted signature tone for the land: the theme's primary softened, then
  // pulled towards the season's own land colour (sage, amber, rose, ink-wash)
  const baseInk = mixHex(primary, 0.55, mixHex(accent, 0.4, '#7d8894'))
  const ink = LAND_HUES[season] ? mixHex(LAND_HUES[season], 0.72, baseInk) : baseInk
  const tones = dark ? [0.12, 0.3, 0.5] : [0.15, 0.26, 0.38]
  const fillFor = (i, kind) => {
    if (!dark && kind === 'sea') return mixHex(SEA, 0.3, bg)
    if (!dark && kind === 'dunes') return mixHex(SAND, i === 1 ? 0.42 : 0.6, bg)
    return dark
      ? i === 0
        ? mixHex('#ffffff', 0.06, mixHex(accent, 0.06, bg))
        : mixHex('#000000', tones[i], bg)
      : mixHex(ink, tones[i], bg)
  }

  // The horizon's tint, which the base of every layer fades towards (mist)
  const horizonTint = {
    aurora: mixHex(accent, 0.1, bg),
    warm: mixHex('#e7c27a', 0.14, bg),
    morning: mixHex(accent, 0.1, bg),
    sun: mixHex(accent, 0.18, bg),
    haze: mixHex(accent, 0.15, bg),
    moon: mixHex(accent, 0.16, bg),
    dusk: mixHex(accent, 0.16, bg),
    fireworks: mixHex(accent, 0.12, bg),
    lanterns: mixHex(accent, 0.16, bg),
    none: bg,
  }[spec.sky] || bg

  const layers = spec.land.map(([kind, base, a, b], i) => {
    const fill = fillFor(i, kind)
    const layer = {
      depth: DEPTHS[i] ?? 0.7,
      fill,
      // Darker along the ridge, misting out towards its base
      gradient: { top: fill, bottom: mixHex(fill, dark ? 0.8 : 0.55, horizonTint), y1: base - (a || 0) },
      shapes: [],
    }
    if (kind === 'sea') {
      layer.sea = { horizon: base }
      layer.gradient = { top: mixHex(SEA, dark ? 0.2 : 0.22, bg), bottom: mixHex(SEA, dark ? 0.35 : 0.36, bg), y1: base }
      layer.shapes.push({ d: `M-60 ${base}L${SCENE_W + 60} ${base}L${SCENE_W + 60} ${SCENE_H + 2}L-60 ${SCENE_H + 2}Z` })
      return layer
    }
    if (kind === 'city') {
      const { d, blocks } = skyline(rand, base, a, b)
      layer.gradient.y1 = base - b
      layer.shapes.push({ d })
      if (spec.windows) {
        layer.windows = []
        for (const block of blocks) {
          for (let wy = base - block.h + 10; wy < base - 8; wy += 13) {
            for (let wx = block.x + 6; wx < block.x + block.w - 6; wx += 10) {
              if (rand() < 0.16) layer.windows.push([r1(wx), r1(wy)])
            }
          }
        }
      }
      return layer
    }
    const points =
      kind === 'mountains'
        ? mountains(rand, base, a, b)
        : kind === 'karst'
          ? karst(rand, base, a)
          : kind === 'dunes'
            ? dunes(rand, base, a)
            : hills(rand, base, a)
    layer.ridge = points
    layer.gradient.y1 = Math.min(...points.map((p) => p[1]))
    layer.shapes.push({ d: landPath(points, kind !== 'mountains') })

    // Snow on the peaks: the same ridge, clipped above a ragged snow line
    if (spec.snow && kind === 'mountains') {
      const top = Math.min(...points.map((p) => p[1]))
      const line = top + (base - top) * (i === 0 ? 0.42 : 0.32)
      let clip = `M-80 -10L${SCENE_W + 80} -10`
      for (let x = SCENE_W + 80; x >= -80; x -= 26) clip += `L${x} ${r1(line + (rand() - 0.5) * 22)}`
      layer.snow = { clip: `${clip}Z`, d: landPath(points, false), fill: mixHex('#ffffff', dark ? 0.5 : 0.82, bg) }
    }

    // Trees on the middle and front layers
    if (spec.trees && i > 0) {
      const kindOfTree = spec.trees === 'blossom' ? 'round' : spec.trees
      const trees = forest(rand, points, kindOfTree, {
        min: i === 1 ? 14 : 24,
        max: i === 1 ? 30 : 52,
        gap: kindOfTree === 'pine' ? [8, 22] : [18, 46],
        cluster: kindOfTree === 'pine' ? 0.72 : 0.55,
      })
      const treeTone = dark ? mixHex('#000000', tones[i] + 0.12, bg) : mixHex(ink, tones[i] + 0.1, bg)
      const canopy = (k) => {
        if (spec.trees === 'blossom') return mixHex(accent, [0.42, 0.3, 0.52][k % 3], bg)
        if (spec.trees === 'round' && season !== 'valentine' && season !== 'cny') {
          return mixHex([accent, mixHex(accent, 0.5, '#b8862b'), mixHex(accent, 0.5, primary)][k % 3], i === 1 ? 0.38 : 0.55, bg)
        }
        return treeTone
      }
      layer.trees = trees.map((t, k) => ({
        d: t.d,
        fill: spec.trees === 'bare' ? 'none' : canopy(k),
        stroke: spec.trees === 'bare' ? treeTone : null,
      }))
      if (spec.lights && i === 2) {
        layer.lights = trees.filter((_, k) => k % 2 === 0).map((t) => [r1(t.x + (rand() - 0.5) * t.h * 0.3), r1(t.y - t.h * (0.3 + rand() * 0.4))])
      }
    }

    // Halloween: five jack-o'-lanterns on the front hills, dark until the
    // visitor's light finds them (kept to the middle so phones show them all,
    // clear of the pause button in the bottom-left corner)
    if (spec.sky === 'moon' && i === 2) {
      layer.pumpkins = [0.37, 0.435, 0.5, 0.565, 0.63].map((f) => {
        const x = f * SCENE_W
        return [r1(x), r1(heightAt(points, x))]
      })
    }

    // Field rows on the front hills
    if (spec.fields && i === 2) {
      let d = ''
      for (let x = -40; x < SCENE_W + 40; x += 28) {
        const y = heightAt(points, x)
        d += `M${r1(x)} ${r1(y + 6)}L${r1(x + 40)} ${SCENE_H + 2}`
      }
      layer.rows = { d, stroke: mixHex(ink, tones[i] + 0.08, bg) }
    }
    return layer
  })

  return {
    season,
    dark,
    sky: spec.sky,
    horizon: horizonTint,
    stars: Boolean(spec.stars),
    accent,
    sun: spec.sky === 'sun' ? { fill: mixHex(accent, 0.46, bg), glow: mixHex(accent, 0.62, bg) } : null,
    moon: spec.sky === 'moon' ? { fill: mixHex('#f4ead6', dark ? 0.86 : 0.5, bg), glow: mixHex('#f4ead6', 0.22, bg) } : null,
    // The harvest moon of autumn and Thanksgiving: full, low and warm
    harvestMoon: spec.sky === 'haze' ? { fill: mixHex('#f3d39a', dark ? 0.8 : 0.62, bg), glow: mixHex('#f3d39a', 0.3, bg) } : null,
    aurora: spec.sky === 'aurora' ? [mixHex(accent, 0.6, '#7ec8c2'), mixHex(accent, 0.55, '#9b8fd6')] : null,
    lightColor: mixHex('#ffd27a', dark ? 0.9 : 0.75, bg),
    layers,
  }
}

export function hasScene(season) {
  return Boolean(SEASON_SCENES[season])
}
