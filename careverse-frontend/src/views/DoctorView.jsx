import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'

export default function DoctorView({ summary }) {
  const chartData = (summary?.history || []).map((h) => ({
    time: new Date(h.SK.replace('TIMESTAMP#', '')).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    heartRate: h.heartRate,
    spo2: h.spo2,
  }))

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
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={chartData} margin={{ top: 16, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(140,163,181,0.15)" />
              <XAxis dataKey="time" stroke="#8CA3B5" fontSize={11} />
              <YAxis stroke="#8CA3B5" fontSize={11} />
              <Tooltip
                contentStyle={{ background: '#10283C', border: '1px solid rgba(143,227,211,0.3)', fontSize: 12 }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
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
                <span className="alert-time">{new Date(a.notifiedAt).toLocaleString()}</span>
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
