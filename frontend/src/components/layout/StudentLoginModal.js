'use client'
import { useState } from 'react'
import { useStudentAuth } from '@/hooks/useStudentAuth'
import styles from './StudentLoginModal.module.css'

export default function StudentLoginModal({ isOpen, onClose }) {
  const { requestOtp, verifyOtp } = useStudentAuth()
  
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  
  const [step, setStep] = useState(1) // 1: Email/Reg, 2: OTP
  const [needsReg, setNeedsReg] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  if (!isOpen) return null

  // Reset form states
  const handleClose = () => {
    setEmail('')
    setName('')
    setPhone('')
    setOtp('')
    setStep(1)
    setNeedsReg(false)
    setError('')
    setSuccess('')
    onClose()
  }

  // Step 1: Submit email / registration info
  const handleRequestOtp = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)

    try {
      const res = await requestOtp(email, name, phone)
      
      if (res.status === 202) {
        // Unregistered email, requires name and mobile
        setNeedsReg(true)
        setSuccess('First-time visitor! Please enter your name and mobile number to register.')
      } else if (res.ok) {
        setStep(2)
        setSuccess('OTP sent! Check your inbox or the server console if in development mode.')
      } else {
        const d = await res.json()
        setError(d.error || 'Failed to request OTP. Please try again.')
      }
    } catch (err) {
      setError('Connection failed. Is the server running?')
    } finally {
      setLoading(false)
    }
  }

  // Step 2: Submit OTP
  const handleVerifyOtp = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)

    try {
      const d = await verifyOtp(email, otp)
      if (d.success) {
        setSuccess('Logged in successfully!')
        setTimeout(() => {
          handleClose()
        }, 800)
      }
    } catch (err) {
      setError(err.message || 'Verification failed. Please check your OTP.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={styles.modalOverlay} onClick={handleClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <button className={styles.closeBtn} onClick={handleClose}>&times;</button>
        
        <h2 className={styles.modalTitle}>
          {step === 1 ? 'Student Login' : 'Enter OTP Verification'}
        </h2>
        <p className={styles.modalSubtitle}>
          {step === 1 
            ? 'Sign in with your email to view owner contact details and save PG listings.' 
            : `Enter the 6-digit OTP sent to ${email}.`
          }
        </p>

        {error && <div className={styles.error}>{error}</div>}
        {success && <div className={styles.success}>{success}</div>}

        {step === 1 ? (
          <form className={styles.form} onSubmit={handleRequestOtp}>
            <div className={styles.inputGroup}>
              <label className={styles.inputLabel}>Email Address</label>
              <input
                type="email"
                required
                className={styles.input}
                placeholder="you@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading || needsReg}
              />
            </div>

            {needsReg && (
              <>
                <div className={styles.inputGroup}>
                  <label className={styles.inputLabel}>Full Name</label>
                  <input
                    type="text"
                    required
                    className={styles.input}
                    placeholder="Enter your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    disabled={loading}
                  />
                </div>
                <div className={styles.inputGroup}>
                  <label className={styles.inputLabel}>Mobile Number</label>
                  <input
                    type="tel"
                    required
                    pattern="[0-9]{10}"
                    maxLength="10"
                    className={styles.input}
                    placeholder="10-digit mobile number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    disabled={loading}
                  />
                </div>
              </>
            )}

            <button type="submit" className={styles.submitBtn} disabled={loading}>
              {loading ? 'Sending Request...' : needsReg ? 'Complete Registration & Send OTP' : 'Send Verification OTP'}
            </button>
          </form>
        ) : (
          <form className={styles.form} onSubmit={handleVerifyOtp}>
            <div className={styles.inputGroup}>
              <label className={styles.inputLabel}>6-Digit OTP</label>
              <input
                type="text"
                required
                pattern="[0-9]{6}"
                maxLength="6"
                className={styles.input}
                placeholder="Enter 6-digit OTP"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                disabled={loading}
                autoFocus
              />
            </div>

            <button type="submit" className={styles.submitBtn} disabled={loading}>
              {loading ? 'Verifying OTP...' : 'Verify & Continue'}
            </button>

            <button 
              type="button" 
              className="btn btn-outline" 
              style={{ padding: '0.75rem', borderRadius: '10px' }}
              onClick={() => { setStep(1); setOtp(''); setError(''); setSuccess(''); }}
              disabled={loading}
            >
              ⬅ Back to Email
            </button>
          </form>
        )}

      </div>
    </div>
  )
}