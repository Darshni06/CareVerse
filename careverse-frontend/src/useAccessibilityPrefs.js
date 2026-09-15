import { useEffect, useState } from 'react'

const STORAGE_KEY = 'careverse-accessibility'

function loadPrefs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    // ignore corrupted storage, fall back to defaults
  }
  return { fontSize: 'normal', contrast: 'normal' }
}

export function useAccessibilityPrefs() {
  const [prefs, setPrefs] = useState(loadPrefs)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs))
  }, [prefs])

  return {
    prefs,
    setFontSize: (fontSize) => setPrefs((p) => ({ ...p, fontSize })),
    setContrast: (contrast) => setPrefs((p) => ({ ...p, contrast })),
  }
}
