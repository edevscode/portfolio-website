/**
 * POCKET-BOT SYNTHESIZED AUDIO ENGINE
 *
 * Lightweight zero-dependency Web Audio API synthesizer for tiny, tactile,
 * Wall-E / Cozmo / Playdate-inspired robot chirps and reaction sounds.
 * Plays only in response to direct user gestures, at a gentle, polite volume.
 */

let sharedCtx = null

function getAudioContext() {
  if (typeof window === 'undefined') return null
  const Ctx = window.AudioContext || window.webkitAudioContext
  if (!Ctx) return null
  if (!sharedCtx) {
    try {
      sharedCtx = new Ctx()
    } catch {
      return null
    }
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {})
  }
  return sharedCtx
}

function scheduleTone(ctx, {
  type = 'sine',
  startFreq,
  endFreq = startFreq,
  delay = 0,
  duration = 0.08,
  gain = 0.07,
}) {
  const now = ctx.currentTime + delay
  const osc = ctx.createOscillator()
  const amp = ctx.createGain()

  osc.type = type
  osc.frequency.setValueAtTime(startFreq, now)
  if (endFreq !== startFreq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration)
  }

  amp.gain.setValueAtTime(0.0001, now)
  amp.gain.linearRampToValueAtTime(gain, now + Math.min(0.014, duration * 0.28))
  amp.gain.exponentialRampToValueAtTime(0.0001, now + duration)

  osc.connect(amp)
  amp.connect(ctx.destination)
  osc.start(now)
  osc.stop(now + duration + 0.02)
}

/**
 * Plays a short, cute miniature-robot sound effect.
 * @param {'wake'|'talk'|'bonk'|'dizzy'|'happy'|'fast'|'sleep'} kind
 */
export function playBotSound(kind) {
  const ctx = getAudioContext()
  if (!ctx) return

  try {
    switch (kind) {
      case 'wake':
        // Cheerful 3-note rising Pocket-Bot boot chime (C6 -> E6 -> G6)
        scheduleTone(ctx, { type: 'triangle', startFreq: 1046, endFreq: 1120, delay: 0, duration: 0.07, gain: 0.065 })
        scheduleTone(ctx, { type: 'sine', startFreq: 1318, endFreq: 1380, delay: 0.065, duration: 0.075, gain: 0.07 })
        scheduleTone(ctx, { type: 'sine', startFreq: 1568, endFreq: 1680, delay: 0.13, duration: 0.11, gain: 0.075 })
        break

      case 'talk':
        // Subtle 2-pip droid cue right before explaining a hovered/tapped card
        scheduleTone(ctx, { type: 'sine', startFreq: 1180, endFreq: 1420, delay: 0, duration: 0.045, gain: 0.042 })
        scheduleTone(ctx, { type: 'triangle', startFreq: 1480, endFreq: 1620, delay: 0.045, duration: 0.05, gain: 0.04 })
        break

      case 'bonk':
        // Playful cartoon-bot downward "boink!" when hitting a screen wall
        scheduleTone(ctx, { type: 'triangle', startFreq: 460, endFreq: 145, delay: 0, duration: 0.15, gain: 0.09 })
        scheduleTone(ctx, { type: 'sine', startFreq: 240, endFreq: 115, delay: 0.02, duration: 0.13, gain: 0.065 })
        break

      case 'dizzy': {
        // Cute wobbly LFO warble after being shaken side-to-side
        const now = ctx.currentTime
        const dur = 0.28
        const osc = ctx.createOscillator()
        const lfo = ctx.createOscillator()
        const lfoGain = ctx.createGain()
        const amp = ctx.createGain()

        osc.type = 'sine'
        osc.frequency.setValueAtTime(700, now)
        osc.frequency.exponentialRampToValueAtTime(440, now + dur)

        lfo.type = 'sine'
        lfo.frequency.setValueAtTime(16, now)
        lfoGain.gain.setValueAtTime(48, now)

        amp.gain.setValueAtTime(0.0001, now)
        amp.gain.linearRampToValueAtTime(0.065, now + 0.025)
        amp.gain.exponentialRampToValueAtTime(0.0001, now + dur)

        lfo.connect(lfoGain)
        lfoGain.connect(osc.frequency)
        osc.connect(amp)
        amp.connect(ctx.destination)

        osc.start(now)
        lfo.start(now)
        osc.stop(now + dur + 0.02)
        lfo.stop(now + dur + 0.02)
        break
      }

      case 'happy':
        // Sweet tiny rising double-chirp on gentle settle
        scheduleTone(ctx, { type: 'sine', startFreq: 1175, endFreq: 1320, delay: 0, duration: 0.06, gain: 0.058 })
        scheduleTone(ctx, { type: 'sine', startFreq: 1568, endFreq: 1760, delay: 0.065, duration: 0.085, gain: 0.062 })
        break

      case 'fast':
        // Quick playful upward zip when dragged fast
        scheduleTone(ctx, { type: 'sine', startFreq: 640, endFreq: 1240, delay: 0, duration: 0.085, gain: 0.05 })
        break

      case 'sleep':
        // Gentle descending 2-note standby chime
        scheduleTone(ctx, { type: 'sine', startFreq: 880, endFreq: 740, delay: 0, duration: 0.08, gain: 0.055 })
        scheduleTone(ctx, { type: 'triangle', startFreq: 660, endFreq: 523, delay: 0.075, duration: 0.11, gain: 0.055 })
        break

      default:
        break
    }
  } catch {
    /* ignore audio errors on restricted devices */
  }
}
