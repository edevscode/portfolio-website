import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { apiService } from '../../../services/apiService'
import { useSeasonContext } from '../../../context/useSeasonContext'
import { useTheme } from '../../../context/ThemeContext'
import { useReveal } from '../../../hooks/useReveal'
import { safeHref } from '../../../utils/sanitize'
import './Contact.css'

function PlatformIcon({ platform, size = 18 }) {
  const p = (platform || '').toLowerCase()

  if (p.includes('github')) return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z"/>
    </svg>
  )
  if (p.includes('linkedin')) return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
    </svg>
  )
  if (p.includes('twitter') || p.includes('x.com') || p === 'x') return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.737-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
    </svg>
  )
  if (p.includes('facebook')) return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
    </svg>
  )
  if (p.includes('instagram')) return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/>
    </svg>
  )
  if (p.includes('youtube')) return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
    </svg>
  )
  if (p.includes('discord')) return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M20.317 4.37a19.791 19.791 0 00-4.885-1.515.074.074 0 00-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 00-5.487 0 12.64 12.64 0 00-.617-1.25.077.077 0 00-.079-.037A19.736 19.736 0 003.677 4.37a.07.07 0 00-.032.027C.533 9.046-.32 13.58.099 18.057.101 18.081.118 18.105.137 18.12a19.9 19.9 0 005.993 3.03.078.078 0 00.084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 00-.041-.106 13.107 13.107 0 01-1.872-.892.077.077 0 01-.008-.128 10.2 10.2 0 00.372-.292.074.074 0 01.077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 01.078.01c.12.098.246.198.373.292a.077.077 0 01-.006.127 12.299 12.299 0 01-1.873.892.077.077 0 00-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 00.084.028 19.839 19.839 0 006.002-3.03.077.077 0 00.032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 00-.031-.03z"/>
    </svg>
  )
  // fallback: external link
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/>
      <polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
    </svg>
  )
}

const EMPTY = { name: '', email: '', subject: '', timeline: '', message: '' }

// Fallback options if no services are configured yet.
const DEFAULT_NEEDS = [
  'Build a web, mobile, or desktop system',
  'Python or workflow automation',
  'QA testing & system evaluation',
  'Something else',
]

const TIMELINES = [
  'As soon as possible',
  'Within a month',
  'In 1–3 months',
  'Just exploring',
]

