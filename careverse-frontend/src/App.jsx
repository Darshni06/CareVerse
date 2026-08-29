import { useEffect, useState } from 'react'
import './App.css'
import AuthPanel from './AuthPanel'
import { getCurrentSession, signOut } from './auth'

const API_URL = import.meta.env.VITE_API_URL

// Fetches the real digital twin from API Gateway + Lambda + DynamoDB
// using the Cognito access token.
// Falls back to simulated vitals if the API is unavailable.
function useVitals(accessToken) {
  const [vitals, setVitals] = useState({
    hr: 82,
    spo2: 97,
    temp: 36.7,
  })

  const [source, setSource] = useState('simulated')

  useEffect(() => {
    let cancelled = false

    async function fetchTwin() {
      if (!API_URL || !accessToken) return

      try {
        const res = await fetch(
          `${API_URL}/patients/P1024/twin`,
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          }
        )

        if (!res.ok) {
          throw new Error(`API returned ${res.status}`)
        }

        const twin = await res.json()

        if (!cancelled) {
          setVitals({
            hr: twin.heartRate,
            spo2: twin.spo2,
            temp: twin.temperature,
          })

          setSource('live')
        }
      } catch (err) {
        console.warn(
          'Falling back to simulated vitals:',
          err.message
        )
      }
    }

    fetchTwin()

    return () => {
      cancelled = true
    }
  }, [accessToken])

  // Simulated wearable movement after the baseline is loaded.
  useEffect(() => {
    const id = setInterval(() => {
      setVitals((v) => ({
        hr: clamp(
          v.hr + (Math.random() * 4 - 2),
          68,
          96
        ),

        spo2: clamp(
          v.spo2 + (Math.random() * 0.6 - 0.3),
          95,
          99
        ),

        temp: clamp(
          v.temp + (Math.random() * 0.1 - 0.05),
          36.2,
          37.4
        ),
      }))
    }, 1800)

    return () => clearInterval(id)
  }, [])

  return { vitals, source }
}

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n))
}

function PulseTrace() {
  return (
    <svg
      className="pulse-trace"
      viewBox="0 0 600 120"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <polyline
        className="pulse-line"
        points="
          0,60
          60,60
          80,60
          92,20
          104,100
          116,60
          140,60
          260,60
          280,60
          292,20
          304,100
          316,60
          340,60
          460,60
          480,60
          492,20
          504,100
          516,60
          540,60
          600,60
        "
      />
    </svg>
  )
}

const VIEWS = [
  {
    role: 'Patient',
    eyebrow: '01 — Reassurance',
    summary: 'Your recovery is going well.',
    detail:
      'Large type, plain language, one trend line. No charts to interpret.',
  },
  {
    role: 'Doctor',
    eyebrow: '02 — Clinical detail',
    summary: '7-day HR & SpO₂ trend, 2 flagged events.',
    detail:
      'Dense timeline, abnormal-reading history, medication adherence log.',
  },
  {
    role: 'Caregiver',
    eyebrow: '03 — Day-to-day',
    summary: 'Medication taken. Activity: normal.',
    detail:
      "Today's checklist and the most recent alert, nothing else.",
  },
]

export default function App() {
  const [session, setSession] = useState(null)
  const [checkingSession, setCheckingSession] = useState(true)

  // auth.js now returns accessToken.
  const { vitals, source } = useVitals(
    session?.accessToken
  )

  useEffect(() => {
    getCurrentSession()
      .then(setSession)
      .finally(() => setCheckingSession(false))
  }, [])

  if (checkingSession) {
    return (
      <div className="page centered">
        <p className="section-label">Loading…</p>
      </div>
    )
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

  function handleSignOut() {
    signOut()
    setSession(null)
  }

  return (
    <div className="page">
      <header className="topbar">
        <span className="wordmark">CareVerse</span>

        <div className="topbar-right">
          <span className="phase-tag">
            Signed in as {session.email} · role: {session.role}
          </span>

          <button
            className="signout-btn"
            onClick={handleSignOut}
          >
            Sign out
          </button>
        </div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">
            Cloud-based remote health monitoring
          </p>

          <h1>
            One patient's data.
            <br />
            <span className="accent">
              Three different views.
            </span>
          </h1>

          <p className="lede">
            CareVerse turns a continuous stream of simulated
            wearable readings into a live digital twin, then
            presents it differently depending on who's looking —
            patient, doctor, or caregiver.
          </p>
        </div>

        <div
          className="vitals-card"
          role="group"
          aria-label="Live vitals"
        >
          <PulseTrace />

          <div className="vitals-grid">
            <div className="vital">
              <span className="vital-label">
                Heart rate
              </span>

              <span className="vital-value">
                {vitals.hr.toFixed(0)}
                <small> bpm</small>
              </span>
            </div>

            <div className="vital">
              <span className="vital-label">
                SpO₂
              </span>

              <span className="vital-value">
                {vitals.spo2.toFixed(0)}
                <small>%</small>
              </span>
            </div>

            <div className="vital">
              <span className="vital-label">
                Temp
              </span>

              <span className="vital-value">
                {vitals.temp.toFixed(1)}
                <small>°C</small>
              </span>
            </div>
          </div>

          <p className="vitals-note">
            {source === 'live'
              ? '● Live — baseline loaded from API Gateway + Lambda + DynamoDB'
              : '○ Simulated fallback — API not reachable, check .env / Phase 2 setup'}
          </p>
        </div>
      </section>

      <section className="views">
        <p className="section-label">
          Same digital twin, adapted per role
        </p>

        <div className="views-grid">
          {VIEWS.map((v) => (
            <article
              className={`view-card${
                v.role.toLowerCase() === session.role
                  ? ' view-card-active'
                  : ''
              }`}
              key={v.role}
            >
              <p className="view-eyebrow">
                {v.eyebrow}
              </p>

              <h2>{v.role}</h2>

              <p className="view-summary">
                {v.summary}
              </p>

              <p className="view-detail">
                {v.detail}
              </p>
            </article>
          ))}
        </div>
      </section>

      <footer className="footer">
        <p>
          Educational prototype using simulated health data —
          not a clinical system.
        </p>
      </footer>
    </div>
  )
}