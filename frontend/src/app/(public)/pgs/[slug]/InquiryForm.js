'use client'
import { useState, useEffect } from 'react'
import { useStudentAuth } from '@/hooks/useStudentAuth'
import { API_BASE } from '@/lib/config'
import styles from './InquiryForm.module.css'

const Icons = {
  Check: () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  Send: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline-block', verticalAlign: 'middle', marginRight: '6px' }}>
      <line x1="22" y1="2" x2="11" y2="13" />
      <polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  ),
  Message: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  ),
  Spinner: () => (
    <svg className={styles.spin} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline-block', verticalAlign: 'middle', marginRight: '6px' }}>
      <line x1="12" y1="2" x2="12" y2="6" />
      <line x1="12" y1="18" x2="12" y2="22" />
      <line x1="4.93" y1="4.93" x2="7.76" y2="7.76" />
      <line x1="16.24" y1="16.24" x2="19.07" y2="19.07" />
      <line x1="2" y1="12" x2="6" y2="12" />
      <line x1="18" y1="12" x2="22" y2="12" />
      <line x1="4.93" y1="19.07" x2="7.76" y2="16.24" />
      <line x1="16.24" y1="7.76" x2="19.07" y2="4.93" />
    </svg>
  ),
  Lock: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline-block', verticalAlign: 'middle', marginRight: '6px' }}>
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  )
}

export default function InquiryForm({ pgId, pgName }) {
  const { student, setLoginModalOpen } = useStudentAuth()
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    if (!student) {
      setError('Please log in to send an inquiry.')
      return
    }
    setLoading(true); setError('')
    try {
      const res = await fetch(`${API_BASE}/pgs/inquiries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pgId,
          studentName: student.name || 'Student',
          studentPhone: student.phone || '',
          studentEmail: student.email || '',
          message,
          contactedVia: 'FORM'
        }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'Failed to send.'); return }
      setSent(true)
    } catch { setError('Network error.') }
    finally { setLoading(false) }
  }

  if (sent) return (
    <div className={styles.success}>
      <span className={styles.successIcon}><Icons.Check /></span>
      <h4 className={styles.successTitle}>Inquiry Sent Successfully!</h4>
      <p className={styles.successSub}>The owner will contact you soon on your registered mobile/email.</p>
    </div>
  )

  if (!student) {
    return (
      <div style={{ textAlign: 'center', padding: '0.5rem 0' }}>
        <p style={{ fontSize: '13px', color: 'var(--color-muted)', marginBottom: '1.25rem', lineHeight: '1.5' }}>
          Log in as a student to send direct inquiries and connect with the property owner.
        </p>
        <button 
          type="button"
          className="btn btn-primary btn-full" 
          style={{ borderRadius: '10px' }}
          onClick={() => setLoginModalOpen(true)}
        >
          <Icons.Lock /> Login to Send Enquiry
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className={styles.form}>
      {error && <p className={styles.error}>{error}</p>}
      
      {/* Logged in User Profile Info Summary */}
      <div className={styles.profileIndicator}>
        <div className={styles.indicatorAvatar}>
          {student.name ? student.name[0].toUpperCase() : 'S'}
        </div>
        <div className={styles.indicatorInfo}>
          <span className={styles.indicatorName}>{student.name}</span>
          <span className={styles.indicatorPhone}>+91 {student.phone}</span>
        </div>
      </div>

      <div className="form-group">
        <label className="label">Message *</label>
        <div className={styles.inputWrapper}>
          <textarea 
            className="input" 
            rows={3} 
            placeholder={`I'm interested in a room at ${pgName}...`} 
            value={message} 
            onChange={(e) => setMessage(e.target.value)} 
            style={{resize:'vertical'}} 
            required 
          />
          <span className={styles.inputIcon}><Icons.Message /></span>
        </div>
      </div>
      
      <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
        {loading ? <><Icons.Spinner /> Sending...</> : <><Icons.Send /> Send Inquiry</>}
      </button>
    </form>
  )
}
