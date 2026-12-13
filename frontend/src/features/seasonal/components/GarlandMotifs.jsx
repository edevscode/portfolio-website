import React from 'react'
import { garlandWireY } from '../config/garland'

/**
 * Curved eaves cord with softly glowing seasonal pin-lights / fiesta beads.
 */
export function GarlandWire({ look, rowIndex }) {
  const { bulbCount, hasRibbonDash, palette, motif } = look
  const bulbs = []
  for (let i = 1; i <= bulbCount; i++) {
    const t = i / (bulbCount + 1)
    const x = Number((t * 800).toFixed(1))
    const y = Number(garlandWireY(t).toFixed(1))
    const delay = ((i * 0.45 + rowIndex * 0.7) % 3.2).toFixed(2)
    const color = palette.bulbs[(i + rowIndex) % palette.bulbs.length]
    const radius = motif === 'parol' || motif === 'starburst' || motif === 'samhain' ? 3.2 : 2.7
    bulbs.push({ i, x, y, delay, color, radius })
  }

  return (
    <svg
      className="skill-garland-wire"
      viewBox="0 0 800 36"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        d="M 0 6 Q 400 32 800 6"
        fill="none"
        stroke={palette.wire}
        strokeWidth="2.3"
        strokeLinecap="round"
        opacity="0.72"
      />
      {hasRibbonDash && (
        <path
          d="M 0 6 Q 400 32 800 6"
          fill="none"
          stroke={palette.wireDash}
          strokeWidth="1.25"
          strokeDasharray="6 6"
          opacity="0.88"
        />
      )}
      {bulbs.map((b) => (
        <g key={b.i}>
          <circle
            cx={b.x}
            cy={b.y}
            r={b.radius + 2.8}
            fill={b.color}
            opacity="0.24"
            className="skill-garland-bulb"
            style={{ '--b-delay': `${b.delay}s` }}
          />
          <circle
            cx={b.x}
            cy={b.y}
            r={b.radius}
            fill={b.color}
            className="skill-garland-bulb"
            style={{ '--b-delay': `${b.delay}s` }}
          />
        </g>
      ))}
    </svg>
  )
}

/**
 * Handcrafted top ornament crest that connects the hanging cord to each skill card.
 */
