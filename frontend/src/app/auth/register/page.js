'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { API_BASE } from '@/lib/config'
import styles from './page.module.css'

export default function RegisterPage() {
  const router = useRouter()
  const [form, setForm]     = useState({ name: '', email: '', phone: '', password: '' })
  const [error, setError]   = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(''); setSuccess('')
    setLoading(true)
    try {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method:      'POST',
        credentials: 'include',
        headers:     { 'Content-Type': 'application/json' },
        body:        JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'Registration failed.'); return }
      setSuccess(data.data.message)
      setTimeout(() => router.push('/auth/login'), 2500)
    } catch {
      setError('Network error. Is the backend running?')
    } finally {
      setLoading(false)
    }
  }

  const set = (field) => (e) => setForm(f => ({ ...f, [field]: e.target.value }))

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.logo}>
          <span className={styles.logoText}>PGFinder</span>
        </div>

        <h1 className={styles.title}>List Your PG</h1>
        <p className={styles.subtitle}>Create a free owner account</p>

        {error   && <div className={styles.errorBox}>{error}</div>}
        {success && <div className={styles.successBox}>{success}</div>}

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className="form-group">
            <label className="label">Your Full Name</label>
            <input type="text" className="input" placeholder="Ramesh Kumar" value={form.name} onChange={set('name')} required />
          </div>
          <div className="form-group">
            <label className="label">Email Address</label>
            <input type="email" className="input" placeholder="you@example.com" value={form.email} onChange={set('email')} required />
          </div>
          <div className="form-group">
            <label className="label">Mobile Number</label>
            <input type="tel" className="input" placeholder="9876543210" maxLength={10} value={form.phone} onChange={set('phone')} required />
          </div>
          <div className="form-group">
            <label className="label">Password</label>
            <input type="password" className="input" placeholder="Min 8 characters" value={form.password} onChange={set('password')} required />
          </div>

          <p className={styles.note}>
            After registration, your account will be reviewed by our team before activation.
          </p>

          <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
            {loading ? 'Registering...' : 'Register Free'}
          </button>
        </form>

        <p className={styles.switchLink}>
          Already have an account? <Link href="/auth/login">Login here</Link>
        </p>
      </div>
    </div>
  )
}
