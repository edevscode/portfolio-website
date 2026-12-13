/**
 * PARTICLE EFFECT ENGINE
 *
 * Canvas particles for every seasonal theme: snow, leaves, petals, hearts,
 * confetti, stars, fireflies and embers. Every particle sits at a depth: far
 * ones are small, faint and slow, near ones larger and quicker.
 *
 * - Motion is time-based (same speed at 60 Hz and 120 Hz): snow drifts down
 *   with a gentle sway and a changing breeze, leaves and petals tumble, hearts
 *   float down, stars twinkle, fireflies wander and blink, embers rise.
 * - The visitor's pointer (or finger) stirs the air: moving it pushes the
 *   particles along like a gust, and fireflies gather around a resting cursor.
 * - Things settle. Elements marked `data-seasonal-surface` collect what lands
 *   on their top edge: snow builds a small drift, leaves, petals, hearts and
 *   confetti come to rest there. A quick swipe across sends them flying.
 * - The nearest particles pass in front of the content on the first screen,
 *   like snow close to a camera; the rest stay behind the content.
 * - Sharp on high-density screens, fewer particles on small screens, calmer
 *   once the visitor scrolls into the content, and fully stopped while paused.
 *
 * @example
 * <ParticleEffect type="snowflakes" colors={['#4da6ff']} />
 */

import React, { useEffect, useRef } from 'react'
import { hexToRgb } from '../../../utils/color'
import { particleMotion } from '../config/effects'

const MAX_DPR = 2
const TAU = Math.PI * 2
const READING_STRENGTH = 0.55 // strength once the visitor is past the first screen

// Screen area (px²) per particle, and the most there can be, for each motion
const DENSITY = {
  fall: { area: 21000, max: 64, min: 14 },
  tumble: { area: 56000, max: 24, min: 7 },
  float: { area: 70000, max: 18, min: 6 },
  twinkle: { area: 30000, max: 46, min: 12 },
  wander: { area: 42000, max: 34, min: 10 },
  rise: { area: 30000, max: 46, min: 12 },
}

// Depth bands (z runs from 0.3, far, to 1, right in front of the viewer)
const LANDING_Z = 0.45 // from here to NEAR_Z, particles are level with the page and can land on it
const NEAR_Z = 0.82 // nearer: snow crystals and soft flakes
const FRONT_Z = 0.92 // nearer still: in front of the content, first screen only
const HAS_FRONT = new Set(['fall', 'tumble', 'float', 'rise'])

// The visitor's breeze
const WIND_RADIUS = 170
const WIND_GAIN = 3.4
const WIND_DRAG = 1.7
const WIND_MAX = 560

// Fireflies drift towards a cursor within this distance and circle it
const GATHER_RADIUS = 260

// Settling on surfaces
const SURFACE_SELECTOR = '[data-seasonal-surface]'
const CAP_STEP = 3 // px between height samples of a snow drift
const CAP_PAD_X = 14 // horizontal glow/overhang room inside each cap canvas
const CAP_PAD_TOP = 26 // headroom above element top for peak drift + glow
const BLOW_SPEED = 220 // px/s a swipe needs to blow things off

// How high a resting piece sits above the edge, as a share of its size
const REST_LIFT = { leaves: 0.4, petals: 0.36, confetti: 0.42, hearts: 0.55 }

const rand = (min, max) => min + Math.random() * (max - min)
const lerp = (a, b, t) => a + (b - a) * t
const clamp = (v, min, max) => Math.max(min, Math.min(max, v))

/**
 * Soft round sprite in one colour, drawn once and stamped for every particle.
 * `falloff` is where the edge starts to fade (0 = all blur, 1 = hard edge).
 */
function makeSprite(hex, falloff) {
  const size = 64
  const sprite = document.createElement('canvas')
  sprite.width = size
  sprite.height = size
  const g = sprite.getContext('2d')
  const [r, gr, b] = hexToRgb(hex) || [255, 255, 255]
  const gradient = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  gradient.addColorStop(0, `rgba(${r},${gr},${b},1)`)
  gradient.addColorStop(falloff, `rgba(${r},${gr},${b},0.85)`)
  gradient.addColorStop(1, `rgba(${r},${gr},${b},0)`)
  g.fillStyle = gradient
  g.fillRect(0, 0, size, size)
  return sprite
}

