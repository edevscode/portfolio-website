import React, { useCallback, useEffect, useId, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, GripHorizontal, RotateCcw, Square, VolumeX, X } from 'lucide-react'
import {
  buildSectionNarration,
  buildWelcomeNarration,
  getRobotSpeechTuning,
  isSpeechSupported,
  pickBestVoice,
  prepareSpeechText,
  splitSpeechChunks,
} from '../../../utils/voiceGuide'
import { playBotSound } from '../../../utils/botSound'
import './VoiceGuide.css'

const HOVER_INTENT_MS = 480
const DRAG_THRESHOLD_PX = 6
const EDGE_PAD = 14
const TOP_CLEARANCE = 76
const POS_STORAGE_KEY = 'vg_bot_pos_v1'
const INTERACTIVE_SELECTOR = 'a, button, input, select, textarea, label, [role="button"]'

const BONK_LINES = ['Bonk! Edge of screen.', 'Oof — watch the wall!', 'Hey, easy on the bezel!']
const SETTLE_LINES = ['Nice spot!', 'Comfy right here.', 'Good view from here.']
const FAST_LINES = ['Whoa, fast!', 'Wheee!', 'Hold on!']
const DIZZY_LINES = ['Whoa… dizzy!', 'Spinning too fast…', 'Need a sec…']

function pickLine(list, idx) {
  return list[Math.abs(idx) % list.length]
}

function getBotSize() {
  if (typeof window === 'undefined') return { w: 60, h: 66 }
  return window.innerWidth <= 600 ? { w: 54, h: 60 } : { w: 60, h: 66 }
}

function clampPosition(x, y) {
  if (typeof window === 'undefined') return { x: 20, y: 20, hitEdge: false }
  const { w, h } = getBotSize()
  const maxX = Math.max(EDGE_PAD, window.innerWidth - w - EDGE_PAD)
  const maxY = Math.max(TOP_CLEARANCE, window.innerHeight - h - EDGE_PAD)
  const cx = Math.round(Math.min(maxX, Math.max(EDGE_PAD, x)))
  const cy = Math.round(Math.min(maxY, Math.max(TOP_CLEARANCE, y)))
  const hitEdge = x < EDGE_PAD - 2 || x > maxX + 2 || y < TOP_CLEARANCE - 2 || y > maxY + 2
  return { x: cx, y: cy, hitEdge }
}

function getInitialPosition() {
  if (typeof window === 'undefined') return { x: 20, y: 20 }
  const { w, h } = getBotSize()
  const fallback = clampPosition(window.innerWidth - w - 20, window.innerHeight - h - 20)
  try {
    const raw = sessionStorage.getItem(POS_STORAGE_KEY)
    if (!raw) return { x: fallback.x, y: fallback.y }
    const parsed = JSON.parse(raw)
    if (typeof parsed?.rx === 'number' && typeof parsed?.ry === 'number') {
      const c = clampPosition(parsed.rx * window.innerWidth, parsed.ry * window.innerHeight)
      return { x: c.x, y: c.y }
    }
  } catch {
    /* ignore storage errors */
  }
  return { x: fallback.x, y: fallback.y }
}

/**
 * Handcrafted miniature ceramic-titanium desk-bot (high contrast on both dark
 * and light seasonal themes) with reactive OLED facial expressions:
 * standby | greeting | awake | speaking | drag | fastDrag | bonk | dizzy | happy
 */
