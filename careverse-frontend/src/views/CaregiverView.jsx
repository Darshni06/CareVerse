export default function CaregiverView({ summary }) {
  const medicationTaken = summary?.medications?.[0]?.taken
  const risk = summary?.twin?.risk || 'LOW'
  const mostRecentAlert = summary?.recentAlerts?.[0]

  return (
    <div className="caregiver-view">
      <div className="checklist-card">
        <span className="summary-label">Today's checklist</span>
        <div className="checklist-row">
          <span className={`checklist-icon ${medicationTaken ? 'checklist-done' : 'checklist-pending'}`}>
            {medicationTaken ? '✓' : '•'}
          </span>
          <span>Medication {medicationTaken ? 'taken' : 'not yet confirmed'}</span>
        </div>
        <div className="checklist-row">
          <span className={`checklist-icon ${risk === 'LOW' ? 'checklist-done' : 'checklist-pending'}`}>
            {risk === 'LOW' ? '✓' : '•'}
          </span>
          <span>Activity: {risk === 'LOW' ? 'normal' : 'needs attention'}</span>
        </div>
      </div>

      <div className="checklist-card">
        <span className="summary-label">Most recent alert</span>
        {mostRecentAlert ? (
          <div className="alert-row">
            <span className={`alert-risk risk-${mostRecentAlert.risk?.toLowerCase()}`}>{mostRecentAlert.risk}</span>
            <span>HR {mostRecentAlert.heartRate} · SpO₂ {mostRecentAlert.spo2}%</span>
            <span className="alert-time">{new Date(mostRecentAlert.notifiedAt).toLocaleString()}</span>
          </div>
        ) : (
          <p className="auth-hint">No alerts recently — nothing to act on.</p>
        )}
      </div>
    </div>
  )
}
