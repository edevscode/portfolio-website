/**
 * SEASONAL RITUAL
 *
 * The spirit of the season in the hero: a one-line story of what the season
 * means to people (config/rituals.js) and a small ritual the visitor can take
 * part in by clicking or touching the sky, or with the caption's button
 * (keyboard and screen readers). Christmas brings the Filipino parol, Easter a
 * hunt for eggs hidden across the page.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useTheme } from '../../../context/ThemeContext'
import { useSeasonContext } from '../../../context/useSeasonContext'
import { hexToRgba, mixHex, normalizeHex, resolveThemeTokens } from '../../../utils/color'
import { particlePalette, seasonalEffectsEnabled } from '../config/effects'
import { ritualFor } from '../config/rituals'
import { SCENE_H, SCENE_W, SUMMER_SEA } from '../config/scenes'
import { createRitualEngine } from './ritualEngine'
import EasterEgg from './EasterEgg'
import { foundEggs } from '../config/eggs'
import '../styles/ritual.css'

const rand = (min, max) => min + Math.random() * (max - min)

// Colours for the ritual, from the theme
function ritualLook(theme, ritual) {
  const tokens = resolveThemeTokens(theme)
  const accent = normalizeHex(theme.accent_color, '#c46e86')
  const primary = normalizeHex(theme.primary_color, accent)
  const colors = { accent, primary, secondary: theme.secondary_color, background: theme.background_color }
  const font = (typeof window !== 'undefined' && window.getComputedStyle(document.body).fontFamily) || 'sans-serif'
  const palettes = {
    heart: [accent, mixHex(accent, 0.7, '#ffffff'), mixHex(accent, 0.75, primary)],
    thanks: [accent, mixHex(accent, 0.6, '#b8862b'), mixHex(accent, 0.6, primary)],
    firework: [accent, mixHex(accent, 0.5, '#ffffff'), '#f2d48a', mixHex(accent, 0.5, '#c58b9a'), '#bcd0e6'],
    gust: particlePalette(ritual?.piece === 'leaves' ? 'leaves' : 'petals', colors),
  }
  return {
    dark: tokens.isDarkBg,
    font,
    ink: tokens.surfaceText,
    muted: tokens.surfaceMuted,
    pill: hexToRgba(tokens.surface, 0.94),
    glow: hexToRgba(accent, 0.45),
    palette: palettes[ritual?.kind] || [accent],
    lantern: { inner: '#ffbd6b', outer: mixHex(primary, 0.8, '#c2412d'), cap: accent, glow: 'rgba(255, 170, 80, 0.6)' },
    toro: { inner: '#ffd9a0', glow: 'rgba(255, 200, 120, 0.5)', frame: 'rgba(110, 72, 36, 0.55)', base: '#6b4a2b' },
  }
}

// Where the sea meets the sky in the summer scene, in hero pixels
function seaLine(hero) {
  const layer = hero.querySelector('.hero-scene-layer')
  const heroTop = hero.getBoundingClientRect().top
  if (!layer) return hero.clientHeight * 0.82
  const r = layer.getBoundingClientRect()
  const scale = Math.max(r.width / SCENE_W, r.height / SCENE_H)
  return r.bottom - (SCENE_H - SUMMER_SEA) * scale - heroTop
}

/* ── The parol (Christmas) ── */

const PAROL_PATTERNS = ['steady', 'kaleidoscope', 'pulse', 'chase']

function starPath(cx, cy, outer, inner) {
  let d = ''
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner
    const a = (i * Math.PI) / 5 - Math.PI / 2
    d += `${i === 0 ? 'M' : 'L'}${(cx + Math.cos(a) * r).toFixed(1)} ${(cy + Math.sin(a) * r).toFixed(1)}`
  }
  return `${d}Z`
}
const STAR = starPath(60, 64, 40, 17)
const STAR_INNER = starPath(60, 64, 20, 8.5)
const BULBS = Array.from({ length: 9 }, (_, i) => {
  const a = -Math.PI / 2 + (i * 2 * Math.PI) / 9
  return [60 + Math.cos(a) * 47, 64 + Math.sin(a) * 47]
})

