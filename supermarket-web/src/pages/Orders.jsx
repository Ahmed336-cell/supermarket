import { useEffect, useState } from 'react'
import { api, money, ORDER_STATUSES, refName, whenLabel } from '../api'
import { Empty, ErrorBox, Field, Modal, PageHeader, Panel, StatusChip } from '../components/ui'

export default function Orders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(null)
  const [status, setStatus] = useState('pending')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  async function load() {
    setLoading(true)
    setError('')
    try {
      setOrders(await api.orders())
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  function open(order) {
    setSelected(order)
    setStatus(order.status || 'pending')
    setFormError('')
  }

  async function saveStatus() {
    setSaving(true)
    setFormError('')
    try {
      await api.updateOrder(selected._id, { status })
      setSelected(null)
      await load()
    } catch (err) {
      setFormError(err.errors?.join(', ') || err.message)
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    if (!window.confirm('Delete this order? Stock is not returned.')) return
    setSaving(true)
    try {
      await api.deleteOrder(selected._id)
      setSelected(null)
      await load()
    } catch (err) {
      setFormError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page">
      <PageHeader
        title="Orders"
        subtitle="Cashiers see their own sales. Admins see every sale."
        actions={
          <button type="button" className="btn ghost" onClick={load}>
            Refresh
          </button>
        }
      />
      {loading ? (
        <p className="muted">Loading…</p>
      ) : error ? (
        <ErrorBox message={error} onRetry={load} />
      ) : (
        <Panel className="table-panel">
          {orders.length === 0 ? (
            <Empty message="No orders yet." />
          ) : (
            <ul className="list clickable">
              {orders.map((order) => (
                <li key={order._id} onClick={() => open(order)}>
                  <div>
                    <strong>{money(order.total)}</strong>
                    <span className="muted">
                      {refName(order.cashier)} · {order.items?.length || 0} lines ·{' '}
                      {whenLabel(order.createdAt)}
                    </span>
                  </div>
                  <StatusChip status={order.status} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      )}

      {selected ? (
        <Modal title={`Order ${money(selected.total)}`} onClose={() => setSelected(null)} wide>
          <p className="muted">
            {refName(selected.cashier)} · {whenLabel(selected.createdAt)}
          </p>
          <ul className="list compact">
            {(selected.items || []).map((item, idx) => (
              <li key={`${item.product}-${idx}`}>
                <span>
                  {item.quantity} × {item.name}
                </span>
                <strong>{money(item.lineTotal)}</strong>
              </li>
            ))}
          </ul>
          <p>Subtotal {money(selected.subtotal)}</p>
          <p>Order discount {selected.orderDiscountPercent || 0}%</p>
          <Field label="Status">
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              {ORDER_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </Field>
          {formError ? <p className="error">{formError}</p> : null}
          <div className="modal-actions">
            <button type="button" className="btn danger ghost" disabled={saving} onClick={remove}>
              Delete
            </button>
            <button type="button" className="btn ghost" onClick={() => setSelected(null)}>
              Close
            </button>
            <button type="button" className="btn" disabled={saving} onClick={saveStatus}>
              {saving ? 'Saving…' : 'Update status'}
            </button>
          </div>
        </Modal>
      ) : null}
    </div>
  )
}