function createParticle(motion, shape, width, height, colorCount, anywhere, allowFront = true) {
  // A few more far particles than near ones
  const z = 0.3 + 0.7 * Math.pow(Math.random(), 1.25)
  const near = (z - FRONT_Z) / (1 - FRONT_Z)
  const p = {
    z,
    x: rand(-20, width + 20),
    y: 0,
    wx: 0, // gusts from the visitor's pointer
    wy: 0,
    color: Math.floor(Math.random() * colorCount),
    phase: rand(0, TAU),
    rot: rand(0, TAU),
    age: 0,
    front: allowFront && HAS_FRONT.has(motion) && z > FRONT_Z,
  }

  switch (motion) {
    case 'twinkle':
      p.y = rand(0, height)
      p.r = lerp(1.1, 4.2, z * z)
      p.vy = -lerp(2, 7, z)
      p.swayAmp = rand(3, 9)
      p.swayFreq = rand(0.15, 0.4)
      p.alpha = lerp(0.45, 0.95, z)
      p.twinkle = rand(0.7, 1.9)
      p.sparkle = z > 0.58
      p.life = rand(7, 15)
      return p

    case 'wander':
      p.x = rand(0, width)
      p.y = rand(0, height)
      p.r = lerp(1.3, 3.1, z)
      p.speed = lerp(10, 26, z)
      p.heading = rand(0, TAU)
      p.alpha = lerp(0.6, 1, z)
      p.blink = rand(0.18, 0.45) // pulses per second
      p.life = rand(12, 24)
      return p

    case 'rise':
      p.r = p.front ? lerp(6, 11, near) : lerp(1.4, 3.6, z)
      p.vy = p.front ? -lerp(60, 85, near) : -lerp(16, 52, z)
      p.swayAmp = lerp(8, 26, z)
      p.swayFreq = rand(0.5, 1.3)
      p.alpha = p.front ? 0.35 : lerp(0.55, 1, z)
      p.flicker = rand(4, 10)
      p.life = rand(6, 12)
      p.y = anywhere ? rand(0, height) : height + rand(10, 80)
      return p

    case 'tumble': {
      const sizes = { leaves: [4.5, 10], petals: [3.2, 6.5], confetti: [2.6, 5] }
      const [small, large] = sizes[shape] || sizes.leaves
      p.r = p.front ? large * lerp(1.7, 2.3, near) : lerp(small, large, z)
      p.vy = p.front ? lerp(80, 100, near) : lerp(26, 66, z)
      p.swayAmp = lerp(16, 46, z)
      p.swayFreq = rand(0.35, 0.85)
      p.spin = rand(-1.3, 1.3)
      p.flip = rand(0, TAU)
      p.flipSpeed = rand(1.1, 3)
      p.alpha = p.front ? 0.5 : lerp(0.45, 0.85, z)
      p.lands = !p.front && z >= LANDING_Z
      break
    }

    case 'float':
      p.r = p.front ? lerp(14, 18, near) : lerp(4, 9, z)
      p.vy = p.front ? lerp(44, 56, near) : lerp(10, 28, z)
      p.swayAmp = lerp(10, 26, z)
      p.swayFreq = rand(0.3, 0.6)
      p.spin = rand(-0.4, 0.4)
      p.alpha = p.front ? 0.45 : lerp(0.35, 0.7, z)
      p.lands = !p.front && z >= LANDING_Z
      break

    default:
      // Snow
      p.vy = lerp(16, 48, z)
      p.swayAmp = lerp(6, 22, z)
      p.swayFreq = rand(0.35, 0.9)
      p.spin = rand(-0.5, 0.5)
      p.alpha = lerp(0.5, 0.9, z)
      p.star = shape === 'snow-and-stars' && Math.random() < 0.25
      // Flakes take the snow colour; stars the last colour (gold)
      p.color = p.star ? colorCount - 1 : 0
      if (p.front) {
        // Right in front of the viewer: big, out of focus, quick
        p.star = false
        p.r = lerp(7, 13, near)
        p.vy = lerp(58, 78, near)
        p.swayAmp = lerp(26, 38, near)
        p.alpha = 0.4
      } else if (z > NEAR_Z) {
        const t = (z - NEAR_Z) / (FRONT_Z - NEAR_Z)
        p.crystal = !p.star && Math.random() < 0.65
        p.r = p.crystal ? lerp(5, 8, t) : lerp(5.5, 8, t)
        if (!p.crystal && !p.star) p.alpha *= 0.5
      } else {
        p.r = lerp(1.5, 3.6, (z - 0.3) / (NEAR_Z - 0.3))
        p.lands = z >= LANDING_Z && !p.star
      }
  }

  // Start scattered over the screen on first load, otherwise just above it
  p.y = anywhere ? rand(-p.r, height + p.r) : -p.r * 3 - rand(0, 60)
  return p
}

/* ── Shapes ── */

function strokeCrystal(ctx, r) {
  ctx.beginPath()
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3
    const ux = Math.cos(a)
    const uy = Math.sin(a)
    ctx.moveTo(0, 0)
    ctx.lineTo(ux * r, uy * r)
    // One pair of side branches, pointing towards the tip
    const bx = ux * r * 0.55
    const by = uy * r * 0.55
    for (const side of [-1, 1]) {
      const b = a + side * (Math.PI / 4)
      ctx.moveTo(bx, by)
      ctx.lineTo(bx + Math.cos(b) * r * 0.34, by + Math.sin(b) * r * 0.34)
    }
  }
  ctx.stroke()
}

function fillSparkle(ctx, r) {
  // Four-pointed star with concave sides
  const w = r * 0.28
  ctx.beginPath()
  ctx.moveTo(0, -r)
  ctx.quadraticCurveTo(w, -w, r, 0)
  ctx.quadraticCurveTo(w, w, 0, r)
  ctx.quadraticCurveTo(-w, w, -r, 0)
  ctx.quadraticCurveTo(-w, -w, 0, -r)
  ctx.fill()
}

function fillStar(ctx, r) {
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? r : r / 2
    const a = (i * Math.PI) / 5 - Math.PI / 2
    if (i === 0) ctx.moveTo(Math.cos(a) * radius, Math.sin(a) * radius)
    else ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius)
  }
  ctx.closePath()
  ctx.fill()
}

function fillLeaf(ctx, r) {
  ctx.beginPath()
  ctx.moveTo(0, -r)
  ctx.bezierCurveTo(r * 0.85, -r * 0.45, r * 0.6, r * 0.55, 0, r)
  ctx.bezierCurveTo(-r * 0.6, r * 0.55, -r * 0.85, -r * 0.45, 0, -r)
  ctx.fill()
  // Light centre vein
  ctx.save()
  ctx.globalAlpha *= 0.45
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 0.8
  ctx.beginPath()
  ctx.moveTo(0, -r * 0.75)
  ctx.lineTo(0, r * 0.95)
  ctx.stroke()
  ctx.restore()
}

function fillPetal(ctx, r) {
  // Cherry-blossom petal: rounded, with a small notch at the tip
  ctx.beginPath()
  ctx.moveTo(0, r)
  ctx.bezierCurveTo(-r * 0.75, r * 0.45, -r * 0.62, -r * 0.7, -r * 0.16, -r)
  ctx.lineTo(0, -r * 0.8)
  ctx.lineTo(r * 0.16, -r)
  ctx.bezierCurveTo(r * 0.62, -r * 0.7, r * 0.75, r * 0.45, 0, r)
  ctx.fill()
}

