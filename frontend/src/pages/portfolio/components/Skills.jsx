import React, { useMemo } from 'react'
import {
  Code2,
  Database,
  ShieldCheck,
  Smartphone,
  Terminal,
  Webhook,
} from 'lucide-react'
import { useSeasonContext } from '../../../context/useSeasonContext'
import { useTheme } from '../../../context/ThemeContext'
import { useReveal } from '../../../hooks/useReveal'
import { groupSkillsByCategory, resolveSkillMeta } from '../../../utils/skillCatalog'
import './Skills.css'

const CATEGORY_ICONS = {
  terminal: Terminal,
  shield: ShieldCheck,
  smartphone: Smartphone,
  database: Database,
}

function SkillBrandIcon({ meta, size = 15 }) {
  if (meta.brand?.path) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d={meta.brand.path} />
      </svg>
    )
  }

  if (meta.custom === 'playwright') {
    // Official Playwright comedy/tragedy theater masks silhouette
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M2.2 6.8c2.9-.8 6.4-.8 9.2 0 .4.1.6.5.6.9-.1 4.2-2.1 7.6-5.2 7.6S1.7 11.9 1.6 7.7c0-.4.2-.8.6-.9Zm2.3 2.5a.9.9 0 1 0 0 1.8.9.9 0 0 0 0-1.8Zm4.4 0a.9.9 0 1 0 0 1.8.9.9 0 0 0 0-1.8Zm-4.2 3c.6.8 1.5 1.2 2.1 1.2s1.5-.4 2.1-1.2H4.7Zm8.4-3.7c3-.9 6.6-.9 9.5 0 .4.1.7.5.7.9-.1 4.6-2.3 8.5-5.5 8.5-2.2 0-4.1-1.8-4.9-4.5.9-.9 1.6-2.2 2-3.7.1-.5 0-1-.2-1.2h-1.6Zm3.4 2.6a1 1 0 1 0 0 2 1 1 0 0 0 0-2Zm4.2 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2Zm-4.4 3.4c.7 1 1.7 1.5 2.4 1.5s1.7-.5 2.4-1.5h-4.8Z" />
      </svg>
    )
  }

  if (meta.fallback === 'shield') {
    return <ShieldCheck size={size} strokeWidth={2} aria-hidden="true" />
  }
  if (meta.fallback === 'webhook') {
    return <Webhook size={size} strokeWidth={2} aria-hidden="true" />
  }
  return <Code2 size={size} strokeWidth={2} aria-hidden="true" />
}

