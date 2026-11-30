import { getContrastRatio, getRelativeLuminance, hexToRgba, mixHex, normalizeHex } from '../../../utils/color'

/**
 * Seasonal effects (particles, corner art, glow) are opt-in: they show when
 * the active admin theme has "particles" switched on.
 */
export function seasonalEffectsEnabled(theme) {
  return theme?.use_particles === true && Boolean(theme?.particle_type) && theme.particle_type !== 'none'
}

// "Match the season": each season's signature effect
const SEASON_SHAPES = {
  winter: 'snowflakes',
  christmas: 'snow-and-stars',
  autumn: 'leaves',
  fall: 'leaves',
  thanksgiving: 'leaves',
  spring: 'petals',
  easter: 'petals',
  summer: 'fireflies',
  halloween: 'embers',
  valentine: 'hearts',
  new_year: 'confetti',
  newyear: 'confetti',
  cny: 'sparkles',
  default: 'sparkles',
}

// Admin theme particle choices → canvas particle shapes
const THEME_PARTICLE_SHAPES = {
  snow: 'snowflakes',
  leaves: 'leaves',
  stars: 'light-particles',
  petals: 'petals',
  hearts: 'hearts',
  confetti: 'confetti',
  fireflies: 'fireflies',
  embers: 'embers',
  sparkles: 'sparkles',
}

export function particleShapeFor(theme, seasonConfig) {
  const chosen = theme?.particle_type
  if (chosen && chosen !== 'seasonal' && THEME_PARTICLE_SHAPES[chosen]) return THEME_PARTICLE_SHAPES[chosen]
  return SEASON_SHAPES[theme?.season] || seasonConfig?.particles?.type || 'sparkles'
}

// How each shape moves: snow falls steadily, leaves and petals tumble, hearts
// float down, stars twinkle in place, fireflies wander, embers rise.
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
  fireflies: 'wander',
  embers: 'rise',
}

export function particleMotion(shape) {
  return SHAPE_MOTION[shape] || 'fall'
}

function themeTones(colors = {}) {
  const accent = normalizeHex(colors.accent, '#4da6ff')
  const background = normalizeHex(colors.background, '#ffffff')
  return {
    accent,
    primary: normalizeHex(colors.primary, accent),
    secondary: normalizeHex(colors.secondary, '#ffffff'),
    background,
    dark: (getRelativeLuminance(background) ?? 1) < 0.2,
  }
}

/**
 * Particle colours from the theme. On light backgrounds snow takes the accent
 * colour (white would vanish); on dark backgrounds it is near-white. Other
 * shapes get a few shades around the accent so they don't look stamped out.
 */
export function particlePalette(shape, colors = {}) {
  const { accent, primary, secondary, background, dark } = themeTones(colors)
  const visible = (hex) => (getContrastRatio(hex, background) ?? 1) >= 1.5

  switch (shape) {
    case 'snowflakes':
    case 'snow-and-stars':
      return dark ? [mixHex('#ffffff', 0.85, accent)] : [accent]
    case 'petals':
      return [accent, mixHex(accent, 0.7, '#ffffff'), mixHex(accent, 0.8, primary)]
    case 'hearts':
      return [accent, mixHex(accent, 0.72, '#ffffff'), mixHex(accent, 0.75, primary)]
    case 'confetti':
      return [
        accent,
        visible(secondary) ? secondary : mixHex(accent, 0.5, primary),
        mixHex(accent, 0.4, '#ffc93c'),
        mixHex(accent, 0.4, '#3ec1ff'),
      ]
    case 'fireflies':
      return dark ? [mixHex(accent, 0.45, '#fff2a8'), '#fff2a8'] : [accent, mixHex(accent, 0.65, '#ffb703')]
    case 'embers':
      return dark ? [mixHex(accent, 0.7, '#ffd166'), accent, '#ffd166'] : [accent, mixHex(accent, 0.6, '#ff8c1a')]
    case 'light-particles':
    case 'sparkles':
      return [accent, mixHex(accent, 0.55, dark ? '#ffffff' : primary)]
    default:
      // leaves and anything else that tumbles
      return [accent, mixHex(accent, 0.62, primary), mixHex(accent, 0.8, dark ? '#ffffff' : '#000000')]
  }
}

/**
 * Look of the snow that settles on the photo and buttons: white on top,
 * shading to a cool tint, with a thin edge and a soft glow so it still reads
 * as snow on a near-white background.
 */
export function snowCapStyle(colors) {
  const { accent, dark } = themeTones(colors)
  return dark
    ? { top: '#ffffff', bottom: mixHex(accent, 0.12, '#ffffff'), edge: 'rgba(255, 255, 255, 0.9)', glow: 'rgba(255, 255, 255, 0.28)' }
    : { top: '#ffffff', bottom: mixHex(accent, 0.2, '#ffffff'), edge: hexToRgba(mixHex(accent, 0.6, '#ffffff'), 0.95), glow: hexToRgba(accent, 0.4) }
}

/** Colours for the soft glows behind the first screen. */
export function ambienceColors(colors) {
  const { accent, primary, dark } = themeTones(colors)
  return dark
    ? [hexToRgba(accent, 0.3), hexToRgba(mixHex(accent, 0.5, primary), 0.28), hexToRgba(mixHex(accent, 0.55, '#ffffff'), 0.14)]
    : [hexToRgba(accent, 0.2), hexToRgba(mixHex(accent, 0.55, primary), 0.13), hexToRgba(mixHex(accent, 0.45, '#ffffff'), 0.34)]
}

// Words for the visitor's on/off button, per shape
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
  fireflies: 'fireflies',
  embers: 'embers',
}

export function effectsToggleCopy(shape) {
  const noun = SHAPE_NOUN[shape] || 'effects'
  const title = `${noun[0].toUpperCase()}${noun.slice(1)}`
  return {
    noun,
    pause: `Pause ${noun}`,
    resume: noun === 'snow' ? 'Let it snow' : `Show ${noun}`,
    paused: `${title} paused`,
    resumed: `${title} back on`,
  }
}
