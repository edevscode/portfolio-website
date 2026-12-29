/**
 * VOICE GUIDE SPEECH HELPERS
 *
 * Lightweight, dependency-free Web Speech API helpers for the opt-in
 * portfolio audio guide: natural voice ranking, technical pronunciation
 * polish, and concise dynamic script builders.
 */

export function isSpeechSupported() {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  )
}

/**
 * Picks the most natural-sounding English voice available in the visitor's browser.
 */
export function pickBestVoice(voices = []) {
  if (!Array.isArray(voices) || voices.length === 0) return null

  const english = voices.filter((v) => /^en(?:[-_]|$)/i.test(v?.lang || ''))
  const pool = english.length > 0 ? english : voices

  const score = (v) => {
    const name = String(v?.name || '')
    const lang = String(v?.lang || '')
    let pts = 0
    if (/natural/i.test(name)) pts += 120
    if (/online/i.test(name) && /microsoft/i.test(name)) pts += 90
    if (/aria|jenny|guy|andrew|emma|ryan|ava|samantha|serena|daniel|karen/i.test(name)) pts += 55
    if (/google us english|google uk english/i.test(name)) pts += 80
    if (/google/i.test(name)) pts += 40
    if (/enhanced|premium/i.test(name)) pts += 35
    if (/^en[-_]US$/i.test(lang)) pts += 18
    else if (/^en[-_]GB$/i.test(lang) || /^en[-_]PH$/i.test(lang)) pts += 14
    if (v?.default) pts += 6
    if (/espeak|compact/i.test(name)) pts -= 40
    return pts
  }

  return [...pool].sort((a, b) => score(b) - score(a))[0] || null
}

/**
 * Strips HTML/markdown and smooths technical abbreviations so speech sounds natural.
 */