function Parol({ nights, pattern, accent, onClick, still }) {
  return (
    <button
      type="button"
      className={`hero-parol is-${PAROL_PATTERNS[pattern]}${still ? ' is-still' : ''}`}
      onClick={onClick}
      aria-label={`Parol, the Filipino Christmas star. ${nights} of 9 nights of Simbang Gabi lit. Change its light.`}
    >
      <svg viewBox="0 0 120 196" aria-hidden="true">
        <defs>
          <radialGradient id="parol-light" cx="50%" cy="46%" r="60%">
            <stop offset="0" stopColor="#fffbea" />
            <stop offset="0.45" stopColor="#ffd98a" />
            <stop offset="1" stopColor={accent} />
          </radialGradient>
        </defs>
        <line x1="60" y1="0" x2="60" y2="17" stroke="#b9975b" strokeWidth="1.5" />
        <g className="hero-parol-tails" fill="none" strokeLinecap="round">
          <path d="M52 108C42 128 60 140 48 160S50 182 44 192" stroke={accent} strokeWidth="3" />
          <path d="M60 111C60 132 66 146 60 166S62 184 60 194" stroke="#d9b45a" strokeWidth="2.4" />
          <path d="M68 108C78 128 60 140 72 160S70 182 76 192" stroke={accent} strokeWidth="3" />
        </g>
        <circle cx="60" cy="64" r="47" fill="none" stroke="#d9b45a" strokeWidth="2.2" opacity="0.9" />
        <g className="hero-parol-star">
          <path d={STAR} fill="url(#parol-light)" stroke="#d9b45a" strokeWidth="1.6" strokeLinejoin="round" />
          <path d={STAR_INNER} fill="#fffdf2" opacity="0.92" />
        </g>
        <g className="hero-parol-bulbs">
          {BULBS.map(([x, y], i) => (
            <circle
              key={i}
              cx={x}
              cy={y}
              r="3.6"
              className={i < nights ? 'is-lit' : undefined}
              style={{ animationDelay: `${i * 0.18}s` }}
            />
          ))}
        </g>
      </svg>
    </button>
  )
}

