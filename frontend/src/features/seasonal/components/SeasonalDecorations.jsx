/**
 * SEASONAL DECORATIONS
 *
 * Line-drawn seasonal motifs in two corners of the screen (wide screens only),
 * one consistent style for every season: drawn in the theme's accent colour,
 * moving slowly (turning, swaying or gently pulsing). Behind the content.
 */

import React from 'react'
import { useSeasonContext } from '../../../context/useSeasonContext'
import { useTheme } from '../../../context/ThemeContext'
import { seasonalEffectsEnabled } from '../config/effects'
import '../styles/seasonal-decorations.css'

/* ── Motifs: SVG paths centred on 0,0, sized by r ── */

const n = (v) => Math.round(v * 100) / 100
const pt = (x, y) => `${n(x)} ${n(y)}`
const circle = (cx, cy, r) =>
  `M${pt(cx + r, cy)}A${n(r)} ${n(r)} 0 1 0 ${pt(cx - r, cy)}A${n(r)} ${n(r)} 0 1 0 ${pt(cx + r, cy)}Z`
const rotate = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]

// Six-armed snow crystal: two pairs of side branches per arm, hexagon core
function crystal(r) {
  let d = ''
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 - Math.PI / 2
    const ux = Math.cos(a)
    const uy = Math.sin(a)
    d += `M${pt(ux * r * 0.16, uy * r * 0.16)}L${pt(ux * r, uy * r)}`
    for (const [at, length] of [[0.42, 0.3], [0.7, 0.2]]) {
      for (const side of [-1, 1]) {
        const b = a + side * (Math.PI / 4)
        const bx = ux * r * at
        const by = uy * r * at
        d += `M${pt(bx, by)}L${pt(bx + Math.cos(b) * r * length, by + Math.sin(b) * r * length)}`
      }
    }
  }
  for (let i = 0; i <= 6; i++) {
    const a = (i * Math.PI) / 3
    d += `${i === 0 ? 'M' : 'L'}${pt(Math.cos(a) * r * 0.16, Math.sin(a) * r * 0.16)}`
  }
  return `${d}Z`
}

