import { useEffect, useMemo, useState } from 'react'
import { api, money } from '../api'
import { Empty, ErrorBox, Modal, PageHeader, Panel } from '../components/ui'

function lineTotal(price, qty, discount) {
  return Math.round(price * qty * (1 - discount / 100) * 100) / 100
}

export default function Checkout() {
  const [q, setQ] = useState('')
  const [products, setProducts] = useState([])
  const [cart, setCart] = useState([])
  const [orderDiscount, setOrderDiscount] = useState('0')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [placing, setPlacing] = useState(false)
  const [receipt, setReceipt] = useState(null)

  async function load() {
    setLoading(true)
    setError('')
    try {
      const data = await api.products({ q, limit: 30 })
      setProducts(data.items || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const t = setTimeout(load, 250)
    return () => clearTimeout(t)
  }, [q])

  function add(product) {
    if (product.stock <= 0) {
      alert(`${product.name} is out of stock`)
      return
    }
    setCart((prev) => {
      const idx = prev.findIndex((line) => line.product._id === product._id)
      if (idx === -1) {
        return [
          ...prev,
          {
            product,
            quantity: 1,
            discountPercent: Number(product.discountPercentage || 0),
          },
        ]
      }
      const next = [...prev]
      if (next[idx].quantity >= product.stock) {
        alert(`Only ${product.stock} in stock`)
        return prev
      }
      next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 }
      return next
    })
  }

  const subtotal = useMemo(
    () =>
      cart.reduce(
        (sum, line) =>
          sum + lineTotal(line.product.price, line.quantity, line.discountPercent),
        0,
      ),
    [cart],
  )

  const discount = Number(orderDiscount || 0)
  const total = Math.round(subtotal * (1 - (Number.isNaN(discount) ? 0 : discount) / 100) * 100) / 100

  async function place() {
    if (!cart.length) {
      alert('Add a product first')
      return
    }
    if (Number.isNaN(discount) || discount < 0 || discount > 100) {
      alert('Order discount must be between 0 and 100')
      return
    }
    setPlacing(true)
    try {
      const placed = await api.createOrder({
        orderDiscountPercent: discount,
        items: cart.map((line) => ({
          product: line.product._id,
          quantity: line.quantity,
          discountPercent: line.discountPercent,
        })),
      })
      setCart([])
      setOrderDiscount('0')
      setReceipt(placed)
      await load()
    } catch (err) {
      alert(err.errors?.join(', ') || err.message)
    } finally {
      setPlacing(false)
    }
  }

  return (
    <div className="page">
      <PageHeader title="Checkout" subtitle="API prices the sale and reduces stock" />
      <div className="checkout-grid">
        <div>
          <input
            className="search"
            placeholder="Search products"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <Panel className="table-panel">
            {error ? (
              <ErrorBox message={error} onRetry={load} />
            ) : loading && !products.length ? (
              <p className="muted">Loading…</p>
            ) : products.length === 0 ? (
              <Empty message="No products match." />
            ) : (
              <ul className="list">
                {products.map((product) => {
                  const inCart = cart.find((line) => line.product._id === product._id)
                  return (
                    <li key={product._id}>
                      <div>
                        <strong>{product.name}</strong>
                        <span className="muted">
                          {money(product.price)} · {product.stock} in stock
                        </span>
                      </div>
                      <button
                        type="button"
                        className="btn"
                        disabled={product.stock <= 0}
                        onClick={() => add(product)}
                      >
                        {inCart ? `Add (${inCart.quantity})` : 'Add'}
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </Panel>
        </div>

        <Panel className="cart-panel">
          <h3>Cart</h3>
          {cart.length === 0 ? (
            <Empty message="Cart is empty." />
          ) : (
            <ul className="cart-list">
              {cart.map((line) => (
                <li key={line.product._id}>
                  <div className="cart-top">
                    <strong>{line.product.name}</strong>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() =>
                        setCart((prev) => prev.filter((l) => l.product._id !== line.product._id))
                      }
                    >
                      ×
                    </button>
                  </div>
                  <div className="cart-controls">
                    <button
                      type="button"
                      className="btn ghost"
                      onClick={() =>
                        setCart((prev) =>
                          prev.map((l) =>
                            l.product._id === line.product._id && l.quantity > 1
                              ? { ...l, quantity: l.quantity - 1 }
                              : l,
                          ),
                        )
                      }
                    >
                      −
                    </button>
                    <span>{line.quantity}</span>
                    <button
                      type="button"
                      className="btn ghost"
                      onClick={() =>
                        setCart((prev) =>
                          prev.map((l) =>
                            l.product._id === line.product._id &&
                            l.quantity < l.product.stock
                              ? { ...l, quantity: l.quantity + 1 }
                              : l,
                          ),
                        )
                      }
                    >
                      +
                    </button>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={line.discountPercent}
                      onChange={(e) => {
                        const value = Number(e.target.value)
                        setCart((prev) =>
                          prev.map((l) =>
                            l.product._id === line.product._id
                              ? { ...l, discountPercent: value }
                              : l,
                          ),
                        )
                      }}
                      aria-label="Line discount"
                    />
                    <strong>
                      {money(lineTotal(line.product.price, line.quantity, line.discountPercent))}
                    </strong>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <label className="field">
            <span>Order discount %</span>
            <input
              type="number"
              min="0"
              max="100"
              value={orderDiscount}
              onChange={(e) => setOrderDiscount(e.target.value)}
            />
          </label>
          <div className="totals">
            <div>Subtotal {money(subtotal)}</div>
            <strong>Total {money(total)}</strong>
          </div>
          <button type="button" className="btn btn-block" disabled={placing} onClick={place}>
            {placing ? 'Placing…' : 'Place order'}
          </button>
        </Panel>
      </div>

      {receipt ? (
        <Modal title="Order placed" onClose={() => setReceipt(null)}>
          <p>Total {money(receipt.total)}</p>
          {receipt.lowStockWarnings?.length ? (
            <>
              <h4>Low stock</h4>
              <ul>
                {receipt.lowStockWarnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </>
          ) : null}
          <div className="modal-actions">
            <button type="button" className="btn" onClick={() => setReceipt(null)}>
              Done
            </button>
          </div>
        </Modal>
      ) : null}
    </div>
  )
}
