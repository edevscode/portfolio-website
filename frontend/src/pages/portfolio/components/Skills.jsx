import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSeasonContext } from '../../../context/useSeasonContext'
import { useTheme } from '../../../context/ThemeContext'
import { useReveal } from '../../../hooks/useReveal'
import { seasonalEffectsEnabled } from '../../../features/seasonal/config/effects'
import { buildGarlandLook, buildGarlandRows, garlandWireY } from '../../../features/seasonal/config/garland'
import { GarlandCrest, GarlandTail, GarlandWire } from '../../../features/seasonal/components/GarlandMotifs'
import './Skills.css'

export default function Skills({ skills }) {
  const { season, config: seasonConfig, animationsEnabled, effectsPaused } = useSeasonContext()
  const { theme } = useTheme()
  const [revealRef, visible] = useReveal()
  const innerRef = useRef(null)
  const nudgeTimerRef = useRef(null)
  const [containerWidth, setContainerWidth] = useState(() =>
    typeof window !== 'undefined' ? Math.min(window.innerWidth, 1120) : 1120
  )
  const [nudgedId, setNudgedId] = useState(null)

  const list = useMemo(() => (Array.isArray(skills) ? skills : []), [skills])
  const garlandEnabled = seasonalEffectsEnabled(theme)
  const activeSeason = theme?.season || season || 'default'

  useEffect(() => {
    const el = innerRef.current
    if (!el || typeof ResizeObserver === 'undefined') return undefined
    const ro = new ResizeObserver((entries) => {
      const next = Math.round(entries[0]?.contentRect?.width || 1120)
      setContainerWidth((prev) => (Math.abs(prev - next) >= 24 ? next : prev))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => () => clearTimeout(nudgeTimerRef.current), [])

  const look = useMemo(
    () => buildGarlandLook(activeSeason, theme),
    [activeSeason, theme]
  )

  const rows = useMemo(
    () => (garlandEnabled ? buildGarlandRows(list, containerWidth) : []),
    [garlandEnabled, list, containerWidth]
  )

  const triggerNudge = useCallback((id) => {
    clearTimeout(nudgeTimerRef.current)
    setNudgedId(null)
    requestAnimationFrame(() => {
      setNudgedId(id)
      nudgeTimerRef.current = setTimeout(() => setNudgedId(null), 1180)
    })
  }, [])

  if (list.length === 0) return null

  const colors = theme ? {
    primary:    theme.primary_color    || seasonConfig?.colors?.primary    || '#1a472a',
    accent:     theme.accent_color     || seasonConfig?.colors?.accent     || '#6366f1',
    background: theme.background_color || seasonConfig?.colors?.background || '#ffffff',
    text:       theme.text_color       || seasonConfig?.colors?.text       || '#1e293b',
    secondary:  theme.secondary_color  || seasonConfig?.colors?.secondary  || '#f1f5f9',
  } : {
    primary:    seasonConfig?.colors?.primary    || '#1a472a',
    accent:     seasonConfig?.colors?.accent     || '#6366f1',
    background: seasonConfig?.colors?.background || '#ffffff',
    text:       seasonConfig?.colors?.text       || '#1e293b',
    secondary:  seasonConfig?.colors?.secondary  || '#f1f5f9',
  }

  const p = look.palette
  const motionPaused = effectsPaused || !animationsEnabled

  const garlandVars = {
    '--g-cord-top': p.cordTop,
    '--g-cord-bottom': p.cordBottom,
    '--g-card-top': p.cardBgTop,
    '--g-card-mid': p.cardBgMid,
    '--g-card-bottom': p.cardBgBottom,
    '--g-card-border': p.cardBorder,
    '--g-card-ring': p.cardRing,
    '--g-card-hover-border': p.cardHoverBorder,
    '--g-card-glow': p.cardGlow,
    '--g-card-inner-glow': p.cardInnerGlow,
    '--g-card-text': p.cardText,
    '--g-pin-dot': p.pinDot,
    '--g-pin-ring': p.pinRing,
  }

  let runningIdx = 0

  return (
    <section
      ref={revealRef}
      className={`skills pv-reveal${visible ? ' pv-reveal--visible' : ''}${garlandEnabled ? ' skills--garland' : ''}`}
      id="skills"
      style={{
        '--sp':  colors.primary,
        '--sa':  colors.accent,
        '--sb':  colors.background,
        '--st':  colors.text,
        '--sbg': colors.secondary,
      }}
    >
      <div className="skills-inner" ref={innerRef}>

        <div className="skills-heading">
          <div>
            <span className="pv-section-eyebrow skills-label">
              <span className="pv-section-eyebrow-num">05</span>
              <span>Toolkit</span>
            </span>
            <h2 className="skills-title">Skills &amp; Technologies</h2>
          </div>

          <div className="skills-meta">
            {garlandEnabled && look.caption && (
              <span className="skills-motif-note" aria-hidden="true">
                {look.caption}
              </span>
            )}
            <span className="skills-count">
              {list.length} {list.length === 1 ? 'skill' : 'skills'}
            </span>
          </div>
        </div>

        {garlandEnabled ? (
          <div
            className={`skills-garland skills-garland--${look.motif}${look.isDark ? ' skills-garland--dark' : ''}`}
            data-paused={motionPaused ? 'true' : 'false'}
            style={garlandVars}
          >
            {rows.map((row, rowIdx) => (
              <div className="skill-garland-row" key={`row-${rowIdx}`}>
                <GarlandWire look={look} rowIndex={rowIdx} />

                <ul className="skill-garland-items">
                  {row.map(({ skill, t }, colIdx) => {
                    const globalIdx = runningIdx++
                    const wireY = garlandWireY(t).toFixed(1)
                    const cordLen = 10 + ((colIdx * 5 + rowIdx * 3) % 8)
                    const dur = (look.baseDur + ((colIdx * 0.65 + rowIdx * 0.55) % 2.0)).toFixed(2)
                    const delay = (-((colIdx * 1.15 + rowIdx * 0.85) % 4.6)).toFixed(2)
                    const amp = `${look.swayAmp}deg`
                    const enterDelay = `${Math.min(globalIdx * 28, 420)}ms`
                    const fiestaBorder = p.fiestaPalette
                      ? p.fiestaPalette[globalIdx % p.fiestaPalette.length]
                      : null

                    return (
                      <li
                        key={skill.id}
                        className="skill-hanger-slot"
                        style={{
                          '--wire-y': `${wireY}px`,
                          '--enter-delay': enterDelay,
                        }}
                      >
                        <div
                          className={`skill-pendulum${nudgedId === skill.id ? ' is-nudged' : ''}`}
                          style={{
                            '--sway-dur': `${dur}s`,
                            '--sway-delay': `${delay}s`,
                            '--sway-amp': amp,
                          }}
                        >
                          <div className="skill-cord" style={{ '--cord-len': `${cordLen}px` }} aria-hidden="true" />
                          <GarlandCrest type={look.crestType} palette={p} index={globalIdx} />
                          <button
                            type="button"
                            className={`skill-ornament skill-ornament--${look.motif}`}
                            style={fiestaBorder ? { '--fiesta-accent': fiestaBorder } : undefined}
                            onClick={() => triggerNudge(skill.id)}
                          >
                            <span className="skill-ornament-name">{skill.name}</span>
                          </button>
                          <GarlandTail type={look.tailType} palette={p} index={globalIdx} />
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </div>
        ) : (
          <ul className="skills-container">
            {list.map((skill, idx) => (
              <li
                key={skill.id}
                className="skill-badge"
                style={{ '--enter-delay': `${Math.min(idx * 25, 350)}ms` }}
              >
                <span className="skill-dot" aria-hidden="true" />
                <span className="skill-name">{skill.name}</span>
              </li>
            ))}
          </ul>
        )}

      </div>
    </section>
  )
}
