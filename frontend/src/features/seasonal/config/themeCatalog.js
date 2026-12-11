/**
 * READY-MADE THEMES
 *
 * The complete looks the admin picks from. Each one is finished: calm colours,
 * the season's landscape at the foot of the hero, and its particles (which
 * settle on the photo and buttons). Nothing is configured per theme.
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
  // The four seasons (active outside holiday windows)
  look('winter-wonderland', 'seasons', 'Winter Wonderland', 'winter',
    ['#22394a', '#e4ebf1', '#5d8fb4', '#f2f5f8', '#1f2d38'], 'Snowy peaks; snow that settles on your photo', '8 Jan – 19 Mar'),
  look('spring-bloom', 'seasons', 'Spring Bloom', 'spring',
    ['#3b5a46', '#ecf0e6', '#c97a8b', '#f5f6f0', '#25332a'], 'Blossom hills and drifting petals', '20 Mar – 20 Jun'),
  look('summer-vibes', 'seasons', 'Summer Vibes', 'summer',
    ['#1e4c5c', '#f3ebdf', '#d98a55', '#faf6ef', '#22323a'], 'Low sun over the sea; fireflies at the cursor', '21 Jun – 22 Sep'),
  look('autumn-warmth', 'seasons', 'Autumn Warmth', 'autumn',
    ['#4a3528', '#efe5d8', '#b8673a', '#f7f2ea', '#33261d'], 'Amber hills; leaves that land and blow away', '23 Sep – 19 Nov'),

  // Holidays, in calendar order (take priority over seasons on their dates)
  look('new-year', 'holidays', 'New Year Celebration', 'new_year',
    ['#0d1222', '#e6d9bd', '#cdb06a', '#121829', '#ebe6dc'], 'City skyline, soft fireworks, confetti', '27 Dec – 7 Jan'),
  look('chinese-new-year', 'holidays', 'Chinese New Year', 'cny',
    ['#86302b', '#f1e4cb', '#c39a45', '#f9f4ea', '#3a201c'], 'Sky lanterns rising over the hills', '20 Jan – 9 Feb'),
  look('valentines-day', 'holidays', "Valentine's Day", 'valentine',
    ['#6b2e44', '#f3e2e2', '#c46e86', '#faf4f3', '#3a2229'], 'Rose dusk; hearts that settle on your photo', '10 – 18 Feb'),
  look('easter-pastel', 'holidays', 'Easter Pastel', 'easter',
    ['#4c487a', '#ebe7f3', '#b98bb0', '#f8f6fa', '#2d2a45'], 'Pastel hills and soft petals', '1 – 20 Apr'),
  look('halloween', 'holidays', 'Halloween Night', 'halloween',
    ['#120e1a', '#2a2236', '#d08544', '#17121f', '#ece5da'], 'Moonlit night and rising embers', '25 – 31 Oct'),
  look('thanksgiving', 'holidays', 'Thanksgiving', 'thanksgiving',
    ['#56391f', '#eee0c8', '#b3772f', '#f7f0e4', '#3a2a1a'], 'Harvest fields and falling leaves', '20 – 30 Nov'),
  look('christmas', 'holidays', 'Christmas Festive', 'christmas',
    ['#1f3b2e', '#e8e1cf', '#a64b43', '#f5f3ee', '#22302a'], 'Snowy pines with warm lights', '1 – 26 Dec'),

  // All year
  look('vibrant-modern', 'always', 'Modern Violet', 'default',
    ['#2c2950', '#e6e4f2', '#6a62cf', '#f6f6f9', '#25233a'], 'Soft violet hills and sparkles', null,
    { aliases: ['Vibrant Modern'] }),
  look('luxury-dark', 'always', 'Luxury Dark', 'default',
    ['#0a0a0a', '#29251e', '#c0a060', '#111111', '#ebe7df'], 'Dark hills and gold sparkles', null),
  look('minimalist', 'always', 'Minimalist', 'default',
    ['#2b2b2b', '#ffffff', '#3a6ea5', '#f6f6f4', '#2b2b2b'], 'No effects, just your work', null,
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
  return (
    THEME_CATALOG.find(
      (entry) =>
        entry.season === 'default' &&
        [entry.name, ...(entry.aliases || [])].some((n) => n.toLowerCase() === name)
    ) || null
  )
}

/**
 * Single non-overlapping calendar used by Automatic mode — identical 1-for-1
 * to PostgreSQL's `public.detect_current_season()`.
 *
 *   27 Dec –  7 Jan : new_year
 *    8 Jan – 19 Jan : winter
 *   20 Jan –  9 Feb : cny
 *   10 Feb – 18 Feb : valentine
 *   19 Feb – 19 Mar : winter
 *   20 Mar – 31 Mar : spring
 *    1 Apr – 20 Apr : easter
 *   21 Apr – 20 Jun : spring
 *   21 Jun – 22 Sep : summer
 *   23 Sep – 24 Oct : autumn
 *   25 Oct – 31 Oct : halloween
 *    1 Nov – 19 Nov : autumn
 *   20 Nov – 30 Nov : thanksgiving
 *    1 Dec – 26 Dec : christmas
 */
export function seasonForDate(date = new Date()) {
  const m = date.getMonth() + 1
  const d = date.getDate()

  // Holidays (strictly non-overlapping windows)
  if ((m === 12 && d >= 27) || (m === 1 && d <= 7)) return 'new_year'
  if (m === 12) return 'christmas'
  if ((m === 1 && d >= 20) || (m === 2 && d <= 9)) return 'cny'
  if (m === 2 && d >= 10 && d <= 18) return 'valentine'
  if (m === 4 && d <= 20) return 'easter'
  if (m === 10 && d >= 25) return 'halloween'
  if (m === 11 && d >= 20) return 'thanksgiving'

  // Base seasons for the remaining dates
  if (m === 1 || m === 2 || (m === 3 && d <= 19)) return 'winter'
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

/**
 * A saved theme shown with its ready-made look: the catalog decides how each
 * look appears, the saved row only says which look is on. So refining a look
 * here updates the live site without re-picking it in the admin.
 */
export function withCatalogLook(theme) {
  const entry = catalogEntryFor(theme)
  if (!entry) return theme
  return { ...theme, ...themeRow(entry), name: entry.name, slug: entry.slug }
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