function PocketBotGraphic({ expression }) {
  const uid = useId().replace(/:/g, '')
  const ceramicGradId = `vb-ceramic-${uid}`
  const visorGradId = `vb-visor-${uid}`

  return (
    <svg
      className="voice-bot-svg"
      viewBox="0 0 64 70"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={ceramicGradId} x1="32" y1="14" x2="32" y2="59" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="56%" stopColor="#e8eef5" />
          <stop offset="100%" stopColor="#cfd8e4" />
        </linearGradient>
        <linearGradient id={visorGradId} x1="32" y1="20" x2="32" y2="47" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#111a27" />
          <stop offset="100%" stopColor="#070c12" />
        </linearGradient>
      </defs>

      {/* Soft ground shadow */}
      <ellipse className="vb-shadow" cx="32" cy="66.5" rx="17" ry="2.7" />

      {/* Mechanical body group */}
      <g className="vb-rig">
        {/* Stubbed rubberized alloy feet */}
        <rect className="vb-foot vb-foot--l" x="18.5" y="57.5" width="9.5" height="5.5" rx="2.75" />
        <rect className="vb-foot vb-foot--r" x="36" y="57.5" width="9.5" height="5.5" rx="2.75" />

        {/* Micro antenna mast + status LED */}
        <line className="vb-mast" x1="32" y1="14" x2="32" y2="7" strokeWidth="2.5" strokeLinecap="round" />
        <circle className="vb-led-glow" cx="32" cy="5.5" r="5.6" />
        <circle className="vb-led" cx="32" cy="5.5" r="2.9" />

        {/* Tactile side audio lug & accent rotary dial */}
        <rect className="vb-lug" x="4" y="29" width="4.8" height="14" rx="2.2" />
        <rect className="vb-lug vb-lug--dial" x="55.2" y="29" width="4.8" height="14" rx="2.2" />
        <line className="vb-dial-notch" x1="56.6" y1="33" x2="58.6" y2="33" strokeWidth="1.15" strokeLinecap="round" />
        <line className="vb-dial-notch" x1="56.6" y1="36" x2="58.6" y2="36" strokeWidth="1.15" strokeLinecap="round" />
        <line className="vb-dial-notch" x1="56.6" y1="39" x2="58.6" y2="39" strokeWidth="1.15" strokeLinecap="round" />

        {/* Main chamfered high-contrast ceramic shell */}
        <rect className="vb-shell" x="8" y="14" width="48" height="45" rx="13" fill={`url(#${ceramicGradId})`} />
        {/* Subtle top rim specular highlight */}
        <path className="vb-bevel" d="M19 15.8 H45" strokeWidth="1.5" strokeLinecap="round" />
        {/* Tiny theme accent indicator bar on top-left corner */}
        <rect className="vb-accent-pip" x="14.5" y="16.5" width="7" height="2" rx="1" />

        {/* Recessed dark OLED glass visor */}
        <rect className="vb-visor" x="13" y="20" width="38" height="27" rx="8" fill={`url(#${visorGradId})`} />
        {/* Diagonal glass sheen */}
        <path className="vb-sheen" d="M17 22.5 L26 22.5 L18 32 L15.5 29.5 Z" />

        {/* Expressive OLED face (tracks pointer via CSS vars) */}
        <g className="vb-face">
          {expression === 'standby' && (
            <>
              <rect className="vb-eye vb-eye--sleep" x="20.5" y="32" width="8.5" height="2.4" rx="1.2" />
              <rect className="vb-eye vb-eye--sleep" x="35" y="32" width="8.5" height="2.4" rx="1.2" />
            </>
          )}

          {(expression === 'greeting' || expression === 'happy') && (
            <>
              <path className="vb-eye-arc vb-eye-arc--mint" d="M20.2 33 Q24.8 27.2 29.4 33" strokeWidth="2.6" strokeLinecap="round" />
              <path className="vb-eye-arc vb-eye-arc--mint" d="M34.6 33 Q39.2 27.2 43.8 33" strokeWidth="2.6" strokeLinecap="round" />
              <path className="vb-mouth-happy" d="M28.2 38.2 Q32 41.8 35.8 38.2" strokeWidth="2" strokeLinecap="round" />
            </>
          )}

          {expression === 'drag' && (
            <>
              <circle className="vb-eye vb-eye--active" cx="24.5" cy="31.2" r="3.6" />
              <circle className="vb-eye vb-eye--active" cx="39.5" cy="31.2" r="3.6" />
              <circle className="vb-mouth-arc" cx="32" cy="39.6" r="2.2" strokeWidth="1.7" />
            </>
          )}

          {expression === 'fastDrag' && (
            <>
              {/* Excited > < wind-swept eyes */}
              <path className="vb-eye-arc vb-eye-arc--amber" d="M21 28.5 L27.5 32 L21 35.5" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              <path className="vb-eye-arc vb-eye-arc--amber" d="M43 28.5 L36.5 32 L43 35.5" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              <path className="vb-mouth-happy vb-mouth-amber" d="M28 39.2 Q32 42.6 36 39.2" strokeWidth="2" strokeLinecap="round" />
            </>
          )}

          {expression === 'bonk' && (
            <>
              {/* Dazed X X eyes + squiggle mouth */}
              <path className="vb-eye-arc vb-eye-arc--bonk" d="M21.5 28.5 L27.8 34.8 M27.8 28.5 L21.5 34.8" strokeWidth="2.4" strokeLinecap="round" />
              <path className="vb-eye-arc vb-eye-arc--bonk" d="M36.2 28.5 L42.5 34.8 M42.5 28.5 L36.2 34.8" strokeWidth="2.4" strokeLinecap="round" />
              <path className="vb-mouth-arc vb-mouth-bonk" d="M26.5 40 Q28.3 38 30.1 40 T33.8 40 T37.5 40" strokeWidth="1.8" strokeLinecap="round" />
            </>
          )}

          {expression === 'dizzy' && (
            <>
              {/* Spinning dizzy spiral rings */}
              <g className="vb-spin vb-spin--l">
                <circle className="vb-eye-arc vb-eye-arc--amber" cx="24.6" cy="31.8" r="4.1" strokeWidth="1.8" strokeDasharray="16 6" />
                <circle className="vb-eye-arc vb-eye-arc--amber" cx="24.6" cy="31.8" r="1.6" strokeWidth="1.6" />
              </g>
              <g className="vb-spin vb-spin--r">
                <circle className="vb-eye-arc vb-eye-arc--amber" cx="39.4" cy="31.8" r="4.1" strokeWidth="1.8" strokeDasharray="16 6" />
                <circle className="vb-eye-arc vb-eye-arc--amber" cx="39.4" cy="31.8" r="1.6" strokeWidth="1.6" />
              </g>
              <path className="vb-mouth-arc vb-mouth-amber" d="M27.5 40 Q29.8 38.2 32 40 T36.5 40" strokeWidth="1.7" strokeLinecap="round" />
            </>
          )}

          {expression === 'speaking' && (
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
          )}

          {expression === 'awake' && (
            <>
              <rect className="vb-eye vb-eye--active vb-eye--blink" x="21.5" y="28.5" width="6.5" height="8.5" rx="3.2" />
              <rect className="vb-eye vb-eye--active vb-eye--blink" x="36" y="28.5" width="6.5" height="8.5" rx="3.2" />
              <line className="vb-mouth-idle" x1="29.5" y1="41" x2="34.5" y2="41" strokeWidth="1.6" strokeLinecap="round" />
            </>
          )}
        </g>

        {/* Micro hardware speaker grille */}
        <circle className="vb-grille" cx="24" cy="53" r="1.2" />
        <circle className="vb-grille" cx="28" cy="53" r="1.2" />
        <circle className="vb-grille" cx="32" cy="53" r="1.2" />
        <circle className="vb-grille" cx="36" cy="53" r="1.2" />
        <circle className="vb-grille" cx="40" cy="53" r="1.2" />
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
  const [fastDragging, setFastDragging] = useState(false)
  const [botHovered, setBotHovered] = useState(false)
  const [mood, setMood] = useState(null) // null | 'greeting' | 'bonk' | 'dizzy' | 'happy'
  const [chirp, setChirp] = useState(null) // { text: string, tone?: string, isGreeting?: boolean } | null
  const [caption, setCaption] = useState({ title: '', text: '' })
  const [pos, setPos] = useState(getInitialPosition)
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  }))

  const rootRef = useRef(null)
  const posRef = useRef(pos)
  const moodTimerRef = useRef(null)
  const chirpTimerRef = useRef(null)
  const lineCounterRef = useRef(0)
  const lastBonkAtRef = useRef(0)
  const dragRef = useRef({
    active: false,
    moved: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
    lastX: 0,
    lastY: 0,
    lastSignX: 0,
    reversals: 0,
    bonked: false,
    fastPlayed: false,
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

  const triggerReaction = useCallback((nextMood, text, durationMs = 1500, isGreeting = false) => {
    clearTimeout(moodTimerRef.current)
    clearTimeout(chirpTimerRef.current)
    if (nextMood) {
      setMood(nextMood)
      moodTimerRef.current = setTimeout(() => setMood(null), durationMs)
    }
    if (text) {
      setChirp({ text, tone: nextMood || 'neutral', isGreeting })
      chirpTimerRef.current = setTimeout(() => setChirp(null), durationMs + (isGreeting ? 4500 : 750))
    }
  }, [])

  // Always greet every visitor on arrival with a cheerful wave & compact speech bubble
  useEffect(() => {
    const firstName = (portfolioRef.current?.about?.hero_name || 'Eron').trim().split(/\s+/)[0]
    const showTimer = setTimeout(() => {
      setMood('greeting')
      setChirp({
        text: `Hi! I'm ${firstName}'s guide — tap me for voice audio, or drag me anywhere.`,
        isGreeting: true,
      })
      moodTimerRef.current = setTimeout(() => setMood(null), 3400)
      chirpTimerRef.current = setTimeout(() => setChirp(null), 8200)
    }, 850)

    return () => {
      clearTimeout(showTimer)
      clearTimeout(moodTimerRef.current)
      clearTimeout(chirpTimerRef.current)
    }
  }, [])

  // Keep bot clamped cleanly inside viewport on resize / mobile orientation change
  useEffect(() => {
    const onResize = () => {
      const next = clampPosition(posRef.current.x, posRef.current.y)
      posRef.current = { x: next.x, y: next.y }
      setPos({ x: next.x, y: next.y })
      setViewport({ w: window.innerWidth, h: window.innerHeight })
    }
    window.addEventListener('resize', onResize, { passive: true })
    return () => window.removeEventListener('resize', onResize)
  }, [])

  // Subtle cursor-tracking eye movement inside OLED visor (works on hover/awake, zero re-renders)
  useEffect(() => {
    if (paused) return undefined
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
      targetX = (dx / dist) * 2.5 * strength
      targetY = (dy / dist) * 1.9 * strength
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
  }, [paused])

  // Subtle curious vertical eye glance while scrolling
  useEffect(() => {
    if (!enabled || paused) return undefined
    let lastY = window.scrollY
    let resetTimer = null
    const onScroll = () => {
      if (dragRef.current.active || !rootRef.current) return
      const dy = window.scrollY - lastY
      lastY = window.scrollY
      if (Math.abs(dy) < 6) return
      rootRef.current.style.setProperty('--eye-y', dy > 0 ? '2.1px' : '-2.1px')
      clearTimeout(resetTimer)
      resetTimer = setTimeout(() => {
        if (rootRef.current && !dragRef.current.active) {
          rootRef.current.style.setProperty('--eye-y', '0px')
        }
      }, 260)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      clearTimeout(resetTimer)
      window.removeEventListener('scroll', onScroll)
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
    (rawText, { title = 'Voice Guide', id = null, targetEl = null, cue = 'talk' } = {}) => {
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
      if (cue) playBotSound(cue)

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
        const bestVoice = pickBestVoice(window.speechSynthesis.getVoices())
        if (bestVoice) voiceRef.current = bestVoice
        if (voiceRef.current) utterance.voice = voiceRef.current
        utterance.lang = voiceRef.current?.lang || 'en-US'
        const { pitch, rate } = getRobotSpeechTuning(voiceRef.current)
        utterance.rate = rate
        utterance.pitch = pitch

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

      // Brief delay lets the cute bot chirp finish & avoids dropped utterances in Chromium
      speakDelayRef.current = setTimeout(() => speakChunkAt(0), cue === 'wake' ? 165 : 75)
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
    clearTimeout(chirpTimerRef.current)
    setChirp(null)
    setMood('happy')
    clearTimeout(moodTimerRef.current)
    moodTimerRef.current = setTimeout(() => setMood(null), 900)
    setEnabled(true)
    setPanelOpen(true)
    const welcome = buildWelcomeNarration(portfolio?.about, portfolio)
    speak(welcome, { title: speechAvailable ? 'Welcome' : 'Guided Tour', id: 'welcome-intro', cue: 'wake' })
  }

  const handleDisable = () => {
    clearTimeout(hoverTimerRef.current)
    hoveredElRef.current = null
    lastSpokenIdRef.current = null
    tourIndexRef.current = -1
    stopSpeech()
    playBotSound('sleep')
    setPanelOpen(false)
    setEnabled(false)
    setMood(null)
  }

  const handleReplay = () => {
    tourIndexRef.current = -1
    const welcome = buildWelcomeNarration(portfolio?.about, portfolio)
    speak(welcome, { title: speechAvailable ? 'Welcome' : 'Guided Tour', id: `welcome-${Date.now()}`, cue: 'wake' })
  }

  // Smooth free-roaming drag handler with edge-bonk, fast-drag, & shake-dizzy expressions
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
      lastY: e.clientY,
      lastSignX: 0,
      reversals: 0,
      bonked: false,
      fastPlayed: false,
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
      setChirp(null)
    }

    const rawX = d.originX + dx
    const rawY = d.originY + dy
    const clamped = clampPosition(rawX, rawY)
    posRef.current = { x: clamped.x, y: clamped.y }

    const vx = e.clientX - d.lastX
    const vy = e.clientY - d.lastY
    d.lastX = e.clientX
    d.lastY = e.clientY

    const speed = Math.hypot(vx, vy)
    if (speed > 20) {
      if (!fastDragging) setFastDragging(true)
      if (!d.fastPlayed) {
        d.fastPlayed = true
        playBotSound('fast')
      }
    } else if (speed < 9 && fastDragging) {
      setFastDragging(false)
    }

    // Track rapid horizontal shakes -> dizzy expression on release
    if (Math.abs(vx) > 10) {
      const sign = vx > 0 ? 1 : -1
      if (d.lastSignX !== 0 && sign !== d.lastSignX) {
        d.reversals += 1
      }
      d.lastSignX = sign
    }

    // Detect bumping into any viewport wall while moving briskly
    const now = performance.now()
    if (clamped.hitEdge && speed > 5 && now - lastBonkAtRef.current > 950) {
      lastBonkAtRef.current = now
      d.bonked = true
      lineCounterRef.current += 1
      // Sync React pos on wall-bonk so the bonk bubble flips cleanly inside the viewport
      setPos({ x: clamped.x, y: clamped.y })
      playBotSound('bonk')
      triggerReaction('bonk', pickLine(BONK_LINES, lineCounterRef.current), 1150)
    }

    const tilt = Math.max(-18, Math.min(18, vx * 1.05))
    if (rootRef.current) {
      rootRef.current.style.transform = `translate3d(${clamped.x}px, ${clamped.y}px, 0)`
      rootRef.current.style.setProperty('--drag-tilt', `${tilt.toFixed(1)}deg`)
      rootRef.current.style.setProperty('--eye-x', `${Math.max(-2.8, Math.min(2.8, vx * 0.28)).toFixed(2)}px`)
      rootRef.current.style.setProperty('--eye-y', `${Math.max(-2.2, Math.min(2.2, vy * 0.22)).toFixed(2)}px`)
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
      rootRef.current.style.setProperty('--eye-x', '0px')
      rootRef.current.style.setProperty('--eye-y', '0px')
    }
    if (d.moved) {
      suppressClickRef.current = true
      const wasFast = fastDragging
      setDragging(false)
      setFastDragging(false)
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

      // Post-drop expressive reaction (dizzy if shaken, happy settle if not just bonked)
      lineCounterRef.current += 1
      const recentlyBonked = performance.now() - lastBonkAtRef.current < 1300
      if (d.reversals >= 3) {
        playBotSound('dizzy')
        triggerReaction('dizzy', pickLine(DIZZY_LINES, lineCounterRef.current), 1850)
      } else if (!recentlyBonked) {
        playBotSound('happy')
        triggerReaction(
          'happy',
          wasFast ? pickLine(FAST_LINES, lineCounterRef.current) : pickLine(SETTLE_LINES, lineCounterRef.current),
          1200
        )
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

  // Resolve active OLED facial expression by priority
  let expression = enabled || botHovered ? 'awake' : 'standby'
  if (mood === 'bonk') expression = 'bonk'
  else if (mood === 'dizzy') expression = 'dizzy'
  else if (dragging) expression = fastDragging ? 'fastDrag' : 'drag'
  else if (isSpeaking) expression = 'speaking'
  else if (mood === 'greeting') expression = 'greeting'
  else if (mood === 'happy') expression = 'happy'

  const { w: botW, h: botH } = getBotSize()
  const isMobile = viewport.w <= 600
  const bubbleWidth = isMobile ? Math.min(316, viewport.w - 24) : 332
  const chirpWidth = isMobile ? Math.min(248, viewport.w - 28) : 256

  const openBelow = pos.y < 195
  const idealCenterX = pos.x + botW / 2

  const clampBubbleOffset = (w) => {
    const left = Math.max(12, Math.min(viewport.w - w - 12, idealCenterX - w / 2))
    return Math.round(left - pos.x)
  }

  const bubbleOffsetX = clampBubbleOffset(bubbleWidth)
  const chirpOffsetX = clampBubbleOffset(chirpWidth)
  const chirpTailX = Math.max(18, Math.min(chirpWidth - 18, Math.round(botW / 2 - chirpOffsetX)))
  const alignRight = pos.x + botW / 2 > viewport.w / 2

  const showChirp = Boolean(chirp && (!enabled || !panelOpen))

  return (
    <div
      ref={rootRef}
      className={[
        'voice-bot-root',
        enabled ? 'is-awake' : 'is-standby',
        botHovered ? 'is-hovered' : '',
        isSpeaking ? 'is-speaking' : '',
        dragging ? 'is-dragging' : '',
        mood ? `is-${mood}` : '',
      ].filter(Boolean).join(' ')}
      style={{ transform: `translate3d(${pos.x}px, ${pos.y}px, 0)` }}
    >
      {/* Compact Greeting / Reaction Speech Bubble (shown on visit & on bonk/dizzy/settle) */}
      {showChirp && (
        <div
          className={`voice-bot-chirp${openBelow ? ' is-below' : ' is-above'}${chirp.isGreeting ? ' is-greeting' : ''}${chirp.tone ? ` is-tone-${chirp.tone}` : ''}`}
          style={{
            width: chirp.isGreeting ? `${chirpWidth}px` : undefined,
            left: chirp.isGreeting ? `${chirpOffsetX}px` : (alignRight ? undefined : '0px'),
            right: !chirp.isGreeting && alignRight ? '0px' : undefined,
            top: openBelow ? `${botH + 11}px` : undefined,
            bottom: openBelow ? undefined : `${botH + 11}px`,
            '--tail-x': `${chirpTailX}px`,
          }}
          role="status"
          aria-live="polite"
        >
          {chirp.isGreeting ? (
            <>
              <button
                type="button"
                className="voice-bot-chirp-body"
                onClick={handleEnable}
              >
                <span className="voice-bot-chirp-dot" aria-hidden="true" />
                <span>{chirp.text}</span>
              </button>
              <button
                type="button"
                className="voice-bot-chirp-close"
                onClick={() => setChirp(null)}
                aria-label="Dismiss greeting"
              >
                <X size={12} aria-hidden="true" />
              </button>
            </>
          ) : (
            <span className="voice-bot-chirp-pill">
              <span className="voice-bot-chirp-pill-dot" aria-hidden="true" />
              {chirp.text}
            </span>
          )}
        </div>
      )}

      {/* Full Voice Guide Control & Caption Bubble (when active & expanded) */}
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
        onPointerEnter={(e) => {
          if (e.pointerType !== 'touch') setBotHovered(true)
        }}
        onPointerLeave={() => setBotHovered(false)}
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
        <PocketBotGraphic expression={expression} />
        {!enabled && !showChirp && (
          <span className="voice-bot-tag" aria-hidden="true">
            Guide
          </span>
        )}
      </button>
    </div>
  )
}
