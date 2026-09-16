// CareVerse — UI fix to PatientView
// Replace src/views/PatientView.jsx with this file.
//
// FIX: previously this only looked at `summary.trend` ("improving" /
// "worsening" / "stable"), which meant a patient could see "going well"
// at the exact moment the Doctor view showed risk: HIGH — because trend
// is a slower-moving average while risk reflects the very latest reading.
// Now risk is checked FIRST (it's the more urgent, current-moment signal),
// and trend is only used to add nuance when risk is LOW.

const RISK_STATUS = {
  HIGH: {
    headline: 'Your care team has been notified.',
    detail: 'One or more recent readings were outside the usual range. Try to stay resting — someone may follow up with you shortly.',
    tone: 'attention',
  },
  MEDIUM: {
    headline: "We're keeping a closer eye on things right now.",
    detail: 'A recent reading was a little outside your usual range. Nothing urgent, just worth noting.',
    tone: 'watch',
  },
}

const TREND_STATUS = {
  improving: {
    headline: 'Your recovery is going well.',
    detail: "Your readings have been getting steadier. Keep doing what you're doing.",
    tone: 'good',
  },
  stable: {
    headline: 'Things are steady today.',
    detail: 'No major changes since yesterday. Everything looks normal.',
    tone: 'good',
  },
  worsening: {
    headline: 'Your care team is keeping an extra eye on you.',
    detail: 'A few of your recent readings have been trending the wrong way. This has already been flagged to your doctor.',
    tone: 'watch',
  },
  'insufficient-data': {
    headline: 'Getting to know your patterns.',
    detail: 'We need a little more data before we can show a trend. Check back soon.',
    tone: 'neutral',
  },
}

function resolveStatus(summary) {
  const risk = summary?.twin?.risk
  // Current risk takes priority — it's the most recent signal and should
  // never be contradicted by a slower-moving multi-reading trend average.
  if (risk === 'HIGH') return RISK_STATUS.HIGH
  if (risk === 'MEDIUM') return RISK_STATUS.MEDIUM
  return TREND_STATUS[summary?.trend] || TREND_STATUS['insufficient-data']
}

export default function PatientView({ summary, prefs, setFontSize, setContrast }) {
  const status = resolveStatus(summary)
  const medicationTaken = summary?.medications?.[0]?.taken

  return (
    <div className="patient-view">
      <div className={`patient-status-card status-${status.tone}`}>
        <p className="patient-status-headline">{status.headline}</p>
        <p className="patient-status-detail">{status.detail}</p>
      </div>

      <div className="patient-simple-row">
        <div className="patient-simple-item">
          <span className="patient-simple-label">Medication</span>
          <span className="patient-simple-value">{medicationTaken ? 'Taken today ✓' : 'Not yet confirmed'}</span>
        </div>
        <div className="patient-simple-item">
          <span className="patient-simple-label">Day of recovery</span>
          <span className="patient-simple-value">{summary?.recoveryDay ?? '—'}</span>
        </div>
      </div>

      <div className="accessibility-controls">
        <span className="summary-label">Display settings</span>
        <div className="accessibility-buttons">
          <button
            className={prefs.fontSize === 'normal' ? 'active' : ''}
            onClick={() => setFontSize('normal')}
          >
            Normal text
          </button>
          <button
            className={prefs.fontSize === 'large' ? 'active' : ''}
            onClick={() => setFontSize('large')}
          >
            Large text
          </button>
          <button
            className={prefs.contrast === 'high' ? 'active' : ''}
            onClick={() => setContrast(prefs.contrast === 'high' ? 'normal' : 'high')}
          >
            {prefs.contrast === 'high' ? 'High contrast: on' : 'High contrast: off'}
          </button>
        </div>
      </div>
    </div>
  )
}
