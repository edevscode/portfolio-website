import React, { Suspense, lazy, useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { useLocation } from 'react-router-dom'
import { apiService, API_BASE_URL } from '../../services/apiService'
import { cache, CACHE_KEYS, CACHE_TTL } from '../../services/cache'
import { useTheme } from '../../context/ThemeContext'
import { useSeasonContext } from '../../context/useSeasonContext'
import SeasonalLayer, { SeasonalEffectsToggle } from '../../features/seasonal/components/SeasonalLayer'
import Navigation from './components/Navigation'
import Hero from './components/Hero'
import Services from './components/Services'
import About from './components/About'
import Projects from './components/Projects'
import Skills from './components/Skills'
import Experience from './components/Experience'
import Certificates from './components/Certificates'
import Contact from './components/Contact'
import Footer from './components/Footer'
import VoiceGuide from './components/VoiceGuide'
import { formatRole } from '../../utils/text'
import { DEFAULT_SERVICES } from '../../utils/serviceIcons'
import { warmProjectMedia } from '../../utils/media'
import './PortfolioViewer.css'
import '../../features/seasonal/styles/seasonal.css'
import '../../features/seasonal/styles/seasonal-decorations.css'

const ResumeViewer = lazy(() => import('./components/ResumeViewer'))

function PortfolioSkeleton() {
  return (
    <div className="pv-skeleton" aria-busy="true" aria-label="Loading portfolio">
      <div className="pv-skel-nav">
        <div className="pv-skel-nav-inner">
          <div className="pv-skel-bar pv-skel-logo" />
          <div className="pv-skel-nav-links">
            <div className="pv-skel-bar pv-skel-link" />
            <div className="pv-skel-bar pv-skel-link" />
            <div className="pv-skel-bar pv-skel-link" />
            <div className="pv-skel-bar pv-skel-link" />
          </div>
        </div>
      </div>
      <div className="pv-skel-hero">
        <div className="pv-skel-copy">
          <div className="pv-skel-bar pv-skel-eyebrow" />
          <div className="pv-skel-bar pv-skel-h1" />
          <div className="pv-skel-bar pv-skel-h1 pv-skel-h1--short" />
          <div className="pv-skel-bar pv-skel-role" />
          <div className="pv-skel-bar pv-skel-line" />
          <div className="pv-skel-bar pv-skel-line pv-skel-line--short" />
          <div className="pv-skel-ctas">
            <div className="pv-skel-bar pv-skel-btn" />
            <div className="pv-skel-bar pv-skel-btn pv-skel-btn--ghost" />
          </div>
        </div>
        <div className="pv-skel-portrait" />
      </div>
    </div>
  )
}

export default function PortfolioViewer() {
  const [portfolio, setPortfolio] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showResume, setShowResume] = useState(false)
  const prefetchedRef = useRef(new Set())
  const warmedMediaRef = useRef(new Set())
  const location = useLocation()
  const { theme, refreshTheme } = useTheme()
  const { config: seasonConfig } = useSeasonContext()
  const refreshThemeRef = useRef(refreshTheme)

  useEffect(() => {
    refreshThemeRef.current = refreshTheme
  }, [refreshTheme])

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

  const loadPortfolio = useCallback(async () => {
    const cached = cache.get(CACHE_KEYS.portfolio)
    if (cached) {
      // Serve from cache instantly, revalidate in background
      setPortfolio(cached)
      setLoading(false)
      apiService.getPortfolio()
        .then(res => {
          cache.set(CACHE_KEYS.portfolio, res.data, CACHE_TTL.portfolio)
          setPortfolio(res.data)
        })
        .catch(() => {})
      return
    }

    try {
      const response = await apiService.getPortfolio()
      cache.set(CACHE_KEYS.portfolio, response.data, CACHE_TTL.portfolio)
      setPortfolio(response.data)
    } catch (error) {
      console.error('Failed to load portfolio:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadPortfolio()
    const interval = setInterval(() => refreshThemeRef.current?.(), 3600000)
    // Log visit once per browser session
    if (!sessionStorage.getItem('_pv')) {
      apiService.logVisit({ referrer: document.referrer || '' })
        .then(() => sessionStorage.setItem('_pv', '1'))
        .catch(() => {})
    }
    return () => clearInterval(interval)
  }, [loadPortfolio])

  // Silently re-fetch when Admin saves in another tab or when TTL expires while tab was inactive
  useEffect(() => {
    let cancelled = false

    const silentRefresh = ({ includeTheme = false } = {}) => {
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
      if (keys === null || keys.includes(CACHE_KEYS.portfolio)) {
        silentRefresh({ includeTheme: true })
      }
    })

    const onVisible = () => {
      if (!document.hidden && !cache.has(CACHE_KEYS.portfolio)) {
        silentRefresh({ includeTheme: true })
      }
    }

    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelled = true
      unsubscribe()
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  // After portfolio loads, prefetch uncached project JSON and warm top project media during browser idle time
  useEffect(() => {
    const projects = portfolio?.projects
    if (!projects?.length) return

    const toPrefetch = projects.filter(p => {
      const slug = String(p.slug || p.id)
      return slug && !cache.has(CACHE_KEYS.project(slug)) && !prefetchedRef.current.has(slug)
    })
    const topToWarm = projects
      .slice(0, 2)
      .filter(p => {
        const key = String(p.slug || p.id)
        return key && !warmedMediaRef.current.has(key)
      })
    if (!toPrefetch.length && !topToWarm.length) return

    let handle
    const useIdle = typeof requestIdleCallback === 'function'

    const prefetchAll = () => {
      for (const project of topToWarm) {
        const key = String(project.slug || project.id)
        warmedMediaRef.current.add(key)
        warmProjectMedia(project)
      }
      for (const project of toPrefetch) {
        const slug = String(project.slug || project.id)
        prefetchedRef.current.add(slug)
        apiService.getProject(slug)
          .then(res => cache.set(CACHE_KEYS.project(slug), res.data, CACHE_TTL.project))
          .catch(() => prefetchedRef.current.delete(slug))
      }
    }

    if (useIdle) {
      handle = requestIdleCallback(prefetchAll, { timeout: 3000 })
    } else {
      handle = setTimeout(prefetchAll, 1500)
    }

    return () => {
      if (useIdle) cancelIdleCallback(handle)
      else clearTimeout(handle)
    }
  }, [portfolio])

  const brandName = portfolio?.about?.hero_name?.trim() || 'Eron Dave Geronimo'

  const resumeFileUrl = useMemo(() => {
    const src = portfolio?.about?.resume_file
    if (!src) return ''
    if (/^https?:\/\//i.test(src)) return src
    try {
      const origin = new URL(API_BASE_URL).origin
      return `${origin}${src.startsWith('/') ? '' : '/'}${src}`
    } catch {
      return src
    }
  }, [portfolio?.about?.resume_file])

  const visibleServices = useMemo(() => {
    if (Array.isArray(portfolio?.services)) {
      return portfolio.services.filter((s) => s && s.is_visible !== false)
    }
    return DEFAULT_SERVICES
  }, [portfolio?.services])

  // Every section, for the footer
  const availableSections = useMemo(() => {
    const items = [{ id: 'hero', label: 'Home' }]
    if (visibleServices.length) items.push({ id: 'services', label: 'Services' })
    if (portfolio?.projects?.length) items.push({ id: 'projects', label: 'Work' })
    if (portfolio?.experiences?.length) items.push({ id: 'experience', label: 'Experience' })
    items.push({ id: 'about', label: 'About' })
    if (portfolio?.skills?.length) items.push({ id: 'skills', label: 'Skills' })
    if (portfolio?.certificates?.length) items.push({ id: 'certificates', label: 'Certificates' })
    items.push({ id: 'contact', label: 'Contact' })
    return items
  }, [portfolio, visibleServices])

  // The top bar keeps to what a client needs; contact is the highlighted button
  const navSections = useMemo(() => {
    const items = []
    if (portfolio?.projects?.length) items.push({ id: 'projects', label: 'Work' })
    if (visibleServices.length) items.push({ id: 'services', label: 'Services' })
    if (portfolio?.experiences?.length) items.push({ id: 'experience', label: 'Experience' })
    items.push({ id: 'about', label: 'About' })
    items.push({ id: 'contact', label: "Let's talk", cta: true })
    return items
  }, [portfolio, visibleServices])

  useEffect(() => {
    const name = portfolio?.about?.hero_name?.trim() || 'Eron Dave Geronimo'
    const role = formatRole(portfolio?.about?.hero_role)
    document.title = role ? `${name} — ${role}` : `${name} — Portfolio`
  }, [portfolio?.about?.hero_name, portfolio?.about?.hero_role])

  useEffect(() => {
    if (loading || !location.hash) return
    const targetId = location.hash.slice(1)
    if (!targetId) return
    const frame = requestAnimationFrame(() => {
      const el = document.getElementById(targetId)
      if (el) el.scrollIntoView({ behavior: 'smooth' })
    })
    return () => cancelAnimationFrame(frame)
  }, [loading, location.hash])

  if (loading) {
    return <PortfolioSkeleton />
  }

  return (
    <div className="portfolio-viewer portfolio-root" style={{
      backgroundColor: 'var(--theme-bg)',
      color: 'var(--theme-text)',
      transition: 'background-color 0.3s ease, color 0.3s ease'
    }}>
      {/* Seasonal decorations and particles, behind the content */}
      <SeasonalLayer themeColors={colors} scenery />

      <Navigation
        brandName={brandName}
        sections={navSections}
        onOpenResume={resumeFileUrl ? () => setShowResume(true) : null}
      />
      <Hero about={portfolio?.about} socialLinks={portfolio?.social_links} />
      <Services services={visibleServices} projects={portfolio?.projects} />
      <Projects projects={portfolio?.projects} />
      <Experience experiences={portfolio?.experiences} />
      <About
        about={portfolio?.about}
        projectsCount={portfolio?.projects?.length ?? 0}
        experiences={portfolio?.experiences}
        certificatesCount={portfolio?.certificates?.length ?? 0}
      />
      <Skills skills={portfolio?.skills} />
      <Certificates certificates={portfolio?.certificates} />
      <Contact
        about={portfolio?.about}
        socialLinks={portfolio?.social_links}
        services={visibleServices}
      />
      <Footer socialLinks={portfolio?.social_links} brandName={brandName} sections={availableSections} />
      <SeasonalEffectsToggle />
      <VoiceGuide portfolio={portfolio} paused={showResume} />

      {showResume && resumeFileUrl && (
        <Suspense fallback={null}>
          <ResumeViewer
            url={resumeFileUrl}
            fileName={`${brandName}_Resume`}
            onClose={() => setShowResume(false)}
            colors={colors}
          />
        </Suspense>
      )}
    </div>
  )
}
