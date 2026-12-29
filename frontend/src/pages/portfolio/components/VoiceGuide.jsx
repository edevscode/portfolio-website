import React, { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, GripHorizontal, RotateCcw, Square, VolumeX } from 'lucide-react'
import {
  buildSectionNarration,
  buildWelcomeNarration,
  isSpeechSupported,
  pickBestVoice,
  prepareSpeechText,
  splitSpeechChunks,
} from '../../../utils/voiceGuide'
import './VoiceGuide.css'

const HOVER_INTENT_MS = 480
const DRAG_THRESHOLD_PX = 6
const EDGE_PAD = 14
const TOP_CLEARANCE = 76
const POS_STORAGE_KEY = 'vg_bot_pos_v1'
const INTERACTIVE_SELECTOR = 'a, button, input, select, textarea, label, [role="button"]'

function getBotSize() {
  if (typeof window === 'undefined') return { w: 58, h: 64 }
  return window.innerWidth <= 600 ? { w: 52, h: 58 } : { w: 58, h: 64 }
}

function clampPosition(x, y) {
  if (typeof window === 'undefined') return { x: 20, y: 20 }
  const { w, h } = getBotSize()
  const maxX = Math.max(EDGE_PAD, window.innerWidth - w - EDGE_PAD)
  const maxY = Math.max(TOP_CLEARANCE, window.innerHeight - h - EDGE_PAD)
  return {
    x: Math.round(Math.min(maxX, Math.max(EDGE_PAD, x))),
    y: Math.round(Math.min(maxY, Math.max(TOP_CLEARANCE, y))),
  }
}

function getInitialPosition() {
  if (typeof window === 'undefined') return { x: 20, y: 20 }
  const { w, h } = getBotSize()
  const fallback = clampPosition(window.innerWidth - w - 20, window.innerHeight - h - 20)
  try {
    const raw = sessionStorage.getItem(POS_STORAGE_KEY)
    if (!raw) return fallback
    const parsed = JSON.parse(raw)
    if (typeof parsed?.rx === 'number' && typeof parsed?.ry === 'number') {
      return clampPosition(parsed.rx * window.innerWidth, parsed.ry * window.innerHeight)
    }
  } catch {
    /* ignore storage errors */
  }
  return fallback
}

/**
 * Handcrafted miniature hardware desk-bot (matte industrial chassis + recessed
 * OLED visor with cursor-tracking LED eyes and 5-bar voice equalizer).
 */