function fillHeart(ctx, r) {
  ctx.beginPath()
  ctx.moveTo(0, r * 0.35)
  ctx.bezierCurveTo(-r, -r * 0.35, -r * 0.5, -r, 0, -r * 0.45)
  ctx.bezierCurveTo(r * 0.5, -r, r, -r * 0.35, 0, r * 0.35)
  ctx.fill()
}

// One piece of a tumbling or floating shape, centred on 0,0
function fillPiece(ctx, type, r) {
  if (type === 'confetti') ctx.fillRect(-r * 0.8, -r * 0.45, r * 1.6, r * 0.9)
  else if (type === 'petals') fillPetal(ctx, r)
  else if (type === 'hearts') fillHeart(ctx, r)
  else if (type === 'pumpkins') {
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, TAU)
    ctx.fill()
  } else fillLeaf(ctx, r)
}

/* ── Surfaces things settle on ── */

/**
 * The top edge of one element. How much it can hold at each point depends on
 * how flat its outline is there, so things settle on the flat top of a card or
 * the upper part of a round photo, and slide off rounded corners.
 *
 * Snow ('drift') builds up as a height profile; leaves, petals, hearts and
 * confetti ('pile') come to rest as separate pieces.
 */
class Surface {
  constructor(el, mode, colorCount, host) {
    this.el = el
    this.mode = mode
    this.colorCount = colorCount
    this.revealEl = el.closest('.pv-reveal')
    this.wasHidden = Boolean(this.revealEl && !this.revealEl.classList.contains('pv-reveal--visible'))
    this.revealUntil = 0
    this.revealOpacity = null
    this.lastOpacity = ''
    this.width = -1
    this.dpr = 0
    this.visible = false
    this.shouldShow = false
    this.shown = false
    this.dirty = false
    this.settling = false
    this.pieces = []
    this.padX = CAP_PAD_X
    this.padTop = CAP_PAD_TOP
    this.canvasW = 0
    this.canvasH = 0
    this.lastDocX = Number.NaN
    this.lastDocY = Number.NaN
    this.pendingRadiusRaw = null

    this.canvas = document.createElement('canvas')
    this.canvas.className = 'seasonal-surface-cap'
    this.canvas.style.display = 'none'
    this.ctx = this.canvas.getContext('2d')
    host.appendChild(this.canvas)
  }

  // Read-only layout pass (batched before DOM writes to prevent reflow thrashing)
  readLayout(viewportHeight, dpr, now) {
    const rect = this.el.getBoundingClientRect()
    this.rect = rect
    const hiddenByReveal = Boolean(this.revealEl && !this.revealEl.classList.contains('pv-reveal--visible'))
    const hasBox = rect.width >= 24 && rect.height >= 12
    this.shouldShow = !hiddenByReveal && hasBox
    this.visible = this.shouldShow && rect.bottom > -40 && rect.top < viewportHeight + 40

    if (hiddenByReveal) {
      this.wasHidden = true
      this.revealOpacity = null
      this.pendingRadiusRaw = null
      return
    }

    if (this.wasHidden) {
      this.wasHidden = false
      this.revealUntil = now + 950
    }

    if (now < this.revealUntil) {
      const elOp = parseFloat(window.getComputedStyle(this.el).opacity)
      const revOp = this.revealEl ? parseFloat(window.getComputedStyle(this.revealEl).opacity) : 1
      this.revealOpacity = (Number.isFinite(elOp) ? elOp : 1) * (Number.isFinite(revOp) ? revOp : 1)
    } else {
      this.revealOpacity = null
    }

    if (this.shouldShow && (Math.abs(rect.width - this.width) > 0.5 || dpr !== this.dpr)) {
      this.pendingRadiusRaw = window.getComputedStyle(this.el).borderTopLeftRadius || '0'
    } else {
      this.pendingRadiusRaw = null
    }
  }

  // Write pass: keeps each cap canvas positioned in document space so hardware
  // scrolling moves cards and snow caps together with zero lag
  syncElement(layerRect, dpr) {
    if (!this.shouldShow) {
      if (this.shown) {
        this.canvas.style.display = 'none'
        this.shown = false
      }
      return
    }

    if (!this.shown) {
      this.canvas.style.display = 'block'
      this.shown = true
    }

    if (this.pendingRadiusRaw !== null) {
      this.build(this.rect, dpr, this.pendingRadiusRaw)
      this.pendingRadiusRaw = null
    }

    const docX = Math.round((this.rect.left - layerRect.left - this.padX) * dpr) / dpr
    const docY = Math.round((this.rect.top - layerRect.top - this.padTop) * dpr) / dpr
    if (Math.abs(docX - this.lastDocX) > 0.25 || Math.abs(docY - this.lastDocY) > 0.25 || Number.isNaN(this.lastDocX)) {
      this.lastDocX = docX
      this.lastDocY = docY
      this.canvas.style.transform = `translate(${docX}px, ${docY}px)`
    }

    const nextOpacity = this.revealOpacity === null ? '' : this.revealOpacity.toFixed(2)
    if (nextOpacity !== this.lastOpacity) {
      this.lastOpacity = nextOpacity
      this.canvas.style.opacity = nextOpacity
    }
  }

