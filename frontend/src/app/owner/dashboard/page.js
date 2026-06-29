'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import Link from 'next/link'
import { useRequireAuth } from '@/hooks/useAuth'
import { API_BASE } from '@/lib/config'
import styles from './page.module.css'
import QuickRoomEditor from './QuickRoomEditor'
import { generateReceipt, getWhatsAppShareLink } from '@/lib/receipt'

const API = API_BASE

export default function OwnerDashboard() {
  const { user, loading, logout } = useRequireAuth('OWNER')
  const [pgs,        setPgs]        = useState([])
  const [tenants,    setTenants]    = useState([])
  const [notes,      setNotes]      = useState([])
  const [rent,       setRent]       = useState([])
  const [inquiries,  setInquiries]  = useState([])
  const [tab,        setTab]        = useState('overview')
  const [fetching,   setFetching]   = useState(true)
  const [toast,      setToast]      = useState(null)          // { msg, type: 'success'|'error' }
  const [payingId,   setPayingId]   = useState(null)          // rent record id with open payment form
  const [payForm,    setPayForm]    = useState({ amount: '', method: 'CASH', note: '' })
  const [vacateConfirm, setVacateConfirm] = useState(null)    // { id, name }
  const [quickEditPgId,   setQuickEditPgId]   = useState(null) // pg.id being quick-edited
  const [maintenanceTickets, setMaintenanceTickets] = useState([])
  const [ticketForm, setTicketForm] = useState({ pgId: '', title: '', description: '', roomNumber: '', priority: 'NORMAL' })
  const [showAddTicket, setShowAddTicket] = useState(false)
  const [submittingTicket, setSubmittingTicket] = useState(false)
  const [ticketFilter, setTicketFilter] = useState('ALL') // 'ALL', 'OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'
  const [quickEditPgName, setQuickEditPgName] = useState('')
  const [rentMonth,  setRentMonth]  = useState(() => {
    const n = new Date()
    return { month: n.getMonth() + 1, year: n.getFullYear() }
  })

  // Use a ref so loadAll always reads current month without being in its dep array
  const rentMonthRef = useRef(rentMonth)
  useEffect(() => { rentMonthRef.current = rentMonth }, [rentMonth])

  // cache: 'no-store' = always fetch fresh — prevents 304 stale data after adding tenants/notes
  const opts = { credentials: 'include', cache: 'no-store' }

  // loadAll only depends on `user`
  const loadAll = useCallback(async (m, y) => {
    if (!user) return
    const month = m ?? rentMonthRef.current.month
    const year  = y ?? rentMonthRef.current.year
    setFetching(true)
    try {
      const [p, t, n, r, inq, mt] = await Promise.all([
        fetch(`${API}/pgs/owner/my-pgs`,                       opts).then(r => r.json()),
        fetch(`${API}/owner/tenants`,                          opts).then(r => r.json()),
        fetch(`${API}/owner/notes`,                            opts).then(r => r.json()),
        fetch(`${API}/owner/rent?month=${month}&year=${year}`, opts).then(r => r.json()),
        fetch(`${API}/owner/inquiries`,                        opts).then(r => r.json()),
        fetch(`${API}/owner/maintenance`,                      opts).then(r => r.json()),
      ])
      setPgs(p.data?.pgs             ?? [])
      setTenants(t.data?.tenants     ?? [])
      setNotes(n.data?.notes         ?? [])
      setRent(r.data?.payments       ?? [])
      setInquiries(inq.data?.inquiries ?? [])
      setMaintenanceTickets(mt.data?.tickets ?? [])
    } catch {
      // network error — keep existing state
    } finally {
      setFetching(false)
    }
  }, [user]) // eslint-disable-line react-hooks/exhaustive-deps

  // Fire once on login
  useEffect(() => { loadAll() }, [loadAll])

  // When month changes, only reload the rent data (not everything)
  useEffect(() => {
    if (!user) return
    fetch(`${API}/owner/rent?month=${rentMonth.month}&year=${rentMonth.year}`, opts)
      .then(r => r.json())
      .then(r => setRent(r.data?.payments ?? []))
      .catch(() => {})
  }, [rentMonth.month, rentMonth.year, user]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Toast helper ─────────────────────────────────────────
  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3500)
  }

  // ── Actions ─────────────────────────────────────────────

  const generateRent = async () => {
    const { month, year } = rentMonthRef.current
    const res = await fetch(`${API}/owner/rent/generate`, {
      method: 'POST', credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ month, year }),
    })
    const data = await res.json()
    if (res.ok) {
      showToast(data.data?.message || `Records generated for ${MONTHS[month]} ${year}`)
      fetch(`${API}/owner/rent?month=${month}&year=${year}`, opts)
        .then(r => r.json()).then(r => setRent(r.data?.payments ?? []))
    } else {
      showToast(data.error || 'Failed to generate records.', 'error')
    }
  }

  // Open payment panel for a rent record
  const openPayPanel = (record) => {
    const defaultAmount = (record.status === 'PARTIAL' && record.balance > 0)
      ? record.balance
      : record.rentDue
    setPayingId(record.id)
    setPayForm({ amount: defaultAmount, method: 'CASH', note: '' })
  }

  // Submit payment from inline form
  const submitPayment = async (tenantId) => {
    const { month, year } = rentMonthRef.current
    if (!payForm.amount || Number(payForm.amount) < 0) {
      showToast('Please enter a valid amount.', 'error'); return
    }
    const res = await fetch(`${API}/owner/rent`, {
      method: 'POST', credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tenantId, month, year,
        amountPaid:    Number(payForm.amount),
        paymentMethod: payForm.method,
        note:          payForm.note.trim() || undefined,
      }),
    })
    if (res.ok) {
      setPayingId(null)
      showToast('Payment recorded successfully!')
      fetch(`${API}/owner/rent?month=${month}&year=${year}`, opts)
        .then(r => r.json()).then(r => setRent(r.data?.payments ?? []))
    } else {
      const d = await res.json()
      showToast(d.error || 'Failed to update payment.', 'error')
    }
  }

  const pinNote = async (id) => {
    await fetch(`${API}/owner/notes/${id}/pin`, { method: 'PATCH', credentials: 'include' })
    setNotes(prev => prev.map(n => n.id === id ? { ...n, isPinned: !n.isPinned } : n)
      .sort((a, b) => b.isPinned - a.isPinned))
  }

  const deleteNote = async (id) => {
    const res = await fetch(`${API}/owner/notes/${id}`, { method: 'DELETE', credentials: 'include' })
    if (res.ok) { setNotes(prev => prev.filter(n => n.id !== id)); showToast('Note deleted.') }
  }

  const vacateTenant = (id, name) => setVacateConfirm({ id, name })

  const handleUpdateTicket = async (id, fields) => {
    try {
      const res = await fetch(`${API}/owner/maintenance/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fields),
        ...opts
      })
      const data = await res.json()
      if (data.status === 'success') {
        showToast('Ticket updated successfully')
        setMaintenanceTickets(prev => prev.map(t => t.id === id ? { ...t, ...fields } : t))
      } else {
        showToast(data.message || 'Failed to update ticket', 'error')
      }
    } catch {
      showToast('Server error updating ticket', 'error')
    }
  }

  const handleDeleteTicket = async (id) => {
    if (!confirm('Are you sure you want to delete this maintenance ticket?')) return
    try {
      const res = await fetch(`${API}/owner/maintenance/${id}`, {
        method: 'DELETE',
        ...opts
      })
      const data = await res.json()
      if (data.status === 'success') {
        showToast('Ticket deleted.')
        setMaintenanceTickets(prev => prev.filter(t => t.id !== id))
      } else {
        showToast(data.message || 'Failed to delete ticket', 'error')
      }
    } catch {
      showToast('Server error deleting ticket', 'error')
    }
  }

  const handleCreateTicket = async (e) => {
    e.preventDefault()
    if (!ticketForm.pgId) {
      showToast('Please select a PG', 'error')
      return
    }
    if (!ticketForm.title.trim()) {
      showToast('Please enter a title', 'error')
      return
    }
    setSubmittingTicket(true)
    try {
      const res = await fetch(`${API}/owner/maintenance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(ticketForm),
        ...opts
      })
      const data = await res.json()
      if (data.status === 'success') {
        showToast('Ticket created successfully')
        const ticketWithPg = {
          ...data.data.ticket,
          pg: pgs.find(p => p.id === ticketForm.pgId) || { name: 'Unknown PG' }
        }
        setMaintenanceTickets(prev => [ticketWithPg, ...prev])
        setShowAddTicket(false)
        setTicketForm({ pgId: pgs[0]?.id || '', title: '', description: '', roomNumber: '', priority: 'NORMAL' })
      } else {
        showToast(data.message || 'Failed to create ticket', 'error')
      }
    } catch {
      showToast('Server error creating ticket', 'error')
    } finally {
      setSubmittingTicket(false)
    }
  }

  const confirmVacate = async () => {
    if (!vacateConfirm) return
    const res = await fetch(`${API}/owner/tenants/${vacateConfirm.id}/vacate`, { method: 'PATCH', credentials: 'include' })
    setVacateConfirm(null)
    if (res.ok) {
      setTenants(prev => prev.filter(t => t.id !== vacateConfirm.id))
      showToast(`${vacateConfirm.name} marked as vacated.`)
    } else {
      showToast('Failed to vacate tenant.', 'error')
    }
  }

  const changeMonth = (delta) => {
    setRentMonth(prev => {
      let m = prev.month + delta
      let y = prev.year
      if (m > 12) { m = 1;  y++ }
      if (m < 1)  { m = 12; y-- }
      return { month: m, year: y }
    })
  }

  const handleQuickRoomEditAction = () => {
    if (pgs.length === 0) {
      showToast('Please add a PG listing first.', 'error')
      setTab('pgs')
    } else if (pgs.length === 1) {
      setQuickEditPgId(pgs[0].id)
      setQuickEditPgName(pgs[0].name)
    } else {
      setTab('pgs')
      showToast('Select a PG from the list below to edit its rooms.', 'success')
    }
  }

  if (loading || fetching) return <div className={styles.loading}><div className="spinner" /></div>

  const paid      = rent.filter(r => r.status === 'PAID').length
  const unpaid    = rent.filter(r => r.status === 'UNPAID').length
  const partial   = rent.filter(r => r.status === 'PARTIAL').length
  const collected = rent.reduce((s, r) => s + r.amountPaid, 0)

  return (
    <div className={styles.page}>

      {/* ── Toast Notification ───────────────────── */}
      {toast && (
        <div className={styles.toast} style={{ background: toast.type === 'error' ? 'var(--color-error)' : 'var(--color-success)' }}>
          {toast.type === 'error' ? (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          )}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* ── Vacate Confirmation Modal ─────────────── */}
      {vacateConfirm && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <h3 className={styles.modalTitle}>Vacate Tenant?</h3>
            <p style={{ color: 'var(--color-muted)', marginBottom: '1.5rem', fontSize: '0.9rem', lineHeight: '1.5' }}>
              Mark <strong>{vacateConfirm.name}</strong> as vacated? This will remove them from the active tenants list. Their rent history will be preserved.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <button className="btn btn-outline" onClick={() => setVacateConfirm(null)}>Cancel</button>
              <button className="btn btn-primary" style={{ background: 'var(--color-error)', borderColor: 'var(--color-error)' }} onClick={confirmVacate}>Yes, Vacate</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Quick Room Editor Panel ──────────────── */}
      {quickEditPgId && (
        <QuickRoomEditor
          pgId={quickEditPgId}
          pgName={quickEditPgName}
          onClose={() => { setQuickEditPgId(null); setQuickEditPgName('') }}
          onSaved={() => setToast({ msg: `Rooms updated for "${quickEditPgName}"`, type: 'success' })}
        />
      )}

      {/* ── Sidebar (Midnight Theme + Custom SVGs) ── */}
      <aside className={styles.sidebar}>
        <div className={styles.sidebarLogo}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" />
          </svg>
          <span>PGFinder</span>
        </div>
        
        <div className={styles.ownerInfo}>
          <div className={styles.avatar}>{user?.name?.[0]?.toUpperCase()}</div>
          <div>
            <p className={styles.ownerName}>{user?.name}</p>
            <p className={styles.ownerRole}>PG Owner</p>
          </div>
        </div>

        <nav className={styles.nav}>
          {[
            { 
              id: 'overview', 
              label: 'Overview',
              icon: (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" />
                </svg>
              )
            },
            { 
              id: 'pgs', 
              label: 'My PGs',
              icon: (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="4" y="2" width="16" height="20" rx="2" ry="2" /><line x1="9" y1="22" x2="9" y2="16" /><line x1="15" y1="22" x2="15" y2="16" /><line x1="9" y1="16" x2="15" y2="16" /><path d="M8 6h2v2H8V6zm0 4h2v2H8v-2zm8-4h-2v2h2V6zm0 4h-2v2h2v-2z" />
                </svg>
              )
            },
            { 
              id: 'tenants', 
              label: 'Tenants',
              icon: (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              )
            },
            { 
              id: 'rent', 
              label: 'Rent Tracker',
              icon: (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="1" x2="12" y2="23" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                </svg>
              )
            },
            { 
              id: 'inquiries', 
              label: `Inquiries${inquiries.length ? ` (${inquiries.length})` : ''}`,
              icon: (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><polyline points="22,6 12,13 2,6" />
                </svg>
              )
            },
            { 
              id: 'maintenance', 
              label: `Maintenance${maintenanceTickets.filter(t => t.status === 'OPEN' || t.status === 'IN_PROGRESS').length ? ` (${maintenanceTickets.filter(t => t.status === 'OPEN' || t.status === 'IN_PROGRESS').length})` : ''}`,
              icon: (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
                </svg>
              )
            },
            { 
              id: 'notes', 
              label: 'Notepad',
              icon: (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" />
                </svg>
              )
            },
          ].map(item => (
            <button
              key={item.id}
              className={`${styles.navBtn} ${tab === item.id ? styles.navActive : ''}`}
              onClick={() => setTab(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
        
        <button className={styles.logoutBtn} onClick={logout}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" />
          </svg>
          <span>Logout</span>
        </button>
      </aside>

      {/* ── Main Content ─────────────────────────── */}
      <main className={styles.main}>
        <div className={styles.topbar}>
          <h1 className={styles.pageTitle}>
            {tab === 'overview'   && 'Dashboard Overview'}
            {tab === 'pgs'        && 'My PG Listings'}
            {tab === 'tenants'    && 'Tenants List'}
            {tab === 'rent'       && 'Rent Tracker'}
            {tab === 'inquiries'  && 'Student Inquiries'}
            {tab === 'maintenance'&& 'Maintenance Board'}
            {tab === 'notes'      && 'Notepad'}
          </h1>
          {tab === 'pgs'     && <Link href="/owner/pgs/add"     className="btn btn-primary btn-sm">+ Add PG</Link>}
          {tab === 'tenants' && <Link href="/owner/tenants/add" className="btn btn-primary btn-sm">+ Add Tenant</Link>}
          {tab === 'notes'   && <Link href="/owner/notes/add"   className="btn btn-primary btn-sm">+ New Note</Link>}
          {tab === 'maintenance' && (
            <button className="btn btn-primary btn-sm" onClick={() => {
              if (pgs.length === 0) {
                showToast('Please add a PG listing first.', 'error')
                return
              }
              setTicketForm(tf => ({ ...tf, pgId: pgs[0]?.id || '' }))
              setShowAddTicket(true)
            }}>+ Create Ticket</button>
          )}
        </div>

        {/* ── Tab: Overview ─────────────────────────────── */}
        {tab === 'overview' && (
          <div className={styles.dashboardGrid}>
            
            {/* Left Column: Metrics & Tenants */}
            <div className={styles.dashboardMain}>
              <div className={styles.statsGrid}>
                <StatCard 
                  label="Collected (INR)" 
                  value={`₹${collected.toLocaleString('en-IN')}`} 
                  color="gold" 
                  icon={(
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="12" y1="1" x2="12" y2="23" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                    </svg>
                  )}
                />
                <StatCard 
                  label="Total Tenants" 
                  value={tenants.length} 
                  color="blue"   
                  icon={(
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" />
                    </svg>
                  )}
                />
                <StatCard 
                  label="My PGs" 
                  value={pgs.length} 
                  color="green"  
                  icon={(
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="4" y="2" width="16" height="20" rx="2" ry="2" /><line x1="9" y1="22" x2="9" y2="16" /><line x1="15" y1="22" x2="15" y2="16" />
                    </svg>
                  )}
                />
                <StatCard 
                  label="Paid (Month)" 
                  value={paid} 
                  color="green"  
                  icon={(
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" />
                    </svg>
                  )}
                />
                <StatCard 
                  label="Unpaid Records" 
                  value={unpaid} 
                  color="red"    
                  icon={(
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
                    </svg>
                  )}
                />
                <StatCard 
                  label="Notepad Notes" 
                  value={notes.length} 
                  color="purple" 
                  icon={(
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" />
                    </svg>
                  )}
                />
              </div>
              
              <div className={styles.section} style={{ marginTop: 0 }}>
                <h2 className={styles.sectionTitle}>Recent Tenants</h2>
                {tenants.length === 0 ? (
                  <p className={styles.empty}>No tenants added yet. <Link href="/owner/tenants/add" style={{ color: 'var(--color-primary)', fontWeight: '600' }}>Add one →</Link></p>
                ) : (
                  <>
                    <TenantTable tenants={tenants.slice(0, 10)} />
                    {tenants.length > 10 && (
                      <p style={{ textAlign: 'right', marginTop: '1rem' }}>
                        <button className="btn btn-outline btn-sm" onClick={() => setTab('tenants')}>
                          View all {tenants.length} tenants →
                        </button>
                      </p>
                    )}
                  </>
                )}
              </div>
            </div>
            
            {/* Right Column: Utility Widgets */}
            <aside className={styles.dashboardAside}>
              
              {/* Quick Actions */}
              <div className={styles.asideCard}>
                <h3 className={styles.asideCardTitle}>Quick Actions</h3>
                <div className={styles.quickActionsGrid}>
                  <Link href="/owner/tenants/add" className={`${styles.quickActionBtn} ${styles.action_tenant}`}>
                    <span className={styles.quickActionIcon}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                        <circle cx="9" cy="7" r="4" />
                        <line x1="19" y1="8" x2="19" y2="14" />
                        <line x1="22" y1="11" x2="16" y2="11" />
                      </svg>
                    </span>
                    <span className={styles.quickActionText}>Add Tenant</span>
                  </Link>
                  <button
                    onClick={handleQuickRoomEditAction}
                    className={`${styles.quickActionBtn} ${styles.action_pg}`}
                  >
                    <span className={styles.quickActionIcon}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                      </svg>
                    </span>
                    <span className={styles.quickActionText}>Quick Room Edit</span>
                  </button>
                  <Link href="/owner/notes/add" className={`${styles.quickActionBtn} ${styles.action_note}`}>
                    <span className={styles.quickActionIcon}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                        <polyline points="14 2 14 8 20 8" />
                        <line x1="12" y1="18" x2="12" y2="12" />
                        <line x1="9" y1="15" x2="15" y2="15" />
                      </svg>
                    </span>
                    <span className={styles.quickActionText}>New Note</span>
                  </Link>
                  <button onClick={() => setTab('rent')} className={`${styles.quickActionBtn} ${styles.action_rent}`}>
                    <span className={styles.quickActionIcon}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="2" y="4" width="20" height="16" rx="2" />
                        <line x1="2" y1="10" x2="22" y2="10" />
                      </svg>
                    </span>
                    <span className={styles.quickActionText}>Collect Rent</span>
                  </button>
                </div>
              </div>
              
              {/* Rent Collection Progress */}
              <div className={styles.asideCard}>
                <h3 className={styles.asideCardTitle}>Collection Progress</h3>
                {rent.length === 0 ? (
                  <p className={styles.asideCardEmpty}>No rent records generated for this month.</p>
                ) : (
                  <div>
                    <div className={styles.progressStats}>
                      <span>Paid: {paid}</span>
                      <span>Total: {rent.length}</span>
                    </div>
                    <div className={styles.progressBarBg}>
                      <div 
                        className={styles.progressBarFill} 
                        style={{ width: `${(paid / rent.length) * 100}%` }}
                      />
                    </div>
                    <p className={styles.progressLabel}>
                      {Math.round((paid / rent.length) * 100)}% Collected
                    </p>
                  </div>
                )}
              </div>

              {/* Pinned Reminders */}
              <div className={styles.asideCard}>
                <h3 className={styles.asideCardTitle}>Pinned Reminders</h3>
                {notes.filter(n => n.isPinned).length === 0 ? (
                  <p className={styles.asideCardEmpty}>No pinned reminders. Go to Notepad to pin one.</p>
                ) : (
                  <div className={styles.pinnedList}>
                    {notes.filter(n => n.isPinned).slice(0, 3).map(n => (
                      <div key={n.id} className={styles.pinnedNoteItem}>
                        <div className={styles.pinnedNoteHeader}>
                          <span className={styles.pinnedNotePin}>📌</span>
                          <span className={styles.pinnedNoteTitle}>{n.title || 'Untitled Note'}</span>
                        </div>
                        <p className={styles.pinnedNoteBody}>{n.body.slice(0, 80)}{n.body.length > 80 ? '...' : ''}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </aside>

          </div>
        )}

        {/* ── Tab: My PGs ──────────────────────────────── */}
        {tab === 'pgs' && (
          <div>
            {pgs.length === 0 ? (
              <EmptyState 
                msg="You haven't listed any PGs yet." 
                action="+ Add Your First PG" 
                href="/owner/pgs/add" 
                icon={(
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="4" y="2" width="16" height="20" rx="2" ry="2" /><line x1="9" y1="22" x2="9" y2="16" /><line x1="15" y1="22" x2="15" y2="16" />
                  </svg>
                )}
              />
            ) : (
              <div className={styles.pgGrid}>
                {pgs.map(pg => (
                  <div key={pg.id} className={styles.pgCard}>
                    <div>
                      <div className={styles.pgCardHeader}>
                        <h3>{pg.name}</h3>
                        <span className={`badge ${pg.status === 'APPROVED' ? 'badge-success' : pg.status === 'PENDING' ? 'badge-warning' : 'badge-error'}`}>
                          {pg.status}
                        </span>
                      </div>
                      <p className={styles.pgAddr}>
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" />
                        </svg>
                        <span>{pg.locality?.name || 'Bhopal'}</span>
                      </p>
                      <p className={styles.pgMeta}>{pg.genderType} &bull; {pg._count?.inquiries ?? 0} inquiries</p>
                      {pg.rooms && pg.rooms.length > 0 && (
                        <div className={styles.pgRoomChips}>
                          {pg.rooms.slice(0, 3).map((r, ri) => (
                            <span key={ri} className={`${styles.pgRoomChip} ${r.isAvailable ? styles.chipAvail : styles.chipFull}`}>
                              {r.type.charAt(0) + r.type.slice(1).toLowerCase()} — ₹{r.pricePerMonth.toLocaleString('en-IN')}/mo
                              {!r.isAvailable && <span className={styles.chipFullDot} />}
                            </span>
                          ))}
                          {pg.rooms.length > 3 && <span className={styles.pgRoomChip}>+{pg.rooms.length - 3} more</span>}
                        </div>
                      )}
                      {pg.status === 'REJECTED' && pg.rejectionReason && (
                        <p className={styles.rejectReason}>Rejection Reason: {pg.rejectionReason}</p>
                      )}
                    </div>

                    {/* Action Buttons */}
                    <div className={styles.pgCardActions}>
                      {/* Quick Edit Rooms — primary shortcut */}
                      <button
                        className={styles.quickEditBtn}
                        onClick={() => { setQuickEditPgId(pg.id); setQuickEditPgName(pg.name) }}
                        title="Quick edit rooms & pricing"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
                          <polyline points="13 2 13 9 20 9" />
                          <line x1="9" y1="13" x2="15" y2="13" />
                          <line x1="9" y1="17" x2="13" y2="17" />
                        </svg>
                        Quick Edit Rooms
                      </button>

                      <div className={styles.pgCardSecondary}>
                        <Link href={`/owner/pgs/${pg.id}/edit`} className="btn btn-outline btn-sm" style={{ flex: 1 }}>
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline', marginRight: 4 }}>
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                          </svg>
                          Full Edit
                        </Link>
                        {pg.status === 'APPROVED' && (
                          <a href={`/pgs/${pg.slug}`} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm" style={{ flex: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" />
                            </svg>
                            View
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── Tab: Tenants ──────────────────────────── */}
        {tab === 'tenants' && (
          <div>
            {tenants.length === 0 ? (
              <EmptyState 
                msg="No tenants added yet." 
                action="+ Add Tenant" 
                href="/owner/tenants/add" 
                icon={(
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" />
                  </svg>
                )}
              />
            ) : (
              <div className={styles.table}>
                <div className={`${styles.tableRow} ${styles.tableHead}`}>
                  <span>Name</span><span>Room</span><span>Rent</span><span>Due Day</span><span>Phone</span><span>Action</span>
                </div>
                {tenants.map(t => (
                  <div key={t.id} className={styles.tableRow}>
                    <div className={styles.tenantNameCol}>
                      <div 
                        className={styles.tenantAvatar} 
                        style={{ backgroundColor: getAvatarColor(t.name) }}
                      >
                        {getInitials(t.name)}
                      </div>
                      <span className={styles.tenantName}>{t.name}</span>
                    </div>
                    <div className={styles.cell}>
                      <span className={styles.cellLabel}>Room</span>
                      <span className={styles.roomBadge}>{t.roomNumber || t.roomType}</span>
                    </div>
                    <div className={styles.cell}>
                      <span className={styles.cellLabel}>Rent</span>
                      <span>₹{t.rentAmount?.toLocaleString('en-IN')}</span>
                    </div>
                    <div className={styles.cell}>
                      <span className={styles.cellLabel}>Due Day</span>
                      <span>{ordinal(t.dueDateDay)}</span>
                    </div>
                    <div className={styles.cell}>
                      <span className={styles.cellLabel}>Phone</span>
                      <span><a href={`tel:${t.phone}`} className={styles.phoneLink}>{t.phone}</a></span>
                    </div>
                    <div className={styles.cellAction}>
                      <button
                        className="btn btn-outline btn-sm"
                        style={{ fontSize:'11px', padding:'2px 8px', color:'var(--color-error)', borderColor:'var(--color-error)', width: '100%' }}
                        onClick={() => vacateTenant(t.id, t.name)}
                      >
                        Vacate
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── Tab: Rent Tracker ─────────────────────── */}
        {tab === 'rent' && (
          <div>
            <div style={{ display:'flex', alignItems:'center', gap:'1rem', marginBottom:'1.5rem', flexWrap:'wrap' }}>
              <button className="btn btn-outline btn-sm" onClick={() => changeMonth(-1)}>◀</button>
              <span style={{ fontWeight:700, minWidth:'110px', textAlign:'center' }}>
                {MONTHS[rentMonth.month]} {rentMonth.year}
              </span>
              <button className="btn btn-outline btn-sm" onClick={() => changeMonth(1)}>▶</button>
              <button className="btn btn-primary btn-sm" onClick={generateRent}>⚡ Generate Records</button>
            </div>

            <div className={styles.rentSummary}>
              <div className={styles.rentStat}><span className={styles.rentNum}>{paid}</span><span>Paid</span></div>
              <div className={styles.rentStat}><span className={`${styles.rentNum} ${styles.unpaidNum}`}>{unpaid}</span><span>Unpaid</span></div>
              <div className={styles.rentStat}><span className={`${styles.rentNum} ${styles.partialNum}`}>{partial}</span><span>Partial</span></div>
              <div className={styles.rentStat}><span className={`${styles.rentNum} ${styles.goldNum}`}>₹{collected.toLocaleString('en-IN')}</span><span>Collected</span></div>
            </div>

            {rent.length === 0 ? (
              <div className={styles.emptyState}>
                <div className={styles.emptyIcon}>
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="12" y1="1" x2="12" y2="23" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                  </svg>
                </div>
                <p>No rent records for {MONTHS[rentMonth.month]} {rentMonth.year}.</p>
                <button className="btn btn-primary btn-sm" onClick={generateRent} style={{ marginTop: '0.5rem' }}>⚡ Generate Records</button>
              </div>
            ) : (
              <div className={styles.rentTable}>
                <div className={styles.rentHeader}>
                  <span>Tenant</span><span>Room</span><span>Due</span><span>Paid</span><span>Method</span><span>Status</span><span>Action</span>
                </div>
                {rent.map(r => (
                  <div key={r.id}>
                    <div className={styles.rentRow}>
                      <span className={styles.tenantName}>{r.tenant?.name}</span>
                      <div className={styles.cell}>
                        <span className={styles.cellLabel}>Room</span>
                        <span>{r.tenant?.roomNumber || r.tenant?.roomType}</span>
                      </div>
                      <div className={styles.cell}>
                        <span className={styles.cellLabel}>Due</span>
                        <span>₹{r.rentDue?.toLocaleString('en-IN')}</span>
                      </div>
                      <div className={styles.cell}>
                        <span className={styles.cellLabel}>Paid</span>
                        <span style={{ color: r.amountPaid > 0 ? 'var(--color-success)' : 'inherit', fontWeight: r.amountPaid > 0 ? '700' : 'normal' }}>
                          ₹{r.amountPaid?.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div className={styles.cell}>
                        <span className={styles.cellLabel}>Method</span>
                        <span style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
                          {r.paymentMethod === 'CASH' && '💵 Cash'}
                          {r.paymentMethod === 'UPI' && '📱 UPI'}
                          {r.paymentMethod === 'BANK_TRANSFER' && '🏦 Bank'}
                          {r.paymentMethod === 'ONLINE' && '🌐 Online'}
                          {r.paymentMethod === 'CHEQUE' && '📄 Cheque'}
                          {!r.paymentMethod && <span style={{ opacity: 0.4 }}>—</span>}
                        </span>
                      </div>
                      <div className={styles.cell}>
                        <span className={styles.cellLabel}>Status</span>
                        <span className={`badge ${
                          r.status === 'PAID' ? 'badge-success' :
                          r.status === 'PARTIAL' ? 'badge-warning' : 'badge-error'
                        }`}>{r.status}</span>
                      </div>
                      <div className={styles.cellAction} style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'center' }}>
                        {r.status === 'PAID' ? (
                          <>
                            <span style={{ color: 'var(--color-success)', fontSize: '13px', fontWeight: '700' }}>✓ Paid</span>
                            <button
                              className="btn btn-outline btn-xs"
                              style={{ fontSize: '9px', padding: '2px 5px', width: '100%' }}
                              onClick={() => generateReceipt(r, user?.name)}
                            >
                              📄 Receipt
                            </button>
                            <a
                              href={getWhatsAppShareLink(r, user?.name)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn btn-xs"
                              style={{ fontSize: '9px', padding: '2px 5px', width: '100%', background: '#25D366', color: '#fff', border: 'none', textAlign: 'center', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                            >
                              💬 Share
                            </a>
                          </>
                        ) : payingId === r.id ? (
                          <button className="btn btn-outline btn-sm" style={{ fontSize:'11px', width: '100%' }} onClick={() => setPayingId(null)}>✕ Cancel</button>
                        ) : (
                          <>
                            <button
                              className="btn btn-primary btn-sm"
                              style={{ fontSize:'11px', padding:'3px 10px', width: '100%' }}
                              onClick={() => openPayPanel(r)}
                            >
                              {r.status === 'PARTIAL' ? '💰 Update' : '💰 Mark Paid'}
                            </button>
                            {r.status === 'PARTIAL' && (
                              <div style={{ display: 'flex', gap: '2px', width: '100%', marginTop: '2px' }}>
                                <button
                                  className="btn btn-outline btn-xs"
                                  style={{ fontSize: '8px', padding: '2px', flex: 1 }}
                                  onClick={() => generateReceipt(r, user?.name)}
                                >
                                  📄 Rec.
                                </button>
                                <a
                                  href={getWhatsAppShareLink(r, user?.name)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="btn btn-xs"
                                  style={{ fontSize: '8px', padding: '2px', flex: 1, background: '#25D366', color: '#fff', border: 'none', textAlign: 'center', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                                >
                                  💬 Share
                                </a>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    {/* ── Inline Payment Panel ──────────────── */}
                    {payingId === r.id && (
                      <div className={styles.payPanel}>
                        <div className={styles.payPanelInner}>
                          <p className={styles.payPanelTitle}>
                            💳 {r.status === 'PARTIAL' ? 'Additional Payment' : 'Record Payment'} — <strong>{r.tenant?.name}</strong>
                            <span style={{ color:'var(--color-muted)', fontWeight:400, marginLeft:'0.5rem' }}>
                              {r.status === 'PARTIAL'
                                ? `Already paid: ₹${r.amountPaid?.toLocaleString('en-IN')} · Remaining: ₹${r.balance?.toLocaleString('en-IN')}`
                                : `Due: ₹${r.rentDue?.toLocaleString('en-IN')}`
                              }
                            </span>
                          </p>
                          <div className={styles.payPanelFields}>
                            <div className="form-group" style={{ margin:0 }}>
                              <label className="label">Amount Paid (₹) *</label>
                              <input
                                className="input"
                                type="number"
                                min={0}
                                max={r.balance ?? r.rentDue}
                                value={payForm.amount}
                                onChange={e => setPayForm(p => ({ ...p, amount: e.target.value }))}
                                autoFocus
                              />
                            </div>
                            <div className="form-group" style={{ margin:0 }}>
                              <label className="label">Payment Method</label>
                              <select
                                className="input"
                                value={payForm.method}
                                onChange={e => setPayForm(p => ({ ...p, method: e.target.value }))}
                              >
                                <option value="CASH">💵 Cash</option>
                                <option value="UPI">📱 UPI</option>
                                <option value="BANK_TRANSFER">🏦 Bank Transfer</option>
                                <option value="ONLINE">🌐 Online</option>
                                <option value="CHEQUE">📄 Cheque</option>
                              </select>
                            </div>
                            <div className="form-group" style={{ margin:0 }}>
                              <label className="label">Note / Reference (optional)</label>
                              <input
                                className="input"
                                placeholder="e.g. UPI ref #123456"
                                value={payForm.note}
                                onChange={e => setPayForm(p => ({ ...p, note: e.target.value }))}
                              />
                            </div>
                          </div>
                          <div className={styles.payPanelActions}>
                            <button className="btn btn-outline btn-sm" onClick={() => setPayingId(null)}>Cancel</button>
                            <button
                              className="btn btn-primary btn-sm"
                              onClick={() => submitPayment(r.tenant?.id)}
                            >✅ Confirm Payment</button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── Tab: Notepad ──────────────────────────── */}
        {tab === 'notes' && (
          <div>
            {notes.length === 0 ? (
              <EmptyState 
                msg="No notes yet." 
                action="+ Create Note" 
                href="/owner/notes/add" 
                icon={(
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" />
                  </svg>
                )}
              />
            ) : (
              <div className={styles.notesGrid}>
                {notes.map(n => (
                  <div key={n.id} className={`${styles.noteCard} ${n.isPinned ? styles.pinned : ''}`}>
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:'0.5rem' }}>
                      {n.isPinned ? <span className={styles.pinBadge}>📌 Pinned</span> : <span />}
                      <div style={{ display:'flex', gap:'8px', alignItems: 'center' }}>
                        <button onClick={() => pinNote(n.id)} title={n.isPinned ? 'Unpin' : 'Pin'}
                          style={{ background:'none', border:'none', cursor:'pointer', display: 'flex' }}>
                          <svg width="15" height="15" viewBox="0 0 24 24" fill={n.isPinned ? 'var(--color-primary)' : 'none'} stroke="var(--color-primary-light)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" />
                          </svg>
                        </button>
                        <button onClick={() => deleteNote(n.id)} title="Delete note"
                          style={{ background:'none', border:'none', cursor:'pointer', display: 'flex' }}>
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--color-error)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                          </svg>
                        </button>
                      </div>
                    </div>
                    {n.title && <h3 className={styles.noteTitle}>{n.title}</h3>}
                    <p className={styles.noteBody}>{n.body.slice(0, 200)}{n.body.length > 200 ? '...' : ''}</p>
                    {n.tags?.length > 0 && (
                      <div className={styles.noteTags}>
                        {n.tags.map(t => <span key={t} className={styles.noteTag}>{t}</span>)}
                      </div>
                    )}
                    <p className={styles.noteDate}>{new Date(n.updatedAt).toLocaleDateString('en-IN')}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── Tab: Inquiries ─────────────────────────── */}
        {tab === 'inquiries' && (
          <div>
            {inquiries.length === 0 ? (
              <div className={styles.emptyState}>
                <div className={styles.emptyIcon}>
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><polyline points="22,6 12,13 2,6" />
                  </svg>
                </div>
                <p>No inquiries yet. When students contact you through your PG listings, they'll appear here.</p>
              </div>
            ) : (
              <div className={styles.table}>
                <div className={`${styles.tableRow} ${styles.tableHead}`} style={{ gridTemplateColumns: '1.5fr 1.2fr 1fr 1fr 1.2fr 1fr' }}>
                  <span>Student</span><span>PG</span><span>Phone</span><span>Email</span><span>Message</span><span>Date</span>
                </div>
                {inquiries.map(inq => (
                  <div key={inq.id} className={styles.tableRow} style={{ gridTemplateColumns: '1.5fr 1.2fr 1fr 1fr 1.2fr 1fr' }}>
                    <span className={styles.tenantName}>{inq.studentName}</span>
                    <div className={styles.cell}>
                      <span className={styles.cellLabel}>PG</span>
                      <span style={{ fontSize:'12px', color:'var(--color-primary)', fontWeight:600 }}>{inq.pg?.name}</span>
                    </div>
                    <div className={styles.cell}>
                      <span className={styles.cellLabel}>Phone</span>
                      <span>{inq.studentPhone ? (
                        <a href={`tel:${inq.studentPhone}`} style={{ color:'var(--color-primary)', fontWeight: '600' }}>{inq.studentPhone}</a>
                      ) : (
                        <span style={{ opacity:0.4 }}>—</span>
                      )}</span>
                    </div>
                    <div className={styles.cell}>
                      <span className={styles.cellLabel}>Email</span>
                      <span style={{ fontSize:'12px', color:'var(--color-muted)', wordBreak:'break-all' }}>
                        {inq.studentEmail || <span style={{ opacity:0.4 }}>—</span>}
                      </span>
                    </div>
                    <div className={styles.cell} style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                      <span className={styles.cellLabel} style={{ marginBottom: 4 }}>Message</span>
                      <span className={styles.desktopMsg} style={{ fontSize:'12px', color:'var(--color-muted)' }}>
                        {inq.message ? `${inq.message.slice(0, 60)}${inq.message.length > 60 ? '…' : ''}` : <span style={{ opacity:0.4 }}>—</span>}
                      </span>
                      <span className={styles.mobileMsg} style={{ fontSize:'12px', color:'var(--color-muted)', textAlign: 'left' }}>
                        {inq.message || <span style={{ opacity:0.4 }}>—</span>}
                      </span>
                    </div>
                    <div className={styles.cell}>
                      <span className={styles.cellLabel}>Date</span>
                      <span style={{ fontSize:'11px', color:'var(--color-muted)', whiteSpace:'nowrap' }}>
                        {new Date(inq.createdAt).toLocaleDateString('en-IN')}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── Tab: Maintenance ─────────────────────────── */}
        {tab === 'maintenance' && (
          <div>
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
              {['ALL', 'OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'].map(status => {
                const count = status === 'ALL' 
                  ? maintenanceTickets.length 
                  : maintenanceTickets.filter(t => t.status === status).length
                return (
                  <button
                    key={status}
                    className={`btn btn-sm ${ticketFilter === status ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => setTicketFilter(status)}
                  >
                    {status.replace(/_/g, ' ')} ({count})
                  </button>
                )
              })}
            </div>

            {maintenanceTickets.length === 0 ? (
              <div className={styles.emptyState}>
                <div className={styles.emptyIcon}>🛠️</div>
                <p>No maintenance tickets found.</p>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    if (pgs.length === 0) {
                      showToast('Please add a PG listing first.', 'error')
                      return
                    }
                    setTicketForm(tf => ({ ...tf, pgId: pgs[0]?.id || '' }))
                    setShowAddTicket(true)
                  }}
                >
                  Create First Ticket
                </button>
              </div>
            ) : (
              <div className={styles.ticketsGrid}>
                {maintenanceTickets
                  .filter(t => ticketFilter === 'ALL' || t.status === ticketFilter)
                  .map(ticket => (
                    <div key={ticket.id} className={styles.ticketCard}>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                          <span className={styles.ticketPgName}>{ticket.pg?.name || 'Unknown PG'}</span>
                          <span className={`${styles.priorityBadge} ${
                            ticket.priority === 'URGENT' ? styles.pUrgent :
                            ticket.priority === 'HIGH' ? styles.pHigh :
                            ticket.priority === 'LOW' ? styles.pLow : styles.pNormal
                          }`}>
                            {ticket.priority}
                          </span>
                        </div>
                        
                        <h3 className={styles.ticketTitle}>{ticket.title}</h3>
                        
                        <div className={styles.ticketMeta}>
                          {ticket.roomNumber && (
                            <span>🚪 Room: <strong>{ticket.roomNumber}</strong></span>
                          )}
                          <span>• 📅 {new Date(ticket.createdAt).toLocaleDateString('en-IN')}</span>
                        </div>
                        
                        <p className={styles.ticketDesc}>
                          {ticket.description || <em style={{ opacity: 0.5 }}>No description provided.</em>}
                        </p>
                      </div>

                      <div className={styles.ticketFooter}>
                        <div>
                          <span className={`${styles.statusBadge} ${
                            ticket.status === 'OPEN' ? styles.sOpen :
                            ticket.status === 'IN_PROGRESS' ? styles.sInProgress :
                            ticket.status === 'RESOLVED' ? styles.sResolved : styles.sClosed
                          }`}>
                            {ticket.status.replace(/_/g, ' ')}
                          </span>
                        </div>

                        <div className={styles.ticketActions}>
                          {ticket.status === 'OPEN' && (
                            <button
                              className="btn btn-outline btn-xs"
                              onClick={() => handleUpdateTicket(ticket.id, { status: 'IN_PROGRESS' })}
                            >
                              ⚙️ Start
                            </button>
                          )}
                          {(ticket.status === 'OPEN' || ticket.status === 'IN_PROGRESS') && (
                            <button
                              className="btn btn-outline btn-xs"
                              style={{ color: 'var(--color-success)', borderColor: 'var(--color-success)' }}
                              onClick={() => handleUpdateTicket(ticket.id, { status: 'RESOLVED' })}
                            >
                              ✓ Resolve
                            </button>
                          )}
                          {ticket.status === 'RESOLVED' && (
                            <button
                              className="btn btn-outline btn-xs"
                              onClick={() => handleUpdateTicket(ticket.id, { status: 'CLOSED' })}
                            >
                              🔒 Close
                            </button>
                          )}
                          {ticket.status === 'CLOSED' && (
                            <button
                              className="btn btn-outline btn-xs"
                              onClick={() => handleUpdateTicket(ticket.id, { status: 'OPEN' })}
                            >
                              🔓 Reopen
                            </button>
                          )}
                          <button
                            className="btn btn-outline btn-xs"
                            style={{ color: 'var(--color-error)', borderColor: 'var(--color-error)' }}
                            onClick={() => handleDeleteTicket(ticket.id)}
                          >
                            🗑️ Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            )}

            {/* Add Ticket Modal Overlay */}
            {showAddTicket && (
              <div className={styles.ticketFormOverlay}>
                <div className={styles.ticketFormContainer}>
                  <h2 className={styles.modalTitle}>🛠️ Create Maintenance Ticket</h2>
                  <form onSubmit={handleCreateTicket} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div className="form-group">
                      <label className="label">Select PG Property *</label>
                      <select
                        className="input"
                        value={ticketForm.pgId}
                        onChange={e => setTicketForm(tf => ({ ...tf, pgId: e.target.value }))}
                        required
                      >
                        <option value="" disabled>-- Select PG --</option>
                        {pgs.map(p => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group">
                      <label className="label">Issue Title *</label>
                      <input
                        className="input"
                        type="text"
                        placeholder="e.g. Geyser not heating, Fan issue"
                        value={ticketForm.title}
                        onChange={e => setTicketForm(tf => ({ ...tf, title: e.target.value }))}
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label className="label">Room Number (optional)</label>
                      <input
                        className="input"
                        type="text"
                        placeholder="e.g. 104, Common Area"
                        value={ticketForm.roomNumber}
                        onChange={e => setTicketForm(tf => ({ ...tf, roomNumber: e.target.value }))}
                      />
                    </div>

                    <div className="form-group">
                      <label className="label">Priority Level</label>
                      <select
                        className="input"
                        value={ticketForm.priority}
                        onChange={e => setTicketForm(tf => ({ ...tf, priority: e.target.value }))}
                      >
                        <option value="LOW">Low (Non-urgent)</option>
                        <option value="NORMAL">Normal</option>
                        <option value="HIGH">High (Urgent)</option>
                        <option value="URGENT">Critical (Immediate action)</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label className="label">Description / Details</label>
                      <textarea
                        className="input"
                        placeholder="Provide details about the issue..."
                        value={ticketForm.description}
                        onChange={e => setTicketForm(tf => ({ ...tf, description: e.target.value }))}
                        rows={3}
                        style={{ resize: 'vertical' }}
                      />
                    </div>

                    <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => setShowAddTicket(false)}
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="btn btn-primary btn-sm"
                        disabled={submittingTicket}
                      >
                        {submittingTicket ? 'Creating...' : 'Create Ticket'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

      </main>
    </div>
  )
}

const MONTHS = ['','Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

function ordinal(n) {
  const s = ['th','st','nd','rd'], v = n % 100
  return n + (s[(v - 20) % 10] || s[v] || s[0])
}

function StatCard({ icon, label, value, color }) {
  return (
    <div className={`${styles.statCard} ${styles[`color_${color}`]}`}>
      <div className={styles.statHeader}>
        <span className={styles.statLabel}>{label}</span>
        <div className={`${styles.iconBg} ${styles[`bg_${color}`]}`}>{icon}</div>
      </div>
      <span className={styles.statValue}>{value}</span>
    </div>
  )
}

function TenantTable({ tenants }) {
  return (
    <div className={styles.table}>
      <div className={`${styles.tableRow} ${styles.tableHead}`}>
        <span>Name</span><span>Room</span><span>Rent</span><span>Due Day</span><span>Phone</span>
      </div>
      {tenants.map(t => (
        <div key={t.id} className={styles.tableRow}>
          <div className={styles.tenantNameCol}>
            <div 
              className={styles.tenantAvatar} 
              style={{ backgroundColor: getAvatarColor(t.name) }}
            >
              {getInitials(t.name)}
            </div>
            <span className={styles.tenantName}>{t.name}</span>
          </div>
          <div className={styles.cell}>
            <span className={styles.cellLabel}>Room</span>
            <span className={styles.roomBadge}>{t.roomNumber || t.roomType}</span>
          </div>
          <div className={styles.cell}>
            <span className={styles.cellLabel}>Rent</span>
            <span>₹{t.rentAmount?.toLocaleString('en-IN')}</span>
          </div>
          <div className={styles.cell}>
            <span className={styles.cellLabel}>Due Day</span>
            <span>{ordinal(t.dueDateDay)}</span>
          </div>
          <div className={styles.cell}>
            <span className={styles.cellLabel}>Phone</span>
            <span><a href={`tel:${t.phone}`} className={styles.phoneLink}>{t.phone}</a></span>
          </div>
        </div>
      ))}
    </div>
  )
}

function EmptyState({ icon, msg, action, href }) {
  return (
    <div className={styles.emptyState}>
      <span className={styles.emptyIcon}>{icon}</span>
      <p style={{ fontWeight: '500', color: 'var(--color-muted)' }}>{msg}</p>
      <Link href={href} className="btn btn-primary btn-sm">{action}</Link>
    </div>
  )
}

function getInitials(name) {
  if (!name) return ''
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  }
  return parts[0].slice(0, 2).toUpperCase()
}

function getAvatarColor(name) {
  if (!name) return '#6c4dff'
  const colors = [
    '#6c4dff', // Purple
    '#22c55e', // Green
    '#3b82f6', // Blue
    '#ec4899', // Pink
    '#f59e0b', // Amber/Gold
    '#14b8a6', // Teal
    '#8b5cf6', // Violet
    '#f43f5e', // Rose
  ]
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }
  const index = Math.abs(hash) % colors.length
  return colors[index]
}
