/**
 * PARTICLE EFFECT ENGINE
 *
 * Canvas particles for the seasonal themes: snow, leaves, stars and the
 * holiday shapes. Every particle sits at a depth: far ones are small, faint and
 * slow, near ones larger and quicker, which gives the scene some parallax.
 *
 * - Motion is time-based, so it runs at the same speed on 60 Hz and 120 Hz
 *   screens, and steady: snow drifts down at a constant speed with a gentle
 *   sway and a slowly changing breeze instead of speeding up as it falls.
 * - Sharp on high-density screens (the canvas follows devicePixelRatio, max 2).
 * - How many particles there are follows the screen area, so phones get fewer.
 * - Full strength on the first screen, calmer once the visitor scrolls into the
 *   content, and while paused it fades out and stops drawing altogether.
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
  tumble: { area: 62000, max: 22, min: 6 },
  float: { area: 80000, max: 16, min: 5 },
  twinkle: { area: 30000, max: 46, min: 12 },
}

const rand = (min, max) => min + Math.random() * (max - min)
const lerp = (a, b, t) => a + (b - a) * t

/**
 * Soft round sprite in one colour, drawn once and stamped for every flake.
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

function createParticle(motion, shape, width, height, colorCount, anywhere) {
  // A few more far particles than near ones
  const z = 0.3 + 0.7 * Math.pow(Math.random(), 1.25)
  const p = {
    z,
    x: rand(-20, width + 20),
    y: 0,
    color: Math.floor(Math.random() * colorCount),
    phase: rand(0, TAU),
    rot: rand(0, TAU),
    age: 0,
  }

  if (motion === 'twinkle') {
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
  }

  if (motion === 'tumble') {
    const sizes = { leaves: [4.5, 10], petals: [3, 6.5], confetti: [2.5, 5] }
    const [small, large] = sizes[shape] || sizes.leaves
    p.r = lerp(small, large, z)
    p.vy = lerp(26, 66, z)
    p.swayAmp = lerp(16, 46, z)
    p.swayFreq = rand(0.35, 0.85)
    p.spin = rand(-1.3, 1.3)
    p.flip = rand(0, TAU)
    p.flipSpeed = rand(1.1, 3)
    p.alpha = lerp(0.45, 0.85, z)
  } else if (motion === 'float') {
    p.r = lerp(4, 9, z)
    p.vy = lerp(10, 28, z)
    p.swayAmp = lerp(10, 26, z)
    p.swayFreq = rand(0.3, 0.6)
    p.spin = rand(-0.4, 0.4)
    p.alpha = lerp(0.35, 0.7, z)
  } else {
    // Snow. The nearest flakes are drawn as six-armed crystals or as large,
    // soft out-of-focus flakes; the rest are small soft dots.
    p.vy = lerp(16, 48, z)
    p.swayAmp = lerp(6, 22, z)
    p.swayFreq = rand(0.35, 0.9)
    p.spin = rand(-0.5, 0.5)
    p.alpha = lerp(0.5, 0.9, z)
    p.star = shape === 'snow-and-stars' && Math.random() < 0.25
    if (z > 0.82) {
      const near = (z - 0.82) / 0.18
      p.crystal = Math.random() < 0.6
      p.r = p.crystal ? lerp(5, 8, near) : lerp(5.5, 8, near)
      if (!p.crystal) p.alpha *= 0.5
    } else {
      p.r = lerp(1.5, 3.6, (z - 0.3) / 0.52)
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

function fillHeart(ctx, r) {
  ctx.beginPath()
  ctx.moveTo(0, r * 0.35)
  ctx.bezierCurveTo(-r, -r * 0.35, -r * 0.5, -r, 0, -r * 0.45)
  ctx.bezierCurveTo(r * 0.5, -r, r, -r * 0.35, 0, r * 0.35)
  ctx.fill()
}

const ParticleEffect = ({
  type = 'snowflakes',
  colors = ['#ffffff'],
  enabled = true,
  paused = false,
}) => {
  const canvasRef = useRef(null)
  const pausedRef = useRef(paused)
  const wakeRef = useRef(() => {})
  const colorKey = colors.join(',')

  useEffect(() => {
    pausedRef.current = paused
    if (!paused) wakeRef.current()
  }, [paused])

  useEffect(() => {
    if (!enabled) return undefined
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!ctx) return undefined

    const motion = particleMotion(type)
    const density = DENSITY[motion] || DENSITY.fall
    const palette = colorKey.split(',')
    const softSprites = palette.map((c) => makeSprite(c, 0.25))
    const dotSprites = palette.map((c) => makeSprite(c, 0.7))

    let width = 0
    let height = 0
    let particles = []
    let frame = 0
    let running = false
    let last = 0
    let clock = 0
    let strength = 0 // eases in on load, eases out when paused

    const populationFor = (w, h) =>
      Math.max(density.min, Math.min(density.max, Math.round((w * h) / density.area)))

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR)
      width = document.documentElement.clientWidth || window.innerWidth
      height = window.innerHeight
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const target = populationFor(width, height)
      while (particles.length < target) {
        particles.push(createParticle(motion, type, width, height, palette.length, true))
      }
      if (particles.length > target) particles.length = target
    }

    // Full strength over the first screen, calmer further down the page
    const targetStrength = () => {
      if (pausedRef.current) return 0
      const fold = window.innerHeight
      const t = Math.min(1, Math.max(0, (window.scrollY - fold * 0.35) / (fold * 0.65)))
      return 1 - (1 - READING_STRENGTH) * t
    }

    const draw = (p, alpha) => {
      ctx.globalAlpha = alpha
      const color = palette[p.color]

      if (motion === 'fall') {
        if (p.crystal || p.star) {
          ctx.save()
          ctx.translate(p.x, p.y)
          ctx.rotate(p.rot)
          if (p.star) {
            ctx.fillStyle = color
            fillStar(ctx, p.r * 1.2)
          } else {
            ctx.strokeStyle = color
            ctx.lineWidth = 1.25
            ctx.lineCap = 'round'
            strokeCrystal(ctx, p.r)
          }
          ctx.restore()
          return
        }
        const sprite = p.z > 0.82 ? softSprites[p.color] : dotSprites[p.color]
        const size = p.z > 0.82 ? p.r * 2.6 : p.r * 2
        ctx.drawImage(sprite, p.x - size / 2, p.y - size / 2, size, size)
        return
      }

      if (motion === 'twinkle') {
        const halo = p.r * 4.5
        ctx.globalAlpha = alpha * 0.35
        ctx.drawImage(softSprites[p.color], p.x - halo / 2, p.y - halo / 2, halo, halo)
        ctx.globalAlpha = alpha
        if (p.sparkle) {
          ctx.save()
          ctx.translate(p.x, p.y)
          ctx.rotate(p.rot)
          ctx.fillStyle = color
          fillSparkle(ctx, p.r * 1.6)
          ctx.restore()
        } else {
          const size = p.r * 2
          ctx.drawImage(dotSprites[p.color], p.x - size / 2, p.y - size / 2, size, size)
        }
        return
      }

      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.rot)
      ctx.fillStyle = color
      if (motion === 'tumble') {
        // Turning over in the air: squash across the width as it flips
        const turn = Math.cos(p.flip)
        ctx.scale(Math.sign(turn) * Math.max(0.12, Math.abs(turn)), 1)
        if (type === 'confetti') {
          ctx.fillRect(-p.r * 0.8, -p.r * 0.45, p.r * 1.6, p.r * 0.9)
        } else if (type === 'petals') {
          ctx.beginPath()
          ctx.ellipse(0, 0, p.r * 0.55, p.r, 0, 0, TAU)
          ctx.fill()
        } else {
          fillLeaf(ctx, p.r)
        }
      } else if (type === 'hearts') {
        fillHeart(ctx, p.r)
      } else {
        ctx.beginPath()
        ctx.arc(0, 0, p.r, 0, TAU)
        ctx.fill()
      }
      ctx.restore()
    }

    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
      last = now
      clock += dt

      const target = targetStrength()
      strength += (target - strength) * Math.min(1, dt * (target > strength ? 1.6 : 3))

      ctx.clearRect(0, 0, width, height)

      // Stop drawing once fully faded out while paused
      if (pausedRef.current && strength < 0.01) {
        strength = 0
        running = false
        return
      }

      // A breeze that slowly changes strength and direction
      const breeze = (Math.sin(clock * 0.07) * 0.6 + Math.sin(clock * 0.13 + 1.3) * 0.4) * 9

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]
        p.age += dt

        p.x += (breeze * p.z + Math.cos(clock * p.swayFreq + p.phase) * p.swayAmp * p.swayFreq) * dt
        p.y += p.vy * dt
        if (p.spin) p.rot += p.spin * dt
        if (p.flipSpeed) p.flip += p.flipSpeed * dt

        if (p.x < -40) p.x += width + 80
        else if (p.x > width + 40) p.x -= width + 80

        let alpha = p.alpha * strength * Math.min(1, p.age / 0.8)

        if (motion === 'twinkle') {
          const shine = 0.5 + 0.5 * Math.sin(clock * p.twinkle + p.phase)
          alpha *= (0.3 + 0.7 * shine) * Math.min(1, (p.life - p.age) / 1.2)
          if (p.age >= p.life || p.y < -20) {
            particles[i] = createParticle(motion, type, width, height, palette.length, true)
            continue
          }
        } else if (p.y > height + p.r * 3 + 10) {
          particles[i] = createParticle(motion, type, width, height, palette.length, false)
          continue
        }

        if (alpha > 0.005) draw(p, alpha)
      }
      ctx.globalAlpha = 1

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
    window.addEventListener('resize', resize)
    if (!pausedRef.current) start()

    return () => {
      running = false
      wakeRef.current = () => {}
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
    }
  }, [type, colorKey, enabled])

  if (!enabled) return null

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        pointerEvents: 'none',
      }}
    />
  )
}

export default ParticleEffect