  build(rect, dpr, rawRadius = '0') {
    const raw = rawRadius || '0'
    let radius = parseFloat(raw) || 0
    if (raw.trim().endsWith('%')) radius = (radius / 100) * rect.width
    this.radius = radius >= Math.min(rect.width, rect.height) / 2 - 1 ? rect.width / 2 : Math.min(radius, rect.width / 2)
    this.width = rect.width
    this.dpr = dpr

    const n = Math.max(3, Math.round(rect.width / CAP_STEP) + 1)
    this.step = rect.width / (n - 1)
    this.base = new Float32Array(n) // outline, in px below the element's top
    this.limit = new Float32Array(n) // how much each point can hold
    this.h = new Float32Array(n)
    this.tmp = new Float32Array(n)
    // A round photo shows only a short arc of snow, so it may pile a little higher
    const maxHeight = clamp(rect.width * (this.radius >= rect.width / 2 ? 0.06 : 0.04), 6, 16)

    for (let i = 0; i < n; i++) this.base[i] = this.outline(i * this.step)
    for (let i = 0; i < n; i++) {
      const before = this.base[Math.max(0, i - 1)]
      const after = this.base[Math.min(n - 1, i + 1)]
      const slope = Math.abs(after - before) / (2 * this.step)
      this.limit[i] = slope >= 0.8 ? 0 : maxHeight * Math.pow(1 - (slope / 0.8) ** 2, 0.7)
    }

    // Round off both ends of a drift
    let a = 0
    while (a < n && this.limit[a] < 0.05) a++
    let b = n - 1
    while (b > a && this.limit[b] < 0.05) b--
    this.first = a
    this.last = b
    const taper = Math.min(14, rect.width * 0.08)
    let maxBase = 0
    for (let i = a; i <= b; i++) {
      const d = Math.min(i - a, b - i) * this.step
      if (d < taper) this.limit[i] *= Math.pow(Math.sin(((d / taper) * Math.PI) / 2), 0.8)
      if (this.base[i] > maxBase) maxBase = this.base[i]
    }

    // Size the element's own compact cap canvas to fit rounded arcs + glow cleanly
    this.canvasW = Math.ceil(rect.width) + this.padX * 2
    this.canvasH = this.padTop + Math.ceil(maxBase) + 14
    this.canvas.width = Math.round(this.canvasW * dpr)
    this.canvas.height = Math.round(this.canvasH * dpr)
    this.canvas.style.width = `${this.canvasW}px`
    this.canvas.style.height = `${this.canvasH}px`
    if (this.ctx) this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    // It has been falling for a while already: start with an uneven cover,
    // a few soft mounds rather than an even band
    if (this.mode === 'drift') {
      const p1 = rand(0, TAU)
      const p2 = rand(0, TAU)
      const p3 = rand(0, TAU)
      for (let i = 0; i < n; i++) {
        const x = i * this.step
        const mounds = 0.6 + 0.18 * Math.sin(x / 23 + p1) + 0.12 * Math.sin(x / 9.5 + p2) + 0.1 * Math.sin(x / 47 + p3)
        this.h[i] = this.limit[i] * clamp(mounds, 0.22, 1)
      }
      this.settling = true
    } else {
      const span = Math.max(0, (b - a) * this.step)
      this.capacity = Math.max(2, Math.round(span / 26))
      this.pieces = []
      const start = Math.round(this.capacity * 0.45)
      for (let k = 0; k < start; k++) {
        this.addPiece(a * this.step + rand(0.08, 0.92) * span, { r: null, color: Math.floor(Math.random() * this.colorCount) }, 1)
      }
    }
    this.dirty = true
  }

  outline(x) {
    const r = this.radius
    let dx
    if (x < r) dx = r - x
    else if (x > this.width - r) dx = x - (this.width - r)
    else return 0
    return r - Math.sqrt(Math.max(0, r * r - dx * dx))
  }

  index(localX) {
    return clamp(Math.round(localX / this.step), 0, this.h.length - 1)
  }

  surfaceY(i) {
    return this.rect.top + this.base[i] - (this.mode === 'drift' ? this.h[i] : 0)
  }

  /* Drift */

  deposit(localX, area) {
    const sigma = 11
    const peak = area / (sigma * 2.5066)
    const from = Math.max(0, Math.floor((localX - 3 * sigma) / this.step))
    const to = Math.min(this.h.length - 1, Math.ceil((localX + 3 * sigma) / this.step))
    for (let i = from; i <= to; i++) {
      const d = i * this.step - localX
      this.h[i] = Math.min(this.limit[i], this.h[i] + peak * Math.exp(-(d * d) / (2 * sigma * sigma)))
    }
    this.dirty = true
    this.settling = true
  }

  // Fresh snow evens out: neighbouring points share height, and whatever
  // ends up past what a point can hold slides off
  settle(dt) {
    const { h, tmp, limit } = this
    const k = Math.min(0.45, 2.5 * dt) / 2
    tmp.set(h)
    let maxDelta = 0
    for (let i = 0; i < h.length - 1; i++) {
      if (limit[i] < 0.05 || limit[i + 1] < 0.05) continue
      const flow = k * (h[i] - h[i + 1])
      tmp[i] -= flow
      tmp[i + 1] += flow
    }
    for (let i = 0; i < h.length; i++) {
      const next = clamp(tmp[i], 0, limit[i])
      const diff = Math.abs(next - h[i])
      if (diff > maxDelta) maxDelta = diff
      h[i] = next
    }
    if (maxDelta > 0.004) this.dirty = true
    else this.settling = false
  }

  /* Pile */

  addPiece(localX, p, startAge = 0) {
    // Drawn a little larger than in flight, so they read clearly at rest
    this.pieces.push({
      lx: localX,
      r: (p.r ?? rand(5, 8.5)) * 1.15,
      color: p.color,
      tilt: rand(-0.35, 0.35),
      squash: rand(0.78, 1) * (Math.random() < 0.5 ? -1 : 1),
      age: startAge,
      leaving: 0,
    })
    // Full: the oldest piece fades away
    const resting = this.pieces.filter((q) => !q.leaving)
    if (resting.length > this.capacity) resting[0].leaving = 0.001
    this.dirty = true
  }

  /* Both */