export default function SeasonalRitual() {
  const { theme } = useTheme()
  const { animationsEnabled, effectsPaused } = useSeasonContext()
  const canvasRef = useRef(null)
  const labelCanvasRef = useRef(null)
  const engineRef = useRef(null)
  const heroRef = useRef(null)
  const [progress, setProgress] = useState(0)
  const [pattern, setPattern] = useState(0)

  const touch = useMemo(() => typeof window !== 'undefined' && window.matchMedia('(hover: none)').matches, [])
  const enabled = seasonalEffectsEnabled(theme)
  const ritual = useMemo(
    () => (enabled ? ritualFor(theme?.season, new Date(), { touch }) : null),
    [enabled, theme?.season, touch]
  )
  const look = useMemo(() => (ritual ? ritualLook(theme, ritual) : null), [theme, ritual])
  const drawn = Boolean(ritual) && animationsEnabled && !['eggs', 'parol'].includes(ritual.kind)

  // Easter: count the eggs found anywhere on the page
  useEffect(() => {
    if (ritual?.kind !== 'eggs') return undefined
    const update = () => setProgress(foundEggs().length)
    update()
    window.addEventListener('pv:egg', update)
    return () => window.removeEventListener('pv:egg', update)
  }, [ritual?.kind])

  // The drawn rituals: sky clicks, pointer warmth or light
  useEffect(() => {
    const canvas = canvasRef.current
    if (!drawn || !canvas) return undefined
    const hero = canvas.closest('.hero-section')
    if (!hero) return undefined
    heroRef.current = hero
    const engine = createRitualEngine({ canvas, labelCanvas: labelCanvasRef.current, ritual, look, onProgress: setProgress })
    engineRef.current = engine

    const size = () => engine.resize(hero.clientWidth, hero.clientHeight)
    size()
    const observer = new ResizeObserver(size)
    observer.observe(hero)

    const local = (e) => {
      const r = hero.getBoundingClientRect()
      return [e.clientX - r.left, e.clientY - r.top]
    }
    const lightNear = (clientX, clientY, radius) => {
      hero.querySelectorAll('.scene-pumpkin:not(.is-lit)').forEach((el) => {
        const r = el.getBoundingClientRect()
        if (Math.hypot(r.left + r.width / 2 - clientX, r.top + r.height / 2 - clientY) < radius) el.classList.add('is-lit')
      })
      setProgress(hero.querySelectorAll('.scene-pumpkin.is-lit').length)
    }
    const interactive = (e) =>
      e.target.closest('a, button, input, textarea, select, label, [role="button"], .hero-ritual')

    const onMove = (e) => {
      if (e.pointerType === 'touch' && ritual.kind !== 'frost') return
      const [x, y] = local(e)
      engine.movePointer(x, y)
      if (ritual.kind === 'lantern-light') lightNear(e.clientX, e.clientY, 62)
    }
    const onUp = (e) => {
      if (interactive(e)) return
      const selection = window.getSelection()
      if (selection && !selection.isCollapsed) return
      const [x, y] = local(e)
      if (ritual.kind === 'lantern-light') {
        engine.movePointer(x, y)
        // Forgiving for a fingertip, but one tap lights one lantern
        lightNear(e.clientX, e.clientY, 48)
      } else if (ritual.kind === 'float') {
        engine.perform(x, y, { seaY: seaLine(hero) })
      } else {
        engine.perform(x, y)
      }
    }
    const onLeave = () => engine.leave()

    hero.addEventListener('pointermove', onMove)
    hero.addEventListener('pointerup', onUp)
    hero.addEventListener('pointerleave', onLeave)
    return () => {
      engine.destroy()
      engineRef.current = null
      observer.disconnect()
      hero.removeEventListener('pointermove', onMove)
      hero.removeEventListener('pointerup', onUp)
      hero.removeEventListener('pointerleave', onLeave)
    }
  }, [drawn, ritual, look])

  useEffect(() => {
    engineRef.current?.setPaused(effectsPaused)
  }, [effectsPaused])

  if (!ritual) return null

  // The same ritual from the caption's button, at a pleasant spot in the sky
  const act = () => {
    if (ritual.kind === 'parol') {
      setPattern((p) => (p + 1) % PAROL_PATTERNS.length)
      return
    }
    const engine = engineRef.current
    const hero = heroRef.current
    if (!engine || !hero) return
    const w = hero.clientWidth
    const h = hero.clientHeight
    if (ritual.kind === 'frost') engine.warmAll()
    else if (ritual.kind === 'float') engine.perform(rand(w * 0.2, w * 0.8), 0, { seaY: seaLine(hero) })
    else if (ritual.kind === 'lantern-light') {
      const next = hero.querySelector('.scene-pumpkin:not(.is-lit)')
      if (next) next.classList.add('is-lit')
      setProgress(hero.querySelectorAll('.scene-pumpkin.is-lit').length)
    } else engine.perform(rand(w * 0.15, w * 0.85), rand(h * 0.16, h * 0.5))
  }

  const goal = ritual.goal
  const done = goal && progress >= goal
  const progressText =
    !goal || progress === 0 || done
      ? ''
      : ritual.kind === 'firework'
        ? `${progress} of ${goal} wishes made.`
        : ritual.kind === 'eggs'
          ? `${progress} of ${goal} found.`
          : `${progress} of ${goal} lit.`
  const interactive = animationsEnabled || ritual.kind === 'eggs' || ritual.kind === 'parol'
  const showAction = interactive && ritual.action && !done && !(ritual.kind === 'firework' && progress >= goal)

  return (
    <>
      {drawn && <canvas ref={canvasRef} className="hero-ritual-canvas" aria-hidden="true" />}
      {drawn && <canvas ref={labelCanvasRef} className="hero-ritual-canvas hero-ritual-canvas--labels" aria-hidden="true" />}

      {ritual.kind === 'parol' && (
        <Parol
          nights={ritual.nights}
          pattern={pattern}
          accent={theme.accent_color}
          onClick={act}
          still={!animationsEnabled || effectsPaused}
        />
      )}

      {ritual.kind === 'eggs' && <EasterEgg index={0} className="easter-egg--hero" />}

      <div className="hero-ritual">
        <span className="hero-ritual-label">{ritual.label}</span>
        <span className="hero-ritual-text">
          {ritual.story} {progressText && <strong>{progressText}</strong>}{' '}
          {interactive && <span className="hero-ritual-invite">{done ? ritual.doneText : ritual.invite}</span>}
        </span>
        {showAction && (
          <button type="button" className="hero-ritual-action" onClick={act}>
            {ritual.action}
          </button>
        )}
      </div>
    </>
  )
}
