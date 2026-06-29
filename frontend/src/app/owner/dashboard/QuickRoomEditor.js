'use client'
import { useState, useEffect, useCallback } from 'react'
import styles from './QuickRoomEditor.module.css'
import { API_BASE } from '@/lib/config'

const API = API_BASE
const ROOM_TYPES = ['SINGLE', 'DOUBLE', 'TRIPLE', 'QUAD']

const emptyRoom = () => ({
  type: 'SINGLE',
  pricePerMonth: '',
  depositAmount: '',
  totalBeds: 1,
  availableBeds: 1,
  isAvailable: true,
})

const Icons = {
  Close: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  ),
  Add: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  ),
  Trash: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6" /><path d="M14 11v6" /><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </svg>
  ),
  Save: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  Rooms: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  ),
}

export default function QuickRoomEditor({ pgId, pgName, onClose, onSaved }) {
  const [rooms, setRooms]     = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving]   = useState(false)
  const [error, setError]     = useState('')
  const [success, setSuccess] = useState(false)

  // Fetch current rooms on open
  const fetchRooms = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res  = await fetch(`${API}/pgs/owner/${pgId}/rooms`, { credentials: 'include', cache: 'no-store' })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'Failed to load rooms.'); return }
      const loaded = data.data?.rooms ?? []
      setRooms(
        loaded.length > 0
          ? loaded.map(r => ({
              ...r,
              pricePerMonth:  r.pricePerMonth.toString(),
              depositAmount:  (r.depositAmount || 0).toString(),
            }))
          : [emptyRoom()]
      )
    } catch { setError('Network error — make sure the backend is running.') }
    finally { setLoading(false) }
  }, [pgId])

  useEffect(() => { fetchRooms() }, [fetchRooms])

  // Field helpers
  const setField = (idx, key) => (e) =>
    setRooms(prev => prev.map((r, i) => i === idx ? { ...r, [key]: e.target.value } : r))

  const setAvailability = (idx) => (e) =>
    setRooms(prev => prev.map((r, i) => i === idx ? { ...r, isAvailable: e.target.value === 'true' } : r))

  const addRow    = () => setRooms(prev => [...prev, emptyRoom()])
  const removeRow = (idx) => setRooms(prev => prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev)

  const handleSave = async () => {
    setError('')
    // Quick client-side validation
    for (let i = 0; i < rooms.length; i++) {
      const r = rooms[i]
      if (!r.pricePerMonth || Number(r.pricePerMonth) < 0) {
        setError(`Room ${i + 1}: Rent/month is required and must be ≥ 0.`)
        return
      }
      if (Number(r.totalBeds) < 1) {
        setError(`Room ${i + 1}: Total beds must be at least 1.`)
        return
      }
      if (Number(r.availableBeds) > Number(r.totalBeds)) {
        setError(`Room ${i + 1}: Available beds cannot exceed total beds.`)
        return
      }
    }
    setSaving(true)
    try {
      const payload = {
        rooms: rooms.map(r => ({
          type:          r.type,
          pricePerMonth: Number(r.pricePerMonth),
          depositAmount: Number(r.depositAmount) || 0,
          totalBeds:     Number(r.totalBeds),
          availableBeds: Number(r.availableBeds),
          isAvailable:   r.isAvailable === true || r.isAvailable === 'true',
        })),
      }
      const res  = await fetch(`${API}/pgs/owner/${pgId}/rooms`, {
        method:      'PUT',
        credentials: 'include',
        headers:     { 'Content-Type': 'application/json' },
        body:        JSON.stringify(payload),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'Failed to save rooms.'); return }
      setSuccess(true)
      if (onSaved) onSaved()
      setTimeout(() => { setSuccess(false); onClose() }, 1400)
    } catch { setError('Network error — make sure the backend is running.') }
    finally { setSaving(false) }
  }

  // Close on backdrop click
  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) onClose()
  }

  // Escape key
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  const roomTypeLabel = { SINGLE: 'Single', DOUBLE: 'Double', TRIPLE: 'Triple', QUAD: 'Quad' }

  return (
    <div className={styles.overlay} onClick={handleBackdropClick} role="dialog" aria-modal="true">
      <aside className={styles.panel}>

        {/* ── Header ── */}
        <div className={styles.panelHeader}>
          <div className={styles.panelTitleRow}>
            <span className={styles.panelIcon}>{Icons.Rooms}</span>
            <div>
              <h2 className={styles.panelTitle}>Quick Edit Rooms</h2>
              <p className={styles.panelSub}>{pgName}</p>
            </div>
          </div>
          <button className={styles.closeBtn} onClick={onClose} aria-label="Close panel">
            {Icons.Close}
          </button>
        </div>

        {/* ── Body ── */}
        <div className={styles.panelBody}>

          {loading ? (
            <div className={styles.loadingState}>
              <div className={styles.spinner} />
              <span>Loading room data…</span>
            </div>
          ) : (
            <>
              <p className={styles.bodyHint}>
                Edit your room types, pricing, and bed availability below. Changes are saved instantly to the database.
              </p>

              {error && (
                <div className={styles.errorBanner}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                  {error}
                </div>
              )}

              {success && (
                <div className={styles.successBanner}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  Rooms updated successfully!
                </div>
              )}

              {/* ── Room Rows ── */}
              <div className={styles.roomList}>
                {rooms.map((room, i) => (
                  <div key={i} className={styles.roomRow}>

                    {/* Row badge */}
                    <div className={styles.rowBadge}>
                      <span className={styles.rowNum}>{i + 1}</span>
                      <span className={`${styles.typePill} ${styles[`type_${room.type}`]}`}>
                        {roomTypeLabel[room.type] || room.type}
                      </span>
                    </div>

                    <div className={styles.rowGrid}>
                      {/* Room type */}
                      <div className={styles.fieldGroup}>
                        <label className={styles.fieldLabel}>Room Type</label>
                        <select className={styles.fieldInput} value={room.type} onChange={setField(i, 'type')}>
                          {ROOM_TYPES.map(t => <option key={t} value={t}>{t.charAt(0) + t.slice(1).toLowerCase()} Sharing</option>)}
                        </select>
                      </div>

                      {/* Price */}
                      <div className={styles.fieldGroup}>
                        <label className={styles.fieldLabel}>Rent / Month</label>
                        <div className={styles.inputPrefix}>
                          <span className={styles.prefix}>₹</span>
                          <input
                            className={`${styles.fieldInput} ${styles.prefixed}`}
                            type="number" min={0} placeholder="6000"
                            value={room.pricePerMonth}
                            onChange={setField(i, 'pricePerMonth')}
                          />
                        </div>
                      </div>

                      {/* Deposit */}
                      <div className={styles.fieldGroup}>
                        <label className={styles.fieldLabel}>Security Deposit</label>
                        <div className={styles.inputPrefix}>
                          <span className={styles.prefix}>₹</span>
                          <input
                            className={`${styles.fieldInput} ${styles.prefixed}`}
                            type="number" min={0} placeholder="6000"
                            value={room.depositAmount}
                            onChange={setField(i, 'depositAmount')}
                          />
                        </div>
                      </div>

                      {/* Total Beds */}
                      <div className={styles.fieldGroup}>
                        <label className={styles.fieldLabel}>Total Beds</label>
                        <input
                          className={styles.fieldInput}
                          type="number" min={1}
                          value={room.totalBeds}
                          onChange={setField(i, 'totalBeds')}
                        />
                      </div>

                      {/* Available Beds */}
                      <div className={styles.fieldGroup}>
                        <label className={styles.fieldLabel}>Available Beds</label>
                        <input
                          className={styles.fieldInput}
                          type="number" min={0}
                          value={room.availableBeds}
                          onChange={setField(i, 'availableBeds')}
                        />
                      </div>

                      {/* Status */}
                      <div className={styles.fieldGroup}>
                        <label className={styles.fieldLabel}>Status</label>
                        <select
                          className={`${styles.fieldInput} ${room.isAvailable ? styles.statusAvail : styles.statusFull}`}
                          value={room.isAvailable.toString()}
                          onChange={setAvailability(i)}
                        >
                          <option value="true">Available</option>
                          <option value="false">Full</option>
                        </select>
                      </div>
                    </div>

                    {/* Remove button */}
                    {rooms.length > 1 && (
                      <button
                        type="button"
                        className={styles.removeRowBtn}
                        onClick={() => removeRow(i)}
                        title="Remove this room type"
                      >
                        {Icons.Trash}
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Add Row */}
              <button type="button" className={styles.addRowBtn} onClick={addRow}>
                {Icons.Add}
                Add Another Room Type
              </button>
            </>
          )}
        </div>

        {/* ── Footer ── */}
        {!loading && (
          <div className={styles.panelFooter}>
            <button className={styles.cancelBtn} onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button className={styles.saveBtn} onClick={handleSave} disabled={saving || success}>
              {saving ? (
                <><span className={styles.btnSpinner} /> Saving…</>
              ) : success ? (
                <>{Icons.Save} Saved!</>
              ) : (
                <>{Icons.Save} Save Changes</>
              )}
            </button>
          </div>
        )}

      </aside>
    </div>
  )
}
