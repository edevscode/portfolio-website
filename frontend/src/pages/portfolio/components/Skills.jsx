import React, { useMemo } from 'react'
import {
  Atom,
  Box,
  Braces,
  Code2,
  Database,
  FileCode2,
  FlaskConical,
  GitBranch,
  Globe,
  Layers,
  ShieldCheck,
  Smartphone,
  Terminal,
  Webhook,
  Workflow,
  Zap,
} from 'lucide-react'
import { useSeasonContext } from '../../../context/useSeasonContext'
import { useTheme } from '../../../context/ThemeContext'
import { useReveal } from '../../../hooks/useReveal'
import { groupSkillsByCategory, resolveSkillGlyph } from '../../../utils/skillCatalog'
import './Skills.css'

const CATEGORY_ICONS = {
  terminal: Terminal,
  layers: Layers,
  workflow: Workflow,
  database: Database,
}

function SkillGlyph({ kind }) {
  const props = { size: 14, strokeWidth: 1.9, 'aria-hidden': true }
  switch (kind) {
    case 'python':
      return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3c-3.5 0-4 1.5-4 3.2V9h5v1H6.5C4.5 10 3 11.4 3 14s1.5 4 3.5 4H8v-2.4C8 13.7 9.5 12 11.6 12h4.2c1.2 0 2.2-1 2.2-2.2V6.2C18 4.4 16.5 3 12 3Z" />
          <path d="M12 21c3.5 0 4-1.5 4-3.2V15h-5v-1h6.5c2 0 3.5-1.4 3.5-4s-1.5-4-3.5-4H16v2.4c0 1.9-1.5 3.6-3.6 3.6H8.2C7 12 6 13 6 14.2v3.6C6 19.6 7.5 21 12 21Z" />
          <circle cx="10" cy="6.2" r="0.8" fill="currentColor" stroke="none" />
          <circle cx="14" cy="17.8" r="0.8" fill="currentColor" stroke="none" />
        </svg>
      )
    case 'flutter':
      return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M14.5 3L5 12.5l3 3L20.5 3h-6Z" />
          <path d="M14.5 11.5L9.5 16.5l5 4.5h6l-5-4.5 5-5h-6Z" />
        </svg>
      )
    case 'kotlin':
      return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 4h16L12 12l8 8H4V4Z" />
        </svg>
      )
    case 'supabase':
      return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M13 3L4.5 13.5h7L11 21l8.5-10.5h-7L13 3Z" />
        </svg>
      )
    case 'bolt':
      return <Zap {...props} />
    case 'django':
      return <Terminal {...props} />
    case 'flask':
      return <FlaskConical {...props} />
    case 'ts':
    case 'js':
      return <Braces {...props} />
    case 'mobile':
      return <Smartphone {...props} />
    case 'react':
      return <Atom {...props} />
    case 'markup':
      return <FileCode2 {...props} />
    case 'database':
      return <Database {...props} />
    case 'browser':
      return <Globe {...props} />
    case 'shield':
      return <ShieldCheck {...props} />
    case 'webhook':
      return <Webhook {...props} />
    case 'box':
      return <Box {...props} />
    case 'git':
      return <GitBranch {...props} />
    case 'workflow':
      return <Workflow {...props} />
    default:
      return <Code2 {...props} />
  }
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

        <div className="skills-pillars">
          {groups.map((group, groupIdx) => {
            const CategoryIcon = CATEGORY_ICONS[group.iconKey] || Code2
            return (
              <article
                key={group.id}
                className="skill-pillar"
                data-seasonal-surface=""
                style={{ '--pillar-delay': `${groupIdx * 75}ms` }}
                onPointerMove={handleCardPointerMove}
              >
                <div className="skill-pillar-head">
                  <div className="skill-pillar-icon" aria-hidden="true">
                    <CategoryIcon size={18} strokeWidth={1.9} />
                  </div>
                  <div className="skill-pillar-titles">
                    <h3 className="skill-pillar-title">{group.title}</h3>
                    <p className="skill-pillar-sub">{group.subtitle}</p>
                  </div>
                  <span className="skill-pillar-count" aria-label={`${group.skills.length} skills`}>
                    {String(group.skills.length).padStart(2, '0')}
                  </span>
                </div>

                <ul className="skill-chips">
                  {group.skills.map((skill) => {
                    const glyph = resolveSkillGlyph(skill.name)
                    return (
                      <li key={skill.id} className="skill-chip-item">
                        <span className="skill-chip-glyph">
                          <SkillGlyph kind={glyph} />
                        </span>
                        <span className="skill-chip-label">{skill.name}</span>
                      </li>
                    )
                  })}
                </ul>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
