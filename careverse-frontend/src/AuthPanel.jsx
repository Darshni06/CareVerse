import { useState } from 'react'
import { signUp, confirmSignUp, signIn } from './auth'

const ROLES = ['patient', 'doctor', 'caregiver']

export default function AuthPanel({ onAuthenticated }) {
  const [mode, setMode] = useState('signIn') // signIn | signUp | confirm
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('patient')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSignUp(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await signUp(email, password, role)
      setMode('confirm')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function handleConfirm(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await confirmSignUp(email, code)
      setMode('signIn')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function handleSignIn(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const session = await signIn(email, password)
      onAuthenticated(session)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-card">
      <p className="section-label">
        {mode === 'signIn' && 'Sign in'}
        {mode === 'signUp' && 'Create account'}
        {mode === 'confirm' && 'Confirm your email'}
      </p>

      {mode === 'confirm' ? (
        <form onSubmit={handleConfirm} className="auth-form">
          <p className="auth-hint">We sent a code to {email}</p>
          <input type="text" placeholder="Verification code" value={code}
            onChange={(e) => setCode(e.target.value)} required />
          <button type="submit" disabled={busy}>{busy ? 'Confirming…' : 'Confirm'}</button>
        </form>
      ) : (
        <form onSubmit={mode === 'signIn' ? handleSignIn : handleSignUp} className="auth-form">
          <input type="email" placeholder="Email" value={email}
            onChange={(e) => setEmail(e.target.value)} required />
          <input type="password" placeholder="Password (min 8 chars)" value={password}
            onChange={(e) => setPassword(e.target.value)} required minLength={8} />
          {mode === 'signUp' && (
            <select value={role} onChange={(e) => setRole(e.target.value)}>
              {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          )}
          <button type="submit" disabled={busy}>
            {busy ? 'Please wait…' : mode === 'signIn' ? 'Sign in' : 'Sign up'}
          </button>
        </form>
      )}

      {error && <p className="auth-error">{error}</p>}

      <button className="auth-switch" onClick={() => setMode(mode === 'signIn' ? 'signUp' : 'signIn')}>
        {mode === 'signIn' ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
      </button>
    </div>
  )
}
