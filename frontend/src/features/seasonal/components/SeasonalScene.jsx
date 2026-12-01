/**
 * SEASONAL SCENE
 *
 * The season as a place, at the foot of the hero: a layered landscape (see
 * config/scenes.js) under the season's sky — a faint aurora in winter, a low
 * sun over the sea in summer, a moon at Halloween, soft fireworks at New Year,
 * sky lanterns at Chinese New Year.
 *
 * The layers rise in gently on load and shift with the pointer and on scroll
 * at different speeds, which gives the scene real depth. It sits behind the
 * content and behind the falling particles (z-index -2 inside the page's own
 * stacking context), so snow falls in front of the mountains.
 */

import React, { useEffect, useMemo, useRef } from 'react'
import { useTheme } from '../../../context/ThemeContext'
import { useSeasonContext } from '../../../context/useSeasonContext'
import { seasonalEffectsEnabled } from '../config/effects'
import { SCENE_H, SCENE_W, buildScene } from '../config/scenes'
import '../styles/scene.css'

// Fixed star positions (% of the hero), a few of them twinkling
const STARS = Array.from({ length: 46 }, (_, i) => {
  const x = (i * 37.7 + (i % 7) * 11.3) % 100
  const y = ((i * 23.3 + (i % 5) * 7.9) % 58) + 2
  return { x, y, r: i % 9 === 0 ? 1.6 : i % 3 === 0 ? 1.1 : 0.8, twinkle: i % 4 === 0, delay: (i % 6) * 0.7 }
})

// Sky lanterns: where they start (% across) and their timing
const LANTERNS = [
  [14, 0, 23], [27, 6.5, 26], [41, 2.5, 21], [56, 10, 25], [67, 4, 22], [79, 13, 27], [88, 8, 24], [33, 15, 28],
]

// Firework bursts: position (% of the hero), size, delay
const FIREWORKS = [
  [22, 18, 1, 0], [74, 12, 1.25, 1.6], [58, 30, 0.8, 3.1], [88, 26, 0.9, 4.4],
]

function burstPath(r) {
  let d = ''
  for (let k = 0; k < 16; k++) {
    const a = (k * Math.PI) / 8
    const inner = r * 0.28
    const outer = k % 2 === 0 ? r : r * 0.74
    d += `M${(Math.cos(a) * inner).toFixed(1)} ${(Math.sin(a) * inner).toFixed(1)}L${(Math.cos(a) * outer).toFixed(1)} ${(Math.sin(a) * outer).toFixed(1)}`
  }
  return d
}
const BURST = burstPath(40)

