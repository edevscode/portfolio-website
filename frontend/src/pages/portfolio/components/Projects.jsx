import React, { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Play } from 'lucide-react'
import { safeHref } from '../../../utils/sanitize'
import {
  cloudinaryImage,
  cloudinaryVideoPoster,
  getProjectPreviewMedia,
  warmProjectMedia,
} from '../../../utils/media'
import { previewText } from '../../../utils/text'
import { conciseSummary } from '../../../utils/voiceGuide'
import { useReveal } from '../../../hooks/useReveal'
import './Projects.css'

// "local" projects are shown through screenshots and a write-up rather than a
// live link; to a client that is a case study.
const TYPE_BADGE_LABELS = {
  live:    'Web App',
  mobile:  'Mobile App',
  desktop: 'Desktop App',
  api:     'API',
  design:  'Design',
  local:   'Case Study',
}

const FILTER_LABELS = {
  live:    'Web Apps',
  mobile:  'Mobile',
  desktop: 'Desktop',
  api:     'API',
  design:  'Design',
  local:   'Case Studies',
}

const CARD_WIDTHS = [480, 720, 960, 1280]

// ── Project card ──────────────────────────────────────────────────────────────

function ProjectCard({ project, spotlight = false, eager = false, showFeaturedTag = false }) {
  const [isPortrait, setIsPortrait] = useState(false)
  const isLocal = project.project_type === 'local'
  const badgeLabel = TYPE_BADGE_LABELS[project.project_type] || 'Project'
  const detailPath = `/project/${project.slug || project.id}`
  const desc = previewText(project.description)
  const preview = getProjectPreviewMedia(project, {
    width: spotlight ? 960 : 720,
    widths: CARD_WIDTHS,
  })
  const backdropSrc = isPortrait && preview.type === 'image' && preview.rawUrl
    ? (preview.isVideoPoster
      ? cloudinaryVideoPoster(preview.rawUrl, { width: 80 })
      : cloudinaryImage(preview.rawUrl, { width: 80 }))
    : ''
  const thumbSizes = spotlight
    ? '(max-width: 900px) 100vw, 620px'
    : '(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 360px'

  const liveUrl = safeHref(project.url)
  const githubUrl = safeHref(project.github_url)
  const hasVideo = Array.isArray(project.video_items) && project.video_items.length > 0

  const handleWarm = () => warmProjectMedia(project)

  // Phone screenshots are much taller than the 16:10 frame; show them whole
  // over a blurred copy instead of cropping off most of the screen.
  const handleThumbLoad = (e) => {
    const { naturalWidth: w, naturalHeight: h } = e.currentTarget
    if (w && h) setIsPortrait(h > w * 1.05)
  }

  const voiceSummary = conciseSummary(desc, 165)
  const voiceText = `${showFeaturedTag ? 'Featured project: ' : ''}${project.title}, a ${badgeLabel.toLowerCase()}. ${voiceSummary}`

  return (
    <article
      className={`pcard${spotlight ? ' pcard--spotlight' : ''}`}
      data-seasonal-surface=""
      data-voice-id={`project-${project.slug || project.id}`}
      data-voice-title={project.title}
      data-voice-text={voiceText}
      onMouseEnter={handleWarm}
      onFocus={handleWarm}
    >
      {/* ── Unobstructed screenshot frame ── */}
      <Link
        to={detailPath}
        className="pcard-media-link"
        aria-label={`View ${project.title}`}
      >
        <div className={`pcard-media${isPortrait ? ' pcard-media--portrait' : ''}`}>
          {preview.type === 'image' && preview.src ? (
            <>
              {isPortrait && backdropSrc && (
                <img
                  src={backdropSrc}
                  alt=""
                  aria-hidden="true"
                  className="pcard-img-backdrop"
                  decoding="async"
                />
              )}
              <img
                src={preview.src}
                srcSet={preview.srcSet}
                sizes={preview.srcSet ? thumbSizes : undefined}
                alt={project.title}
                className="pcard-img"
                loading={eager ? 'eager' : 'lazy'}
                decoding="async"
                onLoad={handleThumbLoad}
              />
            </>
          ) : preview.type === 'video' && preview.src ? (
            <video
              src={preview.src}
              muted
              playsInline
              preload="metadata"
              className="pcard-img"
              aria-label={project.title}
            />
          ) : (
            <div
              className="pcard-placeholder"
              style={{ background: 'linear-gradient(135deg, color-mix(in srgb, var(--accent-color) 16%, var(--theme-surface)) 0%, color-mix(in srgb, var(--primary-color) 12%, var(--theme-surface)) 100%)' }}
            >
              <span className="pcard-placeholder-initial" style={{ color: 'var(--theme-accent-on-surface)' }}>
                {project.title.charAt(0).toUpperCase()}
              </span>
            </div>
          )}

          {hasVideo && (
            <span className="pcard-demo-pill" aria-label="Includes video demo">
              <Play size={10} fill="currentColor" aria-hidden="true" />
              <span>Demo</span>
            </span>
          )}

          <span className="pcard-media-cue" aria-hidden="true">
            <ArrowUpRight size={15} />
          </span>
        </div>
      </Link>

      {/* ── Editorial body below media ── */}
      <div className="pcard-body">
        <div className="pcard-meta">
          <span className="pcard-type-tag">{badgeLabel}</span>
          {showFeaturedTag && (
            <span className="pcard-featured-tag">Featured</span>
          )}
        </div>

        <h3 className="pcard-title">
          <Link to={detailPath} className="pcard-title-link">
            {project.title}
          </Link>
        </h3>

        {desc && (
          <p className="pcard-desc">{desc}</p>
        )}

        <div className="pcard-links">
          {liveUrl ? (
            <a
              href={liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="pcard-link pcard-link--primary"
              style={{ backgroundColor: 'var(--accent-color)', color: 'var(--theme-on-accent)' }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                <polyline points="15 3 21 3 21 9" />
                <line x1="10" y1="14" x2="21" y2="3" />
              </svg>
              Live Site
            </a>
          ) : (
            <Link
              to={detailPath}
              className="pcard-link pcard-link--primary"
              style={{ backgroundColor: 'var(--primary-color)', color: 'var(--theme-on-primary)' }}
            >
              {hasVideo ? (
                <>
                  <Play size={12} fill="currentColor" aria-hidden="true" />
                  <span>Watch demo</span>
                </>
              ) : (
                <>
                  <span>{isLocal ? 'Read case study' : 'View project'}</span>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12h14M12 5l7 7-7 7" />
                  </svg>
                </>
              )}
            </Link>
          )}
          {githubUrl && (
            <a
              href={githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="pcard-link pcard-link--github"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2z" />
              </svg>
              GitHub
            </a>
          )}
          {liveUrl && (
            <Link to={detailPath} className="pcard-link pcard-link--details">
              <span>{hasVideo ? 'Demo & details' : 'Details'}</span>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </Link>
          )}
        </div>
      </div>
    </article>
  )
}

// ── Main component ────────────────────────────────────────────────────────────

export default function Projects({ projects }) {
  const [activeFilter, setActiveFilter] = useState('all')
  const [revealRef, visible] = useReveal()

  const list = useMemo(() => (Array.isArray(projects) ? projects : []), [projects])

  const typeCounts = useMemo(() => {
    const map = new Map()
    for (const p of list) {
      const t = p.project_type || 'live'
      map.set(t, (map.get(t) || 0) + 1)
    }
    return Array.from(map.entries())
  }, [list])

  const effectiveFilter = useMemo(() => {
    if (activeFilter === 'all') return 'all'
    return typeCounts.some(([type]) => type === activeFilter) ? activeFilter : 'all'
  }, [activeFilter, typeCounts])

  const filtered = useMemo(() => {
    if (effectiveFilter === 'all') return list
    return list.filter((p) => (p.project_type || 'live') === effectiveFilter)
  }, [list, effectiveFilter])

  if (list.length === 0) return null

  // Spotlight logic: elevate featured project(s) when showing all and featured is a distinct subset (or single project)
  const featuredSubset = filtered.filter((p) => p.is_featured)
  const useSpotlight =
    effectiveFilter === 'all' &&
    ((featuredSubset.length >= 1 && featuredSubset.length < filtered.length) || filtered.length === 1)

  const spotlightProjects = useSpotlight
    ? (featuredSubset.length > 0 ? featuredSubset.slice(0, 3) : filtered.slice(0, 1))
    : []
  const spotlightIds = new Set(spotlightProjects.map((p) => p.id))
  const gridProjects = filtered.filter((p) => !spotlightIds.has(p.id))

  return (
    <section
      ref={revealRef}
      className={`projects pv-reveal${visible ? ' pv-reveal--visible' : ''}`}
      id="projects"
    >
      <div className="projects-inner">

        {/* Editorial header + filter pills */}
        <div className="projects-section-header">
          <div>
            <span className="pv-section-eyebrow projects-label">
              <span className="pv-section-eyebrow-num">02</span>
              <span>Work</span>
            </span>
            <h2 className="projects-title">Selected projects</h2>
          </div>

          {typeCounts.length > 1 && (
            <div className="projects-filters" role="group" aria-label="Filter projects by type">
              <button
                type="button"
                className={`projects-filter-btn${effectiveFilter === 'all' ? ' is-active' : ''}`}
                aria-pressed={effectiveFilter === 'all'}
                onClick={() => setActiveFilter('all')}
              >
                All <span className="projects-filter-count">{list.length}</span>
              </button>
              {typeCounts.map(([type, count]) => (
                <button
                  type="button"
                  key={type}
                  className={`projects-filter-btn${effectiveFilter === type ? ' is-active' : ''}`}
                  aria-pressed={effectiveFilter === type}
                  onClick={() => setActiveFilter(type)}
                >
                  {FILTER_LABELS[type] || TYPE_BADGE_LABELS[type] || type}
                  <span className="projects-filter-count">{count}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Featured spotlight cards */}
        {spotlightProjects.length > 0 && (
          <div className="projects-spotlight-list">
            {spotlightProjects.map((project, idx) => (
              <ProjectCard
                key={project.id}
                project={project}
                spotlight
                eager={idx < 2}
                showFeaturedTag={Boolean(project.is_featured && featuredSubset.length < filtered.length)}
              />
            ))}
          </div>
        )}

        {/* Standard project grid */}
        {gridProjects.length > 0 && (
          <div className="projects-grid">
            {gridProjects.map((project, idx) => (
              <ProjectCard
                key={project.id}
                project={project}
                eager={spotlightProjects.length === 0 && idx < 2}
                showFeaturedTag={Boolean(project.is_featured && featuredSubset.length < filtered.length)}
              />
            ))}
          </div>
        )}

      </div>
    </section>
  )
}
