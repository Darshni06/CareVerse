import AnimatedNumber from '../components/AnimatedNumber'
import DigitalTwinVisualization from '../components/DigitalTwinVisualization'
import {
  CheckIcon,
  CheckCircle2Icon,
  AlertTriangleIcon,
  AlertCircleIcon,
  ActivityIcon,
  ClockIcon,
  CalendarIcon,
  PillIcon,
  TypeIcon,
  SunIcon,
} from '../components/Icons'

const RISK_STATUS = {
  HIGH: {
    badge: 'Care Team Dispatched',
    headline: 'Your clinical care team has been notified.',
    detail: 'Recent digital twin readings were outside your baseline range. Please remain resting while a clinician reviews your telemetry.',
    tone: 'critical',
    color: '#C92A2A',
    Icon: AlertCircleIcon,
  },
  MEDIUM: {
    badge: 'Under Observation',
    headline: 'We are keeping a closer eye on your twin today.',
    detail: 'A recent reading deviated slightly from your typical patterns. Nothing urgent, but our clinical twin system is watching closely.',
    tone: 'warning',
    color: '#D97706',
    Icon: AlertTriangleIcon,
  },
}

const TREND_STATUS = {
  improving: {
    badge: 'Vitals Steady & Nominal',
    headline: 'Your recovery telemetry is on track.',
    detail: 'Your readings show consistent stabilization over the past several hours. Continue with your scheduled rest and recovery plan.',
    tone: 'normal',
    color: '#1E293B',
    Icon: CheckCircle2Icon,
  },
  stable: {
    badge: 'Readings Nominal',
    headline: 'Things are steady today.',
    detail: 'No anomalies detected since your last check-in. All telemetry remains well within your expected physiological parameters.',
    tone: 'normal',
    color: '#1E293B',
    Icon: CheckCircle2Icon,
  },
  worsening: {
    badge: 'Observation Recommended',
    headline: 'Your care team is monitoring subtle shifts.',
    detail: 'A slight deviation from your baseline has been registered by your digital twin. Your care team has this note on file.',
    tone: 'warning',
    color: '#D97706',
    Icon: AlertTriangleIcon,
  },
  'insufficient-data': {
    badge: 'Synchronizing Baseline',
    headline: 'Establishing your digital twin baseline.',
    detail: 'Continuous telemetry is streaming. Long-term trends will calibrate as additional readings accumulate.',
    tone: 'normal',
    color: '#1E293B',
    Icon: ActivityIcon,
  },
}

function resolveStatus(summary) {
  const risk = summary?.twin?.risk
  if (risk === 'HIGH') return RISK_STATUS.HIGH
  if (risk === 'MEDIUM') return RISK_STATUS.MEDIUM
  return TREND_STATUS[summary?.trend] || TREND_STATUS['insufficient-data']
}

/**
 * Element 2: Single contextual care tip chosen by a switch on twin.risk
 */
function getContextualCareTip(risk) {
  const normalized = (risk || 'LOW').toUpperCase()
  switch (normalized) {
    case 'HIGH':
      return {
        text: 'Please rest and keep your phone nearby',
        tone: 'critical',
        color: '#C92A2A',
      }
    case 'MEDIUM':
      return {
        text: 'Take it easy and stay hydrated',
        tone: 'warning',
        color: '#D97706',
      }
    case 'LOW':
    default:
      return {
        text: 'Keep up your normal routine',
        tone: 'normal',
        color: '#1E293B',
      }
  }
}

/**
 * Element 3: Compute count of consecutive taken: true entries from the end of the medications array
 */
function computeMedicationStreak(medications = []) {
  if (!Array.isArray(medications) || medications.length === 0) return 0
  let streak = 0
  for (let i = medications.length - 1; i >= 0; i--) {
    if (medications[i]?.taken) {
      streak++
    } else {
      break
    }
  }
  // Fallback for reverse-chronological order where today is at index 0
  if (streak === 0) {
    let streakFromStart = 0
    for (let i = 0; i < medications.length; i++) {
      if (medications[i]?.taken) {
        streakFromStart++
      } else {
        break
      }
    }
    if (streakFromStart > 0) return streakFromStart
  }
  return streak
}

