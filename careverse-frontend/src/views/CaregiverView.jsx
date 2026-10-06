import AnimatedNumber from '../components/AnimatedNumber'
import {
  CheckIcon,
  ClockIcon,
  AlertTriangleIcon,
  AlertCircleIcon,
  CheckCircle2Icon,
  PhoneIcon,
} from '../components/Icons'

/**
 * Role-Specific Element 1: Third-person plain-language status line
 * Follows the same risk-first logic pattern as PatientView, rephrased in third person.
 */
function resolveThirdPersonStatus(summary) {
  const risk = (summary?.twin?.risk || 'LOW').toUpperCase()

  if (risk === 'HIGH') {
    return {
      headline: 'The care team has been alerted for the patient.',
      detail: 'Recent digital twin readings were outside the baseline range. Please ensure the patient is resting and keep a line of communication open.',
      tone: 'critical',
      color: '#C92A2A',
      Icon: AlertCircleIcon,
    }
  }

  if (risk === 'MEDIUM') {
    return {
      headline: 'The patient is under closer observation today.',
      detail: 'Recent telemetry drifted slightly outside usual parameters. Nothing urgent is indicated, but checking in on rest and hydration is recommended.',
      tone: 'warning',
      color: '#D97706',
      Icon: AlertTriangleIcon,
    }
  }

  const trend = summary?.trend
  if (trend === 'worsening') {
    return {
      headline: 'The care team is monitoring subtle shifts in patient vitals.',
      detail: 'A slight deviation from baseline has been registered by the twin. Clinicians have this note on file for follow-up.',
      tone: 'warning',
      color: '#D97706',
      Icon: AlertTriangleIcon,
    }
  }

  if (trend === 'improving' || trend === 'stable') {
    return {
      headline: 'The patient is recovering steadily today.',
      detail: 'All vital signs and continuous digital twin telemetry remain stable and within expected normal parameters.',
      tone: 'normal',
      color: '#1E293B',
      Icon: CheckCircle2Icon,
    }
  }

  return {
    headline: 'Establishing baseline telemetry for the patient.',
    detail: 'Continuous twin monitoring is active. Long-term trends will calibrate as additional telemetry points are recorded.',
    tone: 'normal',
    color: '#1E293B',
    Icon: CheckCircle2Icon,
  }
}