// Maple leaf with stem and veins (drawn on a 100-unit grid, then scaled)
function maple(r) {
  const outline = [
    [50, 8], [56, 26], [70, 18], [66, 36], [86, 30], [78, 46], [92, 52], [74, 60], [78, 70], [58, 66],
    [54, 82], [50, 74], [46, 82], [42, 66], [22, 70], [26, 60], [8, 52], [22, 46], [14, 30], [34, 36],
    [30, 18], [44, 26],
  ]
  const s = (x, y) => pt(((x - 50) / 50) * r, ((y - 50) / 50) * r)
  let d = outline.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${s(x, y)}`).join('') + 'Z'
  d += `M${s(50, 74)}L${s(50, 97)}`
  d += `M${s(50, 72)}L${s(50, 24)}M${s(50, 60)}L${s(80, 38)}M${s(50, 60)}L${s(20, 38)}`
  d += `M${s(50, 67)}L${s(73, 64)}M${s(50, 67)}L${s(27, 64)}`
  return d
}

// Five-petal blossom with notched petals and stamens
function blossom(r) {
  let d = ''
  const petal = [
    [0, 0], [-0.42, -0.2], [-0.52, -0.78], [-0.16, -0.96], [0, -0.82], [0.16, -0.96], [0.52, -0.78], [0.42, -0.2],
  ]
  for (let k = 0; k < 5; k++) {
    const a = (k * 2 * Math.PI) / 5
    const q = petal.map(([x, y]) => rotate(x * r, y * r, a))
    d += `M${pt(...q[0])}C${pt(...q[1])} ${pt(...q[2])} ${pt(...q[3])}L${pt(...q[4])}L${pt(...q[5])}C${pt(...q[6])} ${pt(...q[7])} ${pt(...q[0])}Z`
    const [sx, sy] = rotate(0, -0.36 * r, a + Math.PI / 5)
    const [ix, iy] = rotate(0, -0.15 * r, a + Math.PI / 5)
    d += `M${pt(ix, iy)}L${pt(sx, sy)}${circle(sx, sy, r * 0.04)}`
  }
  return d + circle(0, 0, r * 0.12)
}

// Sun: disc and twelve rays of two lengths
function sun(r) {
  let d = circle(0, 0, r * 0.4)
  for (let k = 0; k < 12; k++) {
    const a = (k * Math.PI) / 6
    const outer = k % 2 === 0 ? r * 0.94 : r * 0.76
    d += `M${pt(Math.cos(a) * r * 0.56, Math.sin(a) * r * 0.56)}L${pt(Math.cos(a) * outer, Math.sin(a) * outer)}`
  }
  return d
}

// Crescent moon: the part of one circle outside a second, offset circle
function moon(r) {
  const R1 = 0.78 * r
  const R2 = 0.66 * r
  const cx = 0.34 * r
  const cy = -0.2 * r
  const dist = Math.hypot(cx, cy)
  const a = (R1 * R1 - R2 * R2 + dist * dist) / (2 * dist)
  const h = Math.sqrt(R1 * R1 - a * a)
  const px = (a * cx) / dist
  const py = (a * cy) / dist
  const i1 = [px + (h * cy) / dist, py - (h * cx) / dist]
  const i2 = [px - (h * cy) / dist, py + (h * cx) / dist]
  return `M${pt(...i1)}A${n(R1)} ${n(R1)} 0 1 0 ${pt(...i2)}A${n(R2)} ${n(R2)} 0 1 1 ${pt(...i1)}Z`
}

function heart(r) {
  return `M${pt(0, 0.78 * r)}C${pt(-1.05 * r, 0.02 * r)} ${pt(-0.58 * r, -0.92 * r)} ${pt(0, -0.36 * r)}C${pt(0.58 * r, -0.92 * r)} ${pt(1.05 * r, 0.02 * r)} ${pt(0, 0.78 * r)}Z`
}

// Firework: twelve rays with a spark at the end of each
function burst(r) {
  let d = ''
  for (let k = 0; k < 12; k++) {
    const a = (k * Math.PI) / 6
    const outer = k % 2 === 0 ? r * 0.86 : r * 0.62
    d += `M${pt(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2)}L${pt(Math.cos(a) * outer, Math.sin(a) * outer)}`
    d += circle(Math.cos(a) * (outer + r * 0.11), Math.sin(a) * (outer + r * 0.11), r * 0.04)
  }
  return d
}

// Paper lantern with caps, ribs, string and tassel
function lantern(r) {
  const s = (x, y) => pt(x * r, y * r)
  let d = `M${s(-0.6, 0.06)}A${n(0.6 * r)} ${n(0.5 * r)} 0 1 0 ${s(0.6, 0.06)}A${n(0.6 * r)} ${n(0.5 * r)} 0 1 0 ${s(-0.6, 0.06)}Z`
  d += `M${s(0, -0.44)}A${n(0.3 * r)} ${n(0.5 * r)} 0 0 0 ${s(0, 0.56)}A${n(0.3 * r)} ${n(0.5 * r)} 0 0 0 ${s(0, -0.44)}Z`
  d += `M${s(0, -0.44)}L${s(0, 0.56)}`
  d += `M${s(-0.26, -0.44)}L${s(-0.26, -0.56)}L${s(0.26, -0.56)}L${s(0.26, -0.44)}`
  d += `M${s(-0.26, 0.56)}L${s(-0.26, 0.66)}L${s(0.26, 0.66)}L${s(0.26, 0.56)}`
  d += `M${s(0, -0.56)}L${s(0, -0.95)}M${s(0, 0.66)}L${s(0, 0.98)}M${s(-0.08, 0.72)}L${s(-0.08, 0.93)}M${s(0.08, 0.72)}L${s(0.08, 0.93)}`
  return d
}

// Christmas bauble with cap, hanging loop and two bands
function bauble(r) {
  const s = (x, y) => pt(x * r, y * r)
  let d = circle(0, 0.16 * r, 0.66 * r)
  d += `M${s(-0.17, -0.5)}L${s(-0.17, -0.62)}L${s(0.17, -0.62)}L${s(0.17, -0.5)}`
  d += circle(0, -0.72 * r, 0.09 * r)
  d += `M${s(0, -0.81)}L${s(0, -1)}`
  d += `M${s(-0.63, -0.02)}Q${s(0, 0.22)} ${s(0.63, -0.02)}M${s(-0.62, 0.36)}Q${s(0, 0.6)} ${s(0.62, 0.36)}`
  return d
}

// Four-pointed sparkle
function sparkle(r) {
  const w = 0.2 * r
  return `M${pt(0, -r)}Q${pt(w, -w)} ${pt(r, 0)}Q${pt(w, w)} ${pt(0, r)}Q${pt(-w, w)} ${pt(-r, 0)}Q${pt(-w, -w)} ${pt(0, -r)}Z`
}

// Five-pointed star outline
function star(r) {
  let d = ''
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? r : r * 0.45
    const a = (i * Math.PI) / 5 - Math.PI / 2
    d += `${i === 0 ? 'M' : 'L'}${pt(Math.cos(a) * radius, Math.sin(a) * radius)}`
  }
  return `${d}Z`
}

const MOTIFS = { crystal, maple, blossom, sun, moon, heart, burst, lantern, bauble, sparkle, star }
const LARGE = 34
const SMALL = 12
const PATHS = Object.fromEntries(
  Object.entries(MOTIFS).map(([name, draw]) => [name, { large: draw(LARGE), small: draw(SMALL) }])
)

// Each season: [motif, motion] for the large and the small piece
const SEASON_ART = {
  winter: { large: ['crystal', 'turn'], small: ['crystal', 'turn'] },
  christmas: { large: ['bauble', 'swing'], small: ['star', 'turn'] },
  autumn: { large: ['maple', 'sway'], small: ['maple', 'sway'] },
  fall: { large: ['maple', 'sway'], small: ['maple', 'sway'] },
  thanksgiving: { large: ['maple', 'sway'], small: ['maple', 'sway'] },
  spring: { large: ['blossom', 'sway'], small: ['blossom', 'turn'] },
  easter: { large: ['blossom', 'sway'], small: ['blossom', 'turn'] },
  summer: { large: ['sun', 'turn'], small: ['sparkle', 'pulse'] },
  halloween: { large: ['moon', 'sway'], small: ['sparkle', 'pulse'] },
  valentine: { large: ['heart', 'sway'], small: ['heart', 'pulse'] },
  new_year: { large: ['burst', 'pulse'], small: ['sparkle', 'pulse'] },
  newyear: { large: ['burst', 'pulse'], small: ['sparkle', 'pulse'] },
  cny: { large: ['lantern', 'swing'], small: ['sparkle', 'pulse'] },
  default: { large: ['sparkle', 'turn'], small: ['sparkle', 'pulse'] },
}

// The motif moves inside a group placed by the outer translate, so the CSS
// animation can't overwrite the SVG position
const Ornament = ({ x, y, d, motion, reverse }) => (
  <g transform={`translate(${x} ${y})`}>
    <path className={`ornament ornament--${motion}${reverse ? ' ornament--reverse' : ''}`} d={d} />
  </g>
)

function CornerArt({ corner, art, color }) {
  const top = corner === 'top-left'
  const [largeMotif, largeMotion] = art.large
  const [smallMotif, smallMotion] = art.small
  return (
    <svg
      className={`decoration decoration--${corner} seasonal-ornaments`}
      viewBox="0 0 100 100"
      xmlns="http://www.w3.org/2000/svg"
    >
      <g fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <Ornament
          x={top ? 42 : 58}
          y={top ? 42 : 58}
          d={PATHS[largeMotif].large}
          motion={largeMotion}
          reverse={!top}
        />
        <Ornament
          x={top ? 86 : 14}
          y={top ? 84 : 16}
          d={PATHS[smallMotif].small}
          motion={smallMotion}
          reverse={top}
        />
      </g>
      <g fill={color} opacity="0.45">
        <circle cx={top ? 14 : 16} cy={top ? 88 : 60} r="1.5" />
        <circle cx={top ? 84 : 60} cy={top ? 12 : 10} r="1.2" />
      </g>
    </svg>
  )
}

export const SeasonalDecorations = () => {
  const { season, config: seasonConfig, animationsEnabled, effectsPaused } = useSeasonContext()
  const { theme } = useTheme()

  if (!animationsEnabled || !seasonalEffectsEnabled(theme)) {
    return null
  }

  const color = theme?.accent_color || seasonConfig?.colors?.accent || '#4da6ff'
  const art = SEASON_ART[season] || SEASON_ART.default

  return (
    <div
      className="seasonal-decorations"
      data-season={season}
      data-paused={effectsPaused ? 'true' : undefined}
      aria-hidden="true"
    >
      <CornerArt corner="top-left" art={art} color={color} />
      <CornerArt corner="bottom-right" art={art} color={color} />
    </div>
  )
}

export default SeasonalDecorations