export default function PatientView({ summary, prefs, setFontSize, setContrast }) {
  const status = resolveStatus(summary)
  const medicationTaken = summary?.medications?.[0]?.taken
  const StatusIcon = status.Icon || ActivityIcon

  // 1. Recovery progress bar calculation (against assumed 90-day total)
  const recoveryDay = typeof summary?.recoveryDay === 'number' ? summary.recoveryDay : 0
  const assumedTotalDays = 90
  const recoveryProgressPercent = Math.min(100, Math.max(0, Math.round((recoveryDay / assumedTotalDays) * 100)))

  // 2. Contextual care tip card
  const careTip = getContextualCareTip(summary?.twin?.risk)

  // 3. Medication streak line
  const medicationStreak = computeMedicationStreak(summary?.medications)

  return (
    <div className="patient-view">
      {/* Signature Digital Twin Centerpiece */}
      <section className="twin-hero-panel" aria-label="Digital Twin Centerpiece">
        <DigitalTwinVisualization summary={summary} />
      </section>

      {/* Role-Specific Element 1: Recovery Progress Bar */}
      <section className="recovery-progress-card" aria-label="Recovery Progress Tracker">
        <div className="recovery-progress-header">
          <span className="section-label-inline">Recovery Milestone</span>
          <span className="recovery-progress-ratio">
            <strong className="tabular-num">{recoveryDay}</strong> / {assumedTotalDays} Days ({recoveryProgressPercent}%)
          </span>
        </div>
        <div
          className="recovery-bar-track"
          role="progressbar"
          aria-valuenow={recoveryDay}
          aria-valuemin={0}
          aria-valuemax={assumedTotalDays}
        >
          <div className="recovery-bar-fill" style={{ width: `${recoveryProgressPercent}%` }} />
        </div>
        <p className="recovery-progress-label">
          Day {recoveryDay} of your recovery journey
        </p>
      </section>

      {/* Primary reassuring status card */}
      <section className={`patient-status-card status-${status.tone}`} aria-live="polite">
        <div className="patient-status-header">
          <div className="patient-status-icon-box" style={{ borderColor: status.color, color: status.color }}>
            <StatusIcon size={22} color={status.color} />
          </div>
          <span className="patient-status-pill" style={{ borderColor: status.color, color: status.color }}>
            {status.badge}
          </span>
        </div>
        <h2 className="patient-status-headline">{status.headline}</h2>
        <p className="patient-status-detail">{status.detail}</p>
      </section>

      {/* Role-Specific Element 2: Contextual Care Tip Card */}
      <section className="care-tip-card" aria-label="Contextual Care Tip">
        <div className="care-tip-badge">
          <span className="section-label-inline">Care Team Recommendation</span>
          <span className="care-tip-pill" style={{ borderColor: careTip.color, color: careTip.color }}>
            Active Advisory
          </span>
        </div>
        <p className="care-tip-text">“{careTip.text}”</p>
      </section>

      {/* Simple, reassuring summary cards with Role-Specific Element 3: Streak Line */}
      <div className="patient-simple-row">
        <div className="patient-simple-item">
          <div className="patient-item-header">
            <PillIcon size={16} className="patient-item-icon" />
            <span className="patient-simple-label">Daily Medication</span>
          </div>
          <div className="patient-item-content">
            <span className={`patient-med-status ${medicationTaken ? 'taken' : 'pending'}`}>
              {medicationTaken ? (
                <>
                  <CheckIcon size={16} color="#1E293B" />
                  <span>Taken today</span>
                </>
              ) : (
                <>
                  <ClockIcon size={16} color="#D97706" />
                  <span>Awaiting confirmation</span>
                </>
              )}
            </span>

            {/* Element 3: Medication Streak Line */}
            <div className="patient-streak-line">
              <CheckIcon size={13} color="#1E293B" />
              <span>{medicationStreak} {medicationStreak === 1 ? 'day' : 'days'} of consistent medication</span>
            </div>
          </div>
        </div>

        <div className="patient-simple-item">
          <div className="patient-item-header">
            <CalendarIcon size={16} className="patient-item-icon" />
            <span className="patient-simple-label">Recovery Timeline</span>
          </div>
          <div className="patient-item-content">
            <span className="patient-simple-value">
              {summary?.recoveryDay !== undefined ? (
                <>
                  Day <AnimatedNumber value={summary.recoveryDay} />
                </>
              ) : (
                '—'
              )}
            </span>
            <span className="patient-sub-metric">Target: 90 days total observation</span>
          </div>
        </div>
      </div>

      {/* Accessibility controls — preserved and fully functional */}
      <div className="accessibility-controls" aria-label="Display accessibility controls">
        <div className="accessibility-title-row">
          <TypeIcon size={14} className="accessibility-icon" />
          <span className="section-label-inline">Display &amp; Accessibility</span>
        </div>
        <div className="accessibility-buttons">
          <button
            type="button"
            className={`pref-btn ${prefs.fontSize === 'normal' ? 'active' : ''}`}
            onClick={() => setFontSize('normal')}
            aria-pressed={prefs.fontSize === 'normal'}
          >
            Normal text
          </button>
          <button
            type="button"
            className={`pref-btn ${prefs.fontSize === 'large' ? 'active' : ''}`}
            onClick={() => setFontSize('large')}
            aria-pressed={prefs.fontSize === 'large'}
          >
            Large text
          </button>
          <button
            type="button"
            className={`pref-btn contrast-toggle ${prefs.contrast === 'high' ? 'active' : ''}`}
            onClick={() => setContrast(prefs.contrast === 'high' ? 'normal' : 'high')}
            aria-pressed={prefs.contrast === 'high'}
          >
            <SunIcon size={14} />
            <span>{prefs.contrast === 'high' ? 'High contrast: On' : 'High contrast: Off'}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