function PocketBotGraphic({ awake, speaking, dragging }) {
  return (
    <svg
      className="voice-bot-svg"
      viewBox="0 0 64 70"
      fill="none"
      aria-hidden="true"
    >
      {/* Subtle ground shadow (fades & widens when lifted during drag) */}
      <ellipse className="vb-shadow" cx="32" cy="66.5" rx="17" ry="2.6" />

      {/* Mechanical body group (tilts during drag, breathes softly when idle) */}
      <g className="vb-rig">
        {/* Stubbed rubber/alloy feet */}
        <rect className="vb-foot vb-foot--l" x="19" y="57.5" width="9" height="5.5" rx="2.75" />
        <rect className="vb-foot vb-foot--r" x="36" y="57.5" width="9" height="5.5" rx="2.75" />

        {/* Micro antenna mast + status LED */}
        <line className="vb-mast" x1="32" y1="14" x2="32" y2="7" strokeWidth="2.4" strokeLinecap="round" />
        <circle className="vb-led-glow" cx="32" cy="5.5" r="5" />
        <circle className="vb-led" cx="32" cy="5.5" r="2.7" />

        {/* Tactile side audio lugs / rotary dial */}
        <rect className="vb-lug" x="4.5" y="29" width="4.5" height="14" rx="2.2" />
        <rect className="vb-lug vb-lug--dial" x="55" y="29" width="4.5" height="14" rx="2.2" />
        <line className="vb-dial-notch" x1="56.4" y1="33" x2="58.2" y2="33" strokeWidth="1.1" strokeLinecap="round" />
        <line className="vb-dial-notch" x1="56.4" y1="36" x2="58.2" y2="36" strokeWidth="1.1" strokeLinecap="round" />
        <line className="vb-dial-notch" x1="56.4" y1="39" x2="58.2" y2="39" strokeWidth="1.1" strokeLinecap="round" />

        {/* Main chamfered matte chassis */}
        <rect className="vb-shell" x="8" y="14" width="48" height="45" rx="13" />
        {/* Crisp top bevel highlight */}
        <path className="vb-bevel" d="M19 15.6 H45" strokeWidth="1.3" strokeLinecap="round" />

        {/* Recessed dark OLED glass visor */}
        <rect className="vb-visor" x="13" y="20" width="38" height="27" rx="8" />
        {/* Diagonal glass sheen inside visor */}
        <path className="vb-sheen" d="M17 22.5 L26 22.5 L18 32 L15.5 29.5 Z" />

        {/* Expressive LED face inside OLED visor (tracks pointer via CSS vars) */}
        <g className="vb-face">
          {!awake ? (
            /* Standby: calm half-closed phosphor eyes */
            <>
              <rect className="vb-eye vb-eye--sleep" x="20.5" y="32" width="8.5" height="2.4" rx="1.2" />
              <rect className="vb-eye vb-eye--sleep" x="35" y="32" width="8.5" height="2.4" rx="1.2" />
            </>
          ) : dragging ? (
            /* Carried/Airborne: playful wide optical dots + tiny "o" expression */
            <>
              <circle className="vb-eye vb-eye--active" cx="24.5" cy="31.2" r="3.5" />
              <circle className="vb-eye vb-eye--active" cx="39.5" cy="31.2" r="3.5" />
              <circle className="vb-mouth-arc" cx="32" cy="39.4" r="2.1" strokeWidth="1.6" />
            </>
          ) : speaking ? (
            /* Speaking: focused squinting arcs + 5-bar micro OLED EQ */
            <>
              <path className="vb-eye-arc" d="M20.5 31.2 Q24.8 27.6 29 31.2" strokeWidth="2.4" strokeLinecap="round" />
              <path className="vb-eye-arc" d="M35 31.2 Q39.2 27.6 43.5 31.2" strokeWidth="2.4" strokeLinecap="round" />
              <g className="vb-eq">
                <rect className="vb-eq-bar vb-eq-bar--1" x="22.5" y="37" width="2.4" height="5" rx="1.2" />
                <rect className="vb-eq-bar vb-eq-bar--2" x="26.6" y="36" width="2.4" height="7" rx="1.2" />
                <rect className="vb-eq-bar vb-eq-bar--3" x="30.8" y="35" width="2.4" height="9" rx="1.2" />
                <rect className="vb-eq-bar vb-eq-bar--4" x="35" y="36" width="2.4" height="7" rx="1.2" />
                <rect className="vb-eq-bar vb-eq-bar--5" x="39.1" y="37" width="2.4" height="5" rx="1.2" />
              </g>
            </>
          ) : (
            /* Awake & Idle: sleek blinking rounded-bar LED eyes */
            <>
              <rect className="vb-eye vb-eye--active vb-eye--blink" x="21.5" y="28.5" width="6.5" height="8.5" rx="3.2" />
              <rect className="vb-eye vb-eye--active vb-eye--blink" x="36" y="28.5" width="6.5" height="8.5" rx="3.2" />
              <line className="vb-mouth-idle" x1="29.5" y1="41" x2="34.5" y2="41" strokeWidth="1.6" strokeLinecap="round" />
            </>
          )}
        </g>

        {/* Micro hardware speaker grille along lower chin */}
        <circle className="vb-grille" cx="24" cy="53" r="1.15" />
        <circle className="vb-grille" cx="28" cy="53" r="1.15" />
        <circle className="vb-grille" cx="32" cy="53" r="1.15" />
        <circle className="vb-grille" cx="36" cy="53" r="1.15" />
        <circle className="vb-grille" cx="40" cy="53" r="1.15" />
      </g>
    </svg>
  )
}

