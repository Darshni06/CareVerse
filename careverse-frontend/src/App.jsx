import { useEffect, useState } from 'react'
import './App.css'
import AuthPanel from './AuthPanel'
import { getCurrentSession, signOut } from './auth'

const API_URL = import.meta.env.VITE_API_URL // set in .env, e.g. https://xxxx.execute-api.ap-south-1.amazonaws.com

// Tries to fetch the real digital twin from Phase 2's API Gateway + Lambda + DynamoDB,
// now authenticated with the Cognito ID token from Phase 4.
// Falls back to client-side simulation if the API isn't configured or reachable yet.
function useVitals(idToken) {
  const [vitals, setVitals] = useState({ hr: 82, spo2: 97, temp: 36.7 })
  const [source, setSource] = useState('simulated')

  useEffect(() => {
    let cancelled = false

    async function fetchTwin() {
      if (!API_URL || !idToken) return
      try {
        const res = await fetch(`${API_URL}/patients/P1024/twin`, {
          headers: { Authorization: `Bearer ${idToken}` },
        })
        if (!res.ok) throw new Error(`API returned ${res.status}`)
        const twin = await res.json()
        if (!cancelled) {
          setVitals({ hr: twin.heartRate, spo2: twin.spo2, temp: twin.temperature })
          setSource('live')
        }
      } catch (err) {
        console.warn('Falling back to simulated vitals:', err.message)
      }
    }

    fetchTwin()
    return () => { cancelled = true }
  }, [idToken])

  useEffect(() => {
    const id = setInterval(() => {
      setVitals((v) => ({
        hr: clamp(v.hr + (Math.random() * 4 - 2), 68, 96),
        spo2: clamp(v.spo2 + (Math.random() * 0.6 - 0.3), 95, 99),
        temp: clamp(v.temp + (Math.random() * 0.1 - 0.05), 36.2, 37.4),
      }))
    }, 1800)
    return () => clearInterval(id)
  }, [])

  return { vitals, source }
}

// Fetches the Phase 7 digital-twin summary — one Query, split into
// profile / trend / medications / recent alerts by the Lambda.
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
    const id = setInterval(fetchSummary, 15000) // refresh periodically, cheap on a Query
    return () => { cancelled = true; clearInterval(id) }
  }, [idToken])

  return summary
}

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n))
}

function PulseTrace() {
  return (
    <svg className="pulse-trace" viewBox="0 0 600 120" preserveAspectRatio="none" aria-hidden="true">
      <polyline
        className="pulse-line"
        points="0,60 60,60 80,60 92,20 104,100 116,60 140,60 260,60 280,60 292,20 304,100 316,60 340,60 460,60 480,60 492,20 504,100 516,60 540,60 600,60"
      />
    </svg>
  )
}

const VIEWS = [
  {
    role: 'Patient',
    eyebrow: '01 — Reassurance',
    summary: 'Your recovery is going well.',
    detail: 'Large type, plain language, one trend line. No charts to interpret.',
  },
  {
    role: 'Doctor',
    eyebrow: '02 — Clinical detail',
    summary: '7-day HR & SpO₂ trend, 2 flagged events.',
    detail: 'Dense timeline, abnormal-reading history, medication adherence log.',
  },
  {
    role: 'Caregiver',
    eyebrow: '03 — Day-to-day',
    summary: 'Medication taken. Activity: normal.',
    detail: "Today's checklist and the most recent alert, nothing else.",
  },
]

export default function App() {
  const [session, setSession] = useState(null)
  const [checkingSession, setCheckingSession] = useState(true)
  const { vitals, source } = useVitals(session?.accessToken)
  const summary = useSummary(session?.accessToken)

  useEffect(() => {
    getCurrentSession()
      .then(setSession)
      .finally(() => setCheckingSession(false))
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
        <AuthPanel onAuthenticated={setSession} />
      </div>
    )
  }

  return (
    <div className="page">
      <header className="topbar">
        <span className="wordmark">CareVerse</span>
        <div className="topbar-right">
          <span className="phase-tag">Signed in as {session.email} · role: {session.role}</span>
          <button className="signout-btn" onClick={() => { signOut(); setSession(null) }}>Sign out</button>
        </div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">Cloud-based remote health monitoring</p>
          <h1>
            One patient's data.<br />
            <span className="accent">Three different views.</span>
          </h1>
          <p className="lede">
            CareVerse turns a continuous stream of simulated wearable readings into a
            live digital twin, then presents it differently depending on who's looking —
            patient, doctor, or caregiver.
          </p>
        </div>

        <div className="vitals-card" role="group" aria-label="Simulated live vitals">
          <PulseTrace />
          <div className="vitals-grid">
            <div className="vital">
              <span className="vital-label">Heart rate</span>
              <span className="vital-value">{vitals.hr.toFixed(0)}<small> bpm</small></span>
            </div>
            <div className="vital">
              <span className="vital-label">SpO₂</span>
              <span className="vital-value">{vitals.spo2.toFixed(0)}<small>%</small></span>
            </div>
            <div className="vital">
              <span className="vital-label">Temp</span>
              <span className="vital-value">{vitals.temp.toFixed(1)}<small>°C</small></span>
            </div>
          </div>
          <p className="vitals-note">
            {source === 'live'
              ? '● Live — baseline loaded from API Gateway + Lambda + DynamoDB'
              : '○ Simulated fallback — API not reachable, check .env / Phase 2 setup'}
          </p>
        </div>
      </section>

      {summary && (
        <section className="summary">
          <p className="section-label">Digital twin summary</p>
          <div className="summary-grid">
            <div className="summary-card">
              <span className="summary-label">Patient</span>
              <span className="summary-value">{summary.profile?.name || '—'}</span>
              <span className="summary-sub">{summary.profile?.condition}</span>
            </div>
            <div className="summary-card">
              <span className="summary-label">Recovery day</span>
              <span className="summary-value">{summary.recoveryDay ?? '—'}</span>
            </div>
            <div className="summary-card">
              <span className="summary-label">Trend</span>
              <span className={`summary-value trend-${summary.trend}`}>{summary.trend}</span>
            </div>
            <div className="summary-card">
              <span className="summary-label">Medication today</span>
              <span className="summary-value">
                {summary.medications?.[0]?.taken ? 'Taken ✓' : 'Not confirmed'}
              </span>
            </div>
          </div>

          {summary.recentAlerts?.length > 0 && (
            <div className="alerts-list">
              <span className="summary-label">Recent alerts</span>
              {summary.recentAlerts.map((a) => (
                <div className="alert-row" key={a.SK}>
                  <span className={`alert-risk risk-${a.risk?.toLowerCase()}`}>{a.risk}</span>
                  <span>HR {a.heartRate} · SpO₂ {a.spo2}%</span>
                  <span className="alert-time">{new Date(a.notifiedAt).toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <section className="views">
        <p className="section-label">Same digital twin, adapted per role</p>
        <div className="views-grid">
          {VIEWS.map((v) => (
            <article
              className={`view-card${v.role.toLowerCase() === session.role ? ' view-card-active' : ''}`}
              key={v.role}
            >
              <p className="view-eyebrow">{v.eyebrow}</p>
              <h2>{v.role}</h2>
              <p className="view-summary">{v.summary}</p>
              <p className="view-detail">{v.detail}</p>
            </article>
          ))}
        </div>
      </section>

      <footer className="footer">
        <p>Educational prototype using simulated health data — not a clinical system.</p>
      </footer>
    </div>
  )
}