  // A quick swipe across the top edge sends what settled there flying
  blow(px, py, speed, launch) {
    const { left, right, top } = this.rect
    if (px < left - 12 || px > right + 12) return
    const localX = clamp(px - left, 0, this.width)
    const surface = this.surfaceY(this.index(localX))
    if (py < surface - 40 || py > top + 14) return

    const strength = Math.min(1, (speed - BLOW_SPEED) / 1100)
    const reach = this.mode === 'drift' ? 26 : 32

    if (this.mode === 'pile') {
      let blew = false
      this.pieces = this.pieces.filter((q) => {
        if (q.leaving || Math.abs(q.lx - localX) > reach) return true
        launch(left + q.lx, top + this.base[this.index(q.lx)] - q.r * 0.5, q)
        blew = true
        return false
      })
      if (blew) this.dirty = true
      return
    }

    let removed = 0
    const from = Math.max(0, Math.floor((localX - reach) / this.step))
    const to = Math.min(this.h.length - 1, Math.ceil((localX + reach) / this.step))
    for (let i = from; i <= to; i++) {
      const f = 1 - Math.abs(i * this.step - localX) / reach
      if (f <= 0) continue
      const take = this.h[i] * strength * f * 0.55
      this.h[i] -= take
      removed += take * this.step
    }
    if (removed > 0) {
      this.dirty = true
      this.settling = true
    }
    const puffs = Math.min(5, Math.floor(removed / 20))
    for (let k = 0; k < puffs; k++) launch(px + rand(-reach, reach) * 0.7, surface - rand(0, 4), null)
  }

  update(dt) {
    if (this.mode === 'drift') {
      if (this.settling) this.settle(dt)
      return
    }
    let animating = false
    for (const q of this.pieces) {
      const wasFadingIn = q.age < 0.36
      q.age += dt
      if (wasFadingIn || q.leaving) animating = true
      if (q.leaving) q.leaving += dt
    }
    if (this.pieces.some((q) => q.leaving > 1)) {
      this.pieces = this.pieces.filter((q) => q.leaving <= 1)
      animating = true
    }
    if (animating) this.dirty = true
  }

  draw(capStyle, type, palette) {
    if (!this.dirty || !this.ctx || !this.canvasW || !this.canvasH) return
    this.dirty = false
    this.ctx.clearRect(0, 0, this.canvasW, this.canvasH)
    if (this.mode === 'drift') this.drawDrift(this.ctx, 1, capStyle)
    else this.drawPile(this.ctx, 1, type, palette)
  }

