import { useEffect, useState } from 'react'
import { api } from '../api'
import { useAuth } from '../auth'
import { Empty, ErrorBox, Field, Modal, PageHeader, Panel, RowActions } from '../components/ui'

const blank = { name: '', email: '', phone: '', address: '' }

export default function Suppliers() {
  const { isAdmin } = useAuth()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(blank)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  async function load() {
    setLoading(true)
    setError('')
    try {
      setItems(await api.suppliers())
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  function openCreate() {
    setForm(blank)
    setEditing({})
    setFormError('')
  }

  function openEdit(item) {
    setForm({
      name: item.name || '',
      email: item.email || '',
      phone: item.phone || '',
      address: item.address || '',
    })
    setEditing(item)
    setFormError('')
  }

  async function save(e) {
    e.preventDefault()
    setSaving(true)
    setFormError('')
    try {
      if (editing._id) await api.updateSupplier(editing._id, form)
      else await api.createSupplier(form)
      setEditing(null)
      await load()
    } catch (err) {
      setFormError(err.errors?.join(', ') || err.message)
    } finally {
      setSaving(false)
    }
  }

  async function remove(item) {
    if (!window.confirm(`Delete ${item.name}?`)) return
    try {
      await api.deleteSupplier(item._id)
      await load()
    } catch (err) {
      alert(err.message)
    }
  }

  return (
    <div className="page">
      <PageHeader
        title="Suppliers"
        subtitle={loading ? 'Loading' : `${items.length} suppliers`}
        actions={
          <>
            {isAdmin ? (
              <button type="button" className="btn" onClick={openCreate}>
                New supplier
              </button>
            ) : null}
            <button type="button" className="btn ghost" onClick={load}>
              Refresh
            </button>
          </>
        }
      />
      {loading ? (
        <p className="muted">Loading…</p>
      ) : error ? (
        <ErrorBox message={error} onRetry={load} />
      ) : (
        <Panel className="table-panel">
          {items.length === 0 ? (
            <Empty message="No suppliers yet." />
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Contact</th>
                  {isAdmin ? <th /> : null}
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item._id}>
                    <td>{item.name}</td>
                    <td className="muted">
                      {[item.email, item.phone, item.address].filter(Boolean).join(' · ') || '—'}
                    </td>
                    {isAdmin ? (
                      <td>
                        <RowActions>
                          <button type="button" className="btn ghost" onClick={() => openEdit(item)}>
                            Edit
                          </button>
                          <button type="button" className="btn danger ghost" onClick={() => remove(item)}>
                            Delete
                          </button>
                        </RowActions>
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>
      )}

      {editing ? (
        <Modal title={editing._id ? 'Edit supplier' : 'New supplier'} onClose={() => setEditing(null)}>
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
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                type="email"
              />
            </Field>
            <Field label="Phone">
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </Field>
            <Field label="Address">
              <input
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </Field>
            {formError ? <p className="error">{formError}</p> : null}
            <div className="modal-actions">
              <button type="button" className="btn ghost" onClick={() => setEditing(null)}>
                Cancel
              </button>
              <button className="btn" disabled={saving}>
                {saving ? 'Saving…' : 'Save'}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}
    </div>
  )
}