export function GarlandCrest({ type, palette, index = 0 }) {
  const { crestFill, crestCore, crestStroke, crestRing, fiestaPalette } = palette

  switch (type) {
    case 'parol':
      // Filipino 5-pointed Parol star inside a golden capiz ring
      return (
        <svg className="skill-ornament-crest" width="26" height="24" viewBox="0 0 32 30" aria-hidden="true">
          <circle cx="16" cy="15" r="12.5" fill={crestCore} stroke={crestRing} strokeWidth="1.5" />
          <path
            d="M16 3 L19.2 10.8 L27.6 11.4 L21.1 16.9 L23.2 25.2 L16 20.6 L8.8 25.2 L10.9 16.9 L4.4 11.4 L12.8 10.8 Z"
            fill={crestFill}
            stroke={crestStroke}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M16 8.5 L17.6 12.6 L22 13 L18.6 15.8 L19.7 20 L16 17.6 L12.3 20 L13.4 15.8 L10 13 L14.4 12.6 Z"
            fill={crestCore}
          />
        </svg>
      )

    case 'starburst':
      // Media Noche 8-point midnight starburst
      return (
        <svg className="skill-ornament-crest" width="26" height="24" viewBox="0 0 32 30" aria-hidden="true">
          <circle cx="16" cy="15" r="11.5" fill="none" stroke={crestRing} strokeWidth="1.2" strokeDasharray="2 2.5" opacity="0.8" />
          <path
            d="M16 2 L18.2 11 L26 7 L20 14.5 L29 15 L20 17.2 L25 24.5 L17.8 19.2 L16 28 L14.2 19.2 L7 24.5 L12 17.2 L3 15 L12 14.5 L6 7 L13.8 11 Z"
            fill={crestFill}
            stroke={crestStroke}
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          <circle cx="16" cy="15" r="2.6" fill={crestCore} />
        </svg>
      )

    case 'lantern':
      // Traditional Chinese silk lantern cap & auspicious knot ring
      return (
        <svg className="skill-ornament-crest" width="26" height="22" viewBox="0 0 32 26" aria-hidden="true">
          <circle cx="16" cy="6" r="4" fill="none" stroke={crestStroke} strokeWidth="1.8" />
          <rect x="8" y="10" width="16" height="4.5" rx="2" fill={crestStroke} />
          <ellipse cx="16" cy="18.5" rx="11" ry="6" fill={crestFill} stroke={crestStroke} strokeWidth="1.3" />
          <path d="M12 13.2 C10.5 16.5 10.5 20.5 12 23.8 M20 13.2 C21.5 16.5 21.5 20.5 20 23.8" fill="none" stroke={crestCore} strokeWidth="1.1" opacity="0.85" />
          <circle cx="16" cy="18.5" r="2.2" fill={crestCore} />
        </svg>
      )

    case 'banderitas': {
      // Filipino fiesta banderitas pennant tab in rotating festive hues
      const flagColor = fiestaPalette ? fiestaPalette[index % fiestaPalette.length] : crestFill
      const altColor = fiestaPalette ? fiestaPalette[(index + 1) % fiestaPalette.length] : crestRing
      return (
        <svg className="skill-ornament-crest" width="28" height="20" viewBox="0 0 36 24" aria-hidden="true">
          <path d="M3 4 L18 19 L33 4 Z" fill={flagColor} stroke={crestStroke} strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M9 4 L18 13.5 L27 4 Z" fill={altColor} opacity="0.82" />
          <circle cx="18" cy="6.5" r="2.2" fill={crestCore} />
        </svg>
      )
    }

    case 'himmeli':
      // Scandinavian geometric Himmeli straw prism
      return (
        <svg className="skill-ornament-crest" width="24" height="24" viewBox="0 0 28 28" aria-hidden="true">
          <polygon points="14,2 25,14 14,26 3,14" fill={crestFill} stroke={crestStroke} strokeWidth="1.5" strokeLinejoin="round" />
          <polygon points="14,6.5 20,14 14,21.5 8,14" fill="none" stroke={crestRing} strokeWidth="1.2" />
          <line x1="14" y1="2" x2="14" y2="26" stroke={crestStroke} strokeWidth="1" opacity="0.65" />
          <circle cx="14" cy="14" r="2.3" fill={crestCore} />
        </svg>
      )

    case 'sakura':
      // Japanese Hanami 5-petal sakura blossom clasp
      return (
        <svg className="skill-ornament-crest" width="24" height="24" viewBox="0 0 28 28" aria-hidden="true">
          {[0, 72, 144, 216, 288].map((deg) => (
            <path
              key={deg}
              d="M14 14 C11 9.5 11.5 4.2 14 3.5 C16.5 4.2 17 9.5 14 14 Z"
              fill={crestFill}
              stroke={crestStroke}
              strokeWidth="0.95"
              transform={`rotate(${deg} 14 14)`}
            />
          ))}
          <circle cx="14" cy="14" r="2.7" fill={crestCore} stroke={crestStroke} strokeWidth="0.8" />
        </svg>
      )

    case 'egg': {
      // German Osterbaum hand-painted Easter egg charm
      const eggColors = ['#e9d6f2', '#d2ebf5', '#f7e5b4', '#f4d3df']
      const fill = eggColors[index % eggColors.length]
      return (
        <svg className="skill-ornament-crest" width="22" height="24" viewBox="0 0 26 28" aria-hidden="true">
          <path
            d="M13 3 C18.5 3 22 10.5 22 16.8 C22 22 18 25.5 13 25.5 C8 25.5 4 22 4 16.8 C4 10.5 7.5 3 13 3 Z"
            fill={fill}
            stroke={crestStroke}
            strokeWidth="1.35"
          />
          <path d="M5.5 14.5 L9.2 12 L13 14.5 L16.8 12 L20.5 14.5" fill="none" stroke={crestStroke} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="13" cy="19" r="2" fill={crestCore} stroke={crestRing} strokeWidth="1" />
        </svg>
      )
    }

    case 'heart':
      // Folded paper-heart clasp
      return (
        <svg className="skill-ornament-crest" width="24" height="22" viewBox="0 0 28 26" aria-hidden="true">
          <path
            d="M14 23 C14 23 3.5 16.2 3.5 9.2 C3.5 5.4 6.5 3 9.8 3 C11.9 3 13.3 4.1 14 5.5 C14.7 4.1 16.1 3 18.2 3 C21.5 3 24.5 5.4 24.5 9.2 C24.5 16.2 14 23 14 23 Z"
            fill={crestFill}
            stroke={crestStroke}
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <path d="M14 5.5 L14 22.5" stroke={crestCore} strokeWidth="1" opacity="0.6" />
          <circle cx="10" cy="9" r="1.6" fill={crestCore} opacity="0.85" />
        </svg>
      )

    case 'leaf':
      // Mid-Autumn full moon & pressed autumn leaf charm
      return (
        <svg className="skill-ornament-crest" width="24" height="24" viewBox="0 0 28 28" aria-hidden="true">
          <circle cx="14" cy="14" r="10.5" fill={crestCore} stroke={crestRing} strokeWidth="1.2" opacity="0.9" />
          <path
            d="M14 5 C18 9 20.5 13 19.5 17.8 C18.5 20.5 16.2 21.8 14 22.5 C11.8 21.8 9.5 20.5 8.5 17.8 C7.5 13 10 9 14 5 Z"
            fill={crestFill}
            stroke={crestStroke}
            strokeWidth="1.15"
            strokeLinejoin="round"
          />
          <path d="M14 7.5 L14 22 M14 13 L17.2 11 M14 16.5 L10.8 14.5" stroke={crestCore} strokeWidth="1" strokeLinecap="round" />
        </svg>
      )

    case 'samhain':
      // Samhain glowing lantern emblem
      return (
        <svg className="skill-ornament-crest" width="24" height="24" viewBox="0 0 28 28" aria-hidden="true">
          <path d="M11 5 Q14 2 17 5" fill="none" stroke={crestRing} strokeWidth="1.6" strokeLinecap="round" />
          <rect x="8" y="6" width="12" height="2.8" rx="1.2" fill={crestStroke} />
          <path d="M8 9 L20 9 L18.5 22 L9.5 22 Z" fill={crestFill} stroke={crestStroke} strokeWidth="1.35" strokeLinejoin="round" />
          <ellipse cx="14" cy="15.5" rx="3.2" ry="4.2" fill={crestCore} opacity="0.92" />
          <rect x="8.5" y="22" width="11" height="2.4" rx="1" fill={crestStroke} />
        </svg>
      )

    case 'wheat':
      // Harvest wheat knot charm
      return (
        <svg className="skill-ornament-crest" width="24" height="24" viewBox="0 0 28 28" aria-hidden="true">
          <circle cx="14" cy="14" r="10.5" fill={crestCore} stroke={crestRing} strokeWidth="1.3" />
          <path d="M14 6 L14 22" stroke={crestStroke} strokeWidth="1.3" strokeLinecap="round" />
          <ellipse cx="10.8" cy="10.5" rx="2.4" ry="1.4" fill={crestFill} stroke={crestStroke} strokeWidth="0.9" transform="rotate(-35 10.8 10.5)" />
          <ellipse cx="17.2" cy="10.5" rx="2.4" ry="1.4" fill={crestFill} stroke={crestStroke} strokeWidth="0.9" transform="rotate(35 17.2 10.5)" />
          <ellipse cx="10.5" cy="15.2" rx="2.6" ry="1.5" fill={crestFill} stroke={crestStroke} strokeWidth="0.9" transform="rotate(-35 10.5 15.2)" />
          <ellipse cx="17.5" cy="15.2" rx="2.6" ry="1.5" fill={crestFill} stroke={crestStroke} strokeWidth="0.9" transform="rotate(35 17.5 15.2)" />
        </svg>
      )

    default:
      // Sleek gallery diamond pin clasp
      return (
        <svg className="skill-ornament-crest" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
          <polygon points="12,3 20,12 12,21 4,12" fill={crestFill} stroke={crestStroke} strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="12" cy="12" r="2.4" fill={crestCore} />
        </svg>
      )
  }
}

