import React from 'react'
import { MapPin, ArrowUpRight, ArrowRight } from 'lucide-react'
import { useSeasonContext } from '../../../context/useSeasonContext'
import { useTheme } from '../../../context/ThemeContext'
import { safeHref } from '../../../utils/sanitize'
import { cloudinaryImage, cloudinarySrcSet } from '../../../utils/media'
import { splitRole } from '../../../utils/text'
import SeasonalScene from '../../../features/seasonal/components/SeasonalScene'
import SeasonalRitual from '../../../features/seasonal/components/SeasonalRitual'
import { seasonalEffectsEnabled } from '../../../features/seasonal/config/effects'
import './Hero.css'

export default function Hero({ about, socialLinks = [] }) {
  const { config: seasonConfig } = useSeasonContext()
  const { theme } = useTheme()

  const profileImage = about?.profile_image || ''

  const colors = theme ? {
    primary:    theme.primary_color    || seasonConfig?.colors?.primary    || '#1a472a',
    accent:     theme.accent_color     || seasonConfig?.colors?.accent     || '#6366f1',
    background: theme.background_color || seasonConfig?.colors?.background || '#ffffff',
    secondary:  theme.secondary_color  || seasonConfig?.colors?.secondary  || '#f1f5f9',
    text:       theme.text_color       || seasonConfig?.colors?.text       || '#1e293b',
  } : {
    primary:    seasonConfig?.colors?.primary    || '#1a472a',
    accent:     seasonConfig?.colors?.accent     || '#6366f1',
    background: seasonConfig?.colors?.background || '#ffffff',
    secondary:  seasonConfig?.colors?.secondary  || '#f1f5f9',
    text:       seasonConfig?.colors?.text       || '#1e293b',
  }

  const name = about?.hero_name || about?.hero_heading || 'Your Name'
  const roleParts = splitRole(about?.hero_role || about?.hero_subheading)
  const tagline = (about?.hero_tagline || '').trim()

  // Clients scan for what you do for them, so the pitch is the headline when
  // there is one; the name moves up to the line above it.
  const leadWithPitch = Boolean(tagline)

  const primaryCta = {
    text: about?.hero_cta_primary_text || 'Start a project',
    href: safeHref(about?.hero_cta_primary_link, '#contact'),
  }
  const secondaryCta = {
    text: about?.hero_cta_secondary_text || 'See my work',
    href: safeHref(about?.hero_cta_secondary_link, '#projects'),
  }
  const isExternal = (href) => /^https?:/i.test(href || '')

  const quickLinks = (Array.isArray(socialLinks) ? socialLinks : [])
    .filter((link) => link.is_visible !== false && safeHref(link.url))
    .slice(0, 5)

  return (
    <section
      className={`hero-section${seasonalEffectsEnabled(theme) ? ' has-scene' : ''}`}
      id="hero"
      style={{
        '--hp': colors.primary,
        '--ha': colors.accent,
        '--hb': colors.background,
        '--ht': colors.text,
        '--hs': colors.secondary,
      }}
    >
      {/* The season as a landscape at the foot of the hero */}
      <SeasonalScene />

      <div className="hero-inner">

        {/* ── Left: text ── */}
        <div className="hero-text">
          <div className="hero-meta-top">
            {leadWithPitch && <span className="hero-eyebrow-name">{name}</span>}
            {about?.location && (
              <span className="hero-location">
                <MapPin size={12} aria-hidden="true" />
                {about.location}
              </span>
            )}
          </div>

          <h1 className={`hero-name${leadWithPitch ? ' hero-name--pitch' : ''}`}>
            {leadWithPitch ? tagline : name}
          </h1>

          {roleParts.length > 0 && (
            <p className="hero-role">
              {roleParts.map((part, i) => (
                <React.Fragment key={`${part}-${i}`}>
                  {i > 0 && <span className="hero-role-sep" aria-hidden="true">·</span>}
                  <span className="hero-role-part">{part}</span>
                </React.Fragment>
              ))}
            </p>
          )}

          <div className="hero-ctas">
            <a
              href={primaryCta.href}
              className="hero-btn-primary"
              data-seasonal-surface=""
              {...(isExternal(primaryCta.href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            >
              {primaryCta.text}
              <ArrowRight size={16} aria-hidden="true" />
            </a>
            <a
              href={secondaryCta.href}
              className="hero-btn-secondary"
              {...(isExternal(secondaryCta.href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            >
              {secondaryCta.text}
            </a>
          </div>

          {quickLinks.length > 0 && (
            <div className="hero-social-row" aria-label="Profiles">
              {quickLinks.map((link) => (
                <a
                  key={link.id}
                  href={safeHref(link.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hero-social-link"
                >
                  <span>{link.platform}</span>
                  <ArrowUpRight size={13} aria-hidden="true" />
                </a>
              ))}
            </div>
          )}
        </div>

        {/* ── Right: photo ── */}
        <div className="hero-visual">
          <div className="hero-photo-wrap">
            <div className="hero-photo-backdrop" aria-hidden="true" />
            {/* Seasonal snow, leaves or petals settle on top of the photo */}
            <div
              className="hero-photo-frame"
              data-seasonal-surface=""
              data-voice-id="hero-profile"
              data-voice-title={name}
              data-voice-text={`${name}${about?.location ? `, based in ${about.location}` : ''}. ${tagline || 'Building working software systems and practical automations.'}`}
            >
              {profileImage ? (
                <img
                  src={cloudinaryImage(profileImage, { width: 800 })}
                  srcSet={cloudinarySrcSet(profileImage, [400, 600, 800])}
                  sizes="(max-width: 600px) 168px, (max-width: 900px) 240px, 370px"
                  alt={name}
                  className="hero-photo"
                  loading="eager"
                  fetchPriority="high"
                  decoding="async"
                />
              ) : (
                <div className="hero-photo hero-photo--empty" />
              )}
            </div>
          </div>
        </div>

      </div>

      {/* The spirit of the season: its story, and a ritual to take part in.
          After the content, so the headline is read first. */}
      <SeasonalRitual />
    </section>
  )
}
