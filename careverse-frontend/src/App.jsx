import { useEffect, useState } from 'react'
import './App.css'
import AuthPanel from './AuthPanel'
import { getCurrentSession, signOut } from './auth'
import { useAccessibilityPrefs } from './useAccessibilityPrefs'
import PatientView from './views/PatientView'
import DoctorView from './views/DoctorView'
import CaregiverView from './views/CaregiverView'

const API_URL = import.meta.env.VITE_API_URL
const ROLES = ['patient', 'doctor', 'caregiver']

// Fetches the digital-twin summary — one Query, split into
// profile / trend / history / medications / recent alerts by the Lambda.
function useSummary(idToken) {
  const [summary, setSummary] = useState(null)

  useEffect(() => {
    let cancelled = false
    async function fetchSummary() {
      if (!API_URL || !idToken) return
      try {
        const res = await fetch(`${API_URL}/patients/P1024/summary`, {
          headers: { Authorization: `Bearer ${idToken}` },
        })
        if (!res.ok) throw new Error(`API returned ${res.status}`)
        const data = await res.json()
        if (!cancelled) setSummary(data)
      } catch (err) {
        console.warn('Summary unavailable:', err.message)
      }
    }
    fetchSummary()
    const id = setInterval(fetchSummary, 15000)
    return () => { cancelled = true; clearInterval(id) }
  }, [idToken])

  return summary
}

export default function App() {
  const [session, setSession] = useState(null)
  const [checkingSession, setCheckingSession] = useState(true)
  const [viewingAs, setViewingAs] = useState(null) // demo override, see note below
  const summary = useSummary(session?.accessToken)
  const { prefs, setFontSize, setContrast } = useAccessibilityPrefs()

  useEffect(() => {
    getCurrentSession().then((s) => {
      setSession(s)
      if (s) setViewingAs(s.role)
    }).finally(() => setCheckingSession(false))
  }, [])

  if (checkingSession) {
    return <div className="page centered"><p className="section-label">Loading…</p></div>
  }

  if (!session) {
    return (
      <div className="page centered">
        <header className="topbar centered-top">
          <span className="wordmark">CareVerse</span>
        </header>
        <AuthPanel onAuthenticated={(s) => { setSession(s); setViewingAs(s.role) }} />
      </div>
    )
  }

  const activeRole = viewingAs || session.role

  return (
    <div className={`page role-${activeRole} font-${prefs.fontSize} contrast-${prefs.contrast}`}>
      <header className="topbar">
        <span className="wordmark">CareVerse</span>
        <div className="topbar-right">
          <span className="phase-tag">{session.email} · account role: {session.role}</span>
          <button className="signout-btn" onClick={() => { signOut(); setSession(null) }}>Sign out</button>
        </div>
      </header>

      <div className="demo-switcher">
        <span className="summary-label">Viewing as (demo only — normally locked to your account role)</span>
        <div className="demo-switcher-buttons">
          {ROLES.map((r) => (
            <button
              key={r}
              className={activeRole === r ? 'active' : ''}
              onClick={() => setViewingAs(r)}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <main className="dashboard">
        {!summary && (
          <p className="auth-hint">Loading the digital twin… if this never resolves, check Phase 7's /summary route and your .env.</p>
        )}
        {summary && activeRole === 'patient' && (
          <PatientView summary={summary} prefs={prefs} setFontSize={setFontSize} setContrast={setContrast} />
        )}
        {summary && activeRole === 'doctor' && <DoctorView summary={summary} />}
        {summary && activeRole === 'caregiver' && <CaregiverView summary={summary} />}
      </main>

      <footer className="footer">
        <p>Educational prototype using simulated health data — not a clinical system.</p>
      </footer>
    </div>
  )
}
