/**
 * SEASONAL GARLAND CONFIG
 *
 * Maps each seasonal theme to an authentic cultural hanging-decor style for
 * the Skills & Technologies section ("Option B" festive hanging ornaments):
 *
 * - Christmas:     Filipino Parol & capiz eaves garland (Simbang Gabi lights)
 * - New Year:      Media Noche midnight-gold starburst garland
 * - CNY:           Red silk lanterns & gold tassels (灯笼)
 * - Winter:        Nordic Himmeli geometric charms & hygge frost glow
 * - Valentine's:   Folded paper-heart & rose ribbon garland
 * - Spring:        Japanese Hanami sakura branch & tanzaku wishing tags
 * - Easter:        German Osterbaum painted pastel egg garland
 * - Summer:        Filipino fiesta banderitas & Japanese fūrin breeze charms
 * - Autumn:        Mid-Autumn full-moon & pressed leaf twine garland
 * - Halloween:     Samhain wrought-iron ember lantern wire
 * - Thanksgiving:  Harvest braided twine & wheat gratitude tags (Salamat)
 * - Default:       Sleek architectural gallery wire (or clean flat chips on Minimalist)
 */

import { hexToRgba, mixHex, resolveThemeTokens } from '../../../utils/color'

const MOTIF_META = {
  christmas: {
    motif: 'parol',
    caption: 'Parol garland',
    swayAmp: 2.7,
    baseDur: 5.0,
    bulbCount: 11,
    hasRibbonDash: true,
    crestType: 'parol',
    tailType: 'parol',
  },
  new_year: {
    motif: 'starburst',
    caption: 'Media Noche lights',
    swayAmp: 2.4,
    baseDur: 5.2,
    bulbCount: 11,
    hasRibbonDash: true,
    crestType: 'starburst',
    tailType: 'sparkle',
  },
  cny: {
    motif: 'lantern',
    caption: 'Festive lanterns',
    swayAmp: 2.8,
    baseDur: 4.9,
    bulbCount: 9,
    hasRibbonDash: true,
    crestType: 'lantern',
    tailType: 'tassel',
  },
  winter: {
    motif: 'himmeli',
    caption: 'Nordic Himmeli',
    swayAmp: 2.2,
    baseDur: 5.8,
    bulbCount: 9,
    hasRibbonDash: false,
    crestType: 'himmeli',
    tailType: 'prism',
  },
  valentine: {
    motif: 'heart',
    caption: 'Paper heart garland',
    swayAmp: 2.6,
    baseDur: 5.1,
    bulbCount: 9,
    hasRibbonDash: true,
    crestType: 'heart',
    tailType: 'ribbon',
  },
  spring: {
    motif: 'tanzaku',
    caption: 'Hanami tanzaku',
    swayAmp: 2.5,
    baseDur: 5.4,
    bulbCount: 9,
    hasRibbonDash: false,
    crestType: 'sakura',
    tailType: 'petal',
  },
  easter: {
    motif: 'easter-egg',
    caption: 'Osterbaum garland',
    swayAmp: 2.5,
    baseDur: 5.3,
    bulbCount: 9,
    hasRibbonDash: false,
    crestType: 'egg',
    tailType: 'ribbon',
  },
  summer: {
    motif: 'banderitas',
    caption: 'Fiesta banderitas',
    swayAmp: 3.1,
    baseDur: 4.5,
    bulbCount: 11,
    hasRibbonDash: false,
    crestType: 'banderitas',
    tailType: 'furin',
  },
  autumn: {
    motif: 'leaf',
    caption: 'Mid-Autumn garland',
    swayAmp: 2.6,
    baseDur: 5.2,
    bulbCount: 9,
    hasRibbonDash: false,
    crestType: 'leaf',
    tailType: 'twine',
  },
  halloween: {
    motif: 'samhain',
    caption: 'Samhain lanterns',
    swayAmp: 2.5,
    baseDur: 5.4,
    bulbCount: 9,
    hasRibbonDash: true,
    crestType: 'samhain',
    tailType: 'ember',
  },
  thanksgiving: {
    motif: 'harvest',
    caption: 'Harvest garland',
    swayAmp: 2.3,
    baseDur: 5.5,
    bulbCount: 9,
    hasRibbonDash: true,
    crestType: 'wheat',
    tailType: 'twine',
  },
  default: {
    motif: 'gallery',
    caption: 'Hanging toolkit',
    swayAmp: 2.0,
    baseDur: 5.8,
    bulbCount: 7,
    hasRibbonDash: false,
    crestType: 'diamond',
    tailType: 'minimal',
  },
}

