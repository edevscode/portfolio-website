/**
 * RITUAL ENGINE
 *
 * Draws the visitor's seasonal ritual on a canvas laid over the hero, behind
 * the content: lanterns, hearts and thank-you leaves rising with their words,
 * fireworks, paper lanterns floating on the sea, gusts of petals or leaves,
 * frost that the visitor's warmth melts, and a lantern light that follows the
 * pointer at night. Coordinates are relative to the hero. The loop only runs
 * while something is moving.
 */

const TAU = Math.PI * 2
const MAX_DPR = 2
const rand = (min, max) => min + Math.random() * (max - min)
const clamp = (v, min, max) => Math.max(min, Math.min(max, v))

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + rr, y)
  ctx.arcTo(x + w, y, x + w, y + h, rr)
  ctx.arcTo(x + w, y + h, x, y + h, rr)
  ctx.arcTo(x, y + h, x, y, rr)
  ctx.arcTo(x, y, x + w, y, rr)
  ctx.closePath()
}

/* ── Shapes ── */

function drawLantern(ctx, x, y, s, look) {
  const w = s * 0.8
  const h = s
  const body = ctx.createRadialGradient(x, y + h * 0.12, 1, x, y, h * 0.8)
  body.addColorStop(0, '#fff7e0')
  body.addColorStop(0.42, look.inner)
  body.addColorStop(1, look.outer)
  ctx.shadowColor = look.glow
  ctx.shadowBlur = s * 1.3
  roundRect(ctx, x - w / 2, y - h / 2, w, h, w * 0.42)
  ctx.fillStyle = body
  ctx.fill()
  ctx.shadowBlur = 0
  ctx.fillStyle = look.cap
  ctx.fillRect(x - w * 0.3, y - h / 2 - s * 0.07, w * 0.6, s * 0.11)
  ctx.fillRect(x - w * 0.3, y + h / 2 - s * 0.04, w * 0.6, s * 0.11)
  ctx.strokeStyle = 'rgba(90, 30, 15, 0.22)'
  ctx.lineWidth = 1
  for (const k of [-0.18, 0.18]) {
    ctx.beginPath()
    ctx.ellipse(x + k * w, y, w * 0.12, h * 0.46, 0, 0, TAU)
    ctx.stroke()
  }
}

// A square paper lantern (tōrō) on the water, with its reflection
function drawToro(ctx, x, y, s, look, bob) {
  const w = s
  const h = s * 0.9
  const glow = ctx.createRadialGradient(x, y + 4, 1, x, y + 4, s * 2.6)
  glow.addColorStop(0, look.glow)
  glow.addColorStop(1, 'rgba(255, 200, 120, 0)')
  ctx.fillStyle = glow
  ctx.beginPath()
  ctx.ellipse(x, y + s * 0.55, s * 2.4, s * 0.55, 0, 0, TAU)
  ctx.fill()
  ctx.save()
  ctx.translate(x, y + Math.sin(bob) * 1.4)
  ctx.rotate(Math.sin(bob * 0.7) * 0.05)
  ctx.fillStyle = look.base
  ctx.fillRect(-w * 0.62, h * 0.42, w * 1.24, s * 0.14)
  const paper = ctx.createLinearGradient(0, -h / 2, 0, h / 2)
  paper.addColorStop(0, '#fff8e6')
  paper.addColorStop(1, look.inner)
  ctx.shadowColor = look.glow
  ctx.shadowBlur = s * 0.9
  ctx.fillStyle = paper
  ctx.fillRect(-w / 2, -h / 2, w, h)
  ctx.shadowBlur = 0
  ctx.strokeStyle = look.frame
  ctx.lineWidth = 1.2
  ctx.strokeRect(-w / 2, -h / 2, w, h)
  ctx.beginPath()
  ctx.moveTo(0, -h / 2)
  ctx.lineTo(0, h / 2)
  ctx.stroke()
  ctx.restore()
}

