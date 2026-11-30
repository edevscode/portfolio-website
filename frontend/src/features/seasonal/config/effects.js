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