export default function Contact({ about, socialLinks, services = [] }) {
  const { config: seasonConfig } = useSeasonContext()
  const { theme } = useTheme()

  const needs = useMemo(() => {
    const titles = (Array.isArray(services) ? services : [])
      .filter((s) => s && s.is_visible !== false && String(s.title || '').trim())
      .map((s) => String(s.title).trim())
    if (!titles.length) return DEFAULT_NEEDS
    const unique = [...new Set(titles)]
    if (!unique.some((t) => t.toLowerCase() === 'something else')) {
      unique.push('Something else')
    }
    return unique
  }, [services])

  const primary = theme?.primary_color || seasonConfig?.colors?.primary || '#6366f1'
  const accent  = theme?.accent_color  || seasonConfig?.colors?.accent  || '#4da6ff'
  const bg      = theme?.background_color || seasonConfig?.colors?.background || '#fff'
  const text    = theme?.text_color || seasonConfig?.colors?.text || '#111'

  const [formData, setFormData] = useState(EMPTY)
  const [status, setStatus] = useState(null) // null | 'sending' | 'success' | 'error'
  const [copiedEmail, setCopiedEmail] = useState(false)
  const copyTimer = useRef(null)
  const [revealRef, visible] = useReveal()

  useEffect(() => () => clearTimeout(copyTimer.current), [])

  const handleCopyEmail = async () => {
    const email = about?.email
    if (!email) return
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(email)
      } else {
        const ta = document.createElement('textarea')
        ta.value = email
        ta.setAttribute('readonly', '')
        ta.style.position = 'fixed'
        ta.style.opacity = '0'
        document.body.appendChild(ta)
        ta.select()
        document.execCommand('copy')
        document.body.removeChild(ta)
      }
      clearTimeout(copyTimer.current)
      setCopiedEmail(true)
      copyTimer.current = setTimeout(() => setCopiedEmail(false), 2200)
    } catch {
      /* clipboard blocked */
    }
  }

  const handleChange = (e) => setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setStatus('sending')
    // The messages table has no timeline column; it travels at the top of the message.
    const { timeline, ...rest } = formData
    const payload = {
      ...rest,
      message: timeline ? `Timeline: ${timeline}\n\n${rest.message}` : rest.message,
    }
    try {
      await apiService.createContact(payload)
      setStatus('success')
      setFormData(EMPTY)
    } catch {
      setStatus('error')
    }
  }

  const visibleLinks = (socialLinks || []).filter(l => l.is_visible !== false)

  return (
    <section
      ref={revealRef}
      className={`contact-section pv-reveal${visible ? ' pv-reveal--visible' : ''}`}
      id="contact"
      style={{ '--cp': primary, '--ca': accent, '--cb': bg, '--ct': text }}
    >
      <div className="contact-inner">

        {/* Heading */}
        <div className="contact-heading">
          <span className="pv-section-eyebrow contact-label">
            <span className="pv-section-eyebrow-num">07</span>
            <span>Contact</span>
          </span>
          <h2 className="contact-title">Let&apos;s Work Together</h2>
          <p className="contact-subtitle">
            Tell me what you&apos;d like to build, automate, or test. A few lines is plenty to start, or copy my email and write directly.
          </p>
        </div>

        <div className="contact-body">

          {/* Left: info panel */}
          <div className="contact-info">
            {about?.email && (
              <div className="contact-email-card">
                <a href={`mailto:${about.email}`} className="contact-info-row contact-info-row--email">
                  <span className="contact-info-icon">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="4" width="20" height="16" rx="2"/>
                      <path d="m22 7-8.97 5.7a1.94 1.94 0 01-2.06 0L2 7"/>
                    </svg>
                  </span>
                  <span className="contact-info-text">{about.email}</span>
                </a>
                <button
                  type="button"
                  className={`contact-copy-btn${copiedEmail ? ' is-copied' : ''}`}
                  onClick={handleCopyEmail}
                  aria-label={copiedEmail ? 'Email address copied' : 'Copy email address'}
                >
                  {copiedEmail ? (
                    <><Check size={13} aria-hidden="true" /> Copied</>
                  ) : (
                    <><Copy size={13} aria-hidden="true" /> Copy</>
                  )}
                </button>
              </div>
            )}
            {about?.phone && (
              <a href={`tel:${about.phone}`} className="contact-info-row">
                <span className="contact-info-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 10.8a19.79 19.79 0 01-3.07-8.72A2 2 0 012 0h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L6.91 7.91a16 16 0 006.18 6.18l1.27-.83a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z"/>
                  </svg>
                </span>
                <span className="contact-info-text">{about.phone}</span>
              </a>
            )}
            {about?.location && (
              <div className="contact-info-row contact-info-row--static">
                <span className="contact-info-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/>
                    <circle cx="12" cy="10" r="3"/>
                  </svg>
                </span>
                <span className="contact-info-text">{about.location}</span>
              </div>
            )}

            {visibleLinks.length > 0 && (
              <div className="contact-social">
                <p className="contact-social-label">Find me on</p>
                <div className="contact-social-links">
                  {visibleLinks.filter(link => safeHref(link.url)).map(link => (
                    <a
                      key={link.id}
                      href={safeHref(link.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="contact-social-btn"
                      title={link.platform}
                      aria-label={link.platform}
                    >
                      <PlatformIcon platform={link.platform} size={18} />
                      <span>{link.platform}</span>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right: form */}
          <div
            className="contact-form-wrap"
            data-seasonal-surface=""
            data-voice-id="contact-form"
            data-voice-title="Project Inquiry Form"
            data-voice-text="Send Eron a message directly. Choose what you need, optionally set a timeline, and share a quick overview of your project."
          >
            {status === 'success' ? (
              <div className="contact-success">
                <div className="contact-success-icon">
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 11.08V12a10 10 0 11-5.93-9.14"/>
                    <polyline points="22 4 12 14.01 9 11.01"/>
                  </svg>
                </div>
                <h3>Message sent!</h3>
                <p>Thanks for reaching out. I'll get back to you soon.</p>
                <button type="button" className="contact-reset-btn" onClick={() => setStatus(null)}>
                  Send another message
                </button>
              </div>
            ) : (
              <form className="contact-form" onSubmit={handleSubmit}>
                <div className="contact-form-row">
                  <div className="contact-field">
                    <label htmlFor="cf-name">Name</label>
                    <input
                      id="cf-name"
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      placeholder="Your name"
                      autoComplete="name"
                      maxLength={200}
                      required
                    />
                  </div>
                  <div className="contact-field">
                    <label htmlFor="cf-email">Email</label>
                    <input
                      id="cf-email"
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="your@email.com"
                      autoComplete="email"
                      maxLength={254}
                      required
                    />
                  </div>
                </div>
                <div className="contact-form-row">
                  <div className="contact-field">
                    <label htmlFor="cf-subject">What do you need?</label>
                    <select
                      id="cf-subject"
                      name="subject"
                      value={formData.subject}
                      onChange={handleChange}
                      required
                    >
                      <option value="" disabled>Choose one</option>
                      {needs.map((need) => <option key={need} value={need}>{need}</option>)}
                    </select>
                  </div>
                  <div className="contact-field">
                    <label htmlFor="cf-timeline">Timeline <span className="contact-optional">(optional)</span></label>
                    <select
                      id="cf-timeline"
                      name="timeline"
                      value={formData.timeline}
                      onChange={handleChange}
                    >
                      <option value="">Not sure yet</option>
                      {TIMELINES.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                </div>
                <div className="contact-field">
                  <label htmlFor="cf-message">Message</label>
                  <textarea
                    id="cf-message"
                    name="message"
                    value={formData.message}
                    onChange={handleChange}
                    placeholder="Share what you're working on, the tools involved, or what problem you want solved."
                    rows={5}
                    maxLength={4900}
                    required
                  />
                </div>

                {status === 'error' && (
                  <p className="contact-error" role="alert">Something went wrong. Please try again.</p>
                )}

                <button
                  type="submit"
                  className="contact-submit"
                  disabled={status === 'sending'}
                >
                  {status === 'sending' ? (
                    <><span className="contact-spinner" /> Sending…</>
                  ) : (
                    <>
                      Send Message
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="22" y1="2" x2="11" y2="13"/>
                        <polygon points="22 2 15 22 11 13 2 9 22 2"/>
                      </svg>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>

        </div>
      </div>
    </section>
  )
}
