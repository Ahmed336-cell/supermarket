import { useEffect, useMemo, useState } from 'react'
import { api, money, refName } from '../api'
import { useAuth } from '../auth'
import { Empty, ErrorBox, Field, Modal, PageHeader, Panel, RowActions } from '../components/ui'

const blank = {
  name: '',
  description: '',
  price: '',
  stock: '',
  quantity: '',
  discountPercentage: '0',
  lowStockThreshold: '10',
  category: '',
  supplier: '',
}

export default function Products() {
  const { isAdmin } = useAuth()
  const [items, setItems] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('')
  const [lowStock, setLowStock] = useState(false)
  const [categories, setCategories] = useState([])
  const [suppliers, setSuppliers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(blank)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [restockFor, setRestockFor] = useState(null)
  const [restockQty, setRestockQty] = useState('1')

  const pageCount = useMemo(
    () => Math.max(1, Math.ceil(total / 15)),
    [total],
  )

  async function load(nextPage = page) {
    setLoading(true)
    setError('')
    try {
      const [cats, supplies, products] = await Promise.all([
        api.categories(),
        api.suppliers(),
        api.products({
          q,
          category,
          lowStock: lowStock ? 'true' : undefined,
          page: nextPage,
          limit: 15,
        }),
      ])
      setCategories(cats)
      setSuppliers(supplies)
      setItems(products.items || [])
      setTotal(products.total || 0)
      setPage(nextPage)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const t = setTimeout(() => load(1), 250)
    return () => clearTimeout(t)
  }, [q, category, lowStock])

  function openCreate() {
    setForm({
      ...blank,
      category: categories[0]?._id || '',
      supplier: suppliers[0]?._id || '',
    })
    setEditing({})
    setFormError('')
  }

  function openEdit(item) {
    setForm({
      name: item.name || '',
      description: item.description || '',
      price: String(item.price ?? ''),
      stock: String(item.stock ?? ''),
      quantity: String(item.quantity ?? ''),
      discountPercentage: String(item.discountPercentage ?? 0),
      lowStockThreshold: String(item.lowStockThreshold ?? 10),
      category: item.category?._id || item.category || '',
      supplier: item.supplier?._id || item.supplier || '',
    })
    setEditing(item)
    setFormError('')
  }

  async function save(e) {
    e.preventDefault()
    setSaving(true)
    setFormError('')
    const body = {
      name: form.name.trim(),
      description: form.description.trim(),
      price: Number(form.price),
      stock: Number(form.stock),
      quantity: Number(form.quantity),
      discountPercentage: Number(form.discountPercentage || 0),
      lowStockThreshold: Number(form.lowStockThreshold || 10),
      category: form.category,
      supplier: form.supplier,
    }
    try {
      if (editing._id) await api.updateProduct(editing._id, body)
      else await api.createProduct(body)
      setEditing(null)
      await load(page)
    } catch (err) {
      setFormError(err.errors?.join(', ') || err.message)
    } finally {
      setSaving(false)
    }
  }

  async function remove(item) {
    if (!window.confirm(`Delete ${item.name}?`)) return
    try {
      await api.deleteProduct(item._id)
      await load(page)
    } catch (err) {
      alert(err.message)
    }
  }

  async function saveRestock(e) {
    e.preventDefault()
    setSaving(true)
    setFormError('')
    try {
      await api.restock(restockFor._id, Number(restockQty))
      setRestockFor(null)
      await load(page)
    } catch (err) {
      setFormError(err.errors?.join(', ') || err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page">
      <PageHeader
        title="Products"
        subtitle={`${total} products`}
        actions={
          <>
            {isAdmin ? (
              <button type="button" className="btn" onClick={openCreate}>
                New product
              </button>
            ) : null}
            <button type="button" className="btn ghost" onClick={() => load(page)}>
              Refresh
            </button>
          </>
        }
      />

      <div className="toolbar">
        <input
          placeholder="Search name"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>
        <label className="check">
          <input
            type="checkbox"
            checked={lowStock}
            onChange={(e) => setLowStock(e.target.checked)}
          />
          Low stock
        </label>
      </div>

      {loading && !items.length ? (
        <p className="muted">Loading…</p>
      ) : error ? (
        <ErrorBox message={error} onRetry={() => load(page)} />
      ) : (
        <Panel className="table-panel">
          {items.length === 0 ? (
            <Empty message="No products match." />
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  {isAdmin ? <th /> : null}
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item._id}>
                    <td>
                      <strong>{item.name}</strong>
                      {item.discountPercentage > 0 ? (
                        <div className="muted">{item.discountPercentage}% off</div>
                      ) : null}
                    </td>
                    <td>{refName(item.category)}</td>
                    <td>{money(item.price)}</td>
                    <td className={item.stock <= item.lowStockThreshold ? 'warn' : ''}>
                      {item.stock}
                    </td>
                    {isAdmin ? (
                      <td>
                        <RowActions>
                          <button
                            type="button"
                            className="btn ghost"
                            onClick={() => {
                              setRestockFor(item)
                              setRestockQty('1')
                              setFormError('')
                            }}
                          >
                            Restock
                          </button>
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
          <div className="pager">
            <span>
              Page {page} of {pageCount}
            </span>
            <button
              type="button"
              className="btn ghost"
              disabled={page <= 1}
              onClick={() => load(page - 1)}
            >
              Prev
            </button>
            <button
              type="button"
              className="btn ghost"
              disabled={page >= pageCount}
              onClick={() => load(page + 1)}
            >
              Next
            </button>
          </div>
        </Panel>
      )}

      {editing ? (
        <Modal
          title={editing._id ? 'Edit product' : 'New product'}
          onClose={() => setEditing(null)}
          wide
        >
          <form className="form-grid" onSubmit={save}>
            <Field label="Name">
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </Field>
            <Field label="Description">
              <input
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </Field>
            <div className="two-col">
              <Field label="Price">
                <input
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  type="number"
                  min="0"
                  step="0.01"
                  required
                />
              </Field>
              <Field label="Discount %">
                <input
                  value={form.discountPercentage}
                  onChange={(e) => setForm({ ...form, discountPercentage: e.target.value })}
                  type="number"
                  min="0"
                  max="100"
                />
              </Field>
            </div>
            <div className="three-col">
              <Field label="Stock">
                <input
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  type="number"
                  min="0"
                  required
                />
              </Field>
              <Field label="Quantity" hint="Stored with stock">
                <input
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                  type="number"
                  min="0"
                  required
                />
              </Field>
              <Field label="Low at">
                <input
                  value={form.lowStockThreshold}
                  onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })}
                  type="number"
                  min="0"
                />
              </Field>
            </div>
            <div className="two-col">
              <Field label="Category">
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  required
                >
                  <option value="">Select</option>
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Supplier">
                <select
                  value={form.supplier}
                  onChange={(e) => setForm({ ...form, supplier: e.target.value })}
                  required
                >
                  <option value="">Select</option>
                  {suppliers.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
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

      {restockFor ? (
        <Modal title={`Restock ${restockFor.name}`} onClose={() => setRestockFor(null)}>
          <form className="form-grid" onSubmit={saveRestock}>
            <p className="muted">On hand: {restockFor.stock}</p>
            <Field label="Add quantity">
              <input
                value={restockQty}
                onChange={(e) => setRestockQty(e.target.value)}
                type="number"
                min="1"
                required
              />
            </Field>
            {formError ? <p className="error">{formError}</p> : null}
            <div className="modal-actions">
              <button type="button" className="btn ghost" onClick={() => setRestockFor(null)}>
                Cancel
              </button>
              <button className="btn" disabled={saving}>
                {saving ? 'Saving…' : 'Add stock'}
              </button>
            </div>
          </form>
        </Modal>
      ) : null}
    </div>
  )
}
