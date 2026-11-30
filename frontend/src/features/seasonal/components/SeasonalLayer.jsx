import React from 'react'
import { SeasonalAmbience, SeasonalBackground } from './SeasonalEffects'
import { SeasonalDecorations } from './SeasonalDecorations'

export { SeasonalEffectsToggle } from './SeasonalEffects'

/**
 * The seasonal scenery of a public page: the soft glow behind the first
 * screen, the corner art, and the particles (behind and in front of the
 * content). Everything follows the active theme; nothing shows when its
 * effects are off.
 * Render <SeasonalEffectsToggle /> separately at the end of the page, so the
 * pause button comes last when tabbing through with a keyboard.
 */
export default function SeasonalLayer({ themeColors, depth = true }) {
  return (
    <>
      <SeasonalAmbience themeColors={themeColors} />
      <SeasonalDecorations />
      <SeasonalBackground themeColors={themeColors} depth={depth} />
    </>
  )
}