export default function VoiceGuide({ portfolio, paused = false }) {
  const speechAvailable = isSpeechSupported()
  const [enabled, setEnabled] = useState(false)
  const [panelOpen, setPanelOpen] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [caption, setCaption] = useState({ title: '', text: '' })
  const [pos, setPos] = useState(getInitialPosition)
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  }))

  const rootRef = useRef(null)
  const posRef = useRef(pos)
  const dragRef = useRef({
    active: false,
    moved: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
    lastX: 0,
  })
  const suppressClickRef = useRef(false)

  const voiceRef = useRef(null)
  const utteranceRef = useRef(null)
  const seqRef = useRef(0)
  const speakDelayRef = useRef(null)
  const hoverTimerRef = useRef(null)
  const hoveredElRef = useRef(null)
  const activeCardElRef = useRef(null)
  const speakingIdRef = useRef(null)
  const lastSpokenIdRef = useRef(null)
  const tourIndexRef = useRef(-1)
  const spokenSectionsRef = useRef(new Set())
  const portfolioRef = useRef(portfolio)

  useEffect(() => {
    portfolioRef.current = portfolio
  }, [portfolio])

  useEffect(() => {
    posRef.current = pos
  }, [pos])

  // Keep bot clamped cleanly inside viewport on resize / mobile orientation change
  useEffect(() => {
    const onResize = () => {
      const next = clampPosition(posRef.current.x, posRef.current.y)
      posRef.current = next
      setPos(next)
      setViewport({ w: window.innerWidth, h: window.innerHeight })
    }
    window.addEventListener('resize', onResize, { passive: true })
    return () => window.removeEventListener('resize', onResize)
  }, [])

  // Subtle cursor-tracking eye movement inside the OLED visor (direct CSS vars, zero re-renders)
  useEffect(() => {
    if (!enabled || paused) return undefined
    const rootEl = rootRef.current
    let raf = 0
    let targetX = 0
    let targetY = 0
    const onMove = (e) => {
      if (e.pointerType === 'touch' || dragRef.current.active) return
      const el = rootRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const cx = rect.left + rect.width / 2
      const cy = rect.top + rect.height / 2
      const dx = e.clientX - cx
      const dy = e.clientY - cy
      const dist = Math.hypot(dx, dy) || 1
      const strength = Math.min(1, dist / 240)
      targetX = (dx / dist) * 2.4 * strength
      targetY = (dy / dist) * 1.8 * strength
      if (!raf) {
        raf = requestAnimationFrame(() => {
          raf = 0
          if (rootRef.current) {
            rootRef.current.style.setProperty('--eye-x', `${targetX.toFixed(2)}px`)
            rootRef.current.style.setProperty('--eye-y', `${targetY.toFixed(2)}px`)
          }
        })
      }
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
      if (rootEl) {
        rootEl.style.setProperty('--eye-x', '0px')
        rootEl.style.setProperty('--eye-y', '0px')
      }
    }
  }, [enabled, paused])

  const clearActiveHighlight = useCallback(() => {
    if (activeCardElRef.current) {
      activeCardElRef.current.removeAttribute('data-voice-active')
      activeCardElRef.current = null
    }
  }, [])

  const cancelExternalSpeech = useCallback(() => {
    seqRef.current += 1
    clearTimeout(speakDelayRef.current)
    utteranceRef.current = null
    speakingIdRef.current = null
    clearActiveHighlight()
    if (isSpeechSupported()) {
      try {
        window.speechSynthesis.cancel()
      } catch {
        /* ignore browser speech errors */
      }
    }
  }, [clearActiveHighlight])

  const stopSpeech = useCallback(() => {
    cancelExternalSpeech()
    setSpeaking(false)
  }, [cancelExternalSpeech])

  const speak = useCallback(
    (rawText, { title = 'Voice Guide', id = null, targetEl = null } = {}) => {
      if (!rawText) return
      const spoken = prepareSpeechText(rawText)
      const chunks = splitSpeechChunks(spoken)
      if (chunks.length === 0) return

      seqRef.current += 1
      const currentSeq = seqRef.current
      clearTimeout(speakDelayRef.current)
      utteranceRef.current = null
      clearActiveHighlight()

      if (targetEl) {
        targetEl.setAttribute('data-voice-active', 'true')
        activeCardElRef.current = targetEl
      }
      if (id) lastSpokenIdRef.current = id
      setCaption({ title, text: rawText })

      // Graceful caption-only guided tour when an in-app mobile WebView disables TTS
      if (!isSpeechSupported()) {
        speakingIdRef.current = null
        setSpeaking(false)
        return
      }

      speakingIdRef.current = id

      try {
        window.speechSynthesis.cancel()
      } catch {
        /* ignore */
      }

      const finishSpeech = () => {
        if (currentSeq !== seqRef.current) return
        const finishedEl = activeCardElRef.current
        utteranceRef.current = null
        speakingIdRef.current = null
        if (hoveredElRef.current !== finishedEl) {
          lastSpokenIdRef.current = null
        }
        setSpeaking(false)
        clearActiveHighlight()
      }

      const speakChunkAt = (chunkIdx) => {
        if (currentSeq !== seqRef.current) return
        if (chunkIdx >= chunks.length) {
          finishSpeech()
          return
        }

        const utterance = new window.SpeechSynthesisUtterance(chunks[chunkIdx])
        // Strong ref prevents Chrome/Edge garbage-collecting active utterances mid-sentence
        utteranceRef.current = utterance
        if (!voiceRef.current) {
          voiceRef.current = pickBestVoice(window.speechSynthesis.getVoices())
        }
        if (voiceRef.current) utterance.voice = voiceRef.current
        utterance.lang = voiceRef.current?.lang || 'en-US'
        utterance.rate = 1.0
        utterance.pitch = 1.0

        utterance.onstart = () => {
          if (currentSeq === seqRef.current) setSpeaking(true)
        }
        utterance.onend = () => {
          if (currentSeq !== seqRef.current) return
          if (chunkIdx + 1 < chunks.length) {
            speakChunkAt(chunkIdx + 1)
          } else {
            finishSpeech()
          }
        }
        utterance.onerror = (err) => {
          if (currentSeq !== seqRef.current) return
          if (err?.error === 'interrupted' || err?.error === 'canceled') return
          finishSpeech()
        }

        try {
          window.speechSynthesis.speak(utterance)
        } catch {
          finishSpeech()
        }
      }

      // Brief delay after cancel avoids dropped utterances in Chromium/Edge
      speakDelayRef.current = setTimeout(() => speakChunkAt(0), 40)
    },
    [clearActiveHighlight]
  )

  const narrateCardElement = useCallback(
    (card, { scrollIntoView = false } = {}) => {
      if (!card) return
      const text = card.getAttribute('data-voice-text')
      const title = card.getAttribute('data-voice-title') || 'Overview'
      const id = card.getAttribute('data-voice-id') || title
      if (!text) return
      if (id === speakingIdRef.current) return

      const allCards = Array.from(document.querySelectorAll('[data-voice-text]'))
      const foundIdx = allCards.indexOf(card)
      if (foundIdx >= 0) tourIndexRef.current = foundIdx

      if (scrollIntoView) {
        card.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
      speak(text, { title, id, targetEl: card })
    },
    [speak]
  )

  const stepTour = useCallback(
    (delta) => {
      const cards = Array.from(document.querySelectorAll('[data-voice-text]'))
      if (cards.length === 0) return
      const currentIdx = tourIndexRef.current
      const nextIdx =
        currentIdx < 0
          ? delta > 0 ? 0 : cards.length - 1
          : (currentIdx + delta + cards.length) % cards.length
      tourIndexRef.current = nextIdx
      narrateCardElement(cards[nextIdx], { scrollIntoView: true })
    },
    [narrateCardElement]
  )

  // Load best English voice (Chrome populates voices asynchronously)
  useEffect(() => {
    if (!speechAvailable) return undefined
    const refreshVoices = () => {
      voiceRef.current = pickBestVoice(window.speechSynthesis.getVoices())
    }
    refreshVoices()
    window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices)
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', refreshVoices)
    }
  }, [speechAvailable])

  // Stop browser speech cleanly if parent opens a modal (e.g. ResumeViewer) or component unmounts
  useEffect(() => {
    if (paused) cancelExternalSpeech()
  }, [paused, cancelExternalSpeech])

  useEffect(() => () => {
    clearTimeout(hoverTimerRef.current)
    cancelExternalSpeech()
  }, [cancelExternalSpeech])

  // Desktop hover-intent narration + mobile tap-to-explain + section navigation commentary
  useEffect(() => {
    if (!enabled || paused) return undefined

    const onPointerOver = (e) => {
      if (e.pointerType === 'touch' || dragRef.current.active) return
      const card = e.target?.closest?.('[data-voice-text]')
      if (!card) return
      if (card === hoveredElRef.current) return

      clearTimeout(hoverTimerRef.current)
      hoveredElRef.current = card

      hoverTimerRef.current = setTimeout(() => {
        if (hoveredElRef.current !== card || dragRef.current.active) return
        const id = card.getAttribute('data-voice-id') || card.getAttribute('data-voice-title') || ''
        if (id === speakingIdRef.current || id === lastSpokenIdRef.current) return
        narrateCardElement(card)
      }, HOVER_INTENT_MS)
    }

    const onPointerOut = (e) => {
      if (!hoveredElRef.current) return
      const nextCard = e.relatedTarget?.closest?.('[data-voice-text]')
      if (nextCard === hoveredElRef.current) return

      clearTimeout(hoverTimerRef.current)
      hoveredElRef.current = null
      if (!speakingIdRef.current) {
        lastSpokenIdRef.current = null
      }
    }

    const onClick = (e) => {
      // Ignore clicks inside the Voice Bot or its floating speech card
      if (e.target?.closest?.('.voice-bot-root')) return

      const anchor = e.target?.closest?.('a[href^="#"]')
      if (anchor) {
        const href = anchor.getAttribute('href') || ''
        const sectionId = href.slice(1).trim()
        if (!sectionId) return

        clearTimeout(hoverTimerRef.current)
        if (spokenSectionsRef.current.has(sectionId)) return

        const intro = buildSectionNarration(sectionId, portfolioRef.current)
        if (!intro) return
        spokenSectionsRef.current.add(sectionId)
        const label = anchor.textContent?.trim() || sectionId
        speak(intro, { title: label, id: `section-${sectionId}` })
        return
      }

      // On touch/mobile (or clicking a card's quiet background), explain the tapped card without blocking links/buttons
      if (e.target?.closest?.(INTERACTIVE_SELECTOR)) return
      const card = e.target?.closest?.('[data-voice-text]')
      if (card) {
        clearTimeout(hoverTimerRef.current)
        narrateCardElement(card)
      }
    }

    document.addEventListener('pointerover', onPointerOver, { passive: true })
    document.addEventListener('pointerout', onPointerOut, { passive: true })
    document.addEventListener('click', onClick, { passive: true })

    return () => {
      clearTimeout(hoverTimerRef.current)
      hoveredElRef.current = null
      document.removeEventListener('pointerover', onPointerOver)
      document.removeEventListener('pointerout', onPointerOut)
      document.removeEventListener('click', onClick)
    }
  }, [enabled, paused, speak, narrateCardElement])

  const handleEnable = () => {
    spokenSectionsRef.current.clear()
    lastSpokenIdRef.current = null
    tourIndexRef.current = -1
    setEnabled(true)
    setPanelOpen(true)
    const welcome = buildWelcomeNarration(portfolio?.about, portfolio)
    speak(welcome, { title: speechAvailable ? 'Welcome' : 'Guided Tour', id: 'welcome-intro' })
  }

  const handleDisable = () => {
    clearTimeout(hoverTimerRef.current)
    hoveredElRef.current = null
    lastSpokenIdRef.current = null
    tourIndexRef.current = -1
    stopSpeech()
    setPanelOpen(false)
    setEnabled(false)
  }

  const handleReplay = () => {
    tourIndexRef.current = -1
    const welcome = buildWelcomeNarration(portfolio?.about, portfolio)
    speak(welcome, { title: speechAvailable ? 'Welcome' : 'Guided Tour', id: `welcome-${Date.now()}` })
  }

  // Smooth free-roaming drag handler (works on desktop mouse + mobile touch)
  const onDragStart = (e) => {
    if (e.button !== undefined && e.button !== 0) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    dragRef.current = {
      active: true,
      moved: false,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: posRef.current.x,
      originY: posRef.current.y,
      lastX: e.clientX,
    }
  }

  const onDragMove = (e) => {
    const d = dragRef.current
    if (!d.active || d.pointerId !== e.pointerId) return
    const dx = e.clientX - d.startX
    const dy = e.clientY - d.startY
    if (!d.moved) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return
      d.moved = true
      setDragging(true)
    }

    const next = clampPosition(d.originX + dx, d.originY + dy)
    posRef.current = next

    const vx = e.clientX - d.lastX
    d.lastX = e.clientX
    const tilt = Math.max(-13, Math.min(13, vx * 0.9))

    if (rootRef.current) {
      rootRef.current.style.transform = `translate3d(${next.x}px, ${next.y}px, 0)`
      rootRef.current.style.setProperty('--drag-tilt', `${tilt.toFixed(1)}deg`)
      rootRef.current.style.setProperty('--eye-x', `${Math.max(-2.6, Math.min(2.6, vx * 0.25)).toFixed(2)}px`)
      rootRef.current.style.setProperty('--eye-y', '0px')
    }
  }

  const finishDrag = (e) => {
    const d = dragRef.current
    if (!d.active || (e.pointerId !== undefined && d.pointerId !== e.pointerId)) return
    d.active = false
    try {
      e.currentTarget.releasePointerCapture?.(e.pointerId)
    } catch {
      /* ignore */
    }
    if (rootRef.current) {
      rootRef.current.style.setProperty('--drag-tilt', '0deg')
    }
    if (d.moved) {
      suppressClickRef.current = true
      setDragging(false)
      const finalPos = posRef.current
      setPos(finalPos)
      try {
        sessionStorage.setItem(
          POS_STORAGE_KEY,
          JSON.stringify({
            rx: finalPos.x / Math.max(1, window.innerWidth),
            ry: finalPos.y / Math.max(1, window.innerHeight),
          })
        )
      } catch {
        /* ignore */
      }
      setTimeout(() => {
        suppressClickRef.current = false
      }, 60)
    }
  }

  const handleBotClick = () => {
    if (suppressClickRef.current) return
    if (!enabled) {
      handleEnable()
    } else {
      setPanelOpen((prev) => !prev)
    }
  }

  const isSpeaking = speaking && !paused
  const { w: botW, h: botH } = getBotSize()
  const isMobile = viewport.w <= 600
  const bubbleWidth = isMobile ? Math.min(316, viewport.w - 24) : 332

  // Smart bubble placement so it never clips off any screen edge regardless of where the bot is dragged
  const openBelow = pos.y < 195
  const idealCenterX = pos.x + botW / 2
  let bubbleLeft = idealCenterX - bubbleWidth / 2
  bubbleLeft = Math.max(12, Math.min(viewport.w - bubbleWidth - 12, bubbleLeft))
  const bubbleOffsetX = Math.round(bubbleLeft - pos.x)
  const alignRight = pos.x + botW / 2 > viewport.w / 2

  return (
    <div
      ref={rootRef}
      className={[
        'voice-bot-root',
        enabled ? 'is-awake' : 'is-standby',
        isSpeaking ? 'is-speaking' : '',
        dragging ? 'is-dragging' : '',
      ].filter(Boolean).join(' ')}
      style={{ transform: `translate3d(${pos.x}px, ${pos.y}px, 0)` }}
    >
      {/* Floating compact speech bubble (auto-flips above/below & clamps horizontally) */}
      {enabled && panelOpen && (
        <aside
          className={`voice-bot-bubble${openBelow ? ' is-below' : ' is-above'}${isSpeaking ? ' is-speaking' : ''}`}
          style={{
            width: `${bubbleWidth}px`,
            left: `${bubbleOffsetX}px`,
            top: openBelow ? `${botH + 10}px` : undefined,
            bottom: openBelow ? undefined : `${botH + 10}px`,
          }}
          aria-label="Voice Guide controls"
          aria-live="polite"
        >
          <div className="voice-guide-dock-head">
            <div className="voice-guide-status">
              <span className="voice-guide-waves" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              <span className="voice-guide-title">
                {isSpeaking
                  ? (caption.title || 'Speaking')
                  : (caption.title || (speechAvailable ? 'Guide ready' : 'Guided captions'))}
              </span>
            </div>

            <div className="voice-guide-actions">
              <button
                type="button"
                className="voice-guide-btn"
                onClick={() => stepTour(-1)}
                title="Previous highlight"
                aria-label="Previous highlight"
              >
                <ChevronLeft size={14} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="voice-guide-btn"
                onClick={() => stepTour(1)}
                title="Next highlight"
                aria-label="Next highlight"
              >
                <ChevronRight size={14} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="voice-guide-btn"
                onClick={handleReplay}
                title="Replay welcome intro"
                aria-label="Replay welcome intro"
              >
                <RotateCcw size={13} aria-hidden="true" />
              </button>
              {isSpeaking && (
                <button
                  type="button"
                  className="voice-guide-btn"
                  onClick={stopSpeech}
                  title="Stop speaking"
                  aria-label="Stop speaking"
                >
                  <Square size={11} fill="currentColor" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                className="voice-guide-btn voice-guide-btn--close"
                onClick={handleDisable}
                title="Turn off Voice Guide"
                aria-label="Turn off Voice Guide"
              >
                <VolumeX size={14} aria-hidden="true" />
              </button>
            </div>
          </div>

          <p className="voice-guide-caption">
            {caption.text || 'Tap or hover any card — or use Prev / Next — for a quick walkthrough.'}
          </p>

          <div className="voice-bot-bubble-foot">
            <span className="voice-bot-drag-hint">
              <GripHorizontal size={12} aria-hidden="true" />
              Drag bot anywhere
            </span>
            <button
              type="button"
              className="voice-bot-min-btn"
              onClick={() => setPanelOpen(false)}
            >
              Hide
            </button>
          </div>
        </aside>
      )}

      {/* Compact draggable hardware robot button */}
      <button
        type="button"
        className={`voice-bot-trigger${alignRight ? ' is-right' : ' is-left'}`}
        onPointerDown={onDragStart}
        onPointerMove={onDragMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onClick={handleBotClick}
        aria-label={
          !enabled
            ? 'Wake Voice Guide robot — click to start guided audio or drag to move anywhere'
            : panelOpen
              ? 'Hide Voice Guide captions — drag to move robot anywhere'
              : 'Show Voice Guide captions — drag to move robot anywhere'
        }
        title={
          !enabled
            ? 'Voice Guide — click to wake, drag to move'
            : 'Click to toggle captions · Drag to move anywhere'
        }
      >
        <PocketBotGraphic awake={enabled} speaking={isSpeaking} dragging={dragging} />
        {!enabled && (
          <span className="voice-bot-tag" aria-hidden="true">
            Guide
          </span>
        )}
      </button>
    </div>
  )
}
