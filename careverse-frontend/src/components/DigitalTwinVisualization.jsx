import { useEffect, useState } from 'react'
import { CheckIcon, AlertTriangleIcon, AlertCircleIcon } from './Icons'

/**
 * Utility to calculate SVG arc path between two angles on a circle.
 */
function polarToCartesian(centerX, centerY, radius, angleInDegrees) {
  const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0
  return {
    x: centerX + radius * Math.cos(angleInRadians),
    y: centerY + radius * Math.sin(angleInRadians),
  }
}

function describeArc(x, y, radius, startAngle, endAngle) {
  const start = polarToCartesian(x, y, radius, endAngle)
  const end = polarToCartesian(x, y, radius, startAngle)
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1'
  return ['M', start.x, start.y, 'A', radius, radius, 0, largeArcFlag, 0, end.x, end.y].join(' ')
}

/**
 * DigitalTwinVisualization
 * Signature circular radial visualization for the patient's continuously-updated digital twin.
 * Features:
 * - Central ring/orb that gently pulses at a rate scaled to Heart Rate
 * - Color follows the status mapping: Obsidian Slate (#1E293B) for LOW, Amber (#D97706) for MEDIUM, Crimson (#C92A2A) for HIGH
 * - Radial mesh of concentric wireframe circles and ticks in Warm Silver (#E6E4DF)
 * - Three gauge arc segments for Heart Rate, SpO2, and Temperature
 * - Patient identity and dynamic "Last updated Xs ago" live counter
 */
