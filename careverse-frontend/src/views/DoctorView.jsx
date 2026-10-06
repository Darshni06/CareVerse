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

  // Role-Specific Element 1: Vitals statistics across history array (min/max/avg)
  const hrVals = rawHistory.map((h) => h.heartRate).filter((v) => typeof v === 'number' && !isNaN(v))
  const spo2Vals = rawHistory.map((h) => h.spo2).filter((v) => typeof v === 'number' && !isNaN(v))
  const minHR = hrVals.length ? Math.min(...hrVals) : null
  const maxHR = hrVals.length ? Math.max(...hrVals) : null
  const avgHR = hrVals.length ? Math.round(hrVals.reduce((a, b) => a + b, 0) / hrVals.length) : null

  const minSpo2 = spo2Vals.length ? Math.min(...spo2Vals) : null
  const maxSpo2 = spo2Vals.length ? Math.max(...spo2Vals) : null
  const avgSpo2 = spo2Vals.length ? Math.round(spo2Vals.reduce((a, b) => a + b, 0) / spo2Vals.length) : null

  // Role-Specific Element 2: Risk distribution across history[].risk
  let lowRiskCount = 0
  let medRiskCount = 0
  let highRiskCount = 0
  rawHistory.forEach((h) => {
    const r = (h.risk || (h.heartRate > 100 || h.spo2 < 90 ? 'HIGH' : h.heartRate > 90 || h.spo2 < 95 ? 'MEDIUM' : 'LOW')).toUpperCase()
    if (r === 'HIGH') highRiskCount++
    else if (r === 'MEDIUM') medRiskCount++
    else lowRiskCount++
  })
  const totalRiskPoints = lowRiskCount + medRiskCount + highRiskCount || (rawHistory.length ? rawHistory.length : 1)
  const lowRiskPct = Math.round((lowRiskCount / totalRiskPoints) * 100)
  const medRiskPct = Math.round((medRiskCount / totalRiskPoints) * 100)
  const highRiskPct = Math.max(0, 100 - lowRiskPct - medRiskPct)

  // Role-Specific Element 3: Medication adherence percentage across full medications array
  const medicationsList = summary?.medications || []
  const totalMeds = medicationsList.length
  const takenMeds = medicationsList.filter((m) => m.taken).length
  const adherencePct = totalMeds > 0 ? Math.round((takenMeds / totalMeds) * 100) : 0

  // Role-Specific Element 4: Clinical Info
  const condition = summary?.profile?.condition || 'Post-viral recovery'
  const admissionDate = summary?.profile?.admissionDate || '2026-08-10'

  // Skip intermediate labels on x-axis
  const tickInterval = chartData.length > 7 ? Math.ceil(chartData.length / 6) : 0

  return (
    <div className="doctor-view">
      {/* Visual Centerpiece: Digital Twin Holographic Radial Panel */}
      <section className="twin-hero-panel" aria-label="Digital Twin Telemetry Centerpiece">
        <DigitalTwinVisualization summary={summary} />
      </section>

      {/* Role-Specific Element 4: Patient Clinical Info Card */}
      <section className="doctor-clinical-info-card" aria-label="Patient Clinical Profile">
        <div className="clinical-info-header">
          <span className="section-label-inline">Clinical Profile &amp; Admission</span>
          <span className="clinical-patient-id">{summary?.profile?.patientId || 'P1024'}</span>
        </div>
        <div className="clinical-info-grid">
          <div className="clinical-info-item">
            <span className="clinical-info-label">Diagnosed Condition</span>
            <strong className="clinical-info-val">{condition}</strong>
          </div>
          <div className="clinical-info-item">
            <span className="clinical-info-label">Admission Date</span>
            <strong className="clinical-info-val tabular-num">{admissionDate}</strong>
          </div>
        </div>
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

      {/* Role-Specific Element 1: Vitals Statistics Card (Min/Max/Avg) */}
      <section className="doctor-vitals-stat-card" aria-label="Aggregate Vitals Statistics">
        <div className="vitals-stat-header">
          <span className="section-label-inline">Telemetry Range Analytics (History Aggregate)</span>
          <span className="vitals-sample-count">{rawHistory.length} readings</span>
        </div>
        <div className="vitals-stat-grid">
          <div className="vitals-stat-col">
            <span className="vitals-stat-metric">Heart Rate</span>
            <div className="vitals-stat-values">
              <span>Min <strong className="tabular-num">{minHR ?? '—'}</strong></span>
              <span className="vitals-stat-sep">/</span>
              <span>Avg <strong className="tabular-num">{avgHR ?? '—'}</strong></span>
              <span className="vitals-stat-sep">/</span>
              <span>Max <strong className="tabular-num">{maxHR ?? '—'}</strong></span>
              <span className="vitals-stat-unit">bpm</span>
            </div>
          </div>
          <div className="vitals-stat-col">
            <span className="vitals-stat-metric">Oxygen Saturation (SpO₂)</span>
            <div className="vitals-stat-values">
              <span>Min <strong className="tabular-num">{minSpo2 ?? '—'}</strong></span>
              <span className="vitals-stat-sep">/</span>
              <span>Avg <strong className="tabular-num">{avgSpo2 ?? '—'}</strong></span>
              <span className="vitals-stat-sep">/</span>
              <span>Max <strong className="tabular-num">{maxSpo2 ?? '—'}</strong></span>
              <span className="vitals-stat-unit">%</span>
            </div>
          </div>
        </div>
      </section>

      {/* Role-Specific Element 2: Risk Distribution Mini-Bar */}
      <section className="doctor-risk-distribution-card" aria-label="Historical Risk Distribution">
        <div className="risk-dist-header">
          <span className="section-label-inline">Risk Profile Distribution (History Stream)</span>
          <div className="risk-dist-legend">
            <span className="risk-legend-item">
              <span className="legend-dot" style={{ backgroundColor: '#1E293B' }} />
              <span>Low: {lowRiskPct}%</span>
            </span>
            <span className="risk-legend-item">
              <span className="legend-dot" style={{ backgroundColor: '#D97706' }} />
              <span>Med: {medRiskPct}%</span>
            </span>
            <span className="risk-legend-item">
              <span className="legend-dot" style={{ backgroundColor: '#C92A2A' }} />
              <span>High: {highRiskPct}%</span>
            </span>
          </div>
        </div>
        <div
          className="risk-stacked-bar"
          role="progressbar"
          aria-label={`Risk Distribution: ${lowRiskPct}% Low, ${medRiskPct}% Medium, ${highRiskPct}% High`}
        >
          {lowRiskPct > 0 && (
            <div
              className="risk-segment-low"
              style={{ width: `${lowRiskPct}%` }}
              title={`Low Risk: ${lowRiskPct}%`}
            />
          )}
          {medRiskPct > 0 && (
            <div
              className="risk-segment-med"
              style={{ width: `${medRiskPct}%` }}
              title={`Medium Risk: ${medRiskPct}%`}
            />
          )}
          {highRiskPct > 0 && (
            <div
              className="risk-segment-high"
              style={{ width: `${highRiskPct}%` }}
              title={`High Risk: ${highRiskPct}%`}
            />
          )}
        </div>
      </section>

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
            <div className="med-header-left">
              <span className="section-label-inline">Medication Schedule</span>
              <span className="list-count-badge">{totalMeds} records</span>
            </div>

            {/* Role-Specific Element 3: Medication Adherence Percentage Indicator */}
            <div className="adherence-gauge-pill" title={`Adherence: ${adherencePct}% (${takenMeds}/${totalMeds} taken)`}>
              <span className="adherence-label">Adherence</span>
              <div className="adherence-bar-mini">
                <div className="adherence-bar-fill" style={{ width: `${adherencePct}%` }} />
              </div>
              <strong className="adherence-value tabular-num">{adherencePct}%</strong>
            </div>
          </div>

          {medicationsList.length ? (
            <div className="med-list-container">
              {medicationsList.map((m) => (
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
