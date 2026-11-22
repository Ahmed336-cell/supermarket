import { useEffect, useState } from 'react'
import { api, money, refName, whenLabel } from '../api'
import { Empty, ErrorBox, PageHeader, Panel, StatusChip } from '../components/ui'

export default function Dashboard() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [stats, setStats] = useState({
    products: 0,
    categories: 0,
    suppliers: 0,
    low: [],
    orders: [],
  })

  async function load() {
    setLoading(true)
    setError('')
    try {
      const [products, low, orders, categories, suppliers] = await Promise.all([
        api.products({ limit: 1 }),
        api.products({ lowStock: true, limit: 6 }),
        api.orders(),
        api.categories(),
        api.suppliers(),
      ])
      setStats({
        products: products.total || 0,
        categories: categories.length,
        suppliers: suppliers.length,
        low: low.items || [],
        orders: orders || [],
      })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const revenue = stats.orders.reduce((sum, o) => sum + Number(o.total || 0), 0)

  return (
    <div className="page">
      <PageHeader
        title="Dashboard"
        subtitle="Latest orders, stock, and catalog counts"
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
        <>
          <div className="stat-grid">
            <Panel>
              <span className="muted">Products</span>
              <strong>{stats.products}</strong>
            </Panel>
            <Panel>
              <span className="muted">Categories</span>
              <strong>{stats.categories}</strong>
            </Panel>
            <Panel>
              <span className="muted">Suppliers</span>
              <strong>{stats.suppliers}</strong>
            </Panel>
            <Panel>
              <span className="muted">Order total</span>
              <strong>{money(revenue)}</strong>
              <small className="muted">{stats.orders.length} latest</small>
            </Panel>
          </div>
          <div className="split">
            <Panel>
              <h3>Low stock</h3>
              {stats.low.length === 0 ? (
                <Empty message="Stock looks healthy." />
              ) : (
                <ul className="list">
                  {stats.low.map((p) => (
                    <li key={p._id}>
                      <div>
                        <strong>{p.name}</strong>
                        <span className="muted">{refName(p.category)}</span>
                      </div>
                      <span className="warn">{p.stock} left</span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
            <Panel>
              <h3>Recent orders</h3>
              {stats.orders.length === 0 ? (
                <Empty message="No orders yet." />
              ) : (
                <ul className="list">
                  {stats.orders.slice(0, 6).map((o) => (
                    <li key={o._id}>
                      <div>
                        <strong>{money(o.total)}</strong>
                        <span className="muted">
                          {refName(o.cashier)} · {whenLabel(o.createdAt)}
                        </span>
                      </div>
                      <StatusChip status={o.status} />
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
        </>
      )}
    </div>
  )
}
