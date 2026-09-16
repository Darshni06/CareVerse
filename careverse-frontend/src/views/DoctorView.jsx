// CareVerse — UI fix to DoctorView
// Replace src/views/DoctorView.jsx with this file.
//
// FIXES:
// 1. X-axis was rendering every single timestamp label with no rotation or
//    skipping, so with readings 5-15 seconds apart they visually mashed
//    together into unreadable text. Now angled, skips labels when there
//    are many points, and the chart area has enough bottom margin to fit
//    rotated text.
// 2. Alert timestamps were full absolute datetimes ("9/15/2026, 9:42:39 PM")
//    which is slow to scan. Now shown as relative time ("3m ago"), which is
//    what a doctor glancing at a list actually wants — recency, not the
//    exact second, unless they hover/click for detail.

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'

function relativeTime(isoString) {
  const diffMs = Date.now() - new Date(isoString).getTime()
  const mins = Math.floor(diffMs / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  return new Date(isoString).toLocaleDateString()
}

export default function DoctorView({ summary }) {
  const rawHistory = summary?.history || []
  const chartData = rawHistory.map((h) => ({
    time: new Date(h.SK.replace('TIMESTAMP#', '')).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    heartRate: h.heartRate,
    spo2: h.spo2,
  }))

  // With many closely-spaced readings, showing every x-axis label just
  // produces overlapping text — skip labels so at most ~6 are shown.
  const tickInterval = chartData.length > 8 ? Math.ceil(chartData.length / 6) : 0

  return (
    <div className="doctor-view">
      <div className="doctor-header-row">
        <div className="doctor-stat">
          <span className="summary-label">Current risk</span>
          <span className={`risk-badge risk-${summary?.twin?.risk?.toLowerCase()}`}>
            {summary?.twin?.risk || '—'}
          </span>
        </div>
        <div className="doctor-stat">
          <span className="summary-label">Trend</span>
          <span className="summary-value">{summary?.trend}</span>
        </div>
        <div className="doctor-stat">
          <span className="summary-label">Recovery day</span>
          <span className="summary-value">{summary?.recoveryDay ?? '—'}</span>
        </div>
      </div>

      <div className="chart-card">
        <span className="summary-label">Heart rate &amp; SpO₂ — recent readings</span>
        {chartData.length > 1 ? (
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={chartData} margin={{ top: 16, right: 12, left: -12, bottom: 36 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(140,163,181,0.15)" />
              <XAxis
                dataKey="time"
                stroke="#8CA3B5"
                fontSize={11}
                interval={tickInterval}
                angle={-35}
                textAnchor="end"
                height={50}
              />
              <YAxis stroke="#8CA3B5" fontSize={11} />
              <Tooltip
                contentStyle={{ background: '#10283C', border: '1px solid rgba(143,227,211,0.3)', fontSize: 12 }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} verticalAlign="top" height={28} />
              <Line type="monotone" dataKey="heartRate" stroke="#2FB6A3" strokeWidth={2} dot={false} name="Heart rate" />
              <Line type="monotone" dataKey="spo2" stroke="#E85C4A" strokeWidth={2} dot={false} name="SpO₂" />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <p className="auth-hint">Not enough history yet — run the Phase 5 simulator for a while to populate this chart.</p>
        )}
      </div>

      <div className="doctor-lists">
        <div className="list-card">
          <span className="summary-label">Alert history</span>
          {summary?.recentAlerts?.length ? (
            summary.recentAlerts.map((a) => (
              <div className="alert-row" key={a.SK}>
                <span className={`alert-risk risk-${a.risk?.toLowerCase()}`}>{a.risk}</span>
                <span>HR {a.heartRate} · SpO₂ {a.spo2}%</span>
                <span className="alert-time" title={new Date(a.notifiedAt).toLocaleString()}>
                  {relativeTime(a.notifiedAt)}
                </span>
              </div>
            ))
          ) : (
            <p className="auth-hint">No alerts logged.</p>
          )}
        </div>

        <div className="list-card">
          <span className="summary-label">Medication adherence</span>
          {summary?.medications?.length ? (
            summary.medications.map((m) => (
              <div className="med-row" key={m.SK}>
                <span>{m.date}</span>
                <span>{m.medication}</span>
                <span className={m.taken ? 'med-taken' : 'med-missed'}>{m.taken ? 'Taken' : 'Missed'}</span>
              </div>
            ))
          ) : (
            <p className="auth-hint">No medication records.</p>
          )}
        </div>
      </div>
    </div>
  )
}
