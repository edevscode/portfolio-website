import React, { useMemo } from 'react'
import { resolveThemeTokens } from '../../../utils/color'
import {
  particleMotion,
  particlePalette,
  particleShapeFor,
  seasonalEffectsEnabled,
} from '../../../features/seasonal/config/effects'
import { SCENE_H, buildScene } from '../../../features/seasonal/config/scenes'

/**
 * A miniature of the portfolio's first screen in one ready-made theme: the
 * navigation, headline, buttons and photo in the theme's colours, the season's
 * landscape under its sky, its particles, and what settles on the photo and
 * button.
 */

// Where the particles sit in the miniature: x, y, size, turn
const SPOTS = [
  [152, 40, 1, 20], [236, 34, 0.8, 75], [302, 50, 1.15, 140], [176, 152, 1, 200], [118, 172, 0.8, 300],
  [60, 154, 1.1, 40], [302, 182, 0.9, 110], [14, 112, 0.9, 250], [178, 98, 0.75, 330], [96, 44, 0.9, 160],
]

const leaf = (s) => `M0 ${-5 * s}C${4 * s} ${-2.4 * s} ${3 * s} ${2.6 * s} 0 ${5 * s}C${-3 * s} ${2.6 * s} ${-4 * s} ${-2.4 * s} 0 ${-5 * s}Z`
const heart = (s) => `M0 ${2 * s}C${-5 * s} ${-2 * s} ${-2.6 * s} ${-5.4 * s} 0 ${-2.6 * s}C${2.6 * s} ${-5.4 * s} ${5 * s} ${-2 * s} 0 ${2 * s}Z`
const sparkle = (s) => {
  const r = 4.5 * s
  const w = r * 0.22
  return `M0 ${-r}Q${w} ${-w} ${r} 0Q${w} ${w} 0 ${r}Q${-w} ${w} ${-r} 0Q${-w} ${-w} 0 ${-r}Z`
}
const crystal = (s) => {
  let d = ''
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3
    d += `M0 0L${(Math.cos(a) * 4.5 * s).toFixed(2)} ${(Math.sin(a) * 4.5 * s).toFixed(2)}`
  }
  return d
}

function Particle({ shape, x, y, size, turn, color, dark }) {
  const at = `translate(${x} ${y}) rotate(${turn})`
  switch (shape) {
    case 'leaves':
      return <path d={leaf(size)} transform={at} fill={color} opacity="0.85" />
    case 'petals':
      return <ellipse rx={2.2 * size} ry={3.6 * size} transform={at} fill={color} opacity="0.85" />
    case 'hearts':
      return <path d={heart(size)} transform={`translate(${x} ${y})`} fill={color} opacity="0.85" />
    case 'confetti':
      return <rect x={-3 * size} y={-1.6 * size} width={6 * size} height={3.2 * size} transform={at} fill={color} />
    case 'fireflies':
    case 'embers':
      return (
        <g transform={`translate(${x} ${y})`}>
          <circle r={5.5 * size} fill={color} opacity="0.22" />
          <circle r={1.7 * size} fill={color} />
        </g>
      )
    case 'light-particles':
    case 'sparkles':
      return <path d={sparkle(size)} transform={`translate(${x} ${y})`} fill={color} />
    default:
      // Snow: soft flakes, the largest drawn as crystals
      if (size > 1.05) {
        return (
          <path
            d={crystal(size)}
            transform={`translate(${x} ${y}) rotate(${turn})`}
            fill="none"
            stroke={color}
            strokeWidth="1"
            strokeLinecap="round"
            opacity="0.9"
          />
        )
      }
      return <circle cx={x} cy={y} r={2.1 * size} fill={color} opacity={dark ? 0.9 : 0.7} />
  }
}

// What has settled on the photo's top edge and on the main button
function Settled({ shape, motion, palette, accent }) {
  if (motion === 'fall') {
    return (
      <g>
        <path
          d="M203 57Q208 49 218 50T238 48T258 50T278 49Q287 50 289 57Z"
          fill="#ffffff"
          stroke={accent}
          strokeOpacity="0.55"
          strokeWidth="0.8"
        />
        <path d="M31 121Q35 116 44 117T62 116Q71 116 75 121Z" fill="#ffffff" stroke={accent} strokeOpacity="0.55" strokeWidth="0.7" />
      </g>
    )
  }
  if (motion !== 'tumble' && motion !== 'float') return null
  const pieces = [[214, 52], [241, 51.5], [266, 52.5], [40, 118], [64, 118.5]]
  return (
    <g>
      {pieces.map(([x, y], i) => {
        const color = palette[i % palette.length]
        if (shape === 'hearts') return <path key={i} d={heart(0.95)} transform={`translate(${x} ${y})`} fill={color} />
        if (shape === 'confetti') {
          return <rect key={i} x="-3.2" y="-1.4" width="6.4" height="2.8" transform={`translate(${x} ${y + 1}) rotate(${i * 17 - 20})`} fill={color} />
        }
        if (shape === 'petals') return <ellipse key={i} rx="3.6" ry="1.9" transform={`translate(${x} ${y + 1}) rotate(${i * 9 - 10})`} fill={color} />
        return <path key={i} d={leaf(0.9)} transform={`translate(${x} ${y + 1}) rotate(${90 + i * 12 - 18})`} fill={color} />
      })}
    </g>
  )
}

