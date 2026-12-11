import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CalendarClock, Check, ExternalLink, Pin, Palette } from 'lucide-react'
import { apiService } from '../../../services/apiService'
import { cache, CACHE_KEYS } from '../../../services/cache'
import {
  THEME_CATALOG,
  THEME_GROUPS,
  catalogEntryFor,
  catalogForSeason,
  previewHref,
  seasonForDate,
  themeRow,
} from '../../../features/seasonal/config/themeCatalog'
import { AdminToast } from './Form'
import ThemePreview from './ThemePreview'
import './Manager.css'
import './ThemePicker.css'

/**
 * THEMES — pick a ready-made look, or let the calendar pick.
 *
 * There is nothing to configure: every look in the catalog is complete. Using
 * one writes its settings to that season's saved theme (the one Automatic mode
 * reads) and switches it on; Automatic refreshes every season's saved theme
 * from the catalog, then lets the date decide.
 */

// The saved row a look is stored in: the season's first theme (the one the
// database's Automatic mode picks), or for all-year looks, the one with its name
function rowFor(entry, saved) {
  const byId = (a, b) => a.id - b.id
  if (entry.season !== 'default') return saved.filter((t) => t.season === entry.season).sort(byId)[0] || null
  const name = entry.name.toLowerCase()
  return saved.filter((t) => t.season === 'default' && (t.name || '').toLowerCase() === name).sort(byId)[0] || null
}

async function saveLook(entry, saved) {
  const row = rowFor(entry, saved)
  const payload = themeRow(entry)
  const response = row ? await apiService.updateTheme(row.id, payload) : await apiService.createTheme(payload)
  return response.data
}

function SkeletonCard() {
  return (
    <div className="tp-card tp-card--skeleton" aria-hidden="true">
      <div className="tp-preview tp-shimmer" />
      <div className="tp-card-body">
        <div className="tp-shimmer" style={{ height: 14, width: '55%' }} />
        <div className="tp-shimmer" style={{ height: 11, width: '75%', marginTop: 8 }} />
      </div>
      <div className="tp-card-actions">
        <div className="tp-shimmer" style={{ height: 32, width: 120, borderRadius: 9 }} />
      </div>
    </div>
  )
}

