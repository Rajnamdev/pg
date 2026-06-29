'use client'
import { useState, useEffect, createContext, useContext } from 'react'
import { useRouter } from 'next/navigation'
import { API_BASE } from '@/lib/config'

const AuthContext = createContext(null)

export function AuthProvider({ children, initialUser }) {
  const [user, setUser]       = useState(initialUser ?? null)
  const [loading, setLoading] = useState(true) // start true — always validate on mount

  useEffect(() => {
    // Always fetch /auth/me on mount to validate session against DB
    // This prevents stale localStorage from keeping a suspended/deleted user "logged in"
    fetch(`${API_BASE}/auth/me`, { credentials: 'include' })
      .then(r => r.ok ? r.json() : null)
      .then(d => {
        if (d && d.data?.user) {
          setUser(d.data.user)
          try { localStorage.setItem('bhopalpg_owner', JSON.stringify(d.data.user)) } catch {}
        } else {
          // Session invalid/expired — clear everything
          setUser(null)
          try { localStorage.removeItem('bhopalpg_owner') } catch {}
        }
      })
      .catch(() => {
        // Network error — fall back to localStorage cache
        try {
          const cached = localStorage.getItem('bhopalpg_owner')
          if (cached) setUser(JSON.parse(cached))
        } catch {}
      })
      .finally(() => setLoading(false))
  }, []) // run once on mount

  const logout = async () => {
    await fetch(`${API_BASE}/auth/logout`, { method: 'DELETE', credentials: 'include' })
    setUser(null)
    try { localStorage.removeItem('bhopalpg_owner') } catch {}
    window.location.href = '/auth/login'
  }

  return (
    <AuthContext.Provider value={{ user, setUser, loading, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}

// HOC — redirect if not logged in or wrong role
export function useRequireAuth(requiredRole = null) {
  const { user, loading, logout } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (loading) return
    if (!user) { router.replace('/auth/login'); return }
    if (requiredRole && user.role !== requiredRole) {
      router.replace(user.role === 'ADMIN' ? '/admin/dashboard' : '/owner/dashboard')
    }
  }, [user, loading, router, requiredRole])

  return { user, loading, logout }
}
