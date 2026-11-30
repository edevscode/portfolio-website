/**
 * READY-MADE THEMES
 *
 * The complete looks the admin picks from. Each one is finished: colours, the
 * season's effect (particles that settle on the photo and buttons), corner
 * art and glow. Nothing is configured per theme.
 *
 * When a theme is used, its settings are written to that season's saved theme
 * (see the admin Themes page), so Automatic mode — which the database runs by
 * date — shows these same looks.
 */

// Shared finish for every look
const FINISH = {
  gradient_enabled: true,
  gradient_angle: 45,
  shadow_intensity: 5,
  border_radius: 12,
  blur_effect: 0,
  animation_type: 'fade',
  animation_duration: 1,
  animation_delay: 0,
  use_hover_effects: true,
  card_style: 'elevated',
  background_image: null,
  use_particles: true,
  particle_type: 'seasonal',
}

const look = (slug, group, name, season, [primary, secondary, accent, background, text], effect, when, extra = {}) => ({
  slug,
  group,
  name,
  season,
  effect,
  when,
  ...FINISH,
  primary_color: primary,
  secondary_color: secondary,
  accent_color: accent,
  background_color: background,
  text_color: text,
  ...extra,
})

export const THEME_GROUPS = [
  { id: 'all', label: 'All' },
  { id: 'seasons', label: 'Seasons' },
  { id: 'holidays', label: 'Holidays' },
  { id: 'always', label: 'All year' },
]

export const THEME_CATALOG = [
  // The four seasons
  look('winter-wonderland', 'seasons', 'Winter Wonderland', 'winter',
    ['#1a472a', '#e8f4f8', '#4da6ff', '#f0f8ff', '#1a472a'], 'Snow that settles on your photo', 'Jan – Mar'),
  look('spring-bloom', 'seasons', 'Spring Bloom', 'spring',
    ['#2d6a4f', '#fff1e6', '#e0607e', '#f5fbf0', '#1b4332'], 'Blossom petals drift and land', 'Mar – Jun'),
  look('summer-vibes', 'seasons', 'Summer Vibes', 'summer',
    ['#004e89', '#fff9e6', '#f77f00', '#fffbf0', '#1a1a1a'], 'Fireflies that follow the cursor', 'Jun – Sep'),
  look('autumn-warmth', 'seasons', 'Autumn Warmth', 'autumn',
    ['#5c4033', '#fff5e1', '#d2691e', '#faf6f1', '#3e2723'], 'Leaves that land and blow away', 'Sep – Dec'),

  // Holidays, in calendar order
  look('new-year', 'holidays', 'New Year Celebration', 'new_year',
    ['#1a1a2e', '#ffd700', '#ff006e', '#0f3460', '#ffd700'], 'Confetti that lands on your buttons', '1 – 7 Jan'),
  look('chinese-new-year', 'holidays', 'Chinese New Year', 'cny',
    ['#c41e3a', '#ffd700', '#dc143c', '#fff8dc', '#8b0000'], 'Gold sparkles and lanterns', '20 Jan – 9 Feb'),
  look('valentines-day', 'holidays', "Valentine's Day", 'valentine',
    ['#c71585', '#ffe4e1', '#ff1493', '#fff0f5', '#8b0000'], 'Hearts that settle on your photo', '10 – 18 Feb'),
  look('easter-pastel', 'holidays', 'Easter Pastel', 'easter',
    ['#6b5bd6', '#f4f1ff', '#e86fa1', '#fbf9ff', '#2f2a4a'], 'Soft pastel petals', '1 – 20 Apr'),
  look('halloween', 'holidays', 'Halloween Night', 'halloween',
    ['#2d1b4e', '#f4e4d7', '#ff6b35', '#1a0f2e', '#ff6b35'], 'Rising embers under a crescent moon', '25 – 31 Oct'),
  look('thanksgiving', 'holidays', 'Thanksgiving', 'thanksgiving',
    ['#6b4423', '#fff8f0', '#d4491f', '#fff5e6', '#4a2c1a'], 'Falling leaves in harvest tones', '20 – 30 Nov'),
  look('christmas', 'holidays', 'Christmas Festive', 'christmas',
    ['#c41e3a', '#fff8dc', '#ffd700', '#f0f8ff', '#165b33'], 'Golden snow and stars', '20 – 31 Dec'),

  // All year
  look('vibrant-modern', 'always', 'Vibrant Modern', 'default',
    ['#6c5ce7', '#a29bfe', '#00b894', '#f8f9fa', '#2d3436'], 'Soft sparkles', null),
  look('luxury-dark', 'always', 'Luxury Dark', 'default',
    ['#1a1a1a', '#d4af37', '#b8860b', '#0d0d0d', '#e8e8e8'], 'Gold sparkles on black', null),
  look('minimalist', 'always', 'Minimalist', 'default',
    ['#333333', '#ffffff', '#0066cc', '#f5f5f5', '#333333'], 'No effects, just your work', null,
    { use_particles: false, particle_type: 'none', gradient_enabled: false, card_style: 'flat', shadow_intensity: 0, border_radius: 4 }),
]

