import React, { useState, useEffect } from 'react'
import { Routes, Route } from 'react-router-dom'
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

// Keeps the seasonal effects on every page in step with the theme the admin
// activated, so a shared project link shows the same season as the home page.
function SeasonFromActiveTheme() {
  const { theme } = useTheme()
  const { setSeason } = useSeasonContext()
  const activeSeason = theme?.is_active === true ? theme.season : null

  useEffect(() => {
    if (activeSeason) setSeason(activeSeason)
  }, [activeSeason, setSeason])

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