export default function DigitalTwinVisualization({ summary, compact = false }) {
  const patientName = summary?.profile?.name || 'Sarah Thomas'
  const patientId = summary?.profile?.patientId || 'P1024'
  const risk = (summary?.twin?.risk || 'LOW').toUpperCase()

  // Telemetry values (from twin or latest history)
  const latestHistory = summary?.history?.[summary?.history?.length - 1]
  const heartRate = summary?.twin?.heartRate || latestHistory?.heartRate || 78
  const spo2 = summary?.twin?.spo2 || latestHistory?.spo2 || 98
  const temperature = summary?.twin?.temperature || 36.8

  // Timer for "Last updated Xs ago"
  const [secondsAgo, setSecondsAgo] = useState(2)

  useEffect(() => {
    // Reset timer whenever twin telemetry updates
    setSecondsAgo(0)
    const interval = setInterval(() => {
      setSecondsAgo((prev) => (prev < 99 ? prev + 1 : prev))
    }, 1000)
    return () => clearInterval(interval)
  }, [summary?.twin?.lastUpdated, summary?.history?.length])

  // Pulse animation duration (scaled down sensibly: 1.0s to 2.2s based on HR)
  // Higher HR = slightly faster, tighter pulse
  const pulseDuration = Math.max(1.0, Math.min(2.2, 120 / (heartRate || 75)))

  // Status mapping colors:
  // Critical/HIGH: #C92A2A (Crimson)
  // Warning/MEDIUM: #D97706 (Amber)
  // Normal/LOW: #1E293B (Deep Obsidian Slate)
  let statusColor = '#1E293B'
  let statusLabel = 'Nominal'
  let StatusIcon = CheckIcon

  if (risk === 'HIGH') {
    statusColor = '#C92A2A'
    statusLabel = 'Critical'
    StatusIcon = AlertCircleIcon
  } else if (risk === 'MEDIUM') {
    statusColor = '#D97706'
    statusLabel = 'Observation'
    StatusIcon = AlertTriangleIcon
  }

  // Radial Gauge Arc calculations
  // Arc 1: Heart Rate (top-left, 205° -> 305°, normal ~60-100 bpm)
  const hrMin = 40
  const hrMax = 140
  const hrRatio = Math.max(0.1, Math.min(1.0, (heartRate - hrMin) / (hrMax - hrMin)))
  const hrStartAngle = 205
  const hrSweep = 100
  const hrEndAngle = hrStartAngle + hrSweep * hrRatio

  // Arc 2: SpO2 (top-right, 325° -> 425° i.e. 325° -> 65°, normal 90-100%)
  const spo2Min = 85
  const spo2Max = 100
  const spo2Ratio = Math.max(0.1, Math.min(1.0, (spo2 - spo2Min) / (spo2Max - spo2Min)))
  const spo2StartAngle = 325
  const spo2Sweep = 100
  const spo2EndAngle = spo2StartAngle + spo2Sweep * spo2Ratio

  // Arc 3: Temperature (bottom, 85° -> 185°, normal 35.5 - 39.0 °C)
  const tempMin = 35.5
  const tempMax = 39.5
  const tempRatio = Math.max(0.1, Math.min(1.0, (temperature - tempMin) / (tempMax - tempMin)))
  const tempStartAngle = 85
  const tempSweep = 100
  const tempEndAngle = tempStartAngle + tempSweep * tempRatio

  // SVG Center & Radius
  const cx = 150
  const cy = 135
  const orbRadius = 34
  const gaugeRadius = 78
  const meshRadiusOuter = 108

  // Generate 24 radial mesh ticks
  const tickAngles = Array.from({ length: 24 }, (_, i) => i * 15)

  return (
    <div className={`digital-twin-widget ${compact ? 'is-compact' : ''}`} aria-label="Patient Digital Twin Visualization">
      <div className="twin-badge-header">
        <span className="twin-kicker">Digital Twin Telemetry</span>
        <span className="twin-sync-pill">
          <span className="sync-pulse-dot" style={{ backgroundColor: statusColor }} />
          <span>Live Twin</span>
        </span>
      </div>

      <div className="twin-svg-wrapper">
        <svg
          viewBox="0 0 300 270"
          className="twin-svg"
          aria-hidden="true"
          preserveAspectRatio="xMidYMid meet"
        >
          <defs>
            {/* Soft status glow for orb */}
            <radialGradient id="orbGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={statusColor} stopOpacity="0.25" />
              <stop offset="70%" stopColor={statusColor} stopOpacity="0.08" />
              <stop offset="100%" stopColor={statusColor} stopOpacity="0" />
            </radialGradient>

            <linearGradient id="champagneGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#C5A059" />
              <stop offset="100%" stopColor="#B38F46" />
            </linearGradient>
          </defs>

          {/* Radial Mesh: Concentric wireframe circles in Warm Silver (#E6E4DF) */}
          <circle cx={cx} cy={cy} r={48} fill="none" stroke="#E6E4DF" strokeWidth="0.8" strokeDasharray="3 3" />
          <circle cx={cx} cy={cy} r={gaugeRadius} fill="none" stroke="#E6E4DF" strokeWidth="0.5" strokeOpacity="0.6" />
          <circle cx={cx} cy={cy} r={94} fill="none" stroke="#E6E4DF" strokeWidth="0.8" strokeDasharray="2 4" />
          <circle cx={cx} cy={cy} r={meshRadiusOuter} fill="none" stroke="#E6E4DF" strokeWidth="1" />

          {/* Radial Mesh Tick Marks */}
          {tickAngles.map((angle) => {
            const p1 = polarToCartesian(cx, cy, meshRadiusOuter - 4, angle)
            const p2 = polarToCartesian(cx, cy, meshRadiusOuter, angle)
            return (
              <line
                key={angle}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke="#E6E4DF"
                strokeWidth={angle % 45 === 0 ? '1.5' : '0.8'}
              />
            )
          })}

          {/* Gauge 1 Background & Foreground: Heart Rate */}
          <path
            d={describeArc(cx, cy, gaugeRadius, hrStartAngle, hrStartAngle + hrSweep)}
            fill="none"
            stroke="#E6E4DF"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <path
            d={describeArc(cx, cy, gaugeRadius, hrStartAngle, hrEndAngle)}
            fill="none"
            stroke="#1C1B18"
            strokeWidth="4.5"
            strokeLinecap="round"
            className="gauge-arc-transition"
          />

          {/* Gauge 2 Background & Foreground: SpO2 */}
          <path
            d={describeArc(cx, cy, gaugeRadius, spo2StartAngle, spo2StartAngle + spo2Sweep)}
            fill="none"
            stroke="#E6E4DF"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <path
            d={describeArc(cx, cy, gaugeRadius, spo2StartAngle, spo2EndAngle)}
            fill="none"
            stroke="#C5A059"
            strokeWidth="4.5"
            strokeLinecap="round"
            className="gauge-arc-transition"
          />

          {/* Gauge 3 Background & Foreground: Temperature */}
          <path
            d={describeArc(cx, cy, gaugeRadius, tempStartAngle, tempStartAngle + tempSweep)}
            fill="none"
            stroke="#E6E4DF"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <path
            d={describeArc(cx, cy, gaugeRadius, tempStartAngle, tempEndAngle)}
            fill="none"
            stroke={risk === 'HIGH' ? '#C92A2A' : '#605E59'}
            strokeWidth="4.5"
            strokeLinecap="round"
            className="gauge-arc-transition"
          />

          {/* Gauge Micro-Labels in Warm Charcoal (#605E59) */}
          <text x={cx - 76} y={cy - 46} className="gauge-label" textAnchor="end">
            HR {heartRate}
          </text>
          <text x={cx + 76} y={cy - 46} className="gauge-label" textAnchor="start">
            SpO₂ {spo2}%
          </text>
          <text x={cx} y={cy + 96} className="gauge-label" textAnchor="middle">
            {temperature.toFixed(1)}°C
          </text>

          {/* Outer Breathing Halo (scaled to Heart Rate) */}
          <circle
            cx={cx}
            cy={cy}
            r={orbRadius + 14}
            fill="url(#orbGlow)"
            className="twin-orb-halo"
            style={{
              animationDuration: `${pulseDuration}s`,
              transformOrigin: `${cx}px ${cy}px`,
            }}
          />

          {/* Central Orb: Pulses with gentle scale & breathing opacity */}
          <circle
            cx={cx}
            cy={cy}
            r={orbRadius}
            fill={statusColor}
            className="twin-orb-core"
            style={{
              animationDuration: `${pulseDuration}s`,
              transformOrigin: `${cx}px ${cy}px`,
            }}
          />

          {/* Central Status Icon and Text */}
          <g transform={`translate(${cx - 10}, ${cy - 14})`} color="#FFFFFF">
            <StatusIcon size={20} color="#FFFFFF" strokeWidth={2.4} />
          </g>
          <text
            x={cx}
            y={cy + 17}
            fill="#FFFFFF"
            fontSize="8.5"
            fontWeight="700"
            letterSpacing="0.08em"
            textAnchor="middle"
            fontFamily="var(--font-sans)"
          >
            {statusLabel.toUpperCase()}
          </text>
        </svg>
      </div>

      <div className="twin-footer">
        <h3 className="twin-patient-name">{patientName}</h3>
        <p className="twin-meta-line">
          <span className="twin-patient-id">{patientId}</span>
          <span className="twin-meta-sep">·</span>
          <span className="twin-timestamp">Last updated {secondsAgo}s ago</span>
        </p>
      </div>
    </div>
  )
}
