/**
 * SEASONAL EFFECTS COMPONENT
 * 
 * Main component that renders all seasonal visual effects
 * Includes:
 * - Lottie animations (when Lottie is available)
 * - Particle effects
 * - Seasonal styling
 * - Accessibility support (respects prefers-reduced-motion)
 * 
 * @example
 * <SeasonalEffects position="top-right" />
 * <SeasonalEffects type="background" />
 */

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Flame, Heart, Leaf, PartyPopper, Snowflake, Sparkles, Flower2 } from 'lucide-react'
import { useSeasonContext } from '../../../context/useSeasonContext'
import { useTheme } from '../../../context/ThemeContext'
import {
  seasonalEffectsEnabled,
  particleShapeFor,
  particlePalette,
  effectsToggleCopy,
  snowCapStyle,
  ambienceColors,
} from '../config/effects'
import ParticleEffect from './ParticleEffect'
import '../styles/seasonal.css'

const SeasonalEffects = ({
  position = 'top-right', // 'top-right', 'top-left', 'bottom-right', 'bottom-left', 'center'
  type = 'decorative', // 'decorative' or 'background'
  scale = 1,
  showParticles = true,
  customLottieComponent = null, // Allow custom Lottie component
}) => {
  const { season, config, animationsEnabled } = useSeasonContext()

  if (!animationsEnabled) {
    return null
  }

  const positionClass = `seasonal-effect--${position}`
  const effectClass = `seasonal-effect--${type}`

  return (
    <div className={`seasonal-effect ${positionClass} ${effectClass}`} style={{ '--scale': scale }}>
      {/* LOTTIE ANIMATION */}
      {customLottieComponent && config.lottie && (
        <div className="seasonal-effect__lottie">
          {customLottieComponent({
            animationData: config.lottie,
            season,
          })}
        </div>
      )}

      {/* PARTICLE EFFECTS */}
      {showParticles && config.particles?.enabled && (
        <ParticleEffect
          type={config.particles.type}
          colors={config.particles.options?.colors || [config.particles.options?.color || '#ffffff']}
          enabled={animationsEnabled}
        />
      )}

      {/* DECORATIVE ELEMENT */}
      <div className="seasonal-effect__decoration" aria-hidden="true" />
    </div>
  )
}

/**
 * SEASONAL BACKGROUND COMPONENT
 * Renders particles behind page content when the active theme opts in
 * (Themes → "particles"), in colours taken from the theme.
 */
export const SeasonalBackground = ({ showParticles = true, themeColors = null, depth = true }) => {
  const { config, animationsEnabled, effectsPaused } = useSeasonContext()
  const { theme } = useTheme()
  const shape = particleShapeFor(theme, config)
  const { accent, primary, secondary, background } = themeColors || {}

  const palette = useMemo(
    () => particlePalette(shape, { accent, primary, secondary, background }),
    [shape, accent, primary, secondary, background]
  )
  const capStyle = useMemo(() => snowCapStyle({ accent, background }), [accent, background])

  if (!showParticles || !animationsEnabled || !seasonalEffectsEnabled(theme)) {
    return null
  }

  // Two canvases, one behind the content and one in front of it
  return (
    <ParticleEffect
      type={shape}
      colors={palette}
      capStyle={capStyle}
      enabled={animationsEnabled}
      paused={effectsPaused}
      depth={depth}
    />
  )
}

/**
 * SEASONAL AMBIENCE
 * Soft glows in the theme's colours behind the first screen, drifting slowly.
 * On with the seasonal effects (or the admin's "Gradient" setting); holds
 * still while the visitor has paused the effects or prefers reduced motion.
 */
export const SeasonalAmbience = ({ themeColors = null }) => {
  const { animationsEnabled, effectsPaused } = useSeasonContext()
  const { theme } = useTheme()
  const { accent, primary, background } = themeColors || {}
  const [one, two, three] = useMemo(
    () => ambienceColors({ accent, primary, background }),
    [accent, primary, background]
  )

  const effects = seasonalEffectsEnabled(theme)
  if (!effects && theme?.gradient_enabled !== true) return null
  const moving = effects && animationsEnabled && !effectsPaused

  return (
    <div
      className={`seasonal-ambience${moving ? ' is-moving' : ''}`}
      aria-hidden="true"
      style={{ '--amb-1': one, '--amb-2': two, '--amb-3': three }}
    >
      <span className="seasonal-ambience-glow seasonal-ambience-glow--a" />
      <span className="seasonal-ambience-glow seasonal-ambience-glow--b" />
      <span className="seasonal-ambience-glow seasonal-ambience-glow--c" />
    </div>
  )
}