  drawDrift(ctx, alpha, style) {
    const { h, base, step, first: a, last: b, padX: ox, padTop: oy } = this
    if (b - a < 2) return

    ctx.save()
    ctx.globalAlpha = alpha
    // Hug the element's top border cleanly in local cap-canvas space
    ctx.beginPath()
    ctx.moveTo(ox + a * step, oy + base[a] + 1)
    for (let i = a; i <= b; i++) ctx.lineTo(ox + i * step, oy + base[i] - h[i])
    for (let i = b; i >= a; i--) ctx.lineTo(ox + i * step, oy + base[i] + 1)
    ctx.closePath()
    const fill = ctx.createLinearGradient(0, oy - 12, 0, oy + 2)
    fill.addColorStop(0, style.top)
    fill.addColorStop(1, style.bottom)
    ctx.fillStyle = fill
    ctx.shadowColor = style.glow
    ctx.shadowBlur = 7
    ctx.fill()
    ctx.shadowBlur = 0

    ctx.beginPath()
    for (let i = a; i <= b; i++) {
      const x = ox + i * step
      const y = oy + base[i] - h[i]
      if (i === a) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.strokeStyle = style.edge
    ctx.lineWidth = 1
    ctx.lineJoin = 'round'
    ctx.stroke()
    ctx.restore()
  }

  drawPile(ctx, alpha, type, palette) {
    const { padX: ox, padTop: oy } = this
    const lift = REST_LIFT[type] ?? 0.45
    for (const q of this.pieces) {
      const a = alpha * Math.min(1, q.age / 0.35) * (q.leaving ? 1 - q.leaving : 1) * 0.9
      if (a <= 0.01) continue
      ctx.save()
      ctx.globalAlpha = a
      ctx.fillStyle = palette[q.color] || palette[0]
      ctx.translate(ox + q.lx, oy + this.base[this.index(q.lx)] - q.r * lift)
      if (type === 'hearts') {
        ctx.rotate(q.tilt * 0.6)
      } else if (type === 'confetti') {
        ctx.rotate(q.tilt * 0.4)
      } else {
        // Lying on its side, seen slightly from above
        ctx.rotate(Math.PI / 2 + q.tilt * 0.5)
        ctx.scale(q.squash, 1)
      }
      fillPiece(ctx, type, q.r)
      ctx.restore()
    }
  }

  destroy() {
    this.canvas?.remove()
    this.canvas = null
    this.ctx = null
  }
}

const ParticleEffect = ({
  type = 'snowflakes',
  colors = ['#ffffff'],
  capStyle = null,
  enabled = true,
  paused = false,
  depth = true, // false: nothing passes in front of the content
}) => {
  const backRef = useRef(null)
  const surfacesLayerRef = useRef(null)
  const frontRef = useRef(null)
  const pausedRef = useRef(paused)
  const wakeRef = useRef(() => {})
  const colorKey = colors.join(',')
  const capKey = capStyle ? JSON.stringify(capStyle) : ''

  useEffect(() => {
    pausedRef.current = paused
    if (!paused) wakeRef.current()
  }, [paused])

  useEffect(() => {
    if (!enabled) return undefined
    const back = backRef.current
    const surfacesLayer = surfacesLayerRef.current
    const front = frontRef.current
    const ctx = back?.getContext('2d')
    const fctx = front?.getContext('2d')
    if (!ctx || !fctx || !surfacesLayer) return undefined

    const motion = particleMotion(type)
    const density = DENSITY[motion] || DENSITY.fall
    const palette = colorKey.split(',')
    const softSprites = palette.map((c) => makeSprite(c, 0.25))
    const dotSprites = palette.map((c) => makeSprite(c, 0.7))
    const capLook = capKey ? JSON.parse(capKey) : null
    const surfaceMode = motion === 'fall' ? (capLook ? 'drift' : null) : motion === 'tumble' || motion === 'float' ? 'pile' : null
    const glows = motion === 'twinkle' || motion === 'wander' || motion === 'rise'

    let width = 0
    let height = 0
    let dpr = 1
    let population = 0
    const spawn = (anywhere) => createParticle(motion, type, width, height, palette.length, anywhere, depth)
    let particles = []
    let frame = 0
    let running = false
    let last = 0
    let clock = 0
    let presence = 0 // fades in on load, out when paused
    let lastLayerOpacity = ''
    let frontHasPixels = false
    surfacesLayer.style.opacity = '0'

    /* Pointer and touch: the visitor's breeze (vertical touch scrolls are ignored
       so fast flick-scrolling on phones never blasts snow caps or flakes apart) */
    const pointer = { x: -9999, y: -9999, vx: 0, vy: 0, at: 0, seen: false }
    const touch = { active: false, startX: 0, startY: 0, startScrollY: 0, gesture: '' }
    const track = (x, y) => {
      const now = performance.now()
      if (pointer.seen && now - pointer.at < 200) {
        const dt = Math.max(0.008, (now - pointer.at) / 1000)
        pointer.vx = pointer.vx * 0.5 + clamp((x - pointer.x) / dt, -4000, 4000) * 0.5
        pointer.vy = pointer.vy * 0.5 + clamp((y - pointer.y) / dt, -4000, 4000) * 0.5
      }
      pointer.x = x
      pointer.y = y
      pointer.at = now
      pointer.seen = true
    }
    const onPointerMove = (e) => {
      if (e.pointerType !== 'touch') track(e.clientX, e.clientY)
    }
    const onLeave = () => {
      pointer.seen = false
      pointer.vx = 0
      pointer.vy = 0
    }
    const onTouchStart = (e) => {
      const t = e.touches[0]
      if (!t) return
      touch.active = true
      touch.startX = t.clientX
      touch.startY = t.clientY
      touch.startScrollY = window.scrollY
      touch.gesture = ''
      pointer.x = t.clientX
      pointer.y = t.clientY
      pointer.vx = 0
      pointer.vy = 0
      pointer.at = performance.now()
      pointer.seen = false
    }
    const onTouchMove = (e) => {
      const t = e.touches[0]
      if (!t || !touch.active) return
      if (Math.abs(window.scrollY - touch.startScrollY) > 3) {
        touch.gesture = 'scroll'
        onLeave()
        return
      }
      if (!touch.gesture) {
        const dx = Math.abs(t.clientX - touch.startX)
        const dy = Math.abs(t.clientY - touch.startY)
        if (dx < 8 && dy < 8) return
        touch.gesture = dx > dy * 1.4 ? 'swipe' : 'scroll'
      }
      if (touch.gesture === 'swipe') track(t.clientX, t.clientY)
      else onLeave()
    }
    const onTouchEnd = () => {
      touch.active = false
      touch.gesture = ''
      onLeave()
    }

    /* Elements things can settle on */
    let surfaces = []
    let surfacesDirty = false
    const surfaceByElement = new Map()
    const findSurfaces = () => {
      if (!surfaceMode) return
      const found = []
      document.querySelectorAll(SURFACE_SELECTOR).forEach((el) => {
        let surface = surfaceByElement.get(el)
        if (!surface) {
          surface = new Surface(el, surfaceMode, palette.length, surfacesLayer)
          surfaceByElement.set(el, surface)
        }
        found.push(surface)
      })
      for (const [el, surface] of surfaceByElement.entries()) {
        if (!el.isConnected) {
          surface.destroy()
          surfaceByElement.delete(el)
        }
      }
      surfaces = found
    }

    // Something blown off a surface takes off again with the gust
    const launch = (x, y, piece) => {
      if (particles.length > population + 40) return
      const p = spawn(false)
      Object.assign(p, {
        x,
        y,
        z: rand(0.55, 0.78),
        age: 0.8,
        front: false,
        crystal: false,
        star: false,
        lands: true,
        loose: true,
        wx: pointer.vx * 0.35 + rand(-60, 60),
        wy: pointer.vy * 0.2 - rand(60, 130),
      })
      if (piece) {
        p.r = piece.r
        p.color = piece.color
        p.alpha = 0.85
      } else {
        p.r = rand(1.2, 2.4)
        p.alpha = 0.85
      }
      particles.push(p)
    }

    const resize = () => {
      const nextDpr = Math.min(window.devicePixelRatio || 1, MAX_DPR)
      const nextWidth = document.documentElement.clientWidth || window.innerWidth
      const nextHeight = window.innerHeight
      if (nextWidth === width && nextHeight === height && nextDpr === dpr) return
      dpr = nextDpr
      width = nextWidth
      height = nextHeight
      for (const [canvas, context] of [[back, ctx], [front, fctx]]) {
        canvas.width = Math.round(width * dpr)
        canvas.height = Math.round(height * dpr)
        canvas.style.width = `${width}px`
        canvas.style.height = `${height}px`
        context.setTransform(dpr, 0, 0, dpr, 0, 0)
      }
      frontHasPixels = false

      population = Math.max(density.min, Math.min(density.max, Math.round((width * height) / density.area)))
      while (particles.length < population) {
        particles.push(spawn(true))
      }
      if (particles.length > population) particles.length = population
    }

    const drawGlow = (target, p, alpha) => {
      if (p.front) {
        const size = p.r * 2.8
        target.globalAlpha = alpha
        target.drawImage(softSprites[p.color], p.x - size / 2, p.y - size / 2, size, size)
        return
      }
      const halo = p.r * (motion === 'wander' ? 7 : 4.5)
      target.globalAlpha = alpha * (motion === 'wander' ? 0.5 : 0.35)
      target.drawImage(softSprites[p.color], p.x - halo / 2, p.y - halo / 2, halo, halo)
      target.globalAlpha = alpha
      if (p.sparkle) {
        target.save()
        target.translate(p.x, p.y)
        target.rotate(p.rot)
        target.fillStyle = palette[p.color]
        fillSparkle(target, p.r * 1.6)
        target.restore()
      } else {
        const size = p.r * 2
        target.drawImage(dotSprites[p.color], p.x - size / 2, p.y - size / 2, size, size)
      }
    }

    const drawParticle = (target, p, alpha) => {
      target.globalAlpha = alpha
      const color = palette[p.color]

      if (glows) {
        drawGlow(target, p, alpha)
        return
      }

      if (motion === 'fall') {
        if (p.crystal || p.star) {
          target.save()
          target.translate(p.x, p.y)
          target.rotate(p.rot)
          if (p.star) {
            target.fillStyle = color
            fillStar(target, Math.max(3, p.r * 1.2))
          } else {
            target.strokeStyle = color
            target.lineWidth = 1.25
            target.lineCap = 'round'
            strokeCrystal(target, p.r)
          }
          target.restore()
          return
        }
        const soft = p.z > NEAR_Z
        const size = soft ? p.r * 2.6 : p.r * 2
        target.drawImage(soft ? softSprites[p.color] : dotSprites[p.color], p.x - size / 2, p.y - size / 2, size, size)
        return
      }

      target.save()
      target.translate(p.x, p.y)
      target.rotate(p.rot)
      target.fillStyle = color
      if (motion === 'tumble') {
        // Turning over in the air: squash across the width as it flips
        const turn = Math.cos(p.flip)
        target.scale(Math.sign(turn) * Math.max(0.12, Math.abs(turn)), 1)
      }
      fillPiece(target, type, p.r)
      target.restore()
    }

    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
      last = now
      clock += dt

      const goal = pausedRef.current ? 0 : 1
      presence += (goal - presence) * Math.min(1, dt * (goal > presence ? 1.6 : 3))

      ctx.clearRect(0, 0, width, height)
      if (frontHasPixels) {
        fctx.clearRect(0, 0, width, height)
        frontHasPixels = false
      }

      // Stop drawing once fully faded out while paused
      if (pausedRef.current && presence < 0.01) {
        presence = 0
        surfacesLayer.style.opacity = '0'
        lastLayerOpacity = '0.00'
        running = false
        return
      }

      const nextLayerOpacity = presence.toFixed(2)
      if (nextLayerOpacity !== lastLayerOpacity) {
        lastLayerOpacity = nextLayerOpacity
        surfacesLayer.style.opacity = nextLayerOpacity
      }

      // Full strength over the first screen, calmer further down the page;
      // the in-front particles belong to the first screen only
      const fold = window.innerHeight
      const progress = clamp((window.scrollY - fold * 0.35) / (fold * 0.65), 0, 1)
      const reading = 1 - (1 - READING_STRENGTH) * progress
      const firstScreen = 1 - progress

      // The visitor's breeze fades when the pointer stops
      const calm = Math.exp(-dt * 6)
      pointer.vx *= calm
      pointer.vy *= calm
      const gust = Math.hypot(pointer.vx, pointer.vy)
      const windy = pointer.seen && gust > 30

      // Settled snow & piles: each card owns a compact document-space canvas inside
      // surfacesLayer so fast compositor scrolling keeps every cap locked to its card
      if (surfaceMode) {
        if (surfacesDirty) {
          surfacesDirty = false
          findSurfaces()
        }
        if (surfaces.length) {
          const layerRect = surfacesLayer.getBoundingClientRect()
          let hadDisconnected = false
          for (const surface of surfaces) {
            if (!surface.el.isConnected) {
              hadDisconnected = true
              continue
            }
            surface.readLayout(height, dpr, now)
          }
          if (hadDisconnected) {
            surfaces = surfaces.filter((s) => {
              if (s.el.isConnected) return true
              s.destroy()
              surfaceByElement.delete(s.el)
              return false
            })
          }
          for (const surface of surfaces) {
            surface.syncElement(layerRect, dpr)
            if (!surface.shouldShow) continue
            if (surface.visible && windy && gust > BLOW_SPEED && presence > 0.5) {
              surface.blow(pointer.x, pointer.y, gust, launch)
            }
            surface.update(dt)
            surface.draw(capLook, type, palette)
          }
        }
      }

      // A breeze that slowly changes strength and direction
      const breeze = (Math.sin(clock * 0.07) * 0.6 + Math.sin(clock * 0.13 + 1.3) * 0.4) * 9
      const drag = Math.exp(-WIND_DRAG * dt)
      let dropLoose = false

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]
        p.age += dt
        const prevY = p.y

        if (windy) {
          const dx = p.x - pointer.x
          const dy = p.y - pointer.y
          const d2 = dx * dx + dy * dy
          if (d2 < WIND_RADIUS * WIND_RADIUS) {
            const f = 1 - Math.sqrt(d2) / WIND_RADIUS
            const push = f * f * WIND_GAIN * dt * (0.55 + 0.45 * p.z)
            p.wx += pointer.vx * push
            p.wy += pointer.vy * push
          }
        }
        if (p.wx || p.wy) {
          p.wx = clamp(p.wx * drag, -WIND_MAX, WIND_MAX)
          p.wy = clamp(p.wy * drag, -WIND_MAX, WIND_MAX)
          if (Math.abs(p.wx) < 0.5 && Math.abs(p.wy) < 0.5) {
            p.wx = 0
            p.wy = 0
          }
        }

        if (motion === 'wander') {
          // Fireflies drift about, and gather around a cursor that lingers
          p.heading += Math.sin(clock * 0.6 + p.phase) * 0.9 * dt
          let vx = Math.cos(p.heading) * p.speed
          let vy = Math.sin(p.heading) * p.speed * 0.6 - 3
          if (pointer.seen) {
            const dx = pointer.x - p.x
            const dy = pointer.y - p.y
            const d = Math.hypot(dx, dy)
            if (d > 1 && d < GATHER_RADIUS) {
              const f = 1 - d / GATHER_RADIUS
              vx += ((dx / d) * 34 - (dy / d) * 22) * f
              vy += ((dy / d) * 34 + (dx / d) * 22) * f
            }
          }
          p.x += (vx + p.wx) * dt
          p.y += (vy + p.wy) * dt
          if (p.y < -20) p.y = height + 10
          else if (p.y > height + 20) p.y = -10
        } else {
          p.x += (breeze * p.z + Math.cos(clock * p.swayFreq + p.phase) * p.swayAmp * p.swayFreq + p.wx) * dt
          p.y += (p.vy + p.wy) * dt
        }
        if (p.spin) p.rot += p.spin * dt
        if (p.flipSpeed) p.flip += p.flipSpeed * dt

        if (p.x < -40) p.x += width + 80
        else if (p.x > width + 40) p.x -= width + 80

        // Landing on a surface
        if (p.lands && surfaceMode && presence > 0.3) {
          let landed = false
          for (const surface of surfaces) {
            if (!surface.visible || !surface.h) continue
            const { left, right } = surface.rect
            if (p.x < left || p.x > right) continue
            const at = surface.index(p.x - left)
            if (surface.limit[at] < 0.05) continue
            const edge = surface.surfaceY(at)
            if (prevY <= edge && p.y >= edge) {
              if (surfaceMode === 'drift') surface.deposit(p.x - left, 55 + 22 * p.r)
              else surface.addPiece(p.x - left, p)
              landed = true
              break
            }
          }
          if (landed) {
            if (p.loose) {
              p.dead = true
              dropLoose = true
            } else {
              particles[i] = spawn(false)
            }
            continue
          }
        }

        let alpha = p.alpha * presence * reading * Math.min(1, p.age / 0.8)

        if (motion === 'twinkle' || motion === 'wander' || motion === 'rise') {
          if (motion === 'twinkle') {
            const shine = 0.5 + 0.5 * Math.sin(clock * p.twinkle + p.phase)
            alpha *= 0.3 + 0.7 * shine
          } else if (motion === 'wander') {
            const glow = 0.5 + 0.5 * Math.sin(clock * p.blink * TAU + p.phase)
            alpha *= 0.12 + 0.88 * glow * glow
          } else {
            alpha *= 0.65 + 0.35 * Math.sin(clock * p.flicker + p.phase)
          }
          alpha *= clamp((p.life - p.age) / 1.4, 0, 1)
          const gone = motion === 'rise' ? p.y < -30 : p.y < -20 && motion === 'twinkle'
          if (p.age >= p.life || gone) {
            particles[i] = spawn(motion !== 'rise')
            continue
          }
        } else if (p.y > height + p.r * 3 + 10 || p.y < -90) {
          if (p.loose) {
            p.dead = true
            dropLoose = true
          } else {
            particles[i] = spawn(false)
          }
          continue
        }

        if (p.front) {
          alpha = p.alpha * presence * firstScreen * Math.min(1, p.age / 0.8)
          if (motion === 'rise') alpha *= clamp((p.life - p.age) / 1.4, 0, 1)
          if (alpha > 0.005) {
            drawParticle(fctx, p, alpha)
            frontHasPixels = true
          }
        } else if (alpha > 0.005) {
          drawParticle(ctx, p, alpha)
        }
      }
      if (dropLoose) particles = particles.filter((p) => !p.dead)
      ctx.globalAlpha = 1
      fctx.globalAlpha = 1

      frame = requestAnimationFrame(tick)
    }

