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