function Layer({ layer, index, scene }) {
  const snowId = `scene-snow-${index}`
  const landId = `scene-land-${index}`
  return (
    <svg
      className="hero-scene-layer"
      style={{ '--depth': layer.depth, '--i': index }}
      viewBox={`0 0 ${SCENE_W} ${SCENE_H}`}
      preserveAspectRatio="xMidYMax slice"
    >
      <defs>
        <linearGradient id={landId} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={layer.gradient.y1} y2={SCENE_H}>
          <stop offset="0" stopColor={layer.gradient.top} />
          <stop offset="1" stopColor={layer.gradient.bottom} />
        </linearGradient>
      </defs>
      {layer.sea && scene.sun && (
        <g>
          <defs>
            <radialGradient id="scene-sun-glow">
              <stop offset="0" stopColor={scene.sun.glow} stopOpacity="0.9" />
              <stop offset="1" stopColor={scene.sun.glow} stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="1300" cy={layer.sea.horizon} r="250" fill="url(#scene-sun-glow)" opacity="0.55" />
          <circle cx="1300" cy={layer.sea.horizon} r="96" fill={scene.sun.fill} />
        </g>
      )}

      {layer.shapes.map((shape, k) => (
        <path key={k} d={shape.d} fill={shape.fill || `url(#${landId})`} />
      ))}

      {layer.sea && scene.sun && (
        <g className="hero-scene-shimmer" stroke={scene.sun.fill} strokeWidth="3" strokeLinecap="round">
          {[[1250, 1350, 10], [1266, 1332, 22], [1226, 1370, 36], [1278, 1320, 52], [1240, 1358, 70]].map(([x0, x1, dy]) => (
            <line key={dy} x1={x0} x2={x1} y1={layer.sea.horizon + dy} y2={layer.sea.horizon + dy} />
          ))}
        </g>
      )}

      {layer.snow && (
        <>
          <defs>
            <clipPath id={snowId}>
              <path d={layer.snow.clip} />
            </clipPath>
          </defs>
          <path d={layer.snow.d} fill={layer.snow.fill} clipPath={`url(#${snowId})`} />
        </>
      )}

      {layer.rows && <path d={layer.rows.d} stroke={layer.rows.stroke} strokeWidth="1.5" fill="none" opacity="0.6" />}

      {layer.trees?.map((tree, k) => (
        <path
          key={k}
          d={tree.d}
          fill={tree.fill}
          stroke={tree.stroke || 'none'}
          strokeWidth={tree.stroke ? 2.2 : 0}
          strokeLinecap="round"
        />
      ))}

      {layer.pumpkins && (
        <g>
          <defs>
            <radialGradient id="scene-pumpkin-glow">
              <stop offset="0" stopColor="#ffb54d" stopOpacity="0.75" />
              <stop offset="1" stopColor="#ff8c2a" stopOpacity="0" />
            </radialGradient>
          </defs>
          {layer.pumpkins.map(([x, y], k) => (
            <g key={k} className="scene-pumpkin" transform={`translate(${x} ${y - 8})`}>
              <circle className="scene-pumpkin-glow" r="34" fill="url(#scene-pumpkin-glow)" />
              <ellipse className="scene-pumpkin-body" rx="15" ry="11" />
              <path className="scene-pumpkin-stem" d="M-1.6 -10.5L1.6 -10.5L2.8 -16L-0.4 -16Z" />
              <path
                className="scene-pumpkin-face"
                d="M-8.5 -2.5L-4 -6.5L-2.2 -1.2Z M8.5 -2.5L4 -6.5L2.2 -1.2Z M-8.5 2.6Q0 9.5 8.5 2.6L5 3.8L3.4 2.2L1.6 4.2L0 2.6L-1.6 4.2L-3.4 2.2L-5 3.8Z"
              />
            </g>
          ))}
        </g>
      )}

      {layer.windows && (
        <g fill={scene.lightColor} className="hero-scene-windows">
          {layer.windows.map(([x, y], k) => (
            <rect key={k} x={x} y={y} width="4" height="5" rx="0.6" opacity={0.35 + (k % 4) * 0.12} />
          ))}
        </g>
      )}

      {layer.lights && (
        <g fill={scene.lightColor}>
          {layer.lights.map(([x, y], k) => (
            <circle key={k} className="hero-scene-light" cx={x} cy={y} r="2.4" style={{ animationDelay: `${(k % 7) * 0.6}s` }} />
          ))}
        </g>
      )}
    </svg>
  )
}