function drawHeart(ctx, x, y, s, color, glow) {
  ctx.save()
  ctx.translate(x, y)
  ctx.shadowColor = glow
  ctx.shadowBlur = s * 0.9
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(0, s * 0.42)
  ctx.bezierCurveTo(-s * 1.05, -s * 0.3, -s * 0.55, -s * 1, 0, -s * 0.42)
  ctx.bezierCurveTo(s * 0.55, -s * 1, s * 1.05, -s * 0.3, 0, s * 0.42)
  ctx.fill()
  ctx.restore()
}

function drawLeaf(ctx, x, y, s, rot, squash, color) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rot)
  ctx.scale(squash, 1)
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(0, -s)
  ctx.bezierCurveTo(s * 0.85, -s * 0.45, s * 0.6, s * 0.55, 0, s)
  ctx.bezierCurveTo(-s * 0.6, s * 0.55, -s * 0.85, -s * 0.45, 0, -s)
  ctx.fill()
  ctx.globalAlpha *= 0.45
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 0.8
  ctx.beginPath()
  ctx.moveTo(0, -s * 0.75)
  ctx.lineTo(0, s * 0.95)
  ctx.stroke()
  ctx.restore()
}

function drawPetal(ctx, x, y, s, rot, squash, color) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rot)
  ctx.scale(squash, 1)
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(0, s)
  ctx.bezierCurveTo(-s * 0.75, s * 0.45, -s * 0.62, -s * 0.7, -s * 0.16, -s)
  ctx.lineTo(0, -s * 0.8)
  ctx.lineTo(s * 0.16, -s)
  ctx.bezierCurveTo(s * 0.62, -s * 0.7, s * 0.75, s * 0.45, 0, s)
  ctx.fill()
  ctx.restore()
}

// A word on a soft pill, so it reads over sky and land alike
function drawLabel(ctx, x, y, main, sub, alpha, look) {
  if (alpha <= 0.01) return
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.font = `600 15px ${look.font}`
  const mw = ctx.measureText(main).width
  ctx.font = `500 11px ${look.font}`
  const sw = sub ? ctx.measureText(sub).width : 0
  const w = Math.max(mw, sw) + 22
  const h = sub ? 42 : 28
  roundRect(ctx, x - w / 2, y - h / 2, w, h, 12)
  ctx.fillStyle = look.pill
  ctx.fill()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = look.ink
  ctx.font = `600 15px ${look.font}`
  ctx.fillText(main, x, sub ? y - 7 : y + 0.5)
  if (sub) {
    ctx.fillStyle = look.muted
    ctx.font = `500 11px ${look.font}`
    ctx.fillText(sub, x, y + 11)
  }
  ctx.restore()
}

/* ── Frost ── */

function frostBranch(g, x, y, len, angle, depth) {
  const x2 = x + Math.cos(angle) * len
  const y2 = y + Math.sin(angle) * len
  g.lineWidth = Math.max(0.5, depth * 0.55)
  g.beginPath()
  g.moveTo(x, y)
  g.lineTo(x2, y2)
  g.stroke()
  if (depth <= 0) return
  for (const at of [0.38, 0.68]) {
    const bx = x + (x2 - x) * at
    const by = y + (y2 - y) * at
    for (const side of [-1, 1]) {
      if (Math.random() < 0.82) frostBranch(g, bx, by, len * (0.42 - at * 0.15), angle + side * (0.85 + Math.random() * 0.35), depth - 1)
    }
  }
}

