import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Headphones, RotateCcw, Square, VolumeX } from 'lucide-react'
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

export default function VoiceGuide({ portfolio, paused = false }) {
  const supported = isSpeechSupported()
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
      if (!isSpeechSupported()) return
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
      speakingIdRef.current = id
      if (id) lastSpokenIdRef.current = id
      setCaption({ title, text: rawText })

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

  // Load best English voice (Chrome populates voices asynchronously)
  useEffect(() => {
    if (!supported) return undefined
    const refreshVoices = () => {
      voiceRef.current = pickBestVoice(window.speechSynthesis.getVoices())
    }
    refreshVoices()
    window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices)
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', refreshVoices)
    }
  }, [supported])

  // Stop browser speech cleanly if parent opens a modal (e.g. ResumeViewer) or component unmounts
  useEffect(() => {
    if (paused) cancelExternalSpeech()
  }, [paused, cancelExternalSpeech])

  useEffect(() => () => {
    clearTimeout(hoverTimerRef.current)
    cancelExternalSpeech()
  }, [cancelExternalSpeech])

  // Hover-intent narration + section navigation commentary while enabled
  useEffect(() => {
    if (!supported || !enabled || paused) return undefined

    const onPointerOver = (e) => {
      if (e.pointerType === 'touch') return
      const card = e.target?.closest?.('[data-voice-text]')
      if (!card) return
      if (card === hoveredElRef.current) return

      clearTimeout(hoverTimerRef.current)
      hoveredElRef.current = card

      hoverTimerRef.current = setTimeout(() => {
        if (hoveredElRef.current !== card) return
        const text = card.getAttribute('data-voice-text')
        const title = card.getAttribute('data-voice-title') || 'Overview'
        const id = card.getAttribute('data-voice-id') || title
        // Never interrupt or restart the card that is already actively speaking
        if (!text || id === speakingIdRef.current || id === lastSpokenIdRef.current) return
        speak(text, { title, id, targetEl: card })
      }, HOVER_INTENT_MS)
    }

    const onPointerOut = (e) => {
      if (!hoveredElRef.current) return
      const nextCard = e.relatedTarget?.closest?.('[data-voice-text]')
      if (nextCard === hoveredElRef.current) return

      clearTimeout(hoverTimerRef.current)
      hoveredElRef.current = null
      // Only allow re-narrating the previous card once it has finished speaking
      if (!speakingIdRef.current) {
        lastSpokenIdRef.current = null
      }
    }

    const onClick = (e) => {
      const anchor = e.target?.closest?.('a[href^="#"]')
      if (!anchor) return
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
  }, [supported, enabled, paused, speak])

  if (!supported) return null

  const handleEnable = () => {
    spokenSectionsRef.current.clear()
    lastSpokenIdRef.current = null
    setEnabled(true)
    const welcome = buildWelcomeNarration(portfolio?.about, portfolio)
    speak(welcome, { title: 'Welcome', id: 'welcome-intro' })
  }

  const handleDisable = () => {
    clearTimeout(hoverTimerRef.current)
    hoveredElRef.current = null
    lastSpokenIdRef.current = null
    stopSpeech()
    setEnabled(false)
  }

  const handleReplay = () => {
    const welcome = buildWelcomeNarration(portfolio?.about, portfolio)
    speak(welcome, { title: 'Welcome', id: `welcome-${Date.now()}` })
  }

  if (!enabled) {
    return (
      <button
        type="button"
        className="voice-guide-pill"
        onClick={handleEnable}
        aria-label="Enable Voice Guide — hear a welcome intro and spoken card summaries on hover"
        title="Voice Guide: hover any card to hear a summary"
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
            {isSpeaking ? (caption.title || 'Speaking') : 'Voice Guide ready'}
          </span>
        </div>

        <div className="voice-guide-actions">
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
              <Square size={12} fill="currentColor" aria-hidden="true" />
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
        {caption.text || 'Hover over any project, service, skill, or certificate card to hear a quick summary.'}
      </p>
    </aside>
  )
}