/**
 * Role-Specific Element 3: Medication streak computation (from end of medications array)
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

export default function CaregiverView({ summary }) {
  const medicationTaken = summary?.medications?.[0]?.taken
  const risk = (summary?.twin?.risk || 'LOW').toUpperCase()
  const mostRecentAlert = summary?.recentAlerts?.[0]
  const completedCount = (medicationTaken ? 1 : 0) + (risk === 'LOW' ? 1 : 0)

  // 1. Third-person plain-language status line
  const thirdPersonStatus = resolveThirdPersonStatus(summary)
  const StatusIcon = thirdPersonStatus.Icon

  // 2. Call care team condition: appears ONLY when twin.risk is MEDIUM or HIGH
  const showCallCareTeam = risk === 'MEDIUM' || risk === 'HIGH'
  const callCardTone = risk === 'HIGH' ? 'critical' : 'warning'
  const callCardColor = risk === 'HIGH' ? '#C92A2A' : '#D97706'

  // 3. Medication streak line
  const medicationStreak = computeMedicationStreak(summary?.medications)

  // Determine risk alert colors for bottom card
  const alertRisk = (mostRecentAlert?.risk || 'LOW').toUpperCase()
  let alertColor = '#1E293B'
  if (alertRisk === 'HIGH') alertColor = '#C92A2A'
  else if (alertRisk === 'MEDIUM') alertColor = '#D97706'

  return (
    <div className="caregiver-view">
      {/* Role-Specific Element 1: Third-Person Plain-Language Status Card */}
      <section className={`caregiver-third-person-card status-${thirdPersonStatus.tone}`} aria-live="polite">
        <div className="caregiver-third-person-header">
          <div
            className="caregiver-status-icon-box"
            style={{ borderColor: thirdPersonStatus.color, color: thirdPersonStatus.color }}
          >
            <StatusIcon size={20} color={thirdPersonStatus.color} />
          </div>
          <span
            className="caregiver-status-pill"
            style={{ borderColor: thirdPersonStatus.color, color: thirdPersonStatus.color }}
          >
            Patient Status Brief
          </span>
        </div>
        <h3 className="caregiver-third-person-headline">{thirdPersonStatus.headline}</h3>
        <p className="caregiver-third-person-detail">{thirdPersonStatus.detail}</p>
      </section>

      {/* Role-Specific Element 2: 'Call Care Team' Action Card (appears ONLY on MEDIUM or HIGH risk) */}
      {showCallCareTeam && (
        <section
          className={`caregiver-call-action-card tone-${callCardTone}`}
          style={{ borderColor: callCardColor }}
          aria-label="Care team contact action"
        >
          <div className="call-action-body">
            <div
              className="call-action-icon-circle"
              style={{ backgroundColor: callCardColor }}
            >
              <PhoneIcon size={18} color="#FFFFFF" />
            </div>
            <div className="call-action-text-block">
              <h4 className="call-action-title" style={{ color: callCardColor }}>
                {risk === 'HIGH' ? 'Immediate Care Team Coordination' : 'Attending Physician Check-In'}
              </h4>
              <p className="call-action-description">
                {risk === 'HIGH'
                  ? 'Digital twin registered elevated clinical risk. Contact the on-call physician line to verify patient status.'
                  : 'Digital twin registered moderate physiological variance. Routine nursing support line is open.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="call-care-team-btn"
            style={{ backgroundColor: callCardColor }}
            onClick={(e) => {
              e.currentTarget.classList.add('btn-pressed')
              setTimeout(() => e.currentTarget.classList.remove('btn-pressed'), 300)
            }}
          >
            <PhoneIcon size={15} color="#FFFFFF" />
            <span>Call Care Team</span>
          </button>
        </section>
      )}

      {/* Daily Tasks Checklist Card with Role-Specific Element 3: Medication Streak */}
      <section className="checklist-card" aria-label="Today's caregiver action items">
        <div className="checklist-card-header">
          <div>
            <span className="section-label-inline">Care Routine Protocol</span>
            <h3 className="checklist-title">Daily Action Checklist</h3>
          </div>
          <span className={`checklist-progress-pill ${completedCount === 2 ? 'all-done' : 'partial'}`}>
            <span className="tabular-num">{completedCount}/2 Completed</span>
          </span>
        </div>

        {/* Role-Specific Element 3: Medication streak line */}
        <div className="caregiver-streak-bar">
          <CheckIcon size={14} color="#1E293B" />
          <span>Medication confirmed {medicationStreak} {medicationStreak === 1 ? 'day' : 'days'} running</span>
        </div>

        <div className="checklist-items-stack" role="list">
          {/* Medication Task */}
          <div
            role="listitem"
            className={`checklist-item-card ${medicationTaken ? 'is-complete' : 'is-pending'}`}
          >
            <div
              className={`checklist-icon-box ${medicationTaken ? 'checklist-done' : 'checklist-pending'}`}
              aria-label={medicationTaken ? 'Completed' : 'Pending'}
            >
              {medicationTaken ? (
                <CheckIcon size={16} color="#1E293B" />
              ) : (
                <ClockIcon size={16} color="#D97706" />
              )}
            </div>
            <div className="checklist-item-info">
              <span className="checklist-item-name">Prescription Regimen</span>
              <span className="checklist-item-desc">
                {medicationTaken
                  ? 'Daily dosage confirmed and verified in twin log'
                  : 'Awaiting daily dose confirmation — patient reminder advised'}
              </span>
            </div>
            <span className={`task-status-badge ${medicationTaken ? 'status-done' : 'status-action'}`}>
              {medicationTaken ? 'Confirmed' : 'Pending'}
            </span>
          </div>

          {/* Activity / Risk Task */}
          <div
            role="listitem"
            className={`checklist-item-card ${risk === 'LOW' ? 'is-complete' : 'is-pending'}`}
          >
            <div
              className={`checklist-icon-box ${risk === 'LOW' ? 'checklist-done' : 'checklist-warning'}`}
              aria-label={risk === 'LOW' ? 'Normal' : 'Requires attention'}
            >
              {risk === 'LOW' ? (
                <CheckIcon size={16} color="#1E293B" />
              ) : (
                <AlertTriangleIcon size={16} color={risk === 'HIGH' ? '#C92A2A' : '#D97706'} />
              )}
            </div>
            <div className="checklist-item-info">
              <span className="checklist-item-name">Physiological Twin Stability</span>
              <span className="checklist-item-desc">
                {risk === 'LOW'
                  ? 'Continuous telemetry is steady within baseline parameters'
                  : `Elevated observation recommended — risk level registered as ${risk}`}
              </span>
            </div>
            <span className={`task-status-badge ${risk === 'LOW' ? 'status-done' : 'status-alert'}`}>
              {risk === 'LOW' ? 'Nominal' : 'Attention'}
            </span>
          </div>
        </div>
      </section>

      {/* Most Recent Alert Callout */}
      <section className="checklist-card caregiver-alert-card" aria-label="Most recent patient alert">
        <div className="checklist-card-header">
          <div>
            <span className="section-label-inline">Clinical Event Dispatch</span>
            <h3 className="checklist-title">Recent Twin Anomaly</h3>
          </div>
          <span className="alert-feed-tag">Live Stream</span>
        </div>

        {mostRecentAlert ? (
          <div className="caregiver-alert-box" style={{ borderColor: alertColor }}>
            <div className="caregiver-alert-top">
              <span
                className={`alert-risk risk-${alertRisk.toLowerCase()}`}
                style={{ color: alertColor, borderColor: alertColor }}
              >
                {alertRisk} SEVERITY
              </span>
              <span className="alert-time">
                <ClockIcon size={12} className="alert-clock-icon" />
                <span>
                  {new Date(mostRecentAlert.notifiedAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </span>
            </div>
            <div className="caregiver-alert-vitals">
              <div className="caregiver-vital-pill">
                <span className="pill-tag">Heart Rate</span>
                <strong className="pill-val tabular-num">
                  <AnimatedNumber value={mostRecentAlert.heartRate} suffix=" bpm" />
                </strong>
              </div>
              <div className="caregiver-vital-pill">
                <span className="pill-tag">Blood Oxygen</span>
                <strong className="pill-val tabular-num" style={{ color: '#C5A059' }}>
                  <AnimatedNumber value={mostRecentAlert.spo2} suffix="%" />
                </strong>
              </div>
            </div>
            <p className="caregiver-alert-note">
              Telemetry flagged deviation to attending physician. Check in with patient if shortness of breath or fatigue is reported.
            </p>
          </div>
        ) : (
          <div className="caregiver-empty-alert">
            <CheckCircle2Icon size={22} color="#1E293B" className="empty-icon" />
            <div className="empty-alert-text">
              <p className="empty-title">Twin Telemetry Nominal</p>
              <p className="auth-hint">
                No clinical anomalies have occurred. All telemetry values are currently within safe baseline ranges.
              </p>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
