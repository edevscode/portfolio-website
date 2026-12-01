/**
 * EASTER EGG
 *
 * Easter's ritual is the hunt: three small painted eggs are hidden across the
 * page (in the hero's hills, in Services, in the footer). Each is a real
 * button, so keyboard users can find them too. Found eggs are remembered for
 * the visit and counted in the hero's caption.
 */

import React, { useEffect, useRef, useState } from 'react'
import { useTheme } from '../../../context/ThemeContext'
import { mixHex, normalizeHex } from '../../../utils/color'
import { seasonalEffectsEnabled } from '../config/effects'
import { EGG_COUNT, foundEggs, markEgg } from '../config/eggs'
import '../styles/ritual.css'

const SHELL = 'M12 1C6 1 2 10 2 18c0 6.2 4.5 11 10 11s10-4.8 10-11C22 10 18 1 12 1Z'

// Three different painted patterns
function Pattern({ index, color }) {
  if (index === 0) {
    return <path d="M2.4 15.2L5.7 12.4L9 15.2L12.3 12.4L15.6 15.2L18.9 12.4L21.7 14.6" fill="none" stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
  }
  if (index === 1) {
    return (
      <g fill={color}>
        <circle cx="8" cy="11" r="1.5" />
        <circle cx="15" cy="9.5" r="1.3" />
        <circle cx="11.5" cy="16.5" r="1.6" />
        <circle cx="17" cy="19" r="1.4" />
        <circle cx="7" cy="21" r="1.3" />
      </g>
    )
  }
  return (
    <g fill="none" stroke={color} strokeWidth="1.6">
      <path d="M3.2 13.5C9 11.5 15 11.5 20.8 13.5" />
      <path d="M2.4 19.5C9 17.5 15 17.5 21.6 19.5" />
    </g>
  )
}

export default function EasterEgg({ index, className = '' }) {
  const { theme } = useTheme()
  const [found, setFound] = useState(() => foundEggs().includes(index))
  const [note, setNote] = useState('')
  const timer = useRef(null)

  useEffect(() => () => clearTimeout(timer.current), [])

  if (theme?.season !== 'easter' || !seasonalEffectsEnabled(theme)) return null

  const accent = normalizeHex(theme.accent_color, '#b98bb0')
  const primary = normalizeHex(theme.primary_color, '#4c487a')
  const shells = [mixHex(accent, 0.55, '#ffffff'), mixHex(primary, 0.3, '#ffffff'), mixHex('#f2c94c', 0.55, '#ffffff')]
  const shell = shells[index % shells.length]
  const paint = mixHex(shell, 0.4, primary)

  const find = () => {
    if (found) return
    const total = markEgg(index)
    setFound(true)
    setNote(total >= EGG_COUNT ? 'All three found. Happy Easter!' : `Egg ${total} of ${EGG_COUNT}`)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setNote(''), 2800)
  }

  return (
    <span className={`easter-egg ${className}${found ? ' is-found' : ''}`}>
      <button
        type="button"
        className="easter-egg-btn"
        onClick={find}
        aria-pressed={found}
        aria-label={found ? 'Easter egg, found' : 'A hidden Easter egg'}
      >
        <svg viewBox="0 0 24 30" aria-hidden="true">
          <path d={SHELL} fill={shell} stroke={paint} strokeWidth="0.8" />
          <Pattern index={index % 3} color={paint} />
          <ellipse cx="8.4" cy="9" rx="2.2" ry="3.4" fill="#ffffff" opacity="0.45" />
        </svg>
      </button>
      <span className="easter-egg-note" role="status">
        {note}
      </span>
    </span>
  )
}
