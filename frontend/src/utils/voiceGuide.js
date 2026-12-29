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

const MALE_VOICE_RE =
  /\b(male|andrew|brian|christopher|guy|ryan|eric|steffan|davis|tony|jason|roger|brandon|jacob|liam|william|connor|james|mitchell|sam|luke|wayne|david|mark|george|richard|sean|ravi|daniel|alex|aaron|arthur|oliver|nathan|tom|evan|gordon|lee|martin|rishi|fred|malcolm|jamie|eddy|reed|rocko)\b|(?:^|[-_])(?:iol|iom|tpd|gbb|gbd|rjs|aub|aud)(?:$|[-_])/i

const FEMALE_VOICE_RE =
  /\b(female|aria|ava|emma|jenny|michelle|ana|ashley|cora|elizabeth|monica|nancy|sara|sonia|libby|maisie|natasha|clara|neerja|molly|rosa|luna|yan|leah|emily|zira|hazel|susan|catherine|linda|heera|eva|samantha|victoria|karen|serena|moira|tessa|kate|fiona|martha|nicky|allison|zoe|veena|stephanie|flo|sandy|shelley)\b|(?:^|[-_])(?:sfg|tpf|iob|iog|gba|gbc|fis|aua|auc)(?:$|[-_])/i

export function isLikelyFemaleVoice(voice) {
  const name = String(voice?.name || '')
  if (!name) return false
  if (MALE_VOICE_RE.test(name)) return false
  if (FEMALE_VOICE_RE.test(name)) return true
  // Chrome's default "Google US English" (without a Male suffix) is female
  return /^google us english$/i.test(name.trim())
}

/**
 * Picks the best pitch-capable MALE English voice so the Pocket-Bot can speak
 * in a genuinely cute raised miniature-robot register (not a deep news anchor
 * and not a human female voice).
 *
 * Local OS voices (`localService === true`) reliably obey `utterance.pitch`
 * across Chromium/Edge/Safari, whereas cloud voices (e.g. Google UK English Male)
 * often ignore custom pitch and stay locked at 1.0.
 */
export function pickBestVoice(voices = []) {
  if (!Array.isArray(voices) || voices.length === 0) return null

  const english = voices.filter((v) => /^en(?:[-_]|$)/i.test(v?.lang || ''))
  const pool = english.length > 0 ? english : voices

  const score = (v) => {
    const name = String(v?.name || '')
    const lang = String(v?.lang || '')
    const isLocal = Boolean(v?.localService)
    let pts = 0

    // Strong male preference; firmly demote female voices so male base always wins
    if (MALE_VOICE_RE.test(name) && !/\bfemale\b/i.test(name)) {
      pts += 320
    } else if (isLikelyFemaleVoice(v)) {
      pts -= 340
    }

    // Prioritize local pitch-capable voices so cute robot pitch (1.52) actually applies!
    if (isLocal) {
      pts += 190
      if (/\b(mark|daniel|alex|aaron|david|arthur|oliver)\b/i.test(name)) pts += 45
      if (/\bmark\b/i.test(name)) pts += 12
      if (/enhanced|premium/i.test(name)) pts += 35
    } else {
      // Fallback ranking when a browser only exposes remote voices
      if (/natural/i.test(name)) pts += 110
      if (/online/i.test(name) && /microsoft/i.test(name)) pts += 85
      if (/google uk english male/i.test(name)) pts += 80
      else if (/google/i.test(name)) pts += 45
      if (/network/i.test(name)) pts += 35
      if (/\b(andrew|brian|guy|ryan|christopher)\b/i.test(name)) pts += 24
    }

    // Locale preference
    if (/^en[-_]US$/i.test(lang)) pts += 18
    else if (/^en[-_]GB$/i.test(lang) || /^en[-_]PH$/i.test(lang)) pts += 14
    else if (/^en[-_](AU|CA)$/i.test(lang)) pts += 10

    if (/espeak|compact/i.test(name)) pts -= 50
    return pts
  }

  return [...pool].sort((a, b) => score(b) - score(a))[0] || null
}

/**
 * Returns playful, crisp miniature Pocket-Bot pitch & rate tuned for the chosen voice.
 */
export function getRobotSpeechTuning(voice) {
  if (isLikelyFemaleVoice(voice)) {
    return { pitch: 1.18, rate: 1.07 }
  }
  // Raised male local voice (~1.52) creates a charming BMO / mini-droid timbre
  // while keeping every technical word crystal-clear for recruiters & clients.
  return { pitch: 1.52, rate: 1.08 }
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