    const start = () => {
      if (running) return
      running = true
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
    wakeRef.current = start

    resize()
    findSurfaces()
    const surfaceTimer = surfaceMode ? window.setInterval(findSurfaces, 1000) : 0
    let observer = null
    if (surfaceMode && typeof MutationObserver !== 'undefined' && surfacesLayer.parentElement) {
      observer = new MutationObserver((records) => {
        for (const rec of records) {
          if (rec.target !== surfacesLayer) {
            surfacesDirty = true
            break
          }
        }
      })
      observer.observe(surfacesLayer.parentElement, { childList: true, subtree: true })
    }
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: true })
    window.addEventListener('touchend', onTouchEnd, { passive: true })
    window.addEventListener('touchcancel', onTouchEnd, { passive: true })
    document.documentElement.addEventListener('mouseleave', onLeave)
    if (!pausedRef.current) start()

    return () => {
      running = false
      wakeRef.current = () => {}
      cancelAnimationFrame(frame)
      window.clearInterval(surfaceTimer)
      observer?.disconnect()
      for (const surface of surfaceByElement.values()) surface.destroy()
      surfaceByElement.clear()
      surfaces = []
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('touchend', onTouchEnd)
      window.removeEventListener('touchcancel', onTouchEnd)
      document.documentElement.removeEventListener('mouseleave', onLeave)
    }
  }, [type, colorKey, capKey, enabled, depth])

  if (!enabled) return null

  return (
    <>
      <canvas ref={backRef} className="seasonal-canvas seasonal-canvas--back" aria-hidden="true" />
      <div ref={surfacesLayerRef} className="seasonal-surface-layer" aria-hidden="true" />
      <canvas ref={frontRef} className="seasonal-canvas seasonal-canvas--front" aria-hidden="true" />
    </>
  )
}

export default ParticleEffect
