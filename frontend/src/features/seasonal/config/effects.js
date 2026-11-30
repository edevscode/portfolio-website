import { getRelativeLuminance, mixHex, normalizeHex } from '../../../utils/color'

/**
 * Seasonal effects (falling particles + corner decorations) are opt-in:
 * they show only when the active admin theme has "particles" switched on.
 */
export function seasonalEffectsEnabled(theme) {
  return theme?.use_particles === true && theme?.particle_type !== 'none'
}

// Admin theme particle choices → canvas particle shapes.
const THEME_PARTICLE_SHAPES = {
  snow: 'snowflakes',
  leaves: 'leaves',
  stars: 'light-particles',
}

export function particleShapeFor(theme, seasonConfig) {
  return THEME_PARTICLE_SHAPES[theme?.particle_type] || seasonConfig?.particles?.type || 'snowflakes'
}

// How each shape moves: snow falls steadily, leaves tumble, stars twinkle in
// place, hearts and pumpkins float down slowly.
const SHAPE_MOTION = {
  snowflakes: 'fall',
  'snow-and-stars': 'fall',
  leaves: 'tumble',
  petals: 'tumble',
  confetti: 'tumble',
  hearts: 'float',
  pumpkins: 'float',
  'light-particles': 'twinkle',
  sparkles: 'twinkle',
}

export function particleMotion(shape) {
  return SHAPE_MOTION[shape] || 'fall'
}

/**
 * Particle colours from the theme. On light backgrounds snow takes the accent
 * colour (white would vanish); on dark backgrounds it is near-white. Leaves and
 * stars get a few shades of the accent so they don't look stamped out.
 */
export function particlePalette(shape, colors = {}) {
  const accent = normalizeHex(colors.accent, '#4da6ff')
  const primary = normalizeHex(colors.primary, accent)
  const background = normalizeHex(colors.background, '#ffffff')
  const darkBackground = (getRelativeLuminance(background) ?? 1) < 0.2

  switch (particleMotion(shape)) {
    case 'fall':
      return darkBackground ? [mixHex('#ffffff', 0.85, accent)] : [accent]
    case 'tumble':
      return [accent, mixHex(accent, 0.62, primary), mixHex(accent, 0.8, darkBackground ? '#ffffff' : '#000000')]
    case 'twinkle':
      return [accent, mixHex(accent, 0.55, darkBackground ? '#ffffff' : primary)]
    default:
      return [accent, mixHex(accent, 0.7, primary)]
  }
}

// Words for the visitor's on/off button, per shape.
const SHAPE_NOUN = {
  snowflakes: 'snow',
  'snow-and-stars': 'snow',
  leaves: 'leaves',
  petals: 'petals',
  confetti: 'confetti',
  hearts: 'hearts',
  pumpkins: 'effects',
  'light-particles': 'stars',
  sparkles: 'sparkles',
}

export function effectsToggleCopy(shape) {
  const noun = SHAPE_NOUN[shape] || 'effects'
  return {
    noun,
    pause: `Pause ${noun}`,
    resume: noun === 'snow' ? 'Let it snow' : `Show ${noun}`,
    paused: `${noun[0].toUpperCase()}${noun.slice(1)} paused`,
    resumed: `${noun[0].toUpperCase()}${noun.slice(1)} back on`,
  }
}