export function prepareSpeechText(raw, maxLen = 280) {
  if (!raw) return ''
  let text = String(raw)
    .replace(/<[^>]+>/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_`#>]+/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, ' and ')
    .replace(/\s*→\s*/g, ' to ')
    .replace(/\s*·\s*/g, ', ')
    .replace(/\s*—\s*/g, ', ')
    .replace(/\s*–\s*/g, ' to ')
    .replace(/\s+/g, ' ')
    .trim()

  // Pronounce common engineering terms cleanly
  text = text
    .replace(/\bCSMS\b/g, 'C S M S')
    .replace(/\bTrackQA\b/g, 'Track Q A')
    .replace(/\bMCP\b/g, 'M C P')
    .replace(/\bFastAPI\b/g, 'Fast A P I')
    .replace(/\bREST APIs?\b/g, (m) => (m.endsWith('s') ? 'REST A P Is' : 'REST A P I'))
    .replace(/\bAPIs?\b/g, (m) => (m.endsWith('s') ? 'A P Is' : 'A P I'))
    .replace(/\bQA\b/g, 'Q A')
    .replace(/\bUI\b/g, 'U I')
    .replace(/\bMySQL\b/gi, 'My S Q L')
    .replace(/\bPostgreSQL\b/gi, 'Postgre S Q L')
    .replace(/\bn8n\b/gi, 'N 8 N')
    .replace(/\bDYCI-EVote\b/gi, 'D Y C I E-Vote')
    .replace(/\bHCIA-Security\b/gi, 'H C I A Security')
    .replace(/\bHTML & CSS\b/gi, 'H T M L and C S S')
    .replace(/\b(\d+)yr\s+(\d+)mo\b/gi, '$1 years and $2 months')
    .replace(/\b(\d+)yr\b/gi, '$1 years')
    .replace(/\b(\d+)mo\b/gi, '$1 months')

  if (text.length <= maxLen) return text
  const sliced = text.slice(0, maxLen)
  const lastBreak = Math.max(sliced.lastIndexOf('. '), sliced.lastIndexOf(', '), sliced.lastIndexOf(' '))
  return `${sliced.slice(0, lastBreak > 80 ? lastBreak : maxLen).trim().replace(/[,;:\s]+$/, '')}.`
}

/**
 * Splits speech into short natural chunks (< ~160 chars each) so Chromium/Edge
 * SpeechSynthesis never hits its ~15-second mid-utterance cutoff bug.
 */
export function splitSpeechChunks(text, maxChunk = 155) {
  const cleaned = String(text || '').trim()
  if (!cleaned) return []
  if (cleaned.length <= maxChunk) return [cleaned]

  const sentences = cleaned.split(/(?<=[.!?])\s+/).filter(Boolean)
  const chunks = []

  const pushWrapped = (segment) => {
    let rest = segment.trim()
    while (rest.length > maxChunk) {
      const slice = rest.slice(0, maxChunk)
      const cut = Math.max(slice.lastIndexOf(', '), slice.lastIndexOf(' '))
      const idx = cut > 40 ? cut : maxChunk
      chunks.push(rest.slice(0, idx).trim())
      rest = rest.slice(idx).trim().replace(/^,\s*/, '')
    }
    if (rest) chunks.push(rest)
  }

  for (const sentence of sentences) {
    if (
      chunks.length > 0 &&
      chunks[chunks.length - 1].length + 1 + sentence.length <= maxChunk
    ) {
      chunks[chunks.length - 1] = `${chunks[chunks.length - 1]} ${sentence}`
    } else {
      pushWrapped(sentence)
    }
  }

  return chunks
}

/**
 * Extracts a crisp first sentence (or two short sentences) for card hover narration.
 */
export function conciseSummary(raw, maxLen = 175) {
  if (!raw) return ''
  const plain = String(raw)
    .replace(/<[^>]+>/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_`#>•]+/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim()

  if (plain.length <= maxLen) return plain
  const sentenceEnd = plain.search(/[.!?](?:\s|$)/)
  if (sentenceEnd >= 45 && sentenceEnd <= maxLen) {
    return plain.slice(0, sentenceEnd + 1)
  }
  const cut = plain.slice(0, maxLen)
  const space = cut.lastIndexOf(' ')
  return `${cut.slice(0, space > 60 ? space : maxLen).trim().replace(/[,;:\-–—\s]+$/, '')}.`
}

export function buildWelcomeNarration(about, portfolio) {
  const name = (about?.hero_name || 'Eron Dave Geronimo').trim()
  const role = (about?.hero_role || 'Systems Developer, Python Automation, and QA')
    .replace(/\s*[·|]\s*/g, ', ')
    .trim()
  const projectCount = portfolio?.projects?.length || 0
  const projectNote = projectCount > 0 ? ` featuring ${projectCount} real projects` : ''
  const isTouch =
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(pointer: coarse)')?.matches)
  const guideHint = isTouch
    ? 'Tap any card or press next to step through my work.'
    : 'Rest your cursor on any card to hear a quick summary, or use next to step through.'
  return `Welcome to ${name}'s portfolio — ${role}${projectNote}. ${guideHint}`
}

export function buildSectionNarration(sectionId, portfolio) {
  const name = (portfolio?.about?.hero_name || 'Eron').trim().split(/\s+/)[0]
  const projectsCount = portfolio?.projects?.length || 0
  const skillsCount = portfolio?.skills?.length || 0
  const certsCount = portfolio?.certificates?.length || 0

  switch (sectionId) {
    case 'hero':
      return `Back at the top — ${name}'s overview, positioning, and quick profile links.`
    case 'services':
      return `Services — how ${name} helps with custom software systems, Python automation, and Q A testing. Hover any card for details.`
    case 'projects':
      return `Selected work — ${projectsCount || 'several'} web, mobile, and desktop builds. Rest your cursor on a project card to hear what it solves.`
    case 'experience':
      return `Work experience — ${name}'s operations and technical support background.`
    case 'about':
      return `About ${name} — background, key metrics, and how his operational work shapes his engineering.`
    case 'skills':
      return `Skills and technologies — ${skillsCount || 'core'} tools organized across core backend, automation and Q A, web and mobile, and data tooling.`
    case 'certificates':
      return `Certificates and credentials — ${certsCount || 'verified'} technical certifications. Hover any credential or click to view it.`
    case 'contact':
      return `Contact section — copy ${name}'s email directly or send a project inquiry through the form.`
    default:
      return ''
  }
}
