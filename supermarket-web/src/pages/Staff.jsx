import { useState } from 'react'
import { api } from '../api'
import { Field, PageHeader, Panel } from '../components/ui'

export default function Staff() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'cashier',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')

  async function save(e) {
    e.preventDefault()
    setSaving(true)
    setError('')
    setOk('')
    try {
      const data = await api.register(form)
      setOk(`${data.user.name} can sign in as ${data.user.role}.`)
      setForm({ name: '', email: '', password: '', role: 'cashier' })
    } catch (err) {
      setError(err.errors?.join(', ') || err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page">
      <PageHeader
        title="Staff"
        subtitle="Register keeps you signed in. The API has no staff list."
      />
      <Panel className="narrow">
        <form className="form-grid" onSubmit={save}>
          <Field label="Name">
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </Field>
          <Field label="Email">
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </Field>
          <Field label="Password">
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              minLength={8}
              required
            />
          </Field>
          <Field label="Role">
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
            >
              <option value="cashier">Cashier</option>
              <option value="admin">Admin</option>
            </select>
          </Field>
          {error ? <p className="error">{error}</p> : null}
          {ok ? <p className="success">{ok}</p> : null}
          <button className="btn" disabled={saving}>
            {saving ? 'Creating…' : 'Create account'}
          </button>
        </form>
      </Panel>
    </div>
  )
}
