/**
 * SEASONAL DECORATIONS
 *
 * Line-drawn seasonal motifs in two corners of the screen (wide screens only),
 * one consistent style for every season: drawn in the theme's accent colour,
 * moving slowly (turning, swaying or gently pulsing). Behind the content.
 */

import React from 'react'
import { useSeasonContext } from '../../../context/useSeasonContext'
import { useTheme } from '../../../context/ThemeContext'
import { seasonalEffectsEnabled } from '../config/effects'
import { MOTIF_PATHS, SEASON_ART } from '../config/motifs'
import '../styles/seasonal-decorations.css'

// The motif moves inside a group placed by the outer translate, so the CSS
// animation can't overwrite the SVG position
const Ornament = ({ x, y, d, motion, reverse }) => (
  <g transform={`translate(${x} ${y})`}>
    <path className={`ornament ornament--${motion}${reverse ? ' ornament--reverse' : ''}`} d={d} />
  </g>
)

function CornerArt({ corner, art, color }) {
  const top = corner === 'top-left'
  const [largeMotif, largeMotion] = art.large
  const [smallMotif, smallMotion] = art.small
  return (
    <svg
      className={`decoration decoration--${corner} seasonal-ornaments`}
      viewBox="0 0 100 100"
      xmlns="http://www.w3.org/2000/svg"
    >
      <g fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <Ornament
          x={top ? 42 : 58}
          y={top ? 42 : 58}
          d={MOTIF_PATHS[largeMotif].large}
          motion={largeMotion}
          reverse={!top}
        />
        <Ornament
          x={top ? 86 : 14}
          y={top ? 84 : 16}
          d={MOTIF_PATHS[smallMotif].small}
          motion={smallMotion}
          reverse={top}
        />
      </g>
      <g fill={color} opacity="0.45">
        <circle cx={top ? 14 : 16} cy={top ? 88 : 60} r="1.5" />
        <circle cx={top ? 84 : 60} cy={top ? 12 : 10} r="1.2" />
      </g>
    </svg>
  )
}

export const SeasonalDecorations = () => {
  const { season, config: seasonConfig, animationsEnabled, effectsPaused } = useSeasonContext()
  const { theme } = useTheme()

  if (!animationsEnabled || !seasonalEffectsEnabled(theme)) {
    return null
  }

  const activeSeason = theme?.season || season
  const color = theme?.accent_color || seasonConfig?.colors?.accent || '#4da6ff'
  const art = SEASON_ART[activeSeason] || SEASON_ART.default

  return (
    <div
      className="seasonal-decorations"
      data-season={activeSeason}
      data-paused={effectsPaused ? 'true' : undefined}
      aria-hidden="true"
    >
      <CornerArt corner="top-left" art={art} color={color} />
      <CornerArt corner="bottom-right" art={art} color={color} />
    </div>
  )
}

export default SeasonalDecorations