function normalizeSeasonKey(season) {
  if (!season) return 'default'
  if (season === 'fall') return 'autumn'
  if (season === 'newyear') return 'new_year'
  return MOTIF_META[season] ? season : 'default'
}

/**
 * Computes complete Option B ornament tokens harmonized with the active theme
 * (including dark-background themes like New Year, Halloween, and Luxury Dark).
 */
export function buildGarlandLook(seasonKey, theme = null) {
  const key = normalizeSeasonKey(seasonKey)
  const meta = MOTIF_META[key]
  const tokens = resolveThemeTokens(theme || {})
  const { primary, accent, surface, surfaceText, isDarkBg } = tokens

  // Base fallback palette derived dynamically from theme tokens
  const basePalette = {
    wire: isDarkBg ? hexToRgba(accent, 0.72) : hexToRgba(primary, 0.65),
    wireDash: isDarkBg ? hexToRgba('#f2d48a', 0.68) : hexToRgba(accent, 0.72),
    bulbs: [accent, mixHex(accent, 0.55, '#ffffff'), primary],
    cordTop: isDarkBg ? mixHex(accent, 0.65, '#ffffff') : primary,
    cordBottom: accent,
    cardBgTop: isDarkBg ? mixHex(surface, 0.88, '#ffffff') : mixHex('#ffffff', 0.85, surface),
    cardBgMid: surface,
    cardBgBottom: isDarkBg ? mixHex(surface, 0.82, '#000000') : mixHex(surface, 0.78, accent),
    cardBorder: isDarkBg ? hexToRgba(accent, 0.62) : mixHex(accent, 0.65, primary),
    cardRing: hexToRgba(accent, isDarkBg ? 0.24 : 0.16),
    cardHoverBorder: accent,
    cardGlow: hexToRgba(accent, isDarkBg ? 0.45 : 0.34),
    cardInnerGlow: hexToRgba(accent, isDarkBg ? 0.18 : 0.22),
    cardText: surfaceText,
    pinDot: accent,
    pinRing: hexToRgba(primary, 0.45),
    crestFill: mixHex(accent, 0.68, '#ffffff'),
    crestCore: isDarkBg ? '#fff7df' : '#ffffff',
    crestStroke: isDarkBg ? accent : primary,
    crestRing: accent,
    tails: [accent, primary, mixHex(accent, 0.6, '#ffffff')],
  }

  let overrides = {}

  switch (key) {
    case 'christmas':
      overrides = {
        wire: '#1f3b2e',
        wireDash: '#d9b45a',
        bulbs: ['#f6d479', '#a64b43', '#fff3c4'],
        cordTop: '#9a7432',
        cordBottom: '#e1bd66',
        cardBgTop: '#fffaf0',
        cardBgMid: '#f8eed9',
        cardBgBottom: '#efe0be',
        cardBorder: '#c99d43',
        cardRing: 'rgba(166, 75, 67, 0.17)',
        cardHoverBorder: '#a64b43',
        cardGlow: 'rgba(255, 206, 92, 0.58)',
        cardInnerGlow: 'rgba(255, 223, 138, 0.45)',
        cardText: '#1a3327',
        pinDot: '#a64b43',
        pinRing: 'rgba(217, 180, 90, 0.7)',
        crestFill: '#f7cf6a',
        crestCore: '#fffef7',
        crestStroke: '#a64b43',
        crestRing: '#d9b45a',
        tails: ['#a64b43', '#d9b45a', '#1f3b2e'],
      }
      break

    case 'new_year':
      overrides = {
        wire: '#9e8448',
        wireDash: '#f4dc97',
        bulbs: ['#f6dd95', '#fff6d8', '#c6d6ee'],
        cordTop: '#a38748',
        cordBottom: '#f2d68a',
        cardBgTop: '#202944',
        cardBgMid: '#171f36',
        cardBgBottom: '#12182b',
        cardBorder: '#d6b668',
        cardRing: 'rgba(244, 220, 151, 0.18)',
        cardHoverBorder: '#f6dd95',
        cardGlow: 'rgba(244, 212, 124, 0.52)',
        cardInnerGlow: 'rgba(244, 220, 151, 0.16)',
        cardText: '#f5efe1',
        pinDot: '#f4d685',
        pinRing: 'rgba(244, 220, 151, 0.45)',
        crestFill: '#f6dc93',
        crestCore: '#ffffff',
        crestStroke: '#b99341',
        crestRing: '#e4c574',
        tails: ['#f2d68a', '#c9d7ee', '#b78f42'],
      }
      break

    case 'cny':
      overrides = {
        wire: '#86302b',
        wireDash: '#d9ae4e',
        bulbs: ['#e6bc5c', '#c83e37', '#fff0be'],
        cordTop: '#8b2f2a',
        cordBottom: '#d8ab49',
        cardBgTop: '#fff9ed',
        cardBgMid: '#faecd2',
        cardBgBottom: '#f2dbb0',
        cardBorder: '#b93832',
        cardRing: 'rgba(209, 165, 69, 0.34)',
        cardHoverBorder: '#86302b',
        cardGlow: 'rgba(235, 178, 66, 0.52)',
        cardInnerGlow: 'rgba(240, 198, 102, 0.35)',
        cardText: '#401b17',
        pinDot: '#b93832',
        pinRing: 'rgba(217, 174, 78, 0.72)',
        crestFill: '#c93a33',
        crestCore: '#ffe6a3',
        crestStroke: '#d9ae4e',
        crestRing: '#b93832',
        tails: ['#c1342d', '#d9ae4e', '#86302b'],
      }
      break

    case 'summer':
      // Filipino fiesta banderitas + Japanese furin breeze tones
      overrides = {
        wire: '#1e4c5c',
        wireDash: '#e39b56',
        bulbs: ['#e06a4b', '#e8b648', '#2c8a8c', '#d5637e'],
        cordTop: '#24586a',
        cordBottom: '#d98a55',
        cardBgTop: '#fffdf8',
        cardBgMid: '#fbf4e7',
        cardBgBottom: '#f4e6cf',
        cardBorder: '#d98a55',
        cardRing: 'rgba(30, 76, 92, 0.14)',
        cardHoverBorder: '#1e4c5c',
        cardGlow: 'rgba(232, 166, 84, 0.48)',
        cardInnerGlow: 'rgba(255, 228, 175, 0.42)',
        cardText: '#1c323b',
        pinDot: '#2c8a8c',
        pinRing: 'rgba(232, 182, 72, 0.65)',
        crestFill: '#e06a4b',
        crestCore: '#fff8e8',
        crestStroke: '#1e4c5c',
        crestRing: '#e8b648',
        tails: ['#e06a4b', '#e8b648', '#2c8a8c'],
        fiestaPalette: ['#d96548', '#e3ad3f', '#2c8a8c', '#cf627d'],
      }
      break

    case 'winter':
      overrides = {
        wire: '#4e7390',
        wireDash: '#b9d1e4',
        bulbs: ['#9ec4e2', '#eef6fc', '#d5b574'],
        cordTop: '#5c7f9b',
        cordBottom: '#c5a86b',
        cardBgTop: '#ffffff',
        cardBgMid: '#f2f7fb',
        cardBgBottom: '#e4eef6',
        cardBorder: '#6e99bb',
        cardRing: 'rgba(197, 168, 107, 0.24)',
        cardHoverBorder: '#22394a',
        cardGlow: 'rgba(235, 198, 128, 0.46)',
        cardInnerGlow: 'rgba(180, 214, 240, 0.36)',
        cardText: '#1d2f3d',
        pinDot: '#5d8fb4',
        pinRing: 'rgba(197, 168, 107, 0.65)',
        crestFill: '#dbeaf6',
        crestCore: '#fffdf7',
        crestStroke: '#b99a5b',
        crestRing: '#5d8fb4',
        tails: ['#5d8fb4', '#c5a86b', '#8cb3d1'],
      }
      break

    case 'spring':
      overrides = {
        wire: '#4e6b54',
        wireDash: '#e2a3b2',
        bulbs: ['#e6a8b7', '#fff4f7', '#a9c4a0'],
        cordTop: '#527058',
        cordBottom: '#c97a8b',
        cardBgTop: '#fffdfd',
        cardBgMid: '#faf3f4',
        cardBgBottom: '#f2e6e8',
        cardBorder: '#c97a8b',
        cardRing: 'rgba(59, 90, 70, 0.14)',
        cardHoverBorder: '#3b5a46',
        cardGlow: 'rgba(218, 138, 158, 0.42)',
        cardInnerGlow: 'rgba(248, 214, 224, 0.42)',
        cardText: '#23362a',
        pinDot: '#c97a8b',
        pinRing: 'rgba(130, 164, 136, 0.55)',
        crestFill: '#f3c1cd',
        crestCore: '#fff7d6',
        crestStroke: '#b56275',
        crestRing: '#587860',
        tails: ['#d48899', '#6b8e73', '#ebc2cc'],
      }
      break

    case 'easter':
      overrides = {
        wire: '#6d6699',
        wireDash: '#d9b5d2',
        bulbs: ['#c89cc0', '#9ec5d6', '#e8d08e'],
        cordTop: '#716a9d',
        cordBottom: '#b98bb0',
        cardBgTop: '#ffffff',
        cardBgMid: '#f7f3fa',
        cardBgBottom: '#ece4f4',
        cardBorder: '#a884b6',
        cardRing: 'rgba(158, 197, 214, 0.28)',
        cardHoverBorder: '#4c487a',
        cardGlow: 'rgba(185, 139, 176, 0.42)',
        cardInnerGlow: 'rgba(232, 214, 244, 0.4)',
        cardText: '#2d2a45',
        pinDot: '#b98bb0',
        pinRing: 'rgba(232, 208, 142, 0.72)',
        crestFill: '#e8d6f0',
        crestCore: '#fff8db',
        crestStroke: '#6d6699',
        crestRing: '#c89cc0',
        tails: ['#b98bb0', '#8ebcd0', '#dfc27c'],
      }
      break

    case 'valentine':
      overrides = {
        wire: '#843c56',
        wireDash: '#e2a3b4',
        bulbs: ['#d67b94', '#ffe7ee', '#b24b69'],
        cordTop: '#7b354e',
        cordBottom: '#d0758e',
        cardBgTop: '#fffdfd',
        cardBgMid: '#fbf0f2',
        cardBgBottom: '#f4e0e4',
        cardBorder: '#c46e86',
        cardRing: 'rgba(107, 46, 68, 0.14)',
        cardHoverBorder: '#6b2e44',
        cardGlow: 'rgba(214, 123, 148, 0.45)',
        cardInnerGlow: 'rgba(248, 206, 218, 0.4)',
        cardText: '#3a2229',
        pinDot: '#b24b69',
        pinRing: 'rgba(226, 163, 180, 0.7)',
        crestFill: '#d46b87',
        crestCore: '#fff3f6',
        crestStroke: '#7a2f49',
        crestRing: '#e2a3b4',
        tails: ['#c46e86', '#8a3a55', '#eab8c6'],
      }
      break

    case 'autumn':
      overrides = {
        wire: '#6d4b34',
        wireDash: '#d69959',
        bulbs: ['#d98b43', '#f2cf88', '#a8512f'],
        cordTop: '#6b4730',
        cordBottom: '#c9783e',
        cardBgTop: '#fffbf4',
        cardBgMid: '#f7ecdc',
        cardBgBottom: '#eddac0',
        cardBorder: '#b8673a',
        cardRing: 'rgba(214, 153, 89, 0.25)',
        cardHoverBorder: '#75391e',
        cardGlow: 'rgba(224, 146, 72, 0.46)',
        cardInnerGlow: 'rgba(244, 208, 146, 0.36)',
        cardText: '#33261d',
        pinDot: '#b8673a',
        pinRing: 'rgba(217, 163, 94, 0.65)',
        crestFill: '#d47c3f',
        crestCore: '#fff2cf',
        crestStroke: '#6d3e24',
        crestRing: '#e2a85c',
        tails: ['#b8673a', '#d9a14e', '#6d4b34'],
      }
      break

    case 'halloween':
      overrides = {
        wire: '#524468',
        wireDash: '#d8893f',
        bulbs: ['#f4a142', '#ffd27a', '#9c78cc'],
        cordTop: '#5f4e78',
        cordBottom: '#d8893f',
        cardBgTop: '#292038',
        cardBgMid: '#20182d',
        cardBgBottom: '#181223',
        cardBorder: '#cf823c',
        cardRing: 'rgba(244, 161, 66, 0.2)',
        cardHoverBorder: '#f6b152',
        cardGlow: 'rgba(246, 155, 58, 0.56)',
        cardInnerGlow: 'rgba(246, 164, 68, 0.22)',
        cardText: '#f2eadc',
        pinDot: '#f29c3f',
        pinRing: 'rgba(156, 120, 204, 0.55)',
        crestFill: '#f4a142',
        crestCore: '#fff3c9',
        crestStroke: '#8d5320',
        crestRing: '#9c78cc',
        tails: ['#e08938', '#8c6bb8', '#f6c56d'],
      }
      break

    case 'thanksgiving':
      overrides = {
        wire: '#6d4c2a',
        wireDash: '#d19b47',
        bulbs: ['#d69c46', '#f2d99d', '#9e532b'],
        cordTop: '#694726',
        cordBottom: '#c28636',
        cardBgTop: '#fffcf5',
        cardBgMid: '#f6ead6',
        cardBgBottom: '#ead6b5',
        cardBorder: '#b3772f',
        cardRing: 'rgba(158, 83, 43, 0.18)',
        cardHoverBorder: '#6d3e1c',
        cardGlow: 'rgba(214, 156, 70, 0.45)',
        cardInnerGlow: 'rgba(242, 214, 152, 0.38)',
        cardText: '#3a2a1a',
        pinDot: '#a35629',
        pinRing: 'rgba(209, 155, 71, 0.68)',
        crestFill: '#d6a04a',
        crestCore: '#fff7de',
        crestStroke: '#6d451d',
        crestRing: '#b3772f',
        tails: ['#b3772f', '#9e532b', '#d9b166'],
      }
      break

    default:
      break
  }

  return {
    season: key,
    isDark: isDarkBg,
    ...meta,
    palette: { ...basePalette, ...overrides },
  }
}

