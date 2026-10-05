import { useEffect, useRef, useState } from 'react'

/**
 * AnimatedNumber smoothly interpolates between numeric changes over a short duration.
 * If the value is non-numeric, it safely renders the value as-is.
 * Numbers render with tabular-num to prevent visual jitter in live displays.
 */
export default function AnimatedNumber({
  value,
  duration = 400,
  fallback = '—',
  suffix = '',
  className = '',
}) {
  const isNumeric = typeof value === 'number' && !isNaN(value)
  const [displayValue, setDisplayValue] = useState(isNumeric ? value : null)
  const prevValue = useRef(isNumeric ? value : null)

  useEffect(() => {
    if (!isNumeric) {
      setDisplayValue(null)
      prevValue.current = null
      return
    }

    if (prevValue.current === null) {
      setDisplayValue(value)
      prevValue.current = value
      return
    }

    const start = prevValue.current
    const end = value
    if (start === end) {
      setDisplayValue(end)
      return
    }

    let startTime = null
    let frameId = null

    const step = (timestamp) => {
      if (!startTime) startTime = timestamp
      const progress = Math.min((timestamp - startTime) / duration, 1)
      // Ease out quad
      const eased = 1 - (1 - progress) * (1 - progress)
      const current = Math.round(start + (end - start) * eased)
      setDisplayValue(current)

      if (progress < 1) {
        frameId = requestAnimationFrame(step)
      } else {
        prevValue.current = end
      }
    }

    frameId = requestAnimationFrame(step)
    return () => {
      if (frameId) cancelAnimationFrame(frameId)
    }
  }, [value, isNumeric, duration])

  if (!isNumeric && (value === undefined || value === null || value === '')) {
    return <span className={`tabular-num ${className}`}>{fallback}</span>
  }

  if (!isNumeric) {
    return <span className={`tabular-num ${className}`}>{value}</span>
  }

  return (
    <span className={`tabular-num ${className}`}>
      {displayValue !== null ? displayValue : value}
      {suffix}
    </span>
  )
}