// Frost creeping in from the edges of a window pane, densest at the edges
function makeFrost(w, h, dpr, dark) {
  const c = document.createElement('canvas')
  c.width = Math.round(w * dpr)
  c.height = Math.round(h * dpr)
  const g = c.getContext('2d')
  g.scale(dpr, dpr)
  const side = Math.min(w * 0.13, 190)
  const top = Math.min(h * 0.14, 120)
  const veil = dark ? 'rgba(220, 235, 250, 0.2)' : 'rgba(255, 255, 255, 0.7)'
  const edges = [
    [0, 0, side, 0, 0, 0, side, h],
    [w, 0, w - side, 0, w - side, 0, side, h],
    [0, 0, 0, top, 0, 0, w, top],
  ]
  for (const [x0, y0, x1, y1, rx, ry, rw, rh] of edges) {
    const grad = g.createLinearGradient(x0, y0, x1, y1)
    grad.addColorStop(0, veil)
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)')
    g.fillStyle = grad
    g.fillRect(rx, ry, rw, rh)
  }
  g.lineCap = 'round'
  const count = Math.round((w + h) / 15)
  for (let i = 0; i < count; i++) {
    const t = Math.pow(Math.random(), 2.2) // most crystals near the edge
    const where = Math.random()
    let x
    let y
    let angle
    if (where < 0.38) {
      x = t * side
      y = Math.random() * h
      angle = rand(-0.9, 0.9)
    } else if (where < 0.76) {
      x = w - t * side
      y = Math.random() * h
      angle = Math.PI + rand(-0.9, 0.9)
    } else {
      x = Math.random() * w
      y = t * top
      angle = Math.PI / 2 + rand(-0.9, 0.9)
    }
    g.strokeStyle = Math.random() < 0.5 ? (dark ? 'rgba(220, 235, 250, 0.5)' : 'rgba(255, 255, 255, 0.95)') : dark ? 'rgba(160, 190, 220, 0.4)' : 'rgba(140, 170, 198, 0.5)'
    frostBranch(g, x, y, rand(14, 46) * (1 - t * 0.6), angle, Math.random() < 0.6 ? 2 : 1)
  }
  return c
}

/* ── Engine ── */