export default function SeasonalScene() {
  const { theme } = useTheme()
  const { season, animationsEnabled, effectsPaused } = useSeasonContext()
  const rootRef = useRef(null)
  const enabled = seasonalEffectsEnabled(theme)
  const sceneSeason = theme?.season || season

  const scene = useMemo(
    () =>
      enabled
        ? buildScene(sceneSeason, {
            background: theme?.background_color,
            accent: theme?.accent_color,
            primary: theme?.primary_color,
          })
        : null,
    [enabled, sceneSeason, theme?.background_color, theme?.accent_color, theme?.primary_color]
  )

  // Parallax: layers follow the pointer a little, and lag behind on scroll
  useEffect(() => {
    const root = rootRef.current
    if (!scene || !root || !animationsEnabled) return undefined
    const finePointer = window.matchMedia('(pointer: fine)').matches
    let target = 0
    let current = 0
    let frame = 0
    let visible = true

    const step = () => {
      frame = 0
      current += (target - current) * 0.08
      root.style.setProperty('--px', current.toFixed(4))
      root.style.setProperty('--sy', Math.min(window.scrollY, window.innerHeight * 1.2).toFixed(1))
      if (Math.abs(target - current) > 0.001) schedule()
    }
    const schedule = () => {
      if (!frame && visible) frame = requestAnimationFrame(step)
    }
    const onPointer = (e) => {
      target = (e.clientX / window.innerWidth - 0.5) * 2
      schedule()
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) schedule()
    })
    observer.observe(root)
    if (finePointer) window.addEventListener('pointermove', onPointer, { passive: true })
    window.addEventListener('scroll', schedule, { passive: true })
    schedule()

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('pointermove', onPointer)
      window.removeEventListener('scroll', schedule)
    }
  }, [scene, animationsEnabled])

  if (!scene) return null

  const classes = [
    'hero-scene',
    `hero-scene--${scene.sky}`,
    scene.dark ? 'is-night' : '',
    effectsPaused ? 'is-still' : '',
    animationsEnabled ? '' : 'no-motion',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div ref={rootRef} className={classes} aria-hidden="true" style={{ '--horizon': scene.horizon, '--scene-light': scene.lightColor }}>
      <div className="hero-scene-sky" />

      {scene.stars && (
        <div className="hero-scene-stars">
          {STARS.map((s, i) => (
            <span
              key={i}
              className={`hero-scene-star${s.twinkle ? ' hero-scene-twinkle' : ''}`}
              style={{
                left: `${s.x}%`,
                top: `${s.y}%`,
                width: `${s.r * 2}px`,
                height: `${s.r * 2}px`,
                animationDelay: s.twinkle ? `${s.delay}s` : undefined,
              }}
            />
          ))}
        </div>
      )}

      {scene.aurora && (
        <svg className="hero-scene-aurora" viewBox="0 0 1600 400" preserveAspectRatio="none">
          <defs>
            {scene.aurora.map((color, i) => (
              <linearGradient key={i} id={`scene-aurora-${i}`} x1="0" x2="1" y1="0" y2="0">
                <stop offset="0" stopColor={color} stopOpacity="0" />
                <stop offset="0.35" stopColor={color} stopOpacity="0.9" />
                <stop offset="0.7" stopColor={color} stopOpacity="0.6" />
                <stop offset="1" stopColor={color} stopOpacity="0" />
              </linearGradient>
            ))}
          </defs>
          <path className="hero-scene-ribbon" d="M-100 190C180 90 420 250 720 150S1240 60 1700 170L1700 240C1240 130 980 250 720 220S180 160 -100 260Z" fill="url(#scene-aurora-0)" />
          <path className="hero-scene-ribbon hero-scene-ribbon--2" d="M-100 120C260 40 520 170 860 90S1360 30 1700 110L1700 150C1360 80 1100 190 860 150S260 100 -100 170Z" fill="url(#scene-aurora-1)" />
        </svg>
      )}

      {scene.moon && (
        <div className="hero-scene-moon" style={{ '--moon': scene.moon.fill, '--moon-glow': scene.moon.glow }} />
      )}

      {scene.harvestMoon && (
        <div
          className="hero-scene-harvest-moon"
          style={{ '--moon': scene.harvestMoon.fill, '--moon-glow': scene.harvestMoon.glow }}
        />
      )}

      {scene.sky === 'fireworks' && (
        <svg className="hero-scene-fireworks" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">
          {FIREWORKS.map(([x, y, s, delay], i) => (
            <g key={i} transform={`translate(${x} ${y}) scale(${s * 0.12})`}>
              <path
                className="hero-scene-burst"
                d={BURST}
                stroke={i % 2 === 0 ? scene.accent : scene.lightColor}
                strokeWidth="2.4"
                strokeLinecap="round"
                fill="none"
                style={{ animationDelay: `${delay}s` }}
              />
            </g>
          ))}
        </svg>
      )}

      {scene.sky === 'lanterns' && (
        <div className="hero-scene-lanterns">
          {LANTERNS.map(([x, delay, duration], i) => (
            <span
              key={i}
              className="hero-scene-lantern"
              style={{ left: `${x}%`, animationDelay: `${delay}s`, animationDuration: `${duration}s`, '--sway': `${(i % 2 ? 1 : -1) * (8 + (i % 3) * 6)}px` }}
            />
          ))}
        </div>
      )}

      {scene.layers.map((layer, i) => (
        <Layer key={i} layer={layer} index={i} scene={scene} />
      ))}

      <div className="hero-scene-mist" />
    </div>
  )
}