/**
 * Handcrafted bottom hanging tail / tassel / furin strip beneath each skill ornament.
 */
export function GarlandTail({ type, palette, index = 0 }) {
  const [c1, c2, c3] = palette.tails

  switch (type) {
    case 'parol':
      // Classic triple curly Filipino Parol paper tails
      return (
        <svg className="skill-ornament-tails" width="44" height="19" viewBox="0 0 44 20" aria-hidden="true">
          <path d="M15 0 C10 6 17 11 11 19" fill="none" stroke={c1} strokeWidth="2.1" strokeLinecap="round" />
          <path d="M22 0 C22 7 25 12 22 19" fill="none" stroke={c2} strokeWidth="2" strokeLinecap="round" />
          <path d="M29 0 C34 6 27 11 33 19" fill="none" stroke={c3} strokeWidth="1.9" strokeLinecap="round" opacity="0.82" />
        </svg>
      )

    case 'tassel':
      // Chinese silk lantern tassel (流苏)
      return (
        <svg className="skill-ornament-tails" width="26" height="20" viewBox="0 0 26 22" aria-hidden="true">
          <circle cx="13" cy="3.5" r="2.6" fill={c2} stroke={c1} strokeWidth="1" />
          <path d="M11 6 L8.5 20 M13 6 L13 21 M15 6 L17.5 20" stroke={c1} strokeWidth="1.9" strokeLinecap="round" />
          <line x1="9.5" y1="8.5" x2="16.5" y2="8.5" stroke={c2} strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      )

    case 'furin': {
      // Japanese fūrin fluttering wind-chime slip in fiesta hue
      const stripColor = palette.fiestaPalette
        ? palette.fiestaPalette[(index + 2) % palette.fiestaPalette.length]
        : c1
      return (
        <svg className="skill-ornament-tails" width="24" height="20" viewBox="0 0 24 22" aria-hidden="true">
          <line x1="12" y1="0" x2="12" y2="5" stroke={c3} strokeWidth="1.4" />
          <path d="M8.5 5 L15.5 5 L14.5 19 L12 16.5 L9.5 19 Z" fill={stripColor} opacity="0.88" />
          <circle cx="12" cy="5" r="1.6" fill={c2} />
        </svg>
      )
    }

    case 'prism':
      // Nordic Himmeli hanging drop
      return (
        <svg className="skill-ornament-tails" width="20" height="17" viewBox="0 0 20 18" aria-hidden="true">
          <line x1="10" y1="0" x2="10" y2="5" stroke={c2} strokeWidth="1.3" />
          <polygon points="10,4.5 15,10.5 10,16.5 5,10.5" fill="none" stroke={c1} strokeWidth="1.4" />
          <circle cx="10" cy="10.5" r="1.6" fill={c2} />
        </svg>
      )

    case 'sparkle':
      // New Year midnight gold streamers
      return (
        <svg className="skill-ornament-tails" width="34" height="18" viewBox="0 0 34 18" aria-hidden="true">
          <path d="M12 0 C10 6 14 11 11 16" fill="none" stroke={c1} strokeWidth="1.7" strokeLinecap="round" />
          <path d="M22 0 C24 6 20 11 23 16" fill="none" stroke={c2} strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="17" cy="9" r="1.8" fill={c1} />
        </svg>
      )

    case 'petal':
      // Hanami ribbon + drifting sakura petal
      return (
        <svg className="skill-ornament-tails" width="28" height="18" viewBox="0 0 28 18" aria-hidden="true">
          <path d="M11 0 C10 5 12 10 9 15" fill="none" stroke={c1} strokeWidth="1.7" strokeLinecap="round" />
          <path d="M17 0 C18 5 16 10 19 15" fill="none" stroke={c2} strokeWidth="1.5" strokeLinecap="round" opacity="0.85" />
          <ellipse cx="14" cy="12" rx="2.4" ry="1.4" fill={c3} transform="rotate(-25 14 12)" />
        </svg>
      )

    case 'ember':
      // Samhain wrought-iron scroll + glowing ember drop
      return (
        <svg className="skill-ornament-tails" width="24" height="18" viewBox="0 0 24 18" aria-hidden="true">
          <path d="M12 0 L12 8 M9 5 C9 8 15 8 15 5" fill="none" stroke={c2} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M12 8 C14.8 11.2 14.5 15.2 12 16.5 C9.5 15.2 9.2 11.2 12 8 Z" fill={c1} />
          <circle cx="12" cy="13" r="1.3" fill={c3} />
        </svg>
      )

    case 'twine':
      // Autumn / Thanksgiving rustic braided twine drop
      return (
        <svg className="skill-ornament-tails" width="26" height="17" viewBox="0 0 26 18" aria-hidden="true">
          <path d="M11 0 C9 6 12 11 9.5 16" fill="none" stroke={c1} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M15 0 C17 6 14 11 16.5 16" fill="none" stroke={c2} strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="13" cy="5.5" r="2" fill={c3} />
        </svg>
      )

    case 'ribbon':
      // Valentine / Easter soft ribbon tails
      return (
        <svg className="skill-ornament-tails" width="32" height="17" viewBox="0 0 32 18" aria-hidden="true">
          <path d="M13 0 C9 5 14 10 10 16" fill="none" stroke={c1} strokeWidth="1.9" strokeLinecap="round" />
          <path d="M19 0 C23 5 18 10 22 16" fill="none" stroke={c2} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      )

    default:
      // Minimal architectural drop
      return (
        <svg className="skill-ornament-tails" width="16" height="12" viewBox="0 0 16 12" aria-hidden="true">
          <line x1="8" y1="0" x2="8" y2="7" stroke={c1} strokeWidth="1.3" opacity="0.65" />
          <circle cx="8" cy="8.5" r="2" fill={c1} opacity="0.8" />
        </svg>
      )
  }
}
