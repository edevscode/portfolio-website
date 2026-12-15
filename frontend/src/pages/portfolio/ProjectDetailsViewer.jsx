import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Maximize2,
  Mail,
  Play,
} from 'lucide-react'
import { apiService } from '../../services/apiService'
import { cache, CACHE_KEYS, CACHE_TTL } from '../../services/cache'
import { safeHref } from '../../utils/sanitize'
import { splitProjectDescription } from '../../utils/text'
import {
  cloudinaryImage,
  cloudinarySrcSet,
  cloudinaryVideo,
  cloudinaryVideoPoster,
  getProjectPreviewMedia,
  preloadImage,
  resolveMediaUrl,
  warmProjectMedia,
  PROJECT_COVER_WIDTHS,
  PROJECT_COVER_SIZES,
  LIGHTBOX_WIDTHS,
  LIGHTBOX_SIZES,
} from '../../utils/media'
import { useTheme } from '../../context/ThemeContext'
import { useSeasonContext } from '../../context/useSeasonContext'
import SeasonalLayer, { SeasonalEffectsToggle } from '../../features/seasonal/components/SeasonalLayer'
import Footer from './components/Footer'
import Prose from '../../components/Prose'
import './ProjectDetailsViewer.css'

const TYPE_LABELS = {
  live:    'Web Application',
  mobile:  'Mobile App',
  desktop: 'Desktop App',
  api:     'API & Backend',
  design:  'UI/UX Design',
  local:   'Case Study',
}

const normalizeMediaUrl = resolveMediaUrl

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

function warmLightboxImage(src) {
  if (!src) return
  preloadImage(cloudinaryImage(src, { width: 1800 }), {
    srcSet: cloudinarySrcSet(src, LIGHTBOX_WIDTHS),
    sizes: LIGHTBOX_SIZES,
  })
}

function warmStageSlide(slide) {
  if (!slide?.src) return
  if (slide.type === 'video') {
    const poster = cloudinaryVideoPoster(slide.src, { width: 960 })
    if (poster) preloadImage(poster)
    return
  }
  preloadImage(cloudinaryImage(slide.src, { width: 1280 }), {
    srcSet: cloudinarySrcSet(slide.src, PROJECT_COVER_WIDTHS),
    sizes: PROJECT_COVER_SIZES,
  })
}

function OptimizedVideo({ src, playSignal = 0 }) {
  const optimizedSrc = useMemo(() => cloudinaryVideo(src, { width: 1280 }), [src])
  const poster = useMemo(() => cloudinaryVideoPoster(src, { width: 960 }), [src])
  const [useRaw, setUseRaw] = useState(false)
  const videoRef = useRef(null)
  const playRequestedRef = useRef(playSignal > 0)

  const activeSrc = useRaw || !optimizedSrc ? src : optimizedSrc

  useEffect(() => {
    if (playSignal > 0) {
      playRequestedRef.current = true
      if (videoRef.current) {
        videoRef.current.play().catch(() => {})
      }
    }
  }, [playSignal])

  useEffect(() => {
    if (useRaw && playRequestedRef.current && videoRef.current) {
      videoRef.current.play().catch(() => {})
    }
  }, [useRaw])

  const handlePlay = () => {
    playRequestedRef.current = true
  }

  const handleError = () => {
    // Cloudinary synchronous transforms can reject very large uploads (~40MB+);
    // fall back cleanly to the raw original URL so playback never breaks.
    if (!useRaw && optimizedSrc && optimizedSrc !== src) {
      setUseRaw(true)
    }
  }

  return (
    <video
      ref={videoRef}
      key={activeSrc}
      src={activeSrc}
      poster={poster || undefined}
      controls
      playsInline
      preload={playSignal > 0 ? 'auto' : (poster ? 'none' : 'metadata')}
      onPlay={handlePlay}
      onError={handleError}
      className="pd-stage-video"
    />
  )
}

