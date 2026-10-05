import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'
import AnimatedNumber from '../components/AnimatedNumber'
import DigitalTwinVisualization from '../components/DigitalTwinVisualization'
import {
  ActivityIcon,
  AlertCircleIcon,
  AlertTriangleIcon,
  CheckIcon,
  ClockIcon,
  CalendarIcon,
  TrendingUpIcon,
  XCircleIcon,
  PillIcon,
} from '../components/Icons'

function relativeTime(isoString) {
  if (!isoString) return '—'
  const diffMs = Date.now() - new Date(isoString).getTime()
  const mins = Math.floor(diffMs / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  return new Date(isoString).toLocaleDateString()
}

function CustomChartTooltip({ active, payload, label }) {
  if (active && payload && payload.length) {
    return (
      <div className="chart-tooltip-box">
        <div className="tooltip-header">
          <ClockIcon size={12} className="tooltip-clock" />
          <span>{label}</span>
        </div>
        <div className="tooltip-metrics">
          {payload.map((entry) => (
            <div key={entry.name} className="tooltip-metric-item">
              <span className="tooltip-indicator" style={{ backgroundColor: entry.color }} />
              <span className="tooltip-metric-name">{entry.name}:</span>
              <strong className="tooltip-metric-val tabular-num">
                {entry.value} {entry.dataKey === 'heartRate' ? 'bpm' : '%'}
              </strong>
            </div>
          ))}
        </div>
      </div>
    )
  }
  return null
}

export default function DoctorView({ summary }) {
  const rawHistory = summary?.history || []
  const chartData = rawHistory.map((h) => ({
    time: new Date(h.SK.replace('TIMESTAMP#', '')).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
    heartRate: h.heartRate,
    spo2: h.spo2,
  }))

  const latestReading = rawHistory[rawHistory.length - 1]
  const currentRisk = (summary?.twin?.risk || 'LOW').toUpperCase()

  // Status mapping
  let riskColor = '#1E293B'
  let RiskIcon = CheckIcon
  if (currentRisk === 'HIGH') {
    riskColor = '#C92A2A'
    RiskIcon = AlertCircleIcon
  } else if (currentRisk === 'MEDIUM') {
    riskColor = '#D97706'
    RiskIcon = AlertTriangleIcon
  }

  // Skip intermediate labels on x-axis
  const tickInterval = chartData.length > 7 ? Math.ceil(chartData.length / 6) : 0

  return (
    <div className="doctor-view">
      {/* Visual Centerpiece: Digital Twin Holographic Radial Panel */}
      <section className="twin-hero-panel" aria-label="Digital Twin Telemetry Centerpiece">
        <DigitalTwinVisualization summary={summary} />
      </section>

      {/* Clinical Telemetry Metric Cards */}
      <div className="doctor-header-row">
        <div className="doctor-stat">
          <div className="stat-label-row">
            <span className="section-label-inline">Clinical Risk</span>
            <RiskIcon size={14} color={riskColor} />
          </div>
          <span
            className={`risk-badge risk-${currentRisk.toLowerCase()}`}
            style={{ color: riskColor, borderColor: riskColor }}
          >
            <RiskIcon size={12} color={riskColor} />
            {currentRisk}
          </span>
        </div>

        <div className="doctor-stat">
          <div className="stat-label-row">
            <span className="section-label-inline">Trend Signal</span>
            <TrendingUpIcon size={14} className="stat-icon-charcoal" />
          </div>
          <span className="summary-value trend-label">{summary?.trend || 'Calibrating'}</span>
        </div>

        <div className="doctor-stat">
          <div className="stat-label-row">
            <span className="section-label-inline">Recovery Day</span>
            <CalendarIcon size={14} className="stat-icon-charcoal" />
          </div>
          <span className="summary-value">
            {summary?.recoveryDay !== undefined ? (
              <>
                Day <AnimatedNumber value={summary.recoveryDay} />
              </>
            ) : (
              '—'
            )}
          </span>
        </div>

        {latestReading && (
          <div className="doctor-stat doctor-stat-vitals">
            <div className="stat-label-row">
              <span className="section-label-inline">Latest Stream</span>
              <ActivityIcon size={14} color="#C5A059" />
            </div>
            <div className="latest-vitals-values">
              <span className="vital-item">
                <span className="vital-tag">HR</span>
                <strong className="vital-val tabular-num">
                  <AnimatedNumber value={latestReading.heartRate} suffix=" bpm" />
                </strong>
              </span>
              <span className="vital-divider">·</span>
              <span className="vital-item">
                <span className="vital-tag">SpO₂</span>
                <strong className="vital-val tabular-num" style={{ color: '#C5A059' }}>
                  <AnimatedNumber value={latestReading.spo2} suffix="%" />
                </strong>
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Telemetry Chart Card: Obsidian Black & Champagne Gold lines */}
      <div className="chart-card">
        <div className="chart-card-header">
          <div>
            <span className="section-label-inline">Continuous Physiological Stream</span>
            <h3 className="chart-title">Heart Rate &amp; Blood Oxygen Dynamics</h3>
          </div>
          <div className="chart-live-badge">
            <span className="live-dot" />
            <span>Active Twin Telemetry</span>
          </div>
        </div>

        {chartData.length > 1 ? (
          <div className="chart-wrapper">
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={chartData} margin={{ top: 20, right: 16, left: -10, bottom: 28 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E6E4DF" vertical={false} />
                <XAxis
                  dataKey="time"
                  stroke="#605E59"
                  fontSize={11}
                  interval={tickInterval}
                  angle={-25}
                  textAnchor="end"
                  height={44}
                  tick={{ fill: '#605E59' }}
                />
                <YAxis
                  stroke="#605E59"
                  fontSize={11}
                  domain={['auto', 'auto']}
                  tick={{ fill: '#605E59' }}
                />
                <Tooltip content={<CustomChartTooltip />} />
                <Legend
                  wrapperStyle={{ fontSize: 12, paddingTop: '8px' }}
                  verticalAlign="top"
                  height={32}
                />
                {/* Heart Rate: Obsidian Black (#1C1B18) */}
                <Line
                  type="monotone"
                  dataKey="heartRate"
                  stroke="#1C1B18"
                  strokeWidth={2.4}
                  dot={{ r: 3, fill: '#1C1B18', strokeWidth: 0 }}
                  activeDot={{ r: 6, fill: '#C5A059', stroke: '#FFFFFF', strokeWidth: 2 }}
                  name="Heart rate (bpm)"
                  isAnimationActive={true}
                  animationDuration={800}
                  animationEasing="ease-out"
                />
                {/* SpO2: Champagne Gold (#C5A059) */}
                <Line
                  type="monotone"
                  dataKey="spo2"
                  stroke="#C5A059"
                  strokeWidth={2.4}
                  dot={{ r: 3, fill: '#C5A059', strokeWidth: 0 }}
                  activeDot={{ r: 6, fill: '#1C1B18', stroke: '#FFFFFF', strokeWidth: 2 }}
                  name="SpO₂ (%)"
                  isAnimationActive={true}
                  animationDuration={800}
                  animationEasing="ease-out"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="chart-empty-state">
            <ActivityIcon size={32} className="empty-icon text-charcoal" />
            <p className="empty-title">Awaiting Telemetry Stream</p>
            <p className="auth-hint">
              Continuous history will plot automatically as real-time readings are recorded.
            </p>
          </div>
        )}
      </div>

      {/* Clinical Lists: Alert History & Medication Adherence */}
      <div className="doctor-lists">
        <div className="list-card">
          <div className="list-card-header">
            <span className="section-label-inline">Alert History</span>
            <span className="list-count-badge">{summary?.recentAlerts?.length || 0} events</span>
          </div>

          {summary?.recentAlerts?.length ? (
            <div className="alert-list-container">
              {summary.recentAlerts.map((a) => {
                const alertRisk = (a.risk || 'LOW').toUpperCase()
                let aColor = '#1E293B'
                if (alertRisk === 'HIGH') aColor = '#C92A2A'
                else if (alertRisk === 'MEDIUM') aColor = '#D97706'

                return (
                  <div className="alert-row" key={a.SK}>
                    <span
                      className={`alert-risk risk-${alertRisk.toLowerCase()}`}
                      style={{ color: aColor, borderColor: aColor }}
                    >
                      {alertRisk}
                    </span>
                    <div className="alert-vitals">
                      <span>
                        HR <strong className="tabular-num">{a.heartRate}</strong>
                      </span>
                      <span className="alert-sep">·</span>
                      <span>
                        SpO₂ <strong className="tabular-num">{a.spo2}%</strong>
                      </span>
                    </div>
                    <span
                      className="alert-time"
                      title={new Date(a.notifiedAt).toLocaleString()}
                    >
                      <ClockIcon size={12} className="alert-clock-icon" />
                      <span>{relativeTime(a.notifiedAt)}</span>
                    </span>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="list-empty-state">
              <CheckIcon size={24} color="#1E293B" className="empty-icon" />
              <p className="empty-title">Nominal Baseline</p>
              <p className="auth-hint">No critical clinical alerts registered during this window.</p>
            </div>
          )}
        </div>

        <div className="list-card">
          <div className="list-card-header">
            <span className="section-label-inline">Medication Schedule</span>
            <span className="list-count-badge">{summary?.medications?.length || 0} records</span>
          </div>

          {summary?.medications?.length ? (
            <div className="med-list-container">
              {summary.medications.map((m) => (
                <div className="med-row" key={m.SK}>
                  <span className="med-date">{m.date}</span>
                  <span className="med-name">{m.medication}</span>
                  <span className={`med-badge ${m.taken ? 'med-taken' : 'med-missed'}`}>
                    {m.taken ? (
                      <>
                        <CheckIcon size={13} color="#1E293B" />
                        <span>Taken</span>
                      </>
                    ) : (
                      <>
                        <XCircleIcon size={13} color="#C92A2A" />
                        <span>Missed</span>
                      </>
                    )}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="list-empty-state">
              <PillIcon size={24} color="#605E59" className="empty-icon" />
              <p className="empty-title">No Medication Records</p>
              <p className="auth-hint">Prescription schedules will display here when logged.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