const TOGGLE_ICONS = {
  snowflakes: Snowflake,
  'snow-and-stars': Snowflake,
  leaves: Leaf,
  petals: Flower2,
  confetti: PartyPopper,
  hearts: Heart,
  embers: Flame,
}

/**
 * SEASONAL EFFECTS TOGGLE
 * Small corner button that lets a visitor pause the falling particles (and the
 * decorations' motion), remembered for their next visit. Moving content that
 * runs for more than five seconds needs a way to stop it (WCAG 2.2.2).
 */
export const SeasonalEffectsToggle = () => {
  const { config, animationsEnabled, effectsPaused, setEffectsPaused } = useSeasonContext()
  const { theme } = useTheme()
  const [announcement, setAnnouncement] = useState('')
  const [flash, setFlash] = useState(false)
  const [tucked, setTucked] = useState(false)
  const flashTimer = useRef(null)

  useEffect(() => () => clearTimeout(flashTimer.current), [])

  // On narrow screens the button tucks away once the visitor is reading
  // (past the first screen), so it never sits over the content
  useEffect(() => {
    let frame = 0
    const check = () => {
      frame = 0
      setTucked(window.scrollY > window.innerHeight * 0.8)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(check)
    }
    check()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  if (!animationsEnabled || !seasonalEffectsEnabled(theme)) {
    return null
  }

  const shape = particleShapeFor(theme, config)
  const copy = effectsToggleCopy(shape)
  const Icon = TOGGLE_ICONS[shape] || Sparkles

  const toggle = () => {
    const next = !effectsPaused
    setEffectsPaused(next)
    setAnnouncement(next ? copy.paused : copy.resumed)
    // Briefly show the new label, so touch screens (no hover) get feedback too
    setFlash(true)
    clearTimeout(flashTimer.current)
    flashTimer.current = setTimeout(() => setFlash(false), 1800)
  }

  return (
    <>
      <button
        type="button"
        className={`seasonal-toggle${effectsPaused ? ' is-paused' : ''}${flash ? ' is-flashing' : ''}${tucked ? ' is-tucked' : ''}`}
        onClick={toggle}
      >
        <span className="seasonal-toggle-icon" aria-hidden="true">
          <Icon size={17} strokeWidth={2} />
        </span>
        <span className="seasonal-toggle-label">{effectsPaused ? copy.resume : copy.pause}</span>
      </button>
      <span className="seasonal-toggle-status" role="status" aria-live="polite">
        {announcement}
      </span>
    </>
  )
}

/**
 * SEASONAL HEADER COMPONENT
 * Renders Lottie animation in header area
 */
export const SeasonalHeader = ({
  customLottieComponent = null,
  position = 'right',
  size = 200,
}) => {
  const { config, animationsEnabled } = useSeasonContext()

  if (!animationsEnabled || !config.lottie) {
    return null
  }

  return (
    <div
      className={`seasonal-header seasonal-header--${position}`}
      style={{
        '--size': `${size}px`,
      }}
    >
      {customLottieComponent && (
        <div className="seasonal-header__animation">
          {customLottieComponent({
            animationData: config.lottie,
          })}
        </div>
      )}
    </div>
  )
}

/**
 * SEASON INFORMATION COMPONENT
 * Displays current active theme/season and allows manual override
 */
export const SeasonInfo = ({ onSeasonChange = null, theme = null, isAdminThemeActive = false }) => {
  const { season, config, isAutoDetect, setSeason, resetToAutoDetect } = useSeasonContext()

  return (
    <div className="season-info">
      <div className="season-info__current">
        {isAdminThemeActive && theme ? (
          <>
            <span className="season-info__label">Active Theme:</span>
            <span className="season-info__value">{theme.name || 'Custom Theme'}</span>
          </>
        ) : (
          <>
            <span className="season-info__label">Current Season:</span>
            <span className="season-info__value">{config.name}</span>
          </>
        )}
      </div>

      {!isAdminThemeActive && !isAutoDetect && (
        <button onClick={resetToAutoDetect} className="season-info__reset">
          Reset to Auto-Detect
        </button>
      )}
    </div>
  )
}

export default SeasonalEffects
