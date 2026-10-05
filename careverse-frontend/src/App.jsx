import { useEffect, useState } from 'react'
import './App.css'
import AuthPanel from './AuthPanel'
import { getCurrentSession, signOut } from './auth'
import { useAccessibilityPrefs } from './useAccessibilityPrefs'
import PatientView from './views/PatientView'
import DoctorView from './views/DoctorView'
import CaregiverView from './views/CaregiverView'
import SkeletonDashboard from './components/SkeletonDashboard'
import {
  HeartPulseIcon,
  UserIcon,
  StethoscopeIcon,
  HeartHandshakeIcon,
  SlidersHorizontalIcon,
  LogOutIcon,
  AlertCircleIcon,
  RefreshCwIcon,
} from './components/Icons'

const API_URL = import.meta.env.VITE_API_URL
const ROLES = ['patient', 'doctor', 'caregiver']

const ROLE_META = {
  patient: { label: 'Patient View', icon: UserIcon, desc: 'Reassuring patient twin experience' },
  doctor: { label: 'Doctor View', icon: StethoscopeIcon, desc: 'Dense clinical telemetry and chart' },
  caregiver: { label: 'Caregiver View', icon: HeartHandshakeIcon, desc: 'Action checklist and alerts' },
}

// Fetches the digital-twin summary — one Query, split into
// profile / trend / history / medications / recent alerts by the Lambda.
function useSummary(accessToken) {
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    async function fetchSummary() {
      if (!API_URL || !accessToken) {
        if (!accessToken) setLoading(false)
        return
      }
      try {
        const res = await fetch(`${API_URL}/patients/P1024/summary`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        })
        if (!res.ok) throw new Error(`API returned ${res.status}`)
        const data = await res.json()
        if (!cancelled) {
          setSummary(data)
          setError(null)
        }
      } catch (err) {
        console.warn('Summary unavailable:', err.message)
        if (!cancelled) setError(err.message)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchSummary()
    const id = setInterval(fetchSummary, 15000)
    return () => { cancelled = true; clearInterval(id) }
  }, [accessToken])

  return { summary, loading, error }
}

export default function App() {
  const [session, setSession] = useState(null)
  const [checkingSession, setCheckingSession] = useState(true)
  const [viewingAs, setViewingAs] = useState(null) // demo override for persona usability study
  const { summary, loading, error } = useSummary(session?.accessToken)
  const { prefs, setFontSize, setContrast } = useAccessibilityPrefs()

  useEffect(() => {
    getCurrentSession().then((s) => {
      setSession(s)
      if (s) setViewingAs(s.role)
    }).finally(() => setCheckingSession(false))
  }, [])

  if (checkingSession) {
    return (
      <div className="page centered">
        <div className="session-loading-card">
          <div className="brand-logo-icon pulse-animation">
            <HeartPulseIcon size={24} color="#C5A059" />
          </div>
          <h2 className="session-loading-title">CareVerse</h2>
          <p className="section-label">Initializing clinical session…</p>
        </div>
      </div>
    )
  }

  if (!session) {
    return (
      <div className="page centered">
        <header className="topbar centered-top">
          <div className="brand">
            <div className="brand-logo-icon">
              <HeartPulseIcon size={22} color="#C5A059" />
            </div>
            <span className="wordmark">CareVerse</span>
            <span className="brand-badge">Digital Twin</span>
          </div>
        </header>
        <AuthPanel onAuthenticated={(s) => { setSession(s); setViewingAs(s.role) }} />
      </div>
    )
  }

  const activeRole = viewingAs || session.role

  return (
    <div className={`page role-${activeRole} font-${prefs.fontSize} contrast-${prefs.contrast}`}>
      <header className="topbar">
        <div className="brand">
          <div className="brand-logo-icon">
            <HeartPulseIcon size={20} color="#C5A059" />
          </div>
          <span className="wordmark">CareVerse</span>
          <span className="brand-badge">Digital Twin</span>
        </div>

        <div className="topbar-right">
          <div className="user-badge" title={`Signed in as ${session.email}`}>
            <span className="user-email">{session.email}</span>
            <span className="user-role-tag">{session.role}</span>
          </div>
          <button
            className="signout-btn"
            onClick={() => { signOut(); setSession(null) }}
            aria-label="Sign out of CareVerse"
          >
            <LogOutIcon size={13} />
            <span>Sign out</span>
          </button>
        </div>
      </header>

      {/* Demo persona switcher restyled in Champagne Gold & Warm Silver */}
      <nav className="demo-switcher" aria-label="Demo persona switcher">
        <div className="demo-switcher-header">
          <div className="demo-switcher-meta">
            <SlidersHorizontalIcon size={14} className="demo-icon" />
            <span className="section-label-inline">Persona View</span>
          </div>
          <span className="demo-current-hint">
            Active: <strong>{activeRole}</strong>
          </span>
        </div>

        <div className="demo-switcher-buttons" role="tablist">
          {ROLES.map((r) => {
            const RoleIcon = ROLE_META[r].icon
            const isActive = activeRole === r
            return (
              <button
                key={r}
                role="tab"
                aria-selected={isActive}
                className={`demo-role-btn ${isActive ? 'active' : ''}`}
                onClick={() => setViewingAs(r)}
              >
                <RoleIcon size={15} />
                <span className="demo-role-label">{ROLE_META[r].label}</span>
              </button>
            )
          })}
        </div>
      </nav>

      <main className="dashboard">
        {loading && !summary && (
          <SkeletonDashboard role={activeRole} />
        )}

        {!loading && !summary && error && (
          <div className="dashboard-error-card" role="alert">
            <div className="error-icon-box">
              <AlertCircleIcon size={24} color="#C92A2A" />
            </div>
            <div className="error-body">
              <h3 className="error-title">Digital Twin Stream Disconnected</h3>
              <p className="error-description">
                Unable to retrieve continuous patient telemetry ({error}).
                Verify that your API service and the telemetry simulator are operational.
              </p>
              <button
                className="error-retry-btn"
                onClick={() => window.location.reload()}
              >
                <RefreshCwIcon size={14} />
                <span>Retry Connection</span>
              </button>
            </div>
          </div>
        )}

        {!loading && !summary && !error && (
          <div className="dashboard-empty-card">
            <p className="auth-hint">
              Synchronizing with patient P1024 digital twin… check endpoint configurations in .env.
            </p>
          </div>
        )}

        {summary && (
          <div key={activeRole} className="view-transition-container">
            {activeRole === 'patient' && (
              <PatientView
                summary={summary}
                prefs={prefs}
                setFontSize={setFontSize}
                setContrast={setContrast}
              />
            )}
            {activeRole === 'doctor' && <DoctorView summary={summary} />}
            {activeRole === 'caregiver' && <CaregiverView summary={summary} />}
          </div>
        )}
      </main>

      <footer className="footer">
        <p>CareVerse Clinical Digital Twin Prototype · Simulated Continuous Health Telemetry</p>
      </footer>
    </div>
  )
}
