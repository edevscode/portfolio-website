import React, { useState, useEffect } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import './App.css'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminLogin from './pages/admin/AdminLogin'
import PortfolioViewer from './pages/portfolio/PortfolioViewer'
import ProjectDetailsViewer from './pages/portfolio/ProjectDetailsViewer'
import ThemeProvider, { useTheme } from './context/ThemeContext'
import { SeasonProvider } from './context/SeasonContext'
import { useSeasonContext } from './context/useSeasonContext'
import { supabase } from './services/supabaseClient'
import { apiService } from './services/apiService'
import { clearPreview } from './features/seasonal/config/themeCatalog'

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
      </ThemeProvider>
    </SeasonProvider>
  )
}
