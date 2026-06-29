'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import { API_BASE } from '@/lib/config'
import styles from './page.module.css'

export default function LoginPage() {
  const router  = useRouter()
  const { setUser } = useAuth()   // ← get setUser from global context

  const [form, setForm]       = useState({ email: '', password: '' })
  const [error, setError]     = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method:      'POST',
        credentials: 'include',
        headers:     { 'Content-Type': 'application/json' },
        body:        JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Login failed. Check your credentials.')
        return
      }

      // ✅ KEY FIX: Update the global auth context BEFORE navigating.
      // Without this, the dashboard's useRequireAuth sees user=null and
      // immediately redirects back to the login page.
      const user = data.data.user
      setUser(user)

      // Redirect to the correct dashboard based on role
      if (user.role === 'ADMIN') router.push('/admin/dashboard')
      else                        router.push('/owner/dashboard')

    } catch {
      setError('Network error — is the backend running on port 5000?')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        {/* Logo */}
        <div className={styles.logo}>
          <span className={styles.logoText}>PGFinder</span>
        </div>

        <h1 className={styles.title}>Welcome Back</h1>
        <p className={styles.subtitle}>Login to your account</p>

        {error && <div className={styles.errorBox}>{error}</div>}

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className="form-group">
            <label className="label">Email Address</label>
            <input
              id="email"
              type="email"
              className="input"
              placeholder="you@example.com"
              value={form.email}
              onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
              required
              autoComplete="email"
            />
          </div>

          <div className="form-group">
            <label className="label">Password</label>
            <input
              id="password"
              type="password"
              className="input"
              placeholder="Enter your password"
              value={form.password}
              onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
              required
              autoComplete="current-password"
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-full"
            disabled={loading}
          >
            {loading ? 'Logging in...' : 'Login →'}
          </button>
        </form>

        <div className={styles.divider}><span>or</span></div>

        <p className={styles.switchLink}>
          Don&apos;t have an account?{' '}
          <Link href="/auth/register">Register your PG free</Link>
        </p>

      
      </div>
    </div>
  )
}