export default function ThemesManager() {
  const [saved, setSaved] = useState([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(null) // slug being applied, or 'auto'
  const [group, setGroup] = useState('all')
  const [toast, setToast] = useState(null)
  const toastTimer = useRef(null)

  const showToast = useCallback((message, type = 'success') => {
    clearTimeout(toastTimer.current)
    setToast({ message, type })
    toastTimer.current = setTimeout(() => setToast(null), 3600)
  }, [])

  const loadThemes = useCallback(async () => {
    try {
      const response = await apiService.getThemes()
      setSaved(response.data || [])
    } catch {
      showToast('Could not load your themes. Refresh to try again.', 'error')
    } finally {
      setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    loadThemes()
  }, [loadThemes])

  useEffect(() => {
    const timer = toastTimer
    return () => clearTimeout(timer.current)
  }, [])

  const announce = () => {
    cache.invalidate(CACHE_KEYS.portfolio)
    window.dispatchEvent(new CustomEvent('admin:meta-updated'))
  }

  const active = saved.find((t) => t.is_active) || null
  const automatic = !loading && !active
  const todayEntry = catalogForSeason(seasonForDate(new Date()))
  const liveEntry = active ? catalogEntryFor(active) : todayEntry
  const liveName = liveEntry?.name || active?.name || 'Your theme'

  const applyLook = async (entry) => {
    if (busy) return
    setBusy(entry.slug)
    try {
      const row = await saveLook(entry, saved)
      await apiService.activateTheme(row.id)
      await loadThemes()
      announce()
      showToast(`${entry.name} is now live on your site`)
    } catch (error) {
      showToast(`Couldn't switch theme: ${error?.response?.data?.detail || error.message}`, 'error')
    } finally {
      setBusy(null)
    }
  }

  const turnOnAutomatic = async () => {
    if (busy || automatic) return
    setBusy('auto')
    try {
      // Bring every season's saved theme up to its ready-made look first, so
      // whatever the date picks is a finished theme
      let rows = saved
      for (const entry of THEME_CATALOG.filter((e) => e.season !== 'default')) {
        const row = await saveLook(entry, rows)
        rows = rows.some((t) => t.id === row.id) ? rows.map((t) => (t.id === row.id ? row : t)) : [...rows, row]
      }
      await apiService.setThemeAuto()
      await loadThemes()
      announce()
      showToast(`Automatic is on. Today your site shows ${todayEntry?.name || 'the season'}.`)
    } catch (error) {
      showToast(`Couldn't turn on Automatic: ${error?.response?.data?.detail || error.message}`, 'error')
    } finally {
      setBusy(null)
    }
  }

  // "One theme": keep what is showing now
  const keepCurrent = () => {
    if (!automatic || busy || !todayEntry) return
    applyLook(todayEntry)
  }

  const visible = useMemo(
    () => THEME_CATALOG.filter((entry) => group === 'all' || entry.group === group),
    [group]
  )

  return (
    <div className="manager tp">
      <div className="manager-header">
        <div className="manager-header-left">
          <Palette size={17} className="manager-header-icon" />
          <h2>Site theme</h2>
        </div>
        <p className="tp-intro">
          Every theme comes ready: calm colours, a seasonal landscape and its own effect. Pick one, or let the calendar choose.
        </p>
      </div>

      {/* What visitors see now, and how it is chosen */}
      <section className="tp-now" aria-label="Current theme">
        <div className="tp-now-thumb">
          {liveEntry ? <ThemePreview entry={liveEntry} /> : <div className="tp-now-thumb--empty" />}
        </div>
        <div className="tp-now-text">
          <span className="tp-now-label">
            <span className="tp-live-dot" aria-hidden="true" />
            Live now
          </span>
          <div className="tp-now-name">{loading ? '…' : liveName}</div>
          <p className="tp-now-meta">
            {loading
              ? 'Loading your theme…'
              : automatic
                ? `Picked automatically for today. ${liveEntry?.effect || ''}`.trim()
                : `Chosen by you. ${liveEntry?.effect || ''}`.trim()}
          </p>
        </div>
        <div className="tp-mode">
          <div className="tp-mode-switch" role="group" aria-label="How the theme is chosen">
            <button
              type="button"
              className={`tp-mode-btn tp-mode--auto${automatic ? ' is-on' : ''}`}
              aria-pressed={automatic}
              onClick={turnOnAutomatic}
              disabled={loading || Boolean(busy)}
            >
              <CalendarClock size={15} aria-hidden="true" />
              {busy === 'auto' ? 'Setting up…' : 'Automatic'}
            </button>
            <button
              type="button"
              className={`tp-mode-btn${!automatic && !loading ? ' is-on' : ''}`}
              aria-pressed={!automatic && !loading}
              onClick={keepCurrent}
              disabled={loading || Boolean(busy)}
            >
              <Pin size={15} aria-hidden="true" />
              One theme
            </button>
          </div>
          <p className="tp-mode-hint">
            {automatic
              ? 'Switches cleanly by date. Holidays pause base seasons without overlap.'
              : 'Pinned until you pick another, or switch back to Automatic.'}
          </p>
        </div>
      </section>

      {/* The catalog */}
      <section className="tp-gallery" aria-label="Themes">
        <div className="tp-gallery-head">
          <h3>Themes</h3>
          <div className="manager-tabs" role="tablist" aria-label="Filter themes">
            {THEME_GROUPS.map((g) => (
              <button
                key={g.id}
                type="button"
                role="tab"
                aria-selected={group === g.id}
                className={`manager-tab${group === g.id ? ' active' : ''}`}
                onClick={() => setGroup(g.id)}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>

        <div className="tp-grid">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)
            : visible.map((entry) => {
                const isLive = liveEntry?.slug === entry.slug
                const lockedLive = isLive && !automatic
                return (
                  <article key={entry.slug} className={`tp-card${isLive ? ' is-live' : ''}`}>
                    <div className="tp-preview">
                      <ThemePreview entry={entry} />
                      {isLive && (
                        <span className="tp-badge">
                          <span className="tp-live-dot" aria-hidden="true" />
                          {automatic ? 'Showing today' : 'Live'}
                        </span>
                      )}
                    </div>
                    <div className="tp-card-body">
                      <div className="tp-card-title">
                        <h4>{entry.name}</h4>
                        {entry.when && <span className="tp-when">{entry.when}</span>}
                      </div>
                      <p className="tp-effect">{entry.effect}</p>
                    </div>
                    <div className="tp-card-actions">
                      {lockedLive ? (
                        <span className="tp-current">
                          <Check size={15} aria-hidden="true" />
                          Live on your site
                        </span>
                      ) : (
                        <button
                          type="button"
                          className="btn-primary tp-use"
                          onClick={() => applyLook(entry)}
                          disabled={Boolean(busy)}
                        >
                          {busy === entry.slug ? 'Switching…' : 'Use this theme'}
                        </button>
                      )}
                      <a
                        className="tp-preview-link"
                        href={previewHref(entry)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Preview
                        <ExternalLink size={13} aria-hidden="true" />
                      </a>
                    </div>
                  </article>
                )
              })}
        </div>
      </section>

      <AdminToast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  )
}