function ProjectSkeleton() {
  return (
    <div className="pd-skeleton" aria-busy="true" aria-label="Loading project">
      <div className="pd-skel-nav">
        <div className="pd-skel-bar pd-skel-back" />
      </div>
      <div className="pd-skel-main">
        <div className="pd-skel-showcase">
          <div className="pd-skel-stage-col">
            <div className="pd-skel-cover" />
            <div className="pd-skel-thumbs">
              <div className="pd-skel-bar pd-skel-thumb" />
              <div className="pd-skel-bar pd-skel-thumb" />
              <div className="pd-skel-bar pd-skel-thumb" />
            </div>
          </div>
          <div className="pd-skel-info-col">
            <div className="pd-skel-bar pd-skel-tag" />
            <div className="pd-skel-bar pd-skel-title" />
            <div className="pd-skel-bar pd-skel-line" />
            <div className="pd-skel-bar pd-skel-line pd-skel-line--short" />
            <div className="pd-skel-actions">
              <div className="pd-skel-bar pd-skel-pill" />
              <div className="pd-skel-bar pd-skel-pill" />
            </div>
          </div>
        </div>
        <div className="pd-skel-body" />
      </div>
    </div>
  )
}

// ── Lightbox ──────────────────────────────────────────────────────────────────

function LightboxStage({ image, onClose, onPrev, onNext, idx, total }) {
  const [zoom, setZoom] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const [dragStartOffset, setDragStartOffset] = useState({ x: 0, y: 0 })

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft') onPrev()
      if (e.key === 'ArrowRight') onNext()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose, onPrev, onNext])

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [])

  const handleWheel = (e) => {
    e.preventDefault()
    const next = clamp(zoom + (e.deltaY > 0 ? -0.12 : 0.12), 1, 4)
    if (next === 1) setOffset({ x: 0, y: 0 })
    setZoom(next)
  }

  const handlePointerDown = (e) => {
    if (zoom <= 1) return
    setDragging(true)
    setDragStart({ x: e.clientX, y: e.clientY })
    setDragStartOffset(offset)
  }

  const handlePointerMove = (e) => {
    if (!dragging) return
    setOffset({ x: dragStartOffset.x + e.clientX - dragStart.x, y: dragStartOffset.y + e.clientY - dragStart.y })
  }

  const stopDragging = () => setDragging(false)

  const handleStageClick = (e) => {
    e.stopPropagation()
    if (Math.abs(e.clientX - dragStart.x) > 5 || Math.abs(e.clientY - dragStart.y) > 5) return
    if (zoom > 1) { setZoom(1); setOffset({ x: 0, y: 0 }) } else setZoom(2.5)
  }

  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label="Image viewer" onClick={onClose}>
      {total > 1 && <div className="lightbox-counter">{idx + 1} / {total}</div>}

      <button type="button" className="lightbox-close" onClick={onClose} aria-label="Close">×</button>

      {idx > 0 && (
        <button
          type="button"
          className="lightbox-nav lightbox-nav--prev"
          onClick={(e) => { e.stopPropagation(); onPrev() }}
          aria-label="Previous image"
        >
          ‹
        </button>
      )}

      {idx < total - 1 && (
        <button
          type="button"
          className="lightbox-nav lightbox-nav--next"
          onClick={(e) => { e.stopPropagation(); onNext() }}
          aria-label="Next image"
        >
          ›
        </button>
      )}

      <div
        className={`lightbox-stage${dragging ? ' is-dragging' : ''}`}
        style={{ cursor: zoom > 1 ? (dragging ? 'grabbing' : 'grab') : 'zoom-in' }}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={stopDragging}
        onPointerCancel={stopDragging}
        onPointerLeave={stopDragging}
        onClick={handleStageClick}
      >
        <img
          src={cloudinaryImage(image.src, { width: 1800 })}
          srcSet={cloudinarySrcSet(image.src, LIGHTBOX_WIDTHS)}
          sizes={LIGHTBOX_SIZES}
          alt={image.alt || 'Project image'}
          className="lightbox-img"
          decoding="async"
          style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})` }}
        />
      </div>

      <div className="lightbox-hud">
        <span>{Math.round(zoom * 100)}%</span>
        <span>scroll to zoom · drag to pan{total > 1 ? ' · ← → to navigate' : ''}</span>
      </div>

      {image.caption && (
        <div className="lightbox-caption">{image.caption}</div>
      )}
    </div>
  )
}

function Lightbox({ items, idx, onClose, onPrev, onNext }) {
  useEffect(() => {
    if (idx === null) return
    if (items[idx + 1]?.src) warmLightboxImage(items[idx + 1].src)
    if (items[idx - 1]?.src) warmLightboxImage(items[idx - 1].src)
  }, [items, idx])

  if (idx === null || !items[idx]) return null
  return (
    <LightboxStage
      key={idx}
      image={items[idx]}
      idx={idx}
      total={items.length}
      onClose={onClose}
      onPrev={onPrev}
      onNext={onNext}
    />
  )
}

// ── Main component ─────────────────────────────────────────────────────────────

export default function ProjectDetailsViewer() {
  const { slug } = useParams()
  const navigate = useNavigate()

  const [project, setProject] = useState(null)
  const [portfolio, setPortfolio] = useState(null)
  const [loading, setLoading] = useState(true)

  const { theme, refreshTheme } = useTheme()
  const { config: seasonConfig } = useSeasonContext()
  const refreshThemeRef = useRef(refreshTheme)

  useEffect(() => {
    refreshThemeRef.current = refreshTheme
  }, [refreshTheme])

  const [lightboxIdx, setLightboxIdx] = useState(null)
  const [selection, setSelection] = useState({ slug: null, index: 0, playNonce: 0 })
  const [portraitSrcs, setPortraitSrcs] = useState(() => new Set())
  const stageRef = useRef(null)

  const colors = theme ? {
    primary: theme.primary_color || seasonConfig?.colors?.primary || '#1a472a',
    background: theme.background_color || seasonConfig?.colors?.background || 'white',
    text: theme.text_color || seasonConfig?.colors?.text || 'black',
    secondary: theme.secondary_color || seasonConfig?.colors?.secondary || '#e8f4f8',
    accent: theme.accent_color || seasonConfig?.colors?.accent || '#4da6ff'
  } : {
    primary: seasonConfig?.colors?.primary || '#1a472a',
    background: seasonConfig?.colors?.background || 'white',
    text: seasonConfig?.colors?.text || 'black',
    secondary: seasonConfig?.colors?.secondary || '#e8f4f8',
    accent: seasonConfig?.colors?.accent || '#4da6ff'
  }

  const loadData = useCallback(async () => {
    const slugStr = String(slug)
    const cachedProject = cache.get(CACHE_KEYS.project(slugStr))
    const cachedPortfolio = cache.get(CACHE_KEYS.portfolio)

    if (cachedProject) {
      setProject(cachedProject)
      setLoading(false)
      if (cachedPortfolio) setPortfolio(cachedPortfolio)
      apiService.getProject(slugStr).then(res => { cache.set(CACHE_KEYS.project(slugStr), res.data, CACHE_TTL.project); setProject(res.data) }).catch(() => {})
      apiService.getPortfolio().then(res => { cache.set(CACHE_KEYS.portfolio, res.data, CACHE_TTL.portfolio); setPortfolio(res.data) }).catch(() => {})
      return
    }

    try {
      setLoading(true)
      const [projectRes, portfolioRes] = await Promise.all([
        apiService.getProject(slugStr),
        cachedPortfolio ? Promise.resolve({ data: cachedPortfolio }) : apiService.getPortfolio(),
      ])
      cache.set(CACHE_KEYS.project(slugStr), projectRes.data, CACHE_TTL.project)
      if (!cachedPortfolio) cache.set(CACHE_KEYS.portfolio, portfolioRes.data, CACHE_TTL.portfolio)
      setProject(projectRes.data)
      setPortfolio(portfolioRes.data)
    } catch {
      navigate('/')
    } finally {
      setLoading(false)
    }
  }, [slug, navigate])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
    loadData()
  }, [loadData])

  // Silently re-fetch when Admin saves in another tab or when TTL expires while tab was inactive
  useEffect(() => {
    let cancelled = false
    const slugStr = String(slug)

    const silentRefresh = ({ includeTheme = false } = {}) => {
      apiService.getProject(slugStr)
        .then(res => {
          if (cancelled) return
          cache.set(CACHE_KEYS.project(slugStr), res.data, CACHE_TTL.project)
          setProject(res.data)
        })
        .catch(() => {})
      apiService.getPortfolio()
        .then(res => {
          if (cancelled) return
          cache.set(CACHE_KEYS.portfolio, res.data, CACHE_TTL.portfolio)
          setPortfolio(res.data)
        })
        .catch(() => {})
      if (includeTheme) refreshThemeRef.current?.()
    }

    const unsubscribe = cache.subscribe(({ keys }) => {
      if (
        keys === null ||
        keys.includes(CACHE_KEYS.portfolio) ||
        keys.includes(CACHE_KEYS.project(slugStr))
      ) {
        silentRefresh({ includeTheme: true })
      }
    })

    const onVisible = () => {
      if (
        !document.hidden &&
        (!cache.has(CACHE_KEYS.project(slugStr)) || !cache.has(CACHE_KEYS.portfolio))
      ) {
        silentRefresh({ includeTheme: true })
      }
    }

    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelled = true
      unsubscribe()
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [slug])

  // Unified showcase slides: cover first (matches the clicked card for instant visual continuity),
  // followed by deduplicated gallery screenshots, then demo videos.
  const slides = useMemo(() => {
    if (!project) return []
    const arr = []
    const seenImages = new Set()

    const cover = normalizeMediaUrl(project.thumbnail)
    const rawImages = []

    if (Array.isArray(project.image_items) && project.image_items.length > 0) {
      project.image_items
        .slice()
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        .forEach((it) => {
          const src = normalizeMediaUrl(it.image)
          if (src) rawImages.push({ src, caption: it.caption || '', type: 'image' })
        })
    } else if (Array.isArray(project.images) && project.images.length > 0) {
      project.images.forEach((raw) => {
        const src = normalizeMediaUrl(raw)
        if (src) rawImages.push({ src, caption: '', type: 'image' })
      })
    }

    if (cover) {
      const matchingGallery = rawImages.find((it) => it.src === cover)
      arr.push({
        src: cover,
        caption: matchingGallery?.caption || '',
        alt: project.title || 'Project preview',
        type: 'image',
        isCover: true,
      })
      seenImages.add(cover)
    }

    rawImages.forEach((it) => {
      if (seenImages.has(it.src)) return
      seenImages.add(it.src)
      arr.push({ ...it, alt: it.caption || project.title || 'Project screenshot' })
    })

    if (Array.isArray(project.video_items) && project.video_items.length > 0) {
      project.video_items
        .slice()
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        .forEach((it) => {
          const src = normalizeMediaUrl(it.video)
          if (src) {
            arr.push({
              src,
              caption: it.caption || '',
              alt: it.caption || `${project.title || 'Project'} demo video`,
              type: 'video',
            })
          }
        })
    }

    return arr
  }, [project])

  const slugStr = String(slug)
  const activeIdx = selection.slug === slugStr
    ? clamp(selection.index, 0, Math.max(0, slides.length - 1))
    : 0
  const videoPlaySignal = selection.slug === slugStr ? selection.playNonce : 0
  const activeSlide = slides[activeIdx] || null

  const selectSlide = useCallback((index, { playVideo = false } = {}) => {
    setSelection((prev) => ({
      slug: slugStr,
      index,
      playNonce: playVideo ? ((prev.slug === slugStr ? prev.playNonce : 0) + 1) : 0,
    }))
  }, [slugStr])

  const stepSlide = useCallback((delta) => {
    if (slides.length <= 1) return
    const nextIdx = (activeIdx + delta + slides.length) % slides.length
    setSelection({ slug: slugStr, index: nextIdx, playNonce: 0 })
  }, [activeIdx, slides.length, slugStr])

  // Warm adjacent slides so clicking next/prev or thumbnails feels instant
  useEffect(() => {
    if (slides.length <= 1) return
    const nextSlide = slides[(activeIdx + 1) % slides.length]
    const prevSlide = slides[(activeIdx - 1 + slides.length) % slides.length]
    if (nextSlide) warmStageSlide(nextSlide)
    if (prevSlide) warmStageSlide(prevSlide)
  }, [slides, activeIdx])

  const lightboxImages = useMemo(
    () => slides.filter((s) => s.type === 'image'),
    [slides]
  )

  const openLightbox = useCallback((src) => {
    const idx = lightboxImages.findIndex((it) => it.src === src)
    if (idx !== -1) setLightboxIdx(idx)
  }, [lightboxImages])

  const closeLightbox = useCallback(() => setLightboxIdx(null), [])
  const prevImage = useCallback(() => setLightboxIdx((i) => Math.max(0, i - 1)), [])
  const nextImage = useCallback(() => setLightboxIdx((i) => Math.min(lightboxImages.length - 1, i + 1)), [lightboxImages.length])

  const firstVideoIndex = useMemo(
    () => slides.findIndex((s) => s.type === 'video'),
    [slides]
  )

  const handleWatchDemo = useCallback(() => {
    if (firstVideoIndex === -1) return
    selectSlide(firstVideoIndex, { playVideo: true })
    stageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [firstVideoIndex, selectSlide])

  const handleStageImgLoad = useCallback((src, e) => {
    const { naturalWidth: w, naturalHeight: h } = e.currentTarget
    if (w && h && h > w * 1.05) {
      setPortraitSrcs((prev) => {
        if (prev.has(src)) return prev
        const next = new Set(prev)
        next.add(src)
        return next
      })
    }
  }, [])

  const brandName = portfolio?.about?.hero_name?.trim() || 'Eron Dave Geronimo'
  const contactEmail = portfolio?.about?.email?.trim() || ''

  const availableSections = useMemo(() => {
    const secs = [{ id: 'hero', label: 'Home' }]
    const hasVisibleServices = !portfolio || !Array.isArray(portfolio.services)
      || portfolio.services.some((s) => s && s.is_visible !== false)
    if (hasVisibleServices) secs.push({ id: 'services', label: 'Services' })
    if (!portfolio || portfolio?.projects?.length) secs.push({ id: 'projects', label: 'Work' })
    if (!portfolio || portfolio?.experiences?.length) secs.push({ id: 'experience', label: 'Experience' })
    secs.push({ id: 'about', label: 'About' })
    if (!portfolio || portfolio?.skills?.length) secs.push({ id: 'skills', label: 'Skills' })
    if (!portfolio || portfolio?.certificates?.length) secs.push({ id: 'certificates', label: 'Certificates' })
    secs.push({ id: 'contact', label: 'Contact' })
    return secs
  }, [portfolio])

  const { prevProject, nextProject } = useMemo(() => {
    const all = portfolio?.projects || []
    if (!project || all.length < 2) return { prevProject: null, nextProject: null }
    const currentIdx = all.findIndex((p) => String(p.slug || p.id) === String(project.slug || project.id))
    if (currentIdx === -1) return { prevProject: null, nextProject: null }
    return {
      prevProject: currentIdx > 0 ? all[currentIdx - 1] : null,
      nextProject: currentIdx < all.length - 1 ? all[currentIdx + 1] : null,
    }
  }, [portfolio?.projects, project])

  const { summary: summaryContent, remainder: remainderContent } = useMemo(
    () => splitProjectDescription(project?.description),
    [project?.description]
  )

  useEffect(() => {
    if (!project?.title) return
    document.title = `${project.title} — ${brandName}`
  }, [project?.title, brandName])

  if (loading) {
    return <ProjectSkeleton />
  }

  if (!project) return null

  const imgCount = slides.filter((it) => it.type === 'image').length
  const vidCount = slides.filter((it) => it.type === 'video').length
  const liveUrl = safeHref(project.url)
  const githubUrl = safeHref(project.github_url)
  const typeLabel = TYPE_LABELS[project.project_type] || 'Project'
  const isCurrentPortrait = Boolean(activeSlide?.type === 'image' && portraitSrcs.has(activeSlide.src))

  // Build concise, factual proof specs for the Decision Panel
  const proofSpecs = []
  if (imgCount > 0) proofSpecs.push(`${imgCount} screenshot${imgCount !== 1 ? 's' : ''}`)
  if (vidCount > 0) proofSpecs.push(`${vidCount} video demo${vidCount !== 1 ? 's' : ''}`)
  if (liveUrl) proofSpecs.push('Live site')
  if (githubUrl) proofSpecs.push('Source code')

  const handleGalleryKeyDown = (e) => {
    if (slides.length <= 1) return
    if (e.key === 'ArrowLeft') {
      e.preventDefault()
      stepSlide(-1)
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      stepSlide(1)
    }
  }

  return (
    <div className="project-details-page portfolio-root" style={{ backgroundColor: 'var(--theme-bg)', color: 'var(--theme-text)' }}>
      {/* Nothing drifts in front of the case study itself */}
      <SeasonalLayer themeColors={colors} depth={false} />

      <Lightbox
        items={lightboxImages}
        idx={lightboxIdx}
        onClose={closeLightbox}
        onPrev={prevImage}
        onNext={nextImage}
      />

      {/* Sticky Breadcrumb Nav */}
      <nav className="project-details-nav" aria-label="Project navigation">
        <div className="project-details-nav-inner">
          <Link to="/#projects" className="back-btn">
            <ArrowLeft size={16} aria-hidden="true" />
            <span>All work</span>
          </Link>
          <div className="pd-breadcrumb" aria-hidden="true">
            <span>{brandName}</span>
            <span className="pd-breadcrumb-sep">/</span>
            <span className="pd-breadcrumb-current">{project.title}</span>
          </div>
        </div>
      </nav>

      <main className="project-details-main container">

        {/* ── Above-the-Fold Product Showcase (Visual Stage + Sticky Decision Panel) ── */}
        <section className={`pd-showcase${slides.length === 0 ? ' pd-showcase--no-media' : ''}`}>

          {/* Left Column: Interactive Media Stage + Thumbnail Filmstrip */}
          {slides.length > 0 && activeSlide && (
            <div
              className="pd-gallery-col"
              ref={stageRef}
              onKeyDown={handleGalleryKeyDown}
            >
              <div
                className={[
                  'pd-stage',
                  activeSlide.type === 'video' ? 'pd-stage--video' : 'pd-stage--image',
                  isCurrentPortrait ? 'pd-stage--portrait' : '',
                ].filter(Boolean).join(' ')}
                data-seasonal-surface=""
              >
                {activeSlide.type === 'video' ? (
                  <OptimizedVideo
                    key={activeSlide.src}
                    src={activeSlide.src}
                    playSignal={videoPlaySignal}
                  />
                ) : (
                  <button
                    type="button"
                    className="pd-stage-img-btn"
                    onClick={() => openLightbox(activeSlide.src)}
                    onMouseEnter={() => warmLightboxImage(activeSlide.src)}
                    onFocus={() => warmLightboxImage(activeSlide.src)}
                    aria-label={`Inspect ${activeSlide.caption || project.title} fullscreen`}
                  >
                    {isCurrentPortrait && (
                      <img
                        src={cloudinaryImage(activeSlide.src, { width: 80 })}
                        alt=""
                        aria-hidden="true"
                        className="pd-stage-backdrop"
                        decoding="async"
                      />
                    )}
                    <img
                      key={activeSlide.src}
                      src={cloudinaryImage(activeSlide.src, { width: 1280 })}
                      srcSet={cloudinarySrcSet(activeSlide.src, PROJECT_COVER_WIDTHS)}
                      sizes={PROJECT_COVER_SIZES}
                      alt={activeSlide.alt || project.title}
                      className="pd-stage-img"
                      loading="eager"
                      fetchPriority={activeIdx === 0 ? 'high' : undefined}
                      decoding="async"
                      onLoad={(e) => handleStageImgLoad(activeSlide.src, e)}
                    />
                    <span className="pd-stage-zoom" aria-hidden="true">
                      <Maximize2 size={14} />
                      <span>Zoom</span>
                    </span>
                  </button>
                )}

                {slides.length > 1 && (
                  <>
                    <div className="pd-stage-counter" aria-live="polite">
                      {activeIdx + 1} / {slides.length}
                    </div>
                    <button
                      type="button"
                      className="pd-stage-arrow pd-stage-arrow--prev"
                      onClick={() => stepSlide(-1)}
                      aria-label="Previous media"
                    >
                      <ChevronLeft size={18} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="pd-stage-arrow pd-stage-arrow--next"
                      onClick={() => stepSlide(1)}
                      aria-label="Next media"
                    >
                      <ChevronRight size={18} aria-hidden="true" />
                    </button>
                  </>
                )}
              </div>

              {/* Clean caption & inspect strip below stage (never obscures video controls) */}
              <div className="pd-stage-bar">
                <p className="pd-stage-caption">
                  {activeSlide.caption || (
                    activeSlide.type === 'video'
                      ? 'Interactive demo recording'
                      : activeSlide.isCover
                        ? 'Project preview'
                        : `Screenshot ${activeIdx + 1} of ${slides.length}`
                  )}
                </p>
                {activeSlide.type === 'image' && (
                  <button
                    type="button"
                    className="pd-stage-fullscreen-link"
                    onClick={() => openLightbox(activeSlide.src)}
                    onMouseEnter={() => warmLightboxImage(activeSlide.src)}
                  >
                    <Maximize2 size={13} aria-hidden="true" />
                    <span>Fullscreen</span>
                  </button>
                )}
              </div>

              {/* Horizontal Thumbnail Filmstrip */}
              {slides.length > 1 && (
                <div className="pd-filmstrip" role="tablist" aria-label="Project media gallery">
                  {slides.map((slide, idx) => {
                    const isSelected = idx === activeIdx
                    const thumbUrl = slide.type === 'video'
                      ? cloudinaryVideoPoster(slide.src, { width: 240 })
                      : cloudinaryImage(slide.src, { width: 240, height: 160, crop: 'fill' })

                    const videoThumbLabel = slide.type === 'video'
                      ? (slide.caption
                        ? slide.caption.replace(/\s+(?:system\s+)?demo(?:nstration)?$/i, '').trim() || 'Demo'
                        : 'Demo')
                      : ''

                    return (
                      <button
                        key={`${slide.type}-${slide.src}-${idx}`}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        aria-label={
                          slide.type === 'video'
                            ? `Play demo video${slide.caption ? `: ${slide.caption}` : ''}`
                            : `Show screenshot ${idx + 1}${slide.caption ? `: ${slide.caption}` : ''}`
                        }
                        className={`pd-thumb${isSelected ? ' is-active' : ''}${slide.type === 'video' ? ' pd-thumb--video' : ''}`}
                        onClick={() => selectSlide(idx, { playVideo: false })}
                        onMouseEnter={() => warmStageSlide(slide)}
                        onFocus={() => warmStageSlide(slide)}
                      >
                        {thumbUrl ? (
                          <img
                            src={thumbUrl}
                            alt=""
                            className="pd-thumb-img"
                            loading="lazy"
                            decoding="async"
                          />
                        ) : (
                          <span className="pd-thumb-fallback" aria-hidden="true">
                            <Play size={16} fill="currentColor" />
                          </span>
                        )}
                        {slide.type === 'video' && (
                          <span className="pd-thumb-play" aria-hidden="true">
                            <Play size={10} fill="currentColor" />
                            <span className="pd-thumb-play-label">{videoThumbLabel}</span>
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {/* Right Column: Sticky Decision Panel */}
          <aside className="pd-info-col">
            <div className="pd-hero-meta">
              <span className="pd-type-pill">{typeLabel}</span>
              {project.is_featured && (
                <span className="pd-featured-pill">Featured</span>
              )}
            </div>

            <h1 className="pd-title">{project.title}</h1>

            {summaryContent && (
              <Prose className="pd-summary">{summaryContent}</Prose>
            )}

            {proofSpecs.length > 0 && (
              <div className="pd-specs" aria-label="Project highlights">
                {proofSpecs.map((spec, i) => (
                  <React.Fragment key={spec}>
                    {i > 0 && <span className="pd-spec-dot" aria-hidden="true">·</span>}
                    <span className="pd-spec-item">{spec}</span>
                  </React.Fragment>
                ))}
              </div>
            )}

            {/* Clear Action Hierarchy: 1 Primary CTA + Calm Secondary Actions */}
            <div className="pd-actions">
              {liveUrl ? (
                <a
                  href={liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pd-btn pd-btn--primary"
                >
                  <span>Visit Live Site</span>
                  <ExternalLink size={15} aria-hidden="true" />
                </a>
              ) : firstVideoIndex !== -1 ? (
                <button
                  type="button"
                  className="pd-btn pd-btn--primary"
                  onClick={handleWatchDemo}
                >
                  <Play size={15} fill="currentColor" aria-hidden="true" />
                  <span>Watch Demo Video</span>
                </button>
              ) : githubUrl ? (
                <a
                  href={githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pd-btn pd-btn--primary"
                >
                  <span>View Source Code</span>
                  <ExternalLink size={15} aria-hidden="true" />
                </a>
              ) : activeSlide?.type === 'image' ? (
                <button
                  type="button"
                  className="pd-btn pd-btn--primary"
                  onClick={() => openLightbox(activeSlide.src)}
                  onMouseEnter={() => warmLightboxImage(activeSlide.src)}
                >
                  <Maximize2 size={15} aria-hidden="true" />
                  <span>{imgCount > 1 ? 'Inspect Screenshots' : 'Inspect Preview'}</span>
                </button>
              ) : null}

              <div className="pd-actions-secondary">
                {liveUrl && firstVideoIndex !== -1 && (
                  <button
                    type="button"
                    className="pd-btn pd-btn--outline"
                    onClick={handleWatchDemo}
                  >
                    <Play size={14} fill="currentColor" aria-hidden="true" />
                    <span>Watch Demo</span>
                  </button>
                )}

                {githubUrl && (liveUrl || firstVideoIndex !== -1) && (
                  <a
                    href={githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pd-btn pd-btn--outline"
                  >
                    <span>Source Code</span>
                    <ExternalLink size={14} aria-hidden="true" />
                  </a>
                )}

                {remainderContent && (
                  <a href="#pd-overview" className="pd-btn pd-btn--ghost">
                    <span>More details</span>
                  </a>
                )}
              </div>
            </div>

            <div className="pd-inquire-row">
              <span>Need something similar?</span>
              <Link to="/#contact" className="pd-inquire-link">
                <span>Let&apos;s talk</span>
                <ArrowRight size={13} aria-hidden="true" />
              </Link>
            </div>
          </aside>
        </section>

        {/* ── Additional Project Details (only shown when description has more beyond the intro) ── */}
        {remainderContent && (
          <section id="pd-overview" className="project-details-description">
            <div className="pd-section-tag">Project Details</div>
            <Prose style={{ color: 'var(--theme-surface-text)' }}>{remainderContent}</Prose>
          </section>
        )}

        {/* ── Call to action ── */}
        <section className="pd-cta" aria-labelledby="pd-cta-title">
          <div className="pd-cta-copy">
            <h2 id="pd-cta-title">Need something similar built?</h2>
            <p>
              Share what you&apos;re trying to build or automate — I&apos;ll get back to you
              with a clear, practical plan.
            </p>
          </div>
          <div className="pd-cta-actions">
            <Link to="/#contact" className="pill-btn pill-btn--accent pd-cta-btn">
              <span>Start a project</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
            {contactEmail && (
              <a href={`mailto:${contactEmail}`} className="pd-cta-email">
                <Mail size={15} aria-hidden="true" />
                <span>{contactEmail}</span>
              </a>
            )}
          </div>
        </section>

        {/* ── Visual Previous / Next Project Switcher ── */}
        {(prevProject || nextProject) && (() => {
          const prevThumb = prevProject ? getProjectPreviewMedia(prevProject, { width: 180, height: 120, crop: 'fill' }) : null
          const nextThumb = nextProject ? getProjectPreviewMedia(nextProject, { width: 180, height: 120, crop: 'fill' }) : null
          return (
            <nav className="pd-more-projects" aria-label="More projects">
              {prevProject ? (
                <Link
                  to={`/project/${prevProject.slug || prevProject.id}`}
                  className="pd-more-card"
                  onMouseEnter={() => warmProjectMedia(prevProject)}
                  onFocus={() => warmProjectMedia(prevProject)}
                >
                  {prevThumb?.type === 'image' && prevThumb.src ? (
                    <img
                      src={prevThumb.src}
                      alt=""
                      className="pd-more-thumb"
                      loading="lazy"
                      decoding="async"
                    />
                  ) : prevThumb?.type === 'video' && prevThumb.src ? (
                    <video
                      src={prevThumb.src}
                      muted
                      playsInline
                      preload="metadata"
                      className="pd-more-thumb"
                    />
                  ) : null}
                  <div className="pd-more-copy">
                    <span className="pd-more-dir">
                      <ArrowLeft size={13} aria-hidden="true" /> Previous Project
                    </span>
                    <span className="pd-more-title">{prevProject.title}</span>
                    <span className="pd-more-type">{TYPE_LABELS[prevProject.project_type] || 'Project'}</span>
                  </div>
                </Link>
              ) : <div />}

              {nextProject && (
                <Link
                  to={`/project/${nextProject.slug || nextProject.id}`}
                  className="pd-more-card pd-more-card--next"
                  onMouseEnter={() => warmProjectMedia(nextProject)}
                  onFocus={() => warmProjectMedia(nextProject)}
                >
                  <div className="pd-more-copy">
                    <span className="pd-more-dir">
                      Next Project <ArrowRight size={13} aria-hidden="true" />
                    </span>
                    <span className="pd-more-title">{nextProject.title}</span>
                    <span className="pd-more-type">{TYPE_LABELS[nextProject.project_type] || 'Project'}</span>
                  </div>
                  {nextThumb?.type === 'image' && nextThumb.src ? (
                    <img
                      src={nextThumb.src}
                      alt=""
                      className="pd-more-thumb"
                      loading="lazy"
                      decoding="async"
                    />
                  ) : nextThumb?.type === 'video' && nextThumb.src ? (
                    <video
                      src={nextThumb.src}
                      muted
                      playsInline
                      preload="metadata"
                      className="pd-more-thumb"
                    />
                  ) : null}
                </Link>
              )}
            </nav>
          )
        })()}
      </main>

      <Footer socialLinks={portfolio?.social_links} brandName={brandName} sections={availableSections} />
      <SeasonalEffectsToggle />
    </div>
  )
}
