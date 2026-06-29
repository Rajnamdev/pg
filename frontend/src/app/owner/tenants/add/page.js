'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useRequireAuth } from '@/hooks/useAuth'
import { API_BASE } from '@/lib/config'
import styles from './page.module.css'

const API = API_BASE

export default function AddTenantPage() {
  const router = useRouter()
  const { user, loading } = useRequireAuth('OWNER')
  const [pgs, setPgs]       = useState([])
  const [saving, setSaving] = useState(false)
  const [error, setError]   = useState('')

  const [form, setForm] = useState({
    name: '', phone: '', email: '',
    pgId: '', roomType: 'SINGLE', roomNumber: '',
    rentAmount: '', depositPaid: '', dueDateDay: 1,
    moveInDate: new Date().toISOString().split('T')[0],
    aadhar: '', college: '', emergencyContact: '',
  })

  useEffect(() => {
    if (!user) return
    fetch(`${API}/pgs/owner/my-pgs`, { credentials: 'include' })
      .then(r => r.json())
      .then(d => setPgs(d.data?.pgs?.filter(p => p.status === 'APPROVED') ?? []))
      .catch(() => {})
  }, [user])

  const setF = k => e => setForm(p => ({ ...p, [k]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true); setError('')
    try {
      const payload = {
        ...form,
        rentAmount: Number(form.rentAmount),
        depositPaid: Number(form.depositPaid) || 0,
        dueDateDay: Number(form.dueDateDay),
      }
      const res = await fetch(`${API}/owner/tenants`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'Failed to add tenant.'); return }
      router.refresh()
      router.push('/owner/dashboard')
    } catch { setError('Network error.') }
    finally { setSaving(false) }
  }

  if (loading) return <div style={{ padding: '4rem', textAlign: 'center' }}><div className="spinner" /></div>

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <Link href="/owner/dashboard" className={styles.back}>← Back to Dashboard</Link>
        <h1 className={styles.title}>Add New Tenant</h1>
        <p className={styles.sub}>Track rent, move-in dates and contact details for each tenant.</p>
      </div>

      {error && <div className={styles.errorBox}>{error}</div>}

      {pgs.length === 0 && (
        <div className={styles.errorBox} style={{ borderColor: '#f59e0b', background: '#fffbeb', color: '#92400e' }}>
          ⚠️ You have no <strong>approved PGs</strong> yet. Please{' '}
          <Link href="/owner/pgs/add" style={{ color: '#92400e', fontWeight: 700 }}>add a PG listing</Link>{' '}
          and wait for admin approval before adding tenants.
        </div>
      )}

      <form onSubmit={handleSubmit} className={styles.card}>
        {/* Personal Info */}
        <h2 className={styles.section}>👤 Personal Information</h2>
        <div className={styles.grid2}>
          <div className="form-group">
            <label className="label">Full Name *</label>
            <input className="input" placeholder="Rahul Sharma" value={form.name} onChange={setF('name')} required />
          </div>
          <div className="form-group">
            <label className="label">Mobile Number *</label>
            <input className="input" type="tel" placeholder="9876543210" maxLength={10} value={form.phone} onChange={setF('phone')} required />
          </div>
          <div className="form-group">
            <label className="label">Email</label>
            <input className="input" type="email" placeholder="rahul@example.com" value={form.email} onChange={setF('email')} />
          </div>
          <div className="form-group">
            <label className="label">College / Office</label>
            <input className="input" placeholder="MANIT Bhopal" value={form.college} onChange={setF('college')} />
          </div>
          <div className="form-group">
            <label className="label">Aadhar No.</label>
            <input className="input" placeholder="XXXX XXXX XXXX" maxLength={12} value={form.aadhar} onChange={setF('aadhar')} />
          </div>
          <div className="form-group">
            <label className="label">Emergency Contact</label>
            <input className="input" type="tel" placeholder="Parent's phone" maxLength={10} value={form.emergencyContact} onChange={setF('emergencyContact')} />
          </div>
        </div>

        {/* Room & Rent */}
        <h2 className={styles.section}>🏠 Room & Rent Details</h2>
        <div className={styles.grid2}>
          <div className="form-group">
            <label className="label">PG *</label>
            <select className="input" value={form.pgId} onChange={setF('pgId')} required>
              <option value="">Select your PG</option>
              {pgs.length === 0
                ? <option disabled>No approved PGs yet</option>
                : pgs.map(p => <option key={p.id} value={p.id}>{p.name}</option>)
              }
            </select>
          </div>
          <div className="form-group">
            <label className="label">Room Type</label>
            <select className="input" value={form.roomType} onChange={setF('roomType')}>
              {['SINGLE','DOUBLE','TRIPLE','QUAD'].map(t => (
                <option key={t} value={t}>{t.replace('_', ' ')}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="label">Room / Bed Number</label>
            <input className="input" placeholder="e.g. 101-A" value={form.roomNumber} onChange={setF('roomNumber')} />
          </div>
          <div className="form-group">
            <label className="label">Monthly Rent (₹) *</label>
            <input className="input" type="number" placeholder="6000" min={0} value={form.rentAmount} onChange={setF('rentAmount')} required />
          </div>
          <div className="form-group">
            <label className="label">Security Deposit (₹)</label>
            <input className="input" type="number" placeholder="6000" min={0} value={form.depositPaid} onChange={setF('depositPaid')} />
          </div>
          <div className="form-group">
            <label className="label">Rent Due Day (of month)</label>
            <input className="input" type="number" min={1} max={28} placeholder="5" value={form.dueDateDay} onChange={setF('dueDateDay')} />
          </div>
          <div className="form-group">
            <label className="label">Move-in Date</label>
            <input className="input" type="date" value={form.moveInDate} onChange={setF('moveInDate')} />
          </div>
        </div>

        <div className={styles.btnRow}>
          <Link href="/owner/dashboard" className="btn btn-outline">Cancel</Link>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Adding...' : '✅ Add Tenant'}
          </button>
        </div>
      </form>
    </div>
  )
}
