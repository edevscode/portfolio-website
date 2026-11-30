import React from 'react'
import { SeasonalBackground } from './SeasonalEffects'
import { SeasonalDecorations } from './SeasonalDecorations'

export { SeasonalEffectsToggle } from './SeasonalEffects'

/**
 * The seasonal scenery behind a public page: the corner decorations and the
 * particle canvas. Both show only when the active theme has particles on.
 * Render <SeasonalEffectsToggle /> separately at the end of the page, so the
 * pause button comes last when tabbing through with a keyboard.
 */
export default function SeasonalLayer({ themeColors }) {
  return (
    <>
      <SeasonalDecorations />
      <SeasonalBackground themeColors={themeColors} />
    </>
  )
}
