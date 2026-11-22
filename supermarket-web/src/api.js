const API_BASE = import.meta.env.VITE_API_BASE || ''

export class ApiError extends Error {
  constructor(message, status, errors) {
    super(message)
    this.status = status
    this.errors = errors
  }
}

function getToken() {
  return localStorage.getItem('token') || ''
}

export function setToken(token) {
  if (token) localStorage.setItem('token', token)
  else localStorage.removeItem('token')
}

async function request(method, path, { body, query } = {}) {
  const url = new URL(`${API_BASE}${path}`, window.location.origin)
  if (query) {
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value))
      }
    })
  }

  const headers = { Accept: 'application/json' }
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  let res
  try {
    res = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError('Cannot reach the API. Start the backend on port 4000.')
  }

  if (res.status === 204) return null

  const text = await res.text()
  let data = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = text
    }
  }

  if (!res.ok) {
    if (res.status === 401 && token) {
      setToken('')
      window.dispatchEvent(new Event('auth:logout'))
    }
    const details = Array.isArray(data?.errors) ? data.errors.join(', ') : ''
    const base = (data && data.message) || 'Request failed'
    const message = details ? `${base}: ${details}` : base
    throw new ApiError(message, res.status, data?.errors)
  }

  return data
}

export const api = {
  login: (email, password) =>
    request('POST', '/api/auth/login', { body: { email, password } }),
  logout: () => request('POST', '/api/auth/logout'),
  me: () => request('GET', '/api/auth/me'),
  register: (body) => request('POST', '/api/auth/register', { body }),

  categories: () => request('GET', '/api/categories'),
  createCategory: (body) => request('POST', '/api/categories', { body }),
  updateCategory: (id, body) => request('PUT', `/api/categories/${id}`, { body }),
  deleteCategory: (id) => request('DELETE', `/api/categories/${id}`),

  suppliers: () => request('GET', '/api/suppliers'),
  createSupplier: (body) => request('POST', '/api/suppliers', { body }),
  updateSupplier: (id, body) => request('PUT', `/api/suppliers/${id}`, { body }),
  deleteSupplier: (id) => request('DELETE', `/api/suppliers/${id}`),

  products: (query) => request('GET', '/api/products', { query }),
  createProduct: (body) => request('POST', '/api/products', { body }),
  updateProduct: (id, body) => request('PUT', `/api/products/${id}`, { body }),
  deleteProduct: (id) => request('DELETE', `/api/products/${id}`),
  restock: (id, quantity) =>
    request('POST', `/api/products/${id}/restock`, { body: { quantity } }),

  orders: () => request('GET', '/api/orders'),
  createOrder: (body) => request('POST', '/api/orders', { body }),
  updateOrder: (id, body) => request('PUT', `/api/orders/${id}`, { body }),
  deleteOrder: (id) => request('DELETE', `/api/orders/${id}`),
}

export function money(n) {
  return `$${Number(n || 0).toFixed(2)}`
}

export function refName(value) {
  if (!value) return '—'
  if (typeof value === 'object') return value.name || value.email || '—'
  return String(value)
}

export function whenLabel(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString()
}

export const ORDER_STATUSES = [
  'pending',
  'confirmed',
  'shipped',
  'delivered',
  'cancelled',
]
