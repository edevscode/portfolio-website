import React, { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Headphones, RotateCcw, Square, VolumeX } from 'lucide-react'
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
const INTERACTIVE_SELECTOR = 'a, button, input, select, textarea, label, [role="button"]'

export default function VoiceGuide({ portfolio, paused = false }) {
  const speechAvailable = isSpeechSupported()
  const [enabled, setEnabled] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [caption, setCaption] = useState({ title: '', text: '' })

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
      if (e.pointerType === 'touch') return
      const card = e.target?.closest?.('[data-voice-text]')
      if (!card) return
      if (card === hoveredElRef.current) return

      clearTimeout(hoverTimerRef.current)
      hoveredElRef.current = card

      hoverTimerRef.current = setTimeout(() => {
        if (hoveredElRef.current !== card) return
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
      // Ignore clicks inside the Voice Guide dock itself
      if (e.target?.closest?.('.voice-guide-dock')) return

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
    const welcome = buildWelcomeNarration(portfolio?.about, portfolio)
    speak(welcome, { title: speechAvailable ? 'Welcome' : 'Guided Tour', id: 'welcome-intro' })
  }

  const handleDisable = () => {
    clearTimeout(hoverTimerRef.current)
    hoveredElRef.current = null
    lastSpokenIdRef.current = null
    tourIndexRef.current = -1
    stopSpeech()
    setEnabled(false)
  }

  const handleReplay = () => {
    tourIndexRef.current = -1
    const welcome = buildWelcomeNarration(portfolio?.about, portfolio)
    speak(welcome, { title: speechAvailable ? 'Welcome' : 'Guided Tour', id: `welcome-${Date.now()}` })
  }

  if (!enabled) {
    return (
      <button
        type="button"
        className="voice-guide-pill"
        onClick={handleEnable}
        aria-label="Enable Voice Guide — hear a welcome intro and guided card summaries"
        title="Voice Guide: hear a guided walkthrough of the portfolio"
      >
        <Headphones size={16} aria-hidden="true" className="voice-guide-pill-icon" />
        <span className="voice-guide-pill-label">Voice Guide</span>
      </button>
    )
  }

  const isSpeaking = speaking && !paused

  return (
    <aside
      className={`voice-guide-dock${isSpeaking ? ' is-speaking' : ''}`}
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
              : (caption.title || (speechAvailable ? 'Voice Guide ready' : 'Guided captions'))}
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
    </aside>
  )
}
