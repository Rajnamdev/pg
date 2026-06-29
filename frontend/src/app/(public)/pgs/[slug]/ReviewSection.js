'use client'
import { useState, useEffect, useCallback } from 'react'
import { useStudentAuth } from '@/hooks/useStudentAuth'
import { API_BASE } from '@/lib/config'
import styles from './ReviewSection.module.css'

const API = API_BASE

const Icons = {
  Check: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline-block', verticalAlign: 'middle' }}>
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  Edit: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline-block', verticalAlign: 'middle' }}>
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  ),
  Message: () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline-block', verticalAlign: 'middle', opacity: 0.6 }}>
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  )
}

function StarRating({ value, onChange, readonly = false }) {
  const [hovered, setHovered] = useState(0)
  const display = readonly ? value : (hovered || value)

  return (
    <div className={styles.stars} aria-label={`Rating: ${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          className={`${styles.star} ${display >= star ? styles.starFilled : ''} ${readonly ? styles.starReadonly : ''}`}
          onClick={() => !readonly && onChange && onChange(star)}
          onMouseEnter={() => !readonly && setHovered(star)}
          onMouseLeave={() => !readonly && setHovered(0)}
          aria-label={readonly ? undefined : `Rate ${star} star${star > 1 ? 's' : ''}`}
          tabIndex={readonly ? -1 : 0}
        >
          ★
        </button>
      ))}
    </div>
  )
}

function ReviewCard({ review }) {
  const initials = review.studentName
    ? review.studentName.split(' ').map((w) => w[0]).join('').toUpperCase().slice(0, 2)
    : '?'

  const dateStr = new Date(review.createdAt).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
  })

  return (
    <div className={styles.reviewCard}>
      <div className={styles.reviewHeader}>
        <div className={styles.avatar}>{initials}</div>
        <div className={styles.reviewMeta}>
          <span className={styles.reviewerName}>{review.studentName}</span>
          <span className={styles.reviewDate}>{dateStr}</span>
        </div>
        <StarRating value={review.rating} readonly />
      </div>
      {review.comment && <p className={styles.reviewComment}>{review.comment}</p>}
    </div>
  )
}

export default function ReviewSection({ slug }) {
  const { student } = useStudentAuth()

  const [reviews, setReviews]     = useState([])
  const [avgRating, setAvgRating] = useState(null)
  const [total, setTotal]         = useState(0)
  const [loading, setLoading]     = useState(true)

  // Form state
  const [rating, setRating]     = useState(0)
  const [comment, setComment]   = useState('')
  const [submitting, setSubmit] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError]       = useState('')

  const fetchReviews = useCallback(async () => {
    try {
      setLoading(true)
      const res = await fetch(`${API}/pgs/${slug}/reviews`)
      if (res.ok) {
        const d = await res.json()
        if (d.success) {
          setReviews(d.data.reviews)
          setAvgRating(d.data.avgRating)
          setTotal(d.data.total)
        }
      }
    } catch {
      // Silent fail
    } finally {
      setLoading(false)
    }
  }, [slug])

  useEffect(() => { fetchReviews() }, [fetchReviews])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (rating === 0) { setError('Please select a star rating.'); return }

    setSubmit(true)
    try {
      const res = await fetch(`${API}/pgs/${slug}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ rating, comment }),
      })
      const d = await res.json()
      if (res.ok && d.success) {
        setSubmitted(true)
        setRating(0)
        setComment('')
        // Refresh reviews list so the new review appears immediately
        fetchReviews()
      } else {
        setError(d.error || 'Something went wrong. Please try again.')
      }
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setSubmit(false)
    }
  }

  return (
    <section className={styles.section}>
      {/* Section Header */}
      <div className={styles.sectionHeader}>
        <h2 className={styles.sectionTitle}>Student Reviews</h2>
        {!loading && total > 0 && (
          <div className={styles.ratingBadge}>
            <span className={styles.ratingNum}>{avgRating?.toFixed(1)}</span>
            <StarRating value={Math.round(avgRating)} readonly />
            <span className={styles.ratingCount}>({total} review{total !== 1 ? 's' : ''})</span>
          </div>
        )}
      </div>

      {/* Write-a-Review Form */}
      <div className={styles.formWrap}>
        {submitted ? (
          <div className={styles.successBox}>
            <span className={styles.successIcon} style={{ background: '#dcfce7', color: '#15803d', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '36px', height: '36px', borderRadius: '50%' }}><Icons.Check /></span>
            <div>
              <p className={styles.successTitle} style={{ color: '#15803d', fontWeight: '700' }}>Review submitted!</p>
              <p className={styles.successSub}>Thanks for sharing your experience. Your review will appear once approved by our team.</p>
            </div>
          </div>
        ) : student ? (
          <form onSubmit={handleSubmit} className={styles.form}>
            <p className={styles.formTitle}>Write a Review</p>
            <div className={styles.ratingRow}>
              <span className={styles.ratingLabel}>Your rating</span>
              <StarRating value={rating} onChange={setRating} />
            </div>
            <textarea
              className={`${styles.textarea} input`}
              placeholder="Share your experience with this PG (optional)…"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              maxLength={1000}
              rows={3}
            />
            {error && <p className={styles.errorText}>{error}</p>}
            <button
              type="submit"
              className={`btn btn-primary ${styles.submitBtn}`}
              disabled={submitting}
            >
              {submitting ? 'Submitting…' : 'Submit Review'}
            </button>
          </form>
        ) : (
          <div className={styles.loginPrompt}>
            <span className={styles.loginIcon} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(108, 77, 255, 0.08)', color: '#6C4DFF' }}><Icons.Edit /></span>
            <div>
              <p className={styles.loginTitle}>Have you stayed here?</p>
              <p className={styles.loginSub}>
                Log in as a student to write a review and help others find the right PG.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Reviews List */}
      {loading ? (
        <div className="spinner" />
      ) : reviews.length === 0 ? (
        <div className={styles.empty}>
          <span style={{ marginBottom: '0.5rem', display: 'inline-block' }}><Icons.Message /></span>
          <p>No reviews yet. Be the first to share your experience!</p>
        </div>
      ) : (
        <div className={styles.reviewsList}>
          {reviews.map((r) => (
            <ReviewCard key={r.id} review={r} />
          ))}
        </div>
      )}
    </section>
  )
}
