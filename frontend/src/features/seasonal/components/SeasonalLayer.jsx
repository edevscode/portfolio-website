import React from 'react'
import { SeasonalAmbience, SeasonalBackground } from './SeasonalEffects'
import { SeasonalDecorations } from './SeasonalDecorations'

export { SeasonalEffectsToggle } from './SeasonalEffects'

/**
 * The seasonal layer of a public page: the particles (behind and, on the
 * home page, a few in front of the content), plus either
 * - `scenery`: the home page, whose hero carries the season as a landscape
 *   (SeasonalScene), so no corner art or extra glow is added; or
 * - otherwise (case studies): a soft glow behind the first screen and the
 *   line-drawn corner art.
 * Everything follows the active theme; nothing shows when its effects are off.
 * Render <SeasonalEffectsToggle /> separately at the end of the page, so the
 * pause button comes last when tabbing through with a keyboard.
 */
export default function SeasonalLayer({ themeColors, depth = true, scenery = false }) {
  return (
    <>
      {!scenery && <SeasonalAmbience themeColors={themeColors} />}
      {!scenery && <SeasonalDecorations />}
      <SeasonalBackground themeColors={themeColors} depth={depth} />
    </>
  )
}
