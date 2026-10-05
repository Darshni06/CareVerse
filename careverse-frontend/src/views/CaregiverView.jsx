import AnimatedNumber from '../components/AnimatedNumber'
import {
  CheckIcon,
  ClockIcon,
  AlertTriangleIcon,
  CheckCircle2Icon,
} from '../components/Icons'

export default function CaregiverView({ summary }) {
  const medicationTaken = summary?.medications?.[0]?.taken
  const risk = (summary?.twin?.risk || 'LOW').toUpperCase()
  const mostRecentAlert = summary?.recentAlerts?.[0]
  const completedCount = (medicationTaken ? 1 : 0) + (risk === 'LOW' ? 1 : 0)

  // Determine risk alert colors
  const alertRisk = (mostRecentAlert?.risk || 'LOW').toUpperCase()
  let alertColor = '#1E293B'
  if (alertRisk === 'HIGH') alertColor = '#C92A2A'
  else if (alertRisk === 'MEDIUM') alertColor = '#D97706'

  return (
    <div className="caregiver-view">
      {/* Daily Tasks Checklist Card */}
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