export default function Skills({ skills }) {
  const { config: seasonConfig } = useSeasonContext()
  const { theme } = useTheme()
  const [revealRef, visible] = useReveal()

  const list = useMemo(() => (Array.isArray(skills) ? skills : []), [skills])
  const groups = useMemo(() => groupSkillsByCategory(list), [list])

  if (list.length === 0) return null

  const colors = theme ? {
    primary:    theme.primary_color    || seasonConfig?.colors?.primary    || '#1a472a',
    accent:     theme.accent_color     || seasonConfig?.colors?.accent     || '#6366f1',
    background: theme.background_color || seasonConfig?.colors?.background || '#ffffff',
    text:       theme.text_color       || seasonConfig?.colors?.text       || '#1e293b',
    secondary:  theme.secondary_color  || seasonConfig?.colors?.secondary  || '#f1f5f9',
  } : {
    primary:    seasonConfig?.colors?.primary    || '#1a472a',
    accent:     seasonConfig?.colors?.accent     || '#6366f1',
    background: seasonConfig?.colors?.background || '#ffffff',
    text:       seasonConfig?.colors?.text       || '#1e293b',
    secondary:  seasonConfig?.colors?.secondary  || '#f1f5f9',
  }

  const handleCardPointerMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(1)}px`)
    e.currentTarget.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(1)}px`)
  }

  return (
    <section
      ref={revealRef}
      className={`skills pv-reveal${visible ? ' pv-reveal--visible' : ''}`}
      id="skills"
      style={{
        '--sp':  colors.primary,
        '--sa':  colors.accent,
        '--sb':  colors.background,
        '--st':  colors.text,
        '--sbg': colors.secondary,
      }}
    >
      <div className="skills-inner">
        <div className="skills-heading">
          <div>
            <span className="pv-section-eyebrow skills-label">
              <span className="pv-section-eyebrow-num">05</span>
              <span>Toolkit</span>
            </span>
            <h2 className="skills-title">Skills &amp; Technologies</h2>
          </div>
          <span className="skills-count">
            {list.length} {list.length === 1 ? 'skill' : 'skills'}
          </span>
        </div>

        <div className="skills-bento">
          {groups.map((group, groupIdx) => {
            const CategoryIcon = CATEGORY_ICONS[group.iconKey] || Code2
            const spanClass = `bento-span-${group.span}`
            const cardClasses = [
              'bento-card',
              spanClass,
              group.featured ? 'bento-card--featured' : '',
              group.dots ? 'bento-card--dots' : '',
            ].filter(Boolean).join(' ')

            const skillListText = group.skills.map((s) => s.name).join(', ')
            const voiceText = `${group.title}: ${group.subtitle}. Tools include ${skillListText}.`

            return (
              <article
                key={group.id}
                className={cardClasses}
                data-seasonal-surface=""
                data-voice-id={`skills-${group.id}`}
                data-voice-title={group.title}
                data-voice-text={voiceText}
                style={{ '--bento-delay': `${groupIdx * 75}ms` }}
                onPointerMove={handleCardPointerMove}
              >
                <div className="bento-head">
                  <div className="bento-head-left">
                    <div className="bento-icon" aria-hidden="true">
                      <CategoryIcon size={17} strokeWidth={1.9} />
                    </div>
                    <div className="bento-titles">
                      <h3 className="bento-title">{group.title}</h3>
                      <p className="bento-sub">{group.subtitle}</p>
                    </div>
                  </div>
                  {group.badge ? (
                    <span className="bento-badge">{group.badge}</span>
                  ) : (
                    <span className="bento-count" aria-label={`${group.skills.length} skills`}>
                      {String(group.skills.length).padStart(2, '0')}
                    </span>
                  )}
                </div>

                {group.layout === 'tiles' && (
                  <ul className={`bento-tiles${group.skills.length <= 4 ? ' bento-tiles--compact' : ''}`}>
                    {group.skills.map((skill) => {
                      const meta = resolveSkillMeta(skill.name)
                      return (
                        <li key={skill.id} className="bento-tile">
                          <div className="bento-tile-top">
                            <span className="bento-brand-icon">
                              <SkillBrandIcon meta={meta} size={15} />
                            </span>
                            <span className="bento-skill-name">{skill.name}</span>
                          </div>
                          {meta.role && <span className="bento-skill-role">{meta.role}</span>}
                        </li>
                      )
                    })}
                  </ul>
                )}

                {group.layout === 'rows' && (
                  <ul className="bento-rows">
                    {group.skills.map((skill) => {
                      const meta = resolveSkillMeta(skill.name)
                      return (
                        <li key={skill.id} className="bento-row-item">
                          <span className="bento-row-left">
                            <span className="bento-brand-icon">
                              <SkillBrandIcon meta={meta} size={15} />
                            </span>
                            <span className="bento-skill-name">{skill.name}</span>
                          </span>
                          {meta.role && <span className="bento-row-role">{meta.role}</span>}
                        </li>
                      )
                    })}
                  </ul>
                )}

                {group.layout === 'chips' && (
                  <ul className={`bento-chips${group.skills.length <= 3 ? ' bento-chips--cards' : ''}`}>
                    {group.skills.map((skill) => {
                      const meta = resolveSkillMeta(skill.name)
                      const isCardMode = group.skills.length <= 3
                      return isCardMode ? (
                        <li key={skill.id} className="bento-chip bento-chip--card">
                          <span className="bento-brand-icon bento-brand-icon--lg">
                            <SkillBrandIcon meta={meta} size={17} />
                          </span>
                          <span className="bento-skill-name">{skill.name}</span>
                          {meta.role && <span className="bento-skill-role">{meta.role}</span>}
                        </li>
                      ) : (
                        <li key={skill.id} className="bento-chip">
                          <span className="bento-brand-icon">
                            <SkillBrandIcon meta={meta} size={15} />
                          </span>
                          <span className="bento-skill-name">{skill.name}</span>
                        </li>
                      )
                    })}
                  </ul>
                )}

                {group.layout === 'infra' && (
                  <ul className="bento-infra">
                    {group.skills.map((skill) => {
                      const meta = resolveSkillMeta(skill.name)
                      return (
                        <li key={skill.id} className="bento-infra-cell">
                          <span className="bento-brand-icon bento-brand-icon--lg">
                            <SkillBrandIcon meta={meta} size={17} />
                          </span>
                          <span className="bento-skill-name">{skill.name}</span>
                          {meta.role && <span className="bento-skill-role">{meta.role}</span>}
                        </li>
                      )
                    })}
                  </ul>
                )}
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
