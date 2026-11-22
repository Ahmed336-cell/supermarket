import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { api, setToken } from './api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [booting, setBooting] = useState(true)
  const [bootError, setBootError] = useState('')

  async function boot() {
    setBooting(true)
    setBootError('')
    const token = localStorage.getItem('token')
    if (!token) {
      setUser(null)
      setBooting(false)
      return
    }
    try {
      const data = await api.me()
      setUser(data.user)
    } catch (err) {
      setUser(null)
      if (err.status !== 401) setBootError(err.message)
      else setToken('')
    } finally {
      setBooting(false)
    }
  }

  useEffect(() => {
    boot()
    const onLogout = () => setUser(null)
    window.addEventListener('auth:logout', onLogout)
    return () => window.removeEventListener('auth:logout', onLogout)
  }, [])

  const value = useMemo(
    () => ({
      user,
      booting,
      bootError,
      isAdmin: user?.role === 'admin',
      async login(email, password) {
        const data = await api.login(email, password)
        setToken(data.token)
        setUser(data.user)
        setBootError('')
        return data.user
      },
      async logout() {
        try {
          await api.logout()
        } catch {
          /* ignore */
        }
        setToken('')
        setUser(null)
      },
      retryBoot: boot,
    }),
    [user, booting, bootError],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth needs AuthProvider')
  return ctx
}