/**
 * Splits a list of skills into visually balanced hanging garland rows based on
 * label length so long labels (e.g. "QA & Functional Testing") never squeeze or
 * overflow beside shorter labels (e.g. "Flask").
 */
export function buildGarlandRows(skills, viewportWidth = 1120) {
  if (!Array.isArray(skills) || skills.length === 0) return []

  const isDesktop = viewportWidth >= 980
  const isTablet = viewportWidth >= 640 && viewportWidth < 980
  const maxUnits = isDesktop ? 78 : isTablet ? 58 : 38
  const maxItems = isDesktop ? 6 : isTablet ? 4 : 3
  const maxWeight = isDesktop ? 32 : isTablet ? 26 : 19
  const weightOf = (skill) =>
    Math.min(maxWeight, Math.max(7, String(skill?.name || '').trim().length + 4))

  const rows = []
  let current = []
  let currentUnits = 0

  for (const skill of skills) {
    const w = weightOf(skill)
    const exceeds = current.length > 0 && (current.length >= maxItems || currentUnits + w > maxUnits)
    if (exceeds) {
      rows.push(current)
      current = []
      currentUnits = 0
    }
    current.push({ skill, weight: w })
    currentUnits += w
  }
  if (current.length > 0) rows.push(current)

  // Avoid any lonely 1-item row by borrowing from a neighbor or merging into a short neighbor
  for (let i = 0; i < rows.length; i++) {
    if (rows[i].length !== 1) continue
    if (i > 0 && rows[i - 1].length >= 3) {
      rows[i].unshift(rows[i - 1].pop())
    } else if (i < rows.length - 1 && rows[i + 1].length >= 3) {
      rows[i].push(rows[i + 1].shift())
    } else if (i > 0 && rows[i - 1].length + 1 <= maxItems) {
      rows[i - 1].push(rows[i][0])
      rows.splice(i, 1)
      i--
    } else if (i < rows.length - 1 && rows[i + 1].length + 1 <= maxItems) {
      rows[i + 1].unshift(rows[i][0])
      rows.splice(i, 1)
      i--
    }
  }

  // Attach horizontal curve parameter t (0..1) per item so each string attaches accurately to the wire
  return rows.map((row) => {
    const totalWeight = row.reduce((sum, item) => sum + item.weight, 0) || 1
    let running = 0
    return row.map((item) => {
      const center = running + item.weight / 2
      running += item.weight
      return {
        skill: item.skill,
        t: center / totalWeight,
      }
    })
  })
}

/** Exact Y coordinate (px) along quadratic Bezier M 0 6 Q 400 32 800 6 */
export function garlandWireY(t) {
  return 6 + 2 * (1 - t) * t * 26
}
