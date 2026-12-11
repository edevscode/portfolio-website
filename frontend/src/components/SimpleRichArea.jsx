import React, { useRef, useEffect } from 'react'
import { sanitizeHtml } from '../utils/sanitize'
import './SimpleRichArea.css'

/**
 * Unwraps accidental outer `<pre>` wrappers added by chat UIs or IDEs when copying
 * prose/markdown, so pasted descriptions stay normal wrapped text instead of
 * horizontal-scrolling monospace blocks.
 */
function normalizePastedHtml(html) {
  if (!html || typeof DOMParser === 'undefined') return html
  const doc = new DOMParser().parseFromString(html, 'text/html')

  doc.body.querySelectorAll('pre').forEach((pre) => {
    const hasRichProse = Boolean(pre.querySelector('p, ul, ol, li, strong, b, h1, h2, h3, h4'))
    const isSoleChild = doc.body.children.length === 1 && doc.body.firstElementChild === pre
    if (!hasRichProse && !isSoleChild) return

    const onlyCode =
      pre.children.length === 1 &&
      pre.firstElementChild.tagName.toLowerCase() === 'code' &&
      !pre.firstElementChild.querySelector('*')

    if (onlyCode) {
      const frag = doc.createDocumentFragment()
      const lines = (pre.textContent || '').replace(/\r\n/g, '\n').split('\n')
      lines.forEach((line, i) => {
        if (i > 0) frag.appendChild(doc.createElement('br'))
        frag.appendChild(doc.createTextNode(line))
      })
      pre.replaceWith(frag)
      return
    }

    const frag = doc.createDocumentFragment()
    while (pre.firstChild) frag.appendChild(pre.firstChild)
    pre.replaceWith(frag)
  })

  return doc.body.innerHTML
}

export default function SimpleRichArea({ value = '', onChange, name, placeholder, rows = 4, className = '' }) {
  const ref = useRef(null)
  const syncedValue = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.innerHTML = sanitizeHtml(value || '')
    syncedValue.current = value || ''
  }, [])

  useEffect(() => {
    const el = ref.current
    if (!el || value === syncedValue.current) return
    el.innerHTML = sanitizeHtml(value || '')
    syncedValue.current = value || ''
  }, [value])

  const emit = () => {
    const raw = ref.current?.innerHTML ?? ''
    const sanitized = sanitizeHtml(raw)
    const plain = sanitized
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/gi, ' ')
      .trim()
    const html = plain.length === 0 ? '' : sanitized
    syncedValue.current = html
    onChange({ target: { name, value: html } })
  }

  const handlePaste = (e) => {
    const html = e.clipboardData?.getData('text/html')
    if (!html) return
    const clean = normalizePastedHtml(sanitizeHtml(html))
    if (!clean) return
    e.preventDefault()

    // If all existing content is selected, replace innerHTML directly so Chrome
    // doesn't trap pasted prose inside a lingering <pre> or <code> wrapper.
    const el = ref.current
    const sel = window.getSelection()
    const currentPlain = (el?.textContent || '').trim()
    const selectedPlain = (sel?.toString() || '').trim()
    if (el && currentPlain && selectedPlain === currentPlain) {
      el.innerHTML = clean
      emit()
      return
    }

    document.execCommand('insertHTML', false, clean)
    emit()
  }

  return (
    <div
      ref={ref}
      contentEditable
      suppressContentEditableWarning
      onInput={emit}
      onPaste={handlePaste}
      data-placeholder={placeholder}
      className={`sra ${className}`}
      style={{ minHeight: `${(rows || 4) * 26}px` }}
    />
  )
}
