import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'

if (typeof globalThis.global === 'undefined') {
  globalThis.global = globalThis
}

const root = createRoot(document.getElementById('root'))

import('./App.jsx').then(({ default: App }) => {
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})