export default function ThemePreview({ entry, className = '' }) {
  const t = resolveThemeTokens(entry)
  const effects = seasonalEffectsEnabled(entry)
  const shape = particleShapeFor(entry)
  const motion = particleMotion(shape)
  const palette = particlePalette(shape, {
    accent: entry.accent_color,
    primary: entry.primary_color,
    secondary: entry.secondary_color,
    background: entry.background_color,
  })
  const id = `tp-${entry.slug}`
  // The season's landscape, as on the site, scaled into the bottom of the card
  const scene = useMemo(
    () =>
      effects
        ? buildScene(entry.season, {
            background: entry.background_color,
            accent: entry.accent_color,
            primary: entry.primary_color,
          })
        : null,
    [effects, entry.season, entry.background_color, entry.accent_color, entry.primary_color]
  )
  const landTop = 200 - SCENE_H * 0.2

  return (
    <svg className={`tp-svg ${className}`} viewBox="0 0 320 200" role="img" aria-label={`Preview of ${entry.name}`}>
      <defs>
        <clipPath id={`${id}-photo`}>
          <rect x="202" y="56" width="88" height="110" rx="10" />
        </clipPath>
        {scene && (
          <linearGradient id={`${id}-sky`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0.3" stopColor={scene.horizon} stopOpacity="0" />
            <stop offset="0.8" stopColor={scene.horizon} stopOpacity="1" />
          </linearGradient>
        )}
        {scene?.layers.map((layer, i) =>
          layer.snow ? (
            <clipPath key={i} id={`${id}-snow-${i}`}>
              <path d={layer.snow.clip} />
            </clipPath>
          ) : null
        )}
      </defs>

      <rect width="320" height="200" fill={t.bg} />

      {/* Sky and landscape */}
      {scene && (
        <g>
          <rect y="24" width="320" height="176" fill={`url(#${id}-sky)`} />
          {scene.stars &&
            SPOTS.map(([x, y], i) => <circle key={i} cx={(x * 1.7) % 320} cy={30 + ((y * 0.6) % 90)} r="0.7" fill="#ffffff" opacity="0.6" />)}
          {scene.moon && <circle cx="176" cy="42" r="9" fill={scene.moon.fill} opacity="0.9" />}
          {scene.sky === 'lanterns' &&
            [[118, 150], [176, 128], [300, 142]].map(([x, y]) => (
              <g key={x}>
                <circle cx={x} cy={y} r="5" fill={scene.lightColor} opacity="0.25" />
                <rect x={x - 1.6} y={y - 2} width="3.2" height="4" rx="1" fill={scene.lightColor} />
              </g>
            ))}
          <g transform={`translate(0 ${landTop}) scale(0.2)`}>
            {scene.layers.map((layer, i) => (
              <g key={i}>
                {layer.sea && scene.sun && <circle cx="1080" cy={layer.sea.horizon} r="96" fill={scene.sun.fill} />}
                {layer.shapes.map((shape, k) => (
                  <path key={k} d={shape.d} fill={shape.fill || layer.gradient.top} />
                ))}
                {layer.snow && <path d={layer.snow.d} fill={layer.snow.fill} clipPath={`url(#${id}-snow-${i})`} />}
                {layer.trees?.map((tree, k) => (
                  <path key={k} d={tree.d} fill={tree.fill} stroke={tree.stroke || 'none'} strokeWidth={tree.stroke ? 2.2 : 0} />
                ))}
                {layer.windows?.map(([x, y], k) => (
                  <rect key={k} x={x} y={y} width="4" height="5" fill={scene.lightColor} opacity="0.55" />
                ))}
              </g>
            ))}
          </g>
        </g>
      )}

      {/* Navigation */}
      <rect width="320" height="24" fill={entry.primary_color} />
      <rect x="16" y="9" width="56" height="6" rx="3" fill={t.onPrimary} opacity="0.9" />
      {[172, 196, 220].map((x) => (
        <rect key={x} x={x} y="10.5" width="17" height="3.5" rx="1.75" fill={t.onPrimary} opacity="0.5" />
      ))}
      <rect x="262" y="7" width="44" height="10" rx="5" fill={entry.accent_color} />

      {/* Headline, role, buttons */}
      <rect x="28" y="66" width="132" height="11" rx="3" fill={t.heading} />
      <rect x="28" y="81" width="104" height="11" rx="3" fill={t.heading} />
      <rect x="28" y="101" width="80" height="5" rx="2.5" fill={t.accentText} opacity="0.9" />
      <rect x="28" y="121" width="50" height="14" rx="5" fill={entry.accent_color} />
      <rect x="84.5" y="121.5" width="45" height="13" rx="5" fill="none" stroke={t.borderStrong} />
      <rect x="28" y="148" width="104" height="1" fill={t.border} />

      {/* Photo: a light studio portrait in every theme, like the real one */}
      <rect x="202" y="56" width="88" height="110" rx="10" fill="#eef0f3" stroke={t.isDarkBg ? 'rgba(255,255,255,0.18)' : 'rgba(15,23,42,0.12)'} />
      <g clipPath={`url(#${id}-photo)`} fill="#cdd3db">
        <circle cx="246" cy="100" r="17" />
        <ellipse cx="246" cy="158" rx="38" ry="28" />
      </g>

      {effects && <Settled shape={shape} motion={motion} palette={palette} accent={entry.accent_color} />}
      {effects &&
        SPOTS.map(([x, y, size, turn], i) => (
          <Particle
            key={i}
            shape={shape}
            x={x}
            y={y}
            size={size}
            turn={turn}
            color={palette[i % palette.length]}
            dark={t.isDarkBg}
          />
        ))}
    </svg>
  )
}