export function createRitualEngine({ canvas, labelCanvas = null, ritual, look, onProgress }) {
  const ctx = canvas.getContext('2d')
  // Words go on their own layer in front of the hero's text, so a wish
  // released over the headline stays readable
  const lctx = labelCanvas ? labelCanvas.getContext('2d') : ctx
  const kind = ritual.kind
  let width = 0
  let height = 0
  let dpr = 1
  let sprites = []
  let frame = 0
  let timer = 0
  let last = 0
  let paused = false
  let count = 0
  let wordIndex = 0
  const pointer = { x: 0, y: 0, active: false, glow: 0, moved: 0 }

  // Frost: the pattern, and a mask of where it is (melted where the visitor warms it)
  let frost = null
  let mask = null
  let maskCtx = null
  let melted = 0

  const resize = (w, h) => {
    width = w
    height = h
    dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR)
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
    canvas.style.width = `${w}px`
    canvas.style.height = `${h}px`
    if (labelCanvas) {
      labelCanvas.width = canvas.width
      labelCanvas.height = canvas.height
      labelCanvas.style.width = `${w}px`
      labelCanvas.style.height = `${h}px`
    }
    if (kind === 'frost') {
      frost = makeFrost(w, h, dpr, look.dark)
      mask = document.createElement('canvas')
      mask.width = canvas.width
      mask.height = canvas.height
      maskCtx = mask.getContext('2d')
      maskCtx.fillStyle = '#000'
      maskCtx.fillRect(0, 0, mask.width, mask.height)
      melted = 0
    }
    draw(0)
  }

  const nextWord = () => {
    const words = ritual.words || [['', '']]
    const word = words[wordIndex % words.length]
    wordIndex++
    return word
  }

  const spawnRise = (x, y, shape) => {
    const [main, sub] = nextWord()
    sprites.push({
      type: 'rise',
      shape,
      x,
      y,
      // The word stays where it was released while the shape floats away
      lx: x,
      ly: y,
      vy: shape === 'lantern' ? -34 : -46,
      swayAmp: rand(10, 22),
      swayFreq: rand(0.6, 1.1),
      phase: rand(0, TAU),
      rot: rand(-0.4, 0.4),
      size: shape === 'lantern' ? rand(22, 28) : rand(13, 17),
      color: look.palette[Math.floor(Math.random() * look.palette.length)],
      main,
      sub,
      age: 0,
      life: shape === 'lantern' ? 9 : 6.5,
    })
  }

  const spawnFirework = (x, y) => {
    sprites.push({ type: 'rocket', x0: x + rand(-60, 60), y0: height + 10, x, y, age: 0, life: 0.8, trail: [] })
  }

  const burst = (x, y) => {
    const n = 64
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rand(-0.05, 0.05)
      const speed = rand(70, 240)
      sprites.push({
        type: 'spark',
        x,
        y,
        px: x,
        py: y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        color: look.palette[i % look.palette.length],
        age: 0,
        life: rand(1.2, 2.1),
        twinkle: rand(8, 16),
      })
    }
  }

  const spawnFloat = (x, seaY) => {
    const [main] = nextWord()
    sprites.push({ type: 'float', x, y: seaY + rand(4, 14), vx: rand(7, 13), bob: rand(0, TAU), size: rand(13, 17), main, age: 0, life: 20 })
  }

  const spawnGust = (x, y) => {
    const leaves = ritual.piece === 'leaves'
    const wind = x < width / 2 ? 1 : -1
    for (let i = 0; i < 26; i++) {
      const a = rand(0, TAU)
      const speed = rand(60, 220)
      sprites.push({
        type: 'piece',
        leaves,
        x: x + rand(-18, 18),
        y: y + rand(-18, 18),
        vx: Math.cos(a) * speed + wind * rand(40, 120),
        vy: Math.sin(a) * speed - rand(40, 110),
        rot: rand(0, TAU),
        spin: rand(-5, 5),
        flip: rand(0, TAU),
        flipSpeed: rand(3, 7),
        size: leaves ? rand(6, 11) : rand(4, 7),
        color: look.palette[Math.floor(Math.random() * look.palette.length)],
        age: 0,
        life: rand(3.2, 5),
      })
    }
  }

  /** The ritual, at a point in the hero (or a chosen one for keyboard users). */
  const perform = (x, y, extra = {}) => {
    if (kind === 'lantern') spawnRise(x, y, 'lantern')
    else if (kind === 'heart') spawnRise(x, y, 'heart')
    else if (kind === 'thanks') spawnRise(x, y, 'leaf')
    else if (kind === 'firework') {
      spawnFirework(x, y)
      count++
      onProgress?.(count)
    } else if (kind === 'float') spawnFloat(x, extra.seaY ?? height * 0.8)
    else if (kind === 'gust') spawnGust(x, y)
    else if (kind === 'frost') warmAt(x, y, 140, 1)
    start()
  }

  const warmAt = (x, y, radius, strength) => {
    if (!maskCtx) return
    maskCtx.save()
    maskCtx.scale(dpr, dpr)
    maskCtx.globalCompositeOperation = 'destination-out'
    const g = maskCtx.createRadialGradient(x, y, 0, x, y, radius)
    g.addColorStop(0, `rgba(0, 0, 0, ${strength})`)
    g.addColorStop(1, 'rgba(0, 0, 0, 0)')
    maskCtx.fillStyle = g
    maskCtx.fillRect(x - radius, y - radius, radius * 2, radius * 2)
    maskCtx.restore()
    melted = Math.min(1, melted + strength * 0.05)
  }

  /** Warm the whole pane at once (the keyboard version of melting). */
  const warmAll = () => {
    if (!maskCtx) return
    for (let i = 0; i < 26; i++) {
      const edge = i % 3
      const x = edge === 0 ? rand(0, width * 0.16) : edge === 1 ? rand(width * 0.84, width) : rand(0, width)
      const y = edge === 2 ? rand(0, height * 0.18) : rand(0, height)
      warmAt(x, y, 150, 0.9)
    }
    start()
  }

  const movePointer = (x, y) => {
    pointer.x = x
    pointer.y = y
    pointer.active = true
    pointer.moved = performance.now()
    if (kind === 'frost' && !paused) warmAt(x, y, 78, 0.22)
    if (kind === 'frost' || kind === 'lantern-light') start()
  }

  const leave = () => {
    pointer.active = false
    start()
  }

  const update = (dt) => {
    for (const s of sprites) {
      s.age += dt
      if (s.type === 'rise') {
        s.vy -= (s.shape === 'lantern' ? 3 : 1) * dt
        s.y += s.vy * dt
        s.x += Math.cos(s.age * s.swayFreq + s.phase) * s.swayAmp * s.swayFreq * dt
      } else if (s.type === 'rocket') {
        const t = Math.min(1, s.age / s.life)
        const e = 1 - Math.pow(1 - t, 3)
        const px = s.x0 + (s.x - s.x0) * e
        const py = s.y0 + (s.y - s.y0) * e
        s.trail.push([px, py])
        if (s.trail.length > 12) s.trail.shift()
        if (t >= 1) {
          burst(s.x, s.y)
          s.age = s.life + 1
        }
      } else if (s.type === 'spark') {
        s.px = s.x
        s.py = s.y
        const drag = Math.exp(-1.6 * dt)
        s.vx *= drag
        s.vy = s.vy * drag + 70 * dt
        s.x += s.vx * dt
        s.y += s.vy * dt
      } else if (s.type === 'float') {
        s.x += s.vx * dt
        s.bob += dt * 1.6
      } else if (s.type === 'piece') {
        const drag = Math.exp(-1.2 * dt)
        s.vx *= drag
        s.vy = s.vy * drag + (s.leaves ? 60 : 42) * dt
        s.x += s.vx * dt
        s.y += s.vy * dt
        s.rot += s.spin * dt
        s.flip += s.flipSpeed * dt
      }
    }
    sprites = sprites.filter((s) => s.age < s.life && s.x > -80 && s.x < width + 80 && s.y > -120 && s.y < height + 80)

    if (kind === 'lantern-light') {
      pointer.glow += ((pointer.active && !paused ? 1 : 0) - pointer.glow) * Math.min(1, dt * 4)
    }
    if (kind === 'frost' && maskCtx && !paused) {
      // The frost slowly creeps back
      maskCtx.save()
      maskCtx.globalCompositeOperation = 'source-over'
      maskCtx.fillStyle = `rgba(0, 0, 0, ${Math.min(0.05, dt * 0.09)})`
      maskCtx.fillRect(0, 0, mask.width, mask.height)
      maskCtx.restore()
      melted = Math.max(0, melted - dt * 0.05)
    }
  }

  const fade = (s, fadeIn = 0.35, fadeOut = 1.4) =>
    clamp(s.age / fadeIn, 0, 1) * clamp((s.life - s.age) / fadeOut, 0, 1)

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, width, height)
    if (lctx !== ctx) {
      lctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      lctx.clearRect(0, 0, width, height)
    }

    if (kind === 'frost' && frost && mask) {
      ctx.save()
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.drawImage(frost, 0, 0)
      ctx.globalCompositeOperation = 'destination-in'
      ctx.drawImage(mask, 0, 0)
      ctx.restore()
      if (pointer.active && !paused) {
        const warm = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 110)
        warm.addColorStop(0, 'rgba(255, 196, 140, 0.16)')
        warm.addColorStop(1, 'rgba(255, 196, 140, 0)')
        ctx.fillStyle = warm
        ctx.fillRect(pointer.x - 110, pointer.y - 110, 220, 220)
      }
    }

    if (kind === 'lantern-light' && pointer.glow > 0.01) {
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      const light = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 170)
      light.addColorStop(0, `rgba(255, 176, 92, ${0.26 * pointer.glow})`)
      light.addColorStop(0.45, `rgba(255, 140, 60, ${0.1 * pointer.glow})`)
      light.addColorStop(1, 'rgba(255, 140, 60, 0)')
      ctx.fillStyle = light
      ctx.fillRect(pointer.x - 170, pointer.y - 170, 340, 340)
      ctx.restore()
    }

    for (const s of sprites) {
      if (s.type === 'rise') {
        const a = fade(s, 0.4, 1.6)
        ctx.save()
        ctx.globalAlpha = a
        if (s.shape === 'lantern') drawLantern(ctx, s.x, s.y, s.size, look.lantern)
        else if (s.shape === 'heart') drawHeart(ctx, s.x, s.y, s.size, s.color, look.glow)
        else drawLeaf(ctx, s.x, s.y, s.size, s.rot + Math.sin(s.age * 2) * 0.3, 0.9, s.color)
        ctx.restore()
        const labelAlpha = clamp(s.age / 0.3, 0, 1) * clamp((3.4 - s.age) / 0.9, 0, 1)
        drawLabel(lctx, s.lx, s.ly + 26, s.main, s.sub, labelAlpha, look)
      } else if (s.type === 'rocket') {
        ctx.save()
        ctx.globalCompositeOperation = look.dark ? 'lighter' : 'source-over'
        s.trail.forEach(([tx, ty], i) => {
          ctx.globalAlpha = (i / s.trail.length) * 0.8
          ctx.fillStyle = look.palette[0]
          ctx.beginPath()
          ctx.arc(tx, ty, 1.2 + (i / s.trail.length) * 1.4, 0, TAU)
          ctx.fill()
        })
        ctx.restore()
      } else if (s.type === 'spark') {
        const a = clamp((s.life - s.age) / s.life, 0, 1) * (0.65 + 0.35 * Math.sin(s.age * s.twinkle))
        ctx.save()
        ctx.globalCompositeOperation = look.dark ? 'lighter' : 'source-over'
        ctx.globalAlpha = a
        ctx.strokeStyle = s.color
        ctx.lineWidth = 2.2
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(s.px, s.py)
        ctx.lineTo(s.x, s.y)
        ctx.stroke()
        ctx.restore()
      } else if (s.type === 'float') {
        const a = fade(s, 0.8, 2.4)
        ctx.save()
        ctx.globalAlpha = a
        drawToro(ctx, s.x, s.y, s.size, look.toro, s.bob)
        ctx.restore()
        drawLabel(lctx, s.x, s.y - s.size * 2, s.main, '', a * clamp((3.4 - s.age) / 0.8, 0, 1), look)
      } else if (s.type === 'piece') {
        const a = fade(s, 0.15, 1.2)
        ctx.save()
        ctx.globalAlpha = a * 0.9
        const squash = Math.max(0.15, Math.abs(Math.cos(s.flip)))
        if (s.leaves) drawLeaf(ctx, s.x, s.y, s.size, s.rot, squash, s.color)
        else drawPetal(ctx, s.x, s.y, s.size, s.rot, squash, s.color)
        ctx.restore()
      }
    }
  }

  const needsFrame = () => {
    if (sprites.length > 0) return true
    const stillPointer = performance.now() - pointer.moved > 400
    if (kind === 'lantern-light') return pointer.active ? !stillPointer || pointer.glow < 0.99 : pointer.glow > 0.01
    if (kind === 'frost') return melted > 0.001 || (pointer.active && !stillPointer)
    return false
  }

  const tick = (now) => {
    frame = 0
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
    last = now
    update(dt)
    draw()
    if (!needsFrame()) return
    // Frost creeping back needs no 60 fps
    const idle = kind === 'frost' && sprites.length === 0 && performance.now() - pointer.moved > 600
    if (idle) {
      timer = window.setTimeout(() => {
        timer = 0
        frame = requestAnimationFrame(tick)
      }, 90)
    } else {
      frame = requestAnimationFrame(tick)
    }
  }

  function start() {
    if (frame || timer) {
      if (timer && kind === 'frost') {
        window.clearTimeout(timer)
        timer = 0
        frame = requestAnimationFrame(tick)
      }
      return
    }
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }

  return {
    resize,
    perform,
    movePointer,
    leave,
    warmAll,
    setPaused(value) {
      paused = value
      start()
    },
    destroy() {
      cancelAnimationFrame(frame)
      window.clearTimeout(timer)
      frame = 0
      timer = 0
    },
  }
}
