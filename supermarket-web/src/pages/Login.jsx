import { useState } from 'react'
import { useAuth } from '../auth'

export default function Login() {
  const { login, bootError, retryBoot } = useAuth()
  const [email, setEmail] = useState('admin@shop.local')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function onSubmit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await login(email, password)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="login-shell">
      <aside className="login-brand">
        <div className="mark">S</div>
        <h1>Supermarket desk</h1>
        <p>Checkout, stock, suppliers, and orders from one browser desk.</p>
        <ul>
          <li>Ring up a sale and cut stock</li>
          <li>Watch low stock as orders land</li>
          <li>Admins manage catalog and staff</li>
        </ul>
      </aside>
      <main className="login-panel">
        <form className="login-form" onSubmit={onSubmit}>
          <h2>Welcome back</h2>
          <p className="muted">Sign in with a cashier or admin account.</p>
          <label className="field">
            <span>Email</span>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              autoComplete="username"
              required
            />
          </label>
          <label className="field">
            <span>Password</span>
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              autoComplete="current-password"
              required
            />
          </label>
          {(error || bootError) && <p className="error">{error || bootError}</p>}
          <button className="btn btn-block" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
          {bootError ? (
            <button type="button" className="btn-link" onClick={retryBoot}>
              Retry connection
            </button>
          ) : null}
          <p className="hint">
            Seeded admin: admin@shop.local / Admin123!
          </p>
        </form>
      </main>
    </div>
  )
}
