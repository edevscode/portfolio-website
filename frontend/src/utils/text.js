// Role lines are typed free-form in the admin ("A || B", "A | B", "A • B").
const ROLE_SEPARATOR = /\s*(?:\|\|?|•|·)\s*/

/** "n8n Specialist || Fullstack Developer" → ["n8n Specialist", "Fullstack Developer"] */
export function splitRole(role) {
  if (!role || typeof role !== 'string') return []
  return role.split(ROLE_SEPARATOR).map((part) => part.trim()).filter(Boolean)
}

/** A role line with tidy separators, for titles and plain-text places. */
export function formatRole(role) {
  return splitRole(role).join(' · ')
}

const BLOCK_END = /<(?:br\s*\/?|\/(?:p|div|li|h[1-6]|ul|ol|blockquote|section|article))\s*>/gi

function decodeEntities(text) {
  return text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&amp;/gi, '&')
}

/**
 * Plain-text teaser for a rich-text (HTML or Markdown) description.
 * Prefers the first real paragraph over title-like lines such as
 * "Lead Capture → Airtable → Asana" or a bold product name, so cards
 * open with a sentence instead of a run-on of headings.
 */
export function previewText(description, minLength = 90) {
  if (!description) return ''
  const source = String(description).replace(/<!--[\s\S]*?-->/g, '')
  const isHtml = /<[a-z][^>]*>/i.test(source)
  const blocks = isHtml
    ? source
      .replace(/\s+/g, ' ')
      .replace(BLOCK_END, '\n')
      // Inline formatting sits inside words and sentences: drop it without a gap
      .replace(/<\/?(?:strong|b|em|i|u|span|a|code|small|mark|sub|sup)\b[^>]*>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .split('\n')
    : source.split(/\n\s*\n/)

  const clean = blocks
    .map((block) => decodeEntities(block)
      .replace(/^\s*#{1,6}\s+/gm, '')
      .replace(/\*\*(.+?)\*\*/g, '$1')
      .replace(/\*(.+?)\*/g, '$1')
      .replace(/`(.+?)`/g, '$1')
      .replace(/^\s*(?:[-*+]|\d+\.)\s+/gm, '')
      .replace(/\[(.+?)\]\(.+?\)/g, '$1')
      .replace(/\s+/g, ' ')
      .replace(/\s+([,.;:!?)])/g, '$1')
      .trim())
    .filter(Boolean)

  return clean.find((block) => block.length >= minLength) || clean.join(' ')
}

const BARE_INTRO_LABEL = /^(?:summary|overview|description|about(?:\s+this\s+(?:app|project))?)\s*:?$/i
const SECTION_HEADER_LINE = /^(?:key\s+features|features|tools\s*\/?\s*stack|tech\s+stack|workflow|architecture|outcome|highlights)\b/i

function stripBlockPlain(raw) {
  return decodeEntities(
    String(raw || '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/^\s*#{1,6}\s+/gm, '')
      .replace(/\*\*(.+?)\*\*/g, '$1')
      .replace(/\*(.+?)\*/g, '$1')
      .replace(/`(.+?)`/g, '$1')
      .replace(/\[(.+?)\]\(.+?\)/g, '$1')
  )
    .replace(/\s+/g, ' ')
    .trim()
}

function parseTopLevelBlocks(source) {
  const cleaned = String(source || '').replace(/<!--[\s\S]*?-->/g, '').trim()
  if (!cleaned) return []

  const looksHtml = /<(?:p|div|ul|ol|h[1-6]|blockquote|pre|table)\b[^>]*>/i.test(cleaned)

  if (looksHtml && typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(cleaned, 'text/html')
    const blocks = []
    for (const node of Array.from(doc.body.childNodes)) {
      if (node.nodeType === 3) {
        const txt = (node.nodeValue || '').trim()
        if (txt) {
          blocks.push({ raw: txt, plain: txt, isListOrCode: false, isHeading: false })
        }
        continue
      }
      if (node.nodeType !== 1) continue
      const tag = node.tagName.toLowerCase()
      const plain = (node.textContent || '').replace(/\s+/g, ' ').trim()
      if (!plain && !node.querySelector('img')) continue
      blocks.push({
        raw: node.outerHTML,
        plain,
        isListOrCode: tag === 'ul' || tag === 'ol' || tag === 'pre' || tag === 'table',
        isHeading: /^h[1-6]$/.test(tag),
      })
    }
    return blocks
  }

  // Markdown / plain-text blocks separated by blank lines
  return cleaned
    .split(/\n\s*\n+/)
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .map((raw) => {
      const plain = stripBlockPlain(raw)
      const firstLine = raw.split('\n')[0].trim()
      const isListOrCode = /^(?:[-*+•]\s|\d+\.\s|```|\|)/.test(firstLine)
      const isHeading = /^#{1,6}\s+/.test(firstLine)
      return { raw, plain, isListOrCode, isHeading }
    })
    .filter((b) => b.plain.length > 0)
}

/**
 * Splits a rich-text (HTML or Markdown) project description into:
 * - `summary`: complete opening intro (optional subtitle + first real paragraph) for the right panel
 * - `remainder`: remaining deep-dive sections (Key Features, Architecture, Workflow, etc.)
 *
 * Guarantees ZERO duplicated text between the showcase panel and the detail section below:
 * short 1-paragraph projects return `remainder: ''`.
 */
export function splitProjectDescription(description) {
  if (!description || typeof description !== 'string') {
    return { summary: '', remainder: '' }
  }

  const blocks = parseTopLevelBlocks(description)
  if (blocks.length === 0) {
    return { summary: '', remainder: '' }
  }

  const looksHtml = /<(?:p|div|ul|ol|h[1-6]|blockquote|pre|table)\b[^>]*>/i.test(description)
  const joiner = looksHtml ? '' : '\n\n'

  const summaryBlocks = []
  let idx = 0
  let hasBodyParagraph = false

  while (idx < blocks.length) {
    const b = blocks[idx]

    // Never pull bullet lists, code blocks, or tables into the side panel summary
    if (b.isListOrCode) break

    // Drop standalone "Summary" / "Overview" label right before the intro paragraph
    if (BARE_INTRO_LABEL.test(b.plain)) {
      idx++
      continue
    }

    // Stop as soon as a deep-dive section header appears (e.g. "Key Features:", "Tools / Stack")
    if (hasBodyParagraph || (summaryBlocks.length > 0 && (b.isHeading || SECTION_HEADER_LINE.test(b.plain)))) {
      break
    }

    // Also stop before a standalone section heading if it looks like "Key Features:" even at index 0
    if (SECTION_HEADER_LINE.test(b.plain) && b.plain.length < 40) {
      break
    }

    summaryBlocks.push(b.raw)
    idx++

    // Once we have a full intro paragraph (>= 80 chars), stop and send the rest to remainder
    if (b.plain.length >= 80) {
      hasBodyParagraph = true
      break
    }

    // Keep at most 1 short subtitle line before the intro paragraph
    if (summaryBlocks.length >= 2) {
      hasBodyParagraph = true
      break
    }
  }

  // If the entire description started immediately with a list/section header, keep everything in remainder
  if (summaryBlocks.length === 0) {
    return { summary: '', remainder: blocks.map((b) => b.raw).join(joiner) }
  }

  const remainingBlocks = blocks.slice(idx)
  return {
    summary: summaryBlocks.join(joiner),
    remainder: remainingBlocks.map((b) => b.raw).join(joiner),
  }
}
