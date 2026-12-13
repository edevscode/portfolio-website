import React, { Suspense, lazy, useState, useEffect } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import './App.css'
import PortfolioViewer from './pages/portfolio/PortfolioViewer'
import ThemeProvider, { useTheme } from './context/ThemeContext'
import { SeasonProvider } from './context/SeasonContext'
import { useSeasonContext } from './context/useSeasonContext'
import { supabase } from './services/supabaseClient'
import { apiService } from './services/apiService'
import { clearPreview } from './features/seasonal/config/themeCatalog'

// Lazy-load admin CMS and project detail routes so the public homepage stays light.
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'))
const AdminLogin = lazy(() => import('./pages/admin/AdminLogin'))
const ProjectDetailsViewer = lazy(() => import('./pages/portfolio/ProjectDetailsViewer'))

// Shown while a theme is being previewed from the admin (this tab only)
function ThemePreviewBar() {
  const { theme } = useTheme()
  const location = useLocation()
  if (!theme?.is_preview || location.pathname.startsWith('/admin')) return null

  const exit = (e) => {
    e.preventDefault()
    clearPreview()
    window.location.assign('/')
  }

  return (
    <div className="theme-preview-bar" role="status">
      <span>
        Previewing <strong>{theme.name}</strong>. Only you can see this.
      </span>
      <a href="/" onClick={exit}>Exit preview</a>
    </div>
  )
}

// Keeps the seasonal decorations on every page in step with the theme being
// shown, whether the admin activated it or Auto mode picked it for the date,
// so the decorations always match the theme's colours and particles.
function SeasonFromActiveTheme() {
  const { theme } = useTheme()
  const { setSeason } = useSeasonContext()
  const themeSeason = theme?.season || null

  useEffect(() => {
    if (themeSeason) setSeason(themeSeason)
  }, [themeSeason, setSeason])

  return null
}

export default function App() {
  const [isAdmin, setIsAdmin] = useState(false)
  const [authReady, setAuthReady] = useState(false)

  useEffect(() => {
    let mounted = true

    const syncSession = async (session) => {
      if (!session) {
        if (mounted) {
          setIsAdmin(false)
          setAuthReady(true)
        }
        return
      }
      const allowed = await apiService.checkAdmin()
      if (mounted) {
        setIsAdmin(allowed)
        setAuthReady(true)
      }
    }

    supabase.auth.getSession().then(({ data }) => syncSession(data?.session ?? null))

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      syncSession(session)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  return (
    <SeasonProvider>
      <ThemeProvider>
        <SeasonFromActiveTheme />
        <ThemePreviewBar />
        <Suspense fallback={<div className="loading-screen">Loading...</div>}>
          <Routes>
            <Route path="/admin/login" element={<AdminLogin setIsAdmin={setIsAdmin} />} />
            <Route
              path="/admin/*"
              element={
                !authReady ? (
                  <div className="loading-screen">Loading...</div>
                ) : isAdmin ? (
                  <AdminDashboard setIsAdmin={setIsAdmin} />
                ) : (
                  <AdminLogin setIsAdmin={setIsAdmin} />
                )
              }
            />
            <Route path="/project/:slug" element={<ProjectDetailsViewer />} />
            <Route path="/*" element={<PortfolioViewer />} />
          </Routes>
        </Suspense>
      </ThemeProvider>
    </SeasonProvider>
  )
}
