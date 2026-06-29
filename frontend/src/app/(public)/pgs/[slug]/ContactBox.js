'use client'
import { useState, useEffect } from 'react'
import { useStudentAuth } from '@/hooks/useStudentAuth'
import styles from './page.module.css'

const Icons = {
  Lock: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline-block', verticalAlign: 'middle', marginRight: '6px' }}>
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  ),
  Phone: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline-block', verticalAlign: 'middle', marginRight: '6px' }}>
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  ),
  Mail: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline-block', verticalAlign: 'middle', marginRight: '6px' }}>
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
      <polyline points="22,6 12,13 2,6" />
    </svg>
  ),
  Eye: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline-block', verticalAlign: 'middle', marginRight: '6px' }}>
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

export default function ContactBox({ pgId, pgName }) {
  const { student, revealContact, loading: authLoading, setLoginModalOpen } = useStudentAuth()
  
  const [phone, setPhone] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Clean state when student logs out
  useEffect(() => {
    if (!student) {
      setPhone('')
      setError('')
    }
  }, [student])

  const handleReveal = async () => {
    setError('')
    setLoading(true)
    try {
      const revealedPhone = await revealContact(pgId)
      setPhone(revealedPhone)
    } catch (err) {
      setError(err.message || 'Failed to reveal owner contact details.')
    } finally {
      setLoading(false)
    }
  }

  // If student loading or session is initializing
  if (authLoading) {
    return (
      <div className={styles.contactCard} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '140px' }}>
        <div className="spinner" />
      </div>
    )
  }

  return (
    <div className={styles.contactCard}>
      <h2 className={styles.contactTitle}>Contact Details</h2>
      
      {error && <div style={{ color: '#DC2626', fontSize: '13px', marginBottom: '1rem', background: '#FDF2F2', padding: '0.5rem', borderRadius: '6px' }}>{error}</div>}

      {!student ? (
        // Visitor is not logged in: prompt student verification
        <div style={{ textAlign: 'center', padding: '0.5rem 0' }}>
          <p style={{ fontSize: '13px', color: 'var(--color-muted)', marginBottom: '1rem', lineHeight: '1.5' }}>
            Verify your mobile number to unlock direct owner contact info and connect instantly.
          </p>
          <button 
            className="btn btn-primary" 
            style={{ width: '100%', borderRadius: '10px' }}
            onClick={() => setLoginModalOpen(true)}
          >
            <Icons.Lock /> Unlock Owner Contact
          </button>
        </div>
      ) : phone ? (
        // Phone number revealed: display details and actions
        <div className={styles.ownerContact}>
          <div style={{ fontSize: '13px', color: 'var(--color-muted)', marginBottom: '0.25rem' }}>
            PG Owner Contact:
          </div>
          <a href={`tel:${phone}`} className={styles.phoneBig}>
            <Icons.Phone /> +91 {phone}
          </a>
          
          <div className={styles.quickContact}>
            <a 
              href={`tel:${phone}`} 
              className="btn btn-outline" 
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', flex: 1, padding: '0.5rem 0', fontSize: '13px', borderRadius: '8px' }}
            >
              Call Owner
            </a>
            <a 
              href={`https://wa.me/91${phone}?text=Hi,%20I'm%20interested%20in%20your%20PG%20"${encodeURIComponent(pgName)}"%20listed%20on%20BhopalPG.`}
              target="_blank" 
              rel="noopener noreferrer" 
              className={styles.whatsappBtn}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', flex: 1, padding: '0.5rem 0', fontSize: '13px', borderRadius: '8px', background: '#25D366', color: '#fff', border: 'none' }}
            >
              WhatsApp
            </a>
          </div>

          <div style={{ borderTop: '1px solid var(--color-border)', margin: '1rem 0 0.5rem 0', paddingTop: '1rem' }}>
            <div style={{ fontSize: '13px', color: 'var(--color-muted)', marginBottom: '0.5rem' }}>
              Platform / Admin Contact:
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '14px', fontWeight: '500', color: 'var(--color-text)' }}>
              <div><Icons.Phone /> Phone: <a href="tel:8976487428" style={{ color: 'var(--color-primary)', fontWeight: '600' }}>+91 89764 87428</a></div>
              <div><Icons.Mail /> Email: <a href="mailto:support@bhopalpg.com" style={{ color: 'var(--color-primary)', fontWeight: '600' }}>support@bhopalpg.com</a></div>
            </div>
          </div>
        </div>
      ) : (
        // Student is logged in but hasn't unlocked: prompt tap to show
        <div style={{ textAlign: 'center', padding: '0.5rem 0' }}>
          <p style={{ fontSize: '13px', color: 'var(--color-muted)', marginBottom: '1rem' }}>
            Tap to reveal the owner phone details. Clicks are logged for security.
          </p>
          <button 
            className="btn btn-primary" 
            style={{ width: '100%', borderRadius: '10px' }}
            onClick={handleReveal}
            disabled={loading}
          >
            {loading ? 'Revealing...' : <><Icons.Eye /> Show Phone Number</>}
          </button>
        </div>
      )}
    </div>
  )
}