const BY_SLUG = Object.fromEntries(THEME_CATALOG.map((entry) => [entry.slug, entry]))
const BY_SEASON = Object.fromEntries(
  THEME_CATALOG.filter((entry) => entry.season !== 'default').map((entry) => [entry.season, entry])
)

export function catalogEntry(slug) {
  return BY_SLUG[slug] || null
}

export function catalogForSeason(season) {
  return BY_SEASON[season === 'fall' ? 'autumn' : season] || null
}

/** The ready-made look a saved theme row corresponds to. */
export function catalogEntryFor(theme) {
  if (!theme) return null
  if (theme.season && theme.season !== 'default') return catalogForSeason(theme.season)
  const name = (theme.name || '').trim().toLowerCase()
  return THEME_CATALOG.find((entry) => entry.season === 'default' && entry.name.toLowerCase() === name) || null
}

/**
 * The season Automatic mode shows on a date — the same calendar as the
 * database's detect_current_season().
 */
export function seasonForDate(date = new Date()) {
  const m = date.getMonth() + 1
  const d = date.getDate()
  if (m === 1 && d <= 7) return 'new_year'
  if ((m === 1 && d >= 20) || (m === 2 && d <= 9)) return 'cny'
  if (m === 2 && d >= 10 && d <= 18) return 'valentine'
  if (m === 4 && d <= 20) return 'easter'
  if (m === 10 && d >= 25) return 'halloween'
  if (m === 11 && d >= 20) return 'thanksgiving'
  if (m === 12 && d >= 20) return 'christmas'
  if ((m === 12 && d >= 21) || m === 1 || m === 2 || (m === 3 && d <= 19)) return 'winter'
  if (m === 3 || m === 4 || m === 5 || (m === 6 && d <= 20)) return 'spring'
  if (m === 6 || m === 7 || m === 8 || (m === 9 && d <= 22)) return 'summer'
  return 'autumn'
}

// Database columns of a theme row
const THEME_COLUMNS = [
  'name', 'season', 'primary_color', 'secondary_color', 'accent_color', 'background_color', 'text_color',
  'background_image', 'gradient_enabled', 'gradient_angle', 'shadow_intensity', 'border_radius', 'blur_effect',
  'animation_type', 'animation_duration', 'animation_delay', 'use_particles', 'particle_type', 'use_hover_effects',
  'card_style',
]

/** A ready-made look as a theme row to save. */
export function themeRow(entry) {
  return Object.fromEntries(THEME_COLUMNS.map((column) => [column, entry[column]]))
}

/* ── Previewing a look on the site without making it live ── */

const PREVIEW_PARAM = 'theme-preview'
const PREVIEW_KEY = 'pv:theme-preview'

/**
 * The look to preview in this browser tab, from ?theme-preview=<slug> (kept
 * for the rest of the tab's visit), or null.
 */
export function previewEntryFromLocation() {
  if (typeof window === 'undefined') return null
  try {
    const fromUrl = new URLSearchParams(window.location.search).get(PREVIEW_PARAM)
    if (fromUrl && catalogEntry(fromUrl)) {
      window.sessionStorage.setItem(PREVIEW_KEY, fromUrl)
      return catalogEntry(fromUrl)
    }
    return catalogEntry(window.sessionStorage.getItem(PREVIEW_KEY) || '')
  } catch {
    return null
  }
}

export function clearPreview() {
  try {
    window.sessionStorage.removeItem(PREVIEW_KEY)
  } catch {
    // Storage unavailable: nothing was kept
  }
}

export function previewHref(entry) {
  return `/?${PREVIEW_PARAM}=${encodeURIComponent(entry.slug)}`
}
