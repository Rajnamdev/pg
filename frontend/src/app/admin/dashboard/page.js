'use client'
import { useState, useEffect } from 'react'
import { useRequireAuth } from '@/hooks/useAuth'
import { API_BASE } from '@/lib/config'
import styles from './page.module.css'

// Stable fetch options — defined outside component so they never cause re-renders
const FETCH_OPTS = { credentials: 'include', cache: 'no-store' }

export default function AdminDashboard() {
  const { user, loading, logout } = useRequireAuth('ADMIN')
  const [tab,           setTab]          = useState('overview')
  const [stats,         setStats]        = useState(null)
  const [activity,      setActivity]     = useState([])
  const [pgs,           setPgs]          = useState([])
  const [owners,        setOwners]       = useState([])
  const [inquiries,     setInquiries]    = useState([])
  const [leads,         setLeads]        = useState([])
  const [reveals,       setReveals]      = useState([])
  const [reviews,       setReviews]      = useState([])
  const [reviewFilter,  setReviewFilter] = useState('pending')
  const [auditLogs,     setAuditLogs]    = useState([])
  const [localities,    setLocalities]   = useState([])
  const [localityForm,  setLocalityForm] = useState(null) // null | {} | { id, ...fields }
  const [fetching,      setFetching]     = useState(true)
  const [filter,        setFilter]       = useState('ALL')
  const [rejectModal,   setRejectModal]  = useState(null)
  const [rejectReason,  setRejectReason] = useState('')

  useEffect(() => {
    if (!user) return
    Promise.all([
      fetch(`${API_BASE}/admin/dashboard`,       FETCH_OPTS).then(r => r.json()),
      fetch(`${API_BASE}/pgs/admin/all`,         FETCH_OPTS).then(r => r.json()),
      fetch(`${API_BASE}/admin/owners`,          FETCH_OPTS).then(r => r.json()),
      fetch(`${API_BASE}/admin/inquiries`,       FETCH_OPTS).then(r => r.json()),
      fetch(`${API_BASE}/admin/student-leads`,   FETCH_OPTS).then(r => r.json()),
      fetch(`${API_BASE}/admin/contact-reveals`, FETCH_OPTS).then(r => r.json()),
      fetch(`${API_BASE}/admin/reviews?status=pending`, FETCH_OPTS).then(r => r.json()),
      fetch(`${API_BASE}/admin/localities`,      FETCH_OPTS).then(r => r.json()),
      fetch(`${API_BASE}/admin/audit-logs`,      FETCH_OPTS).then(r => r.json()),
    ]).then(([d, p, o, inq, l, rev, rvw, loc, aud]) => {
      setStats(d.data?.stats);         setActivity(d.data?.recentActivity ?? [])
      setPgs(p.data?.pgs       ?? [])
      setOwners(o.data?.owners ?? [])
      setInquiries(inq.data?.inquiries     ?? [])
      setLeads(l.data?.leads               ?? [])
      setReveals(rev.data?.reveals         ?? [])
      setReviews(rvw.data?.reviews         ?? [])
      setLocalities(loc.data?.localities   ?? [])
      setAuditLogs(aud.data?.logs          ?? [])
    }).finally(() => setFetching(false))
  }, [user])

  const refreshPgs = () =>
    fetch(`${API_BASE}/pgs/admin/all`, FETCH_OPTS).then(r => r.json()).then(d => setPgs(d.data?.pgs ?? []))

  const pgAction = async (id, action, reason = '') => {
    const res = await fetch(`${API_BASE}/pgs/admin/${id}/action`, {
      method: 'PATCH', credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, reason }),
    })
    if (res.ok) {
      refreshPgs()
      refreshAuditLogs()
    }
  }

  const refreshAuditLogs = () =>
    fetch(`${API_BASE}/admin/audit-logs`, FETCH_OPTS)
      .then(r => r.json()).then(d => setAuditLogs(d.data?.logs ?? []))

  const openReject = (pgId) => { setRejectModal({ pgId }); setRejectReason('') }
  const confirmReject = async () => {
    if (!rejectModal) return
    await pgAction(rejectModal.pgId, 'reject', rejectReason)
    setRejectModal(null); setRejectReason('')
  }

  const ownerAction = async (id, status) => {
    await fetch(`${API_BASE}/admin/owners/${id}`, {
      method: 'PATCH', credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    if (res.ok) {
      setOwners(prev => prev.map(o => o.id === id ? { ...o, status } : o))
      refreshAuditLogs()
    }
  }

  const refreshReviews = (status = reviewFilter) =>
    fetch(`${API_BASE}/admin/reviews?status=${status}`, FETCH_OPTS)
      .then(r => r.json()).then(d => setReviews(d.data?.reviews ?? []))

  const reviewAction = async (id, action) => {
    await fetch(`${API_BASE}/admin/reviews/${id}/action`, {
      method: 'PATCH', credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    })
    setReviews(prev => prev.filter(r => r.id !== id))
  }

  const refreshLocalities = () =>
    fetch(`${API_BASE}/admin/localities`, FETCH_OPTS)
      .then(r => r.json()).then(d => setLocalities(d.data?.localities ?? []))

  const saveLocality = async (form) => {
    const isEdit = Boolean(form.id)
    const url  = isEdit ? `${API_BASE}/admin/localities/${form.id}` : `${API_BASE}/admin/localities`
    const meth = isEdit ? 'PATCH' : 'POST'
    const colleges = form.nearbyColleges.split(',').map(s => s.trim()).filter(Boolean)
    const res = await fetch(url, {
      method: meth, credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: form.name, city: form.city, photoUrl: form.photoUrl || null, nearbyColleges: colleges, isActive: form.isActive !== false }),
    })
    if (res.ok) { refreshLocalities(); setLocalityForm(null) }
  }

  const deactivateLocality = async (id) => {
    await fetch(`${API_BASE}/admin/localities/${id}`, { method: 'DELETE', credentials: 'include' })
    setLocalities(prev => prev.map(l => l.id === id ? { ...l, isActive: false } : l))
  }

  if (loading || fetching) return <div className={styles.loading}><div className="spinner" /></div>

  const filtered = filter === 'ALL' ? pgs : pgs.filter(p => p.status === filter)

  return (
    <div className={styles.page}>

      {/* ── Rejection Modal ──────────────────────── */}
      {rejectModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <h3 className={styles.modalTitle}>Reject PG Listing</h3>
            <p style={{ color: 'var(--color-muted)', marginBottom: '1rem' }}>
              Provide a reason so the owner knows what to fix:
            </p>
            <textarea
              className="input"
              rows={4}
              placeholder="e.g. Photos missing, address incomplete..."
              value={rejectReason}
              onChange={e => setRejectReason(e.target.value)}
              style={{ resize: 'vertical', width: '100%' }}
            />
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
              <button className="btn btn-outline" onClick={() => setRejectModal(null)}>Cancel</button>
              <button
                className="btn btn-primary"
                style={{ background: 'var(--color-error)', borderColor: 'var(--color-error)' }}
                onClick={confirmReject}
                disabled={!rejectReason.trim()}
              >❌ Confirm Reject</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Sidebar ─────────────────────────────── */}
      <aside className={styles.sidebar}>
        <div className={styles.sidebarLogo}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--color-primary-light)' }}>
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
            <polyline points="9 22 9 12 15 12 15 22" />
          </svg>
          <span>BhopalPG</span>
        </div>
        <div className={styles.adminBadge}>👑 Admin Panel</div>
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
              label: 'All PGs',
              icon: (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="4" y="2" width="16" height="20" rx="2" ry="2" /><line x1="9" y1="22" x2="9" y2="16" /><line x1="15" y1="22" x2="15" y2="16" />
                </svg>
              )
            },
            { 
              id: 'owners', 
              label: 'Owners',
              icon: (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" />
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
              id: 'leads', 
              label: 'Student Leads',
              icon: (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 10v6M2 10l10-5 10 5-10 5z" /><path d="M6 12v5c0 2 2 3 6 3s6-1 6-3v-5" />
                </svg>
              )
            },
            { 
              id: 'reveals', 
              label: 'Contact Reveals',
              icon: (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" />
                </svg>
              )
            },
            {
              id: 'reviews',
              label: `Reviews${reviews.filter(r => !r.isApproved).length ? ` (${reviews.filter(r => !r.isApproved).length})` : ''}`,
              icon: (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                </svg>
              )
            },
            {
              id: 'localities',
              label: 'Localities',
              icon: (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" />
                </svg>
              )
            },
            {
              id: 'audit-logs',
              label: 'Audit Logs',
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
        <div className={styles.sidebarUser}>
          <p className={styles.userName}>{user?.name}</p>
          <button className={styles.logoutBtn} onClick={logout}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* ── Main ────────────────────────────────── */}
      <main className={styles.main}>
        <div className={styles.topbar}>
          <h1 className={styles.pageTitle}>
            {tab === 'overview'   && 'Dashboard Overview'}
            {tab === 'pgs'        && 'Manage PG Listings'}
            {tab === 'owners'     && 'Manage Owners'}
            {tab === 'inquiries'  && 'Student Inquiries'}
            {tab === 'leads'      && 'Student Leads'}
            {tab === 'reveals'    && 'Contact Reveal Logs'}
            {tab === 'reviews'    && 'Review Moderation'}
            {tab === 'localities' && 'Manage Localities'}
            {tab === 'audit-logs' && 'System Audit Logs'}
          </h1>
        </div>

        {/* ── Overview ─────────────────────────── */}
        {tab === 'overview' && stats && (
          <div className={styles.dashboardGrid}>
            
            {/* Left Column: Metrics & PG Activity */}
            <div className={styles.dashboardMain}>
              <div className={styles.statsGrid}>
                <StatCard 
                  label="Total PGs" 
                  value={stats.totalPgs} 
                  color="green" 
                  icon={(
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="4" y="2" width="16" height="20" rx="2" ry="2" /><line x1="9" y1="22" x2="9" y2="16" /><line x1="15" y1="22" x2="15" y2="16" />
                    </svg>
                  )}
                />
                <StatCard 
                  label="Live PGs" 
                  value={stats.activePgs} 
                  color="green" 
                  icon={(
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" />
                    </svg>
                  )}
                />
                <StatCard 
                  label="Pending Review" 
                  value={stats.pendingPgs} 
                  color="gold" 
                  icon={(
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
                    </svg>
                  )}
                />
                <StatCard 
                  label="Total Owners" 
                  value={stats.totalOwners} 
                  color="blue" 
                  icon={(
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" />
                    </svg>
                  )}
                />
                <StatCard 
                  label="Active Tenants" 
                  value={stats.totalTenants} 
                  color="purple" 
                  icon={(
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M22 10v6M2 10l10-5 10 5-10 5z" /><path d="M6 12v5c0 2 2 3 6 3s6-1 6-3v-5" />
                    </svg>
                  )}
                />
                <StatCard 
                  label="Inquiries" 
                  value={stats.totalInquiries} 
                  color="purple" 
                  icon={(
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><polyline points="22,6 12,13 2,6" />
                    </svg>
                  )}
                />
              </div>

              <div className={styles.section} style={{ marginTop: 0 }}>
                <h2 className={styles.sectionTitle}>Recent PG Activity</h2>
                {activity.length === 0 ? (
                  <p className={styles.asideCardEmpty} style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: '12px', padding: '2rem' }}>No recent PG listing activity.</p>
                ) : (
                  <div className={styles.activityList}>
                    {activity.map(a => (
                      <div key={a.id} className={styles.activityRow}>
                        <div>
                          <span className={styles.actName}>{a.name}</span>
                          <span className={styles.actOwner}> by {a.owner?.name}</span>
                        </div>
                        <span className={`badge ${a.status === 'APPROVED' ? 'badge-success' : a.status === 'PENDING' ? 'badge-warning' : 'badge-error'}`}>
                          {a.status}
                        </span>
                        <span className={styles.actDate}>{new Date(a.updatedAt).toLocaleDateString('en-IN')}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Widgets */}
            <aside className={styles.dashboardAside}>
              
              {/* Quick Actions */}
              <div className={styles.asideCard}>
                <h3 className={styles.asideCardTitle}>Quick Actions</h3>
                <div className={styles.quickActionsGrid}>
                  <button onClick={() => { setTab('pgs'); setFilter('PENDING'); }} className={`${styles.quickActionBtn} ${styles.action_review}`}>
                    <span className={styles.quickActionIcon}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <polygon points="12 2 2 22 22 22" />
                        <line x1="12" y1="9" x2="12" y2="13" />
                        <line x1="12" y1="17" x2="12.01" y2="17" />
                      </svg>
                    </span>
                    <span className={styles.quickActionText}>Review PGs</span>
                  </button>
                  <button onClick={() => setTab('owners')} className={`${styles.quickActionBtn} ${styles.action_owner}`}>
                    <span className={styles.quickActionIcon}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                        <circle cx="9" cy="7" r="4" />
                      </svg>
                    </span>
                    <span className={styles.quickActionText}>Manage Owners</span>
                  </button>
                  <button onClick={() => setTab('inquiries')} className={`${styles.quickActionBtn} ${styles.action_inq}`}>
                    <span className={styles.quickActionIcon}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                        <polyline points="22,6 12,13 2,6" />
                      </svg>
                    </span>
                    <span className={styles.quickActionText}>Inquiries</span>
                  </button>
                  <button onClick={() => setTab('leads')} className={`${styles.quickActionBtn} ${styles.action_leads}`}>
                    <span className={styles.quickActionIcon}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                        <path d="M6 12v5c0 2 2 3 6 3s6-1 6-3v-5" />
                      </svg>
                    </span>
                    <span className={styles.quickActionText}>View Leads</span>
                  </button>
                </div>
              </div>

              {/* PG Approval Live Rate progress */}
              <div className={styles.asideCard}>
                <h3 className={styles.asideCardTitle}>Approval Live Rate</h3>
                {stats.totalPgs === 0 ? (
                  <p className={styles.asideCardEmpty}>No PG listings registered yet.</p>
                ) : (
                  <div>
                    <div className={styles.progressStats}>
                      <span>Approved: {stats.activePgs}</span>
                      <span>Total: {stats.totalPgs}</span>
                    </div>
                    <div className={styles.progressBarBg}>
                      <div 
                        className={styles.progressBarFill} 
                        style={{ width: `${(stats.activePgs / stats.totalPgs) * 100}%` }}
                      />
                    </div>
                    <p className={styles.progressLabel}>
                      {Math.round((stats.activePgs / stats.totalPgs) * 100)}% Approved
                    </p>
                  </div>
                )}
              </div>

              {/* Pending Review Alerts */}
              <div className={styles.asideCard}>
                <h3 className={styles.asideCardTitle}>Pending Reviews</h3>
                {pgs.filter(p => p.status === 'PENDING').length === 0 ? (
                  <p className={styles.asideCardEmpty}>All reviews completed! 🟢</p>
                ) : (
                  <div className={styles.pendingList}>
                    {pgs.filter(p => p.status === 'PENDING').slice(0, 3).map(pg => (
                      <div 
                        key={pg.id} 
                        className={styles.pendingItem}
                        onClick={() => { setTab('pgs'); setFilter('PENDING'); }}
                      >
                        <div className={styles.pendingHeader}>
                          <span className={styles.pendingTitle}>{pg.name}</span>
                          <span className="badge badge-warning" style={{ fontSize: '9px', padding: '1px 5px' }}>PENDING</span>
                        </div>
                        <p className={styles.pendingOwner}>by {pg.owner?.name || '—'}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </aside>

          </div>
        )}

        {/* ── PGs Tab ──────────────────────────── */}
        {tab === 'pgs' && (
          <div>
            <div className={styles.filterRow}>
              {['ALL','PENDING','APPROVED','REJECTED','SUSPENDED'].map(s => (
                <button key={s} className={`${styles.filterBtn} ${filter === s ? styles.filterActive : ''}`} onClick={() => setFilter(s)}>
                  {s} {s !== 'ALL' && <span className={styles.filterCount}>({pgs.filter(p => p.status === s).length})</span>}
                </button>
              ))}
            </div>

            <div className={styles.pgList}>
              {filtered.map(pg => (
                <div key={pg.id} className={styles.pgCard}>
                  <div className={styles.pgInfo}>
                    <h3 className={styles.pgName}>{pg.name}</h3>
                    <p className={styles.pgMeta}>
                      📍 {pg.locality?.name} &bull; {pg.genderType} &bull;
                      👤 {pg.owner?.name} ({pg.owner?.phone}) &bull;
                      📩 {pg._count?.inquiries ?? 0} inquiries
                    </p>
                  </div>
                  <div className={styles.pgStatus}>
                    <span className={`badge ${pg.status === 'APPROVED' ? 'badge-success' : pg.status === 'PENDING' ? 'badge-warning' : 'badge-error'}`}>
                      {pg.status}
                    </span>
                  </div>
                  <div className={styles.pgActions}>
                    {pg.status !== 'APPROVED'  && <button className={`btn btn-sm ${styles.approveBtn}`} onClick={() => pgAction(pg.id, 'approve')}>✅ Approve</button>}
                    {pg.status !== 'REJECTED'  && <button className={`btn btn-sm ${styles.rejectBtn}`}  onClick={() => openReject(pg.id)}>❌ Reject</button>}
                    {pg.status !== 'SUSPENDED' && <button className={`btn btn-sm ${styles.suspendBtn}`} onClick={() => pgAction(pg.id, 'suspend')}>⏸ Suspend</button>}
                    <button className={`btn btn-sm ${styles.featureBtn}`} onClick={() => pgAction(pg.id, pg.isFeatured ? 'unfeature' : 'feature')}>
                      {pg.isFeatured ? '⭐ Unfeature' : '☆ Feature'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Owners Tab ───────────────────────── */}
        {tab === 'owners' && (
          <div className={styles.ownerList}>
            {owners.map(o => (
              <div key={o.id} className={styles.ownerCard}>
                <div className={styles.ownerAvatar}>{o.name[0]?.toUpperCase()}</div>
                <div className={styles.ownerInfo}>
                  <p className={styles.ownerName}>{o.name}</p>
                  <p className={styles.ownerMeta}>
                    {o.email} &bull; {o.phone} &bull;
                    🏠 {o._count?.pgs ?? 0} PGs &bull;
                    🎓 {o._count?.tenants ?? 0} tenants
                  </p>
                  <p className={styles.ownerJoined}>Joined: {new Date(o.createdAt).toLocaleDateString('en-IN')}</p>
                </div>
                <div className={styles.ownerStatus}>
                  <span className={`badge ${o.status === 'ACTIVE' ? 'badge-success' : o.status === 'PENDING' ? 'badge-warning' : 'badge-error'}`}>
                    {o.status}
                  </span>
                </div>
                <div className={styles.ownerActions}>
                  {o.status !== 'ACTIVE'    && <button className={`btn btn-sm ${styles.approveBtn}`} onClick={() => ownerAction(o.id, 'ACTIVE')}>✅ Activate</button>}
                  {o.status !== 'SUSPENDED' && <button className={`btn btn-sm ${styles.suspendBtn}`} onClick={() => ownerAction(o.id, 'SUSPENDED')}>⏸ Suspend</button>}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── Inquiries Tab ────────────────── */}
        {tab === 'inquiries' && (
          <div>
            <p style={{ color:'var(--color-muted)', fontSize:'13px', marginBottom:'1.25rem' }}>
              💡 These are students who filled the contact form on PG listing pages. Direct phone/WhatsApp contacts are not tracked here.
            </p>
            {inquiries.length === 0
              ? <div style={{ textAlign:'center', padding:'4rem 2rem', color:'var(--color-muted)' }}>
                  <span style={{ fontSize:'3rem', display:'block', marginBottom:'1rem' }}>📩</span>
                  <p>No student inquiries yet.</p>
                </div>
              : <div style={{ display:'flex', flexDirection:'column', gap:'0.75rem' }}>
                  {inquiries.map(inq => (
                    <div key={inq.id} className={styles.inqCard}>
                      {/* Left: Student avatar + basic info */}
                      <div className={styles.inqAvatar}>
                        {inq.studentName?.[0]?.toUpperCase() ?? '👤'}
                      </div>
                      <div className={styles.inqBody}>
                        <div className={styles.inqHeader}>
                          <span className={styles.inqName}>{inq.studentName}</span>
                          <span className={`badge ${
                            inq.contactedVia === 'WHATSAPP' ? 'badge-success' :
                            inq.contactedVia === 'CALL' ? 'badge-warning' : 'badge-error'
                          }`} style={{ fontSize:'10px' }}>
                            {inq.contactedVia === 'WHATSAPP' ? '💬 WhatsApp' :
                             inq.contactedVia === 'CALL' ? '📞 Call' : '📄 Form'}
                          </span>
                          <span className={styles.inqDate}>
                            {new Date(inq.createdAt).toLocaleString('en-IN', { day:'numeric', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' })}
                          </span>
                        </div>

                        <div className={styles.inqContacts}>
                          {inq.studentPhone && (
                            <a href={`tel:${inq.studentPhone}`} className={styles.inqContact}>
                              📱 {inq.studentPhone}
                            </a>
                          )}
                          {inq.studentEmail && (
                            <a href={`mailto:${inq.studentEmail}`} className={styles.inqContact}>
                              ✉️ {inq.studentEmail}
                            </a>
                          )}
                          {!inq.studentPhone && !inq.studentEmail && (
                            <span style={{ opacity:0.4, fontSize:'12px' }}>No contact info provided</span>
                          )}
                        </div>

                        {inq.message && (
                          <div className={styles.inqMessage}>
                            “{inq.message}”
                          </div>
                        )}

                        <div className={styles.inqMeta}>
                          <span>🏠 <strong>{inq.pg?.name ?? 'Unknown PG'}</strong></span>
                          <span style={{ opacity:0.5 }}>•</span>
                          <span>👤 Owner: {inq.pg?.owner?.name ?? '—'}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
            }
          </div>
        )}

        {/* ── Student Leads Tab ─────────────────── */}
        {tab === 'leads' && (
          <div>
            <p style={{ color:'var(--color-muted)', fontSize:'13px', marginBottom:'1.25rem' }}>
              💡 Registered student accounts for OTP login.
            </p>
            {leads.length === 0 ? (
              <div style={{ textAlign:'center', padding:'4rem 2rem', color:'var(--color-muted)' }}>
                <span style={{ fontSize:'3rem', display:'block', marginBottom:'1rem' }}>🎓</span>
                <p>No registered students yet.</p>
              </div>
            ) : (
              <div className={styles.tableWrapper}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Phone</th>
                      <th>Registered On</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leads.map(lead => (
                      <tr key={lead.id}>
                        <td style={{ fontWeight: 600 }}>{lead.name}</td>
                        <td>{lead.email}</td>
                        <td>{lead.phone}</td>
                        <td>{new Date(lead.createdAt).toLocaleString('en-IN')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ── Contact Reveals Tab ───────────────── */}
        {tab === 'reveals' && (
          <div>
            <p style={{ color:'var(--color-muted)', fontSize:'13px', marginBottom:'1.25rem' }}>
              💡 Audit log of student views on PG owner contact details.
            </p>
            {reveals.length === 0 ? (
              <div style={{ textAlign:'center', padding:'4rem 2rem', color:'var(--color-muted)' }}>
                <span style={{ fontSize:'3rem', display:'block', marginBottom:'1rem' }}>👁️</span>
                <p>No contact reveals recorded yet.</p>
              </div>
            ) : (
              <div className={styles.tableWrapper}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Student Contact</th>
                      <th>PG Listing</th>
                      <th>PG Owner</th>
                      <th>Revealed At</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reveals.map(rev => (
                      <tr key={rev.id}>
                        <td style={{ fontWeight: 600 }}>{rev.student?.name ?? 'Deleted Student'}</td>
                        <td>
                          {rev.student?.email && <div>✉️ {rev.student.email}</div>}
                          {rev.student?.phone && <div>📱 {rev.student.phone}</div>}
                        </td>
                        <td style={{ fontWeight: 600 }}>{rev.pg?.name ?? 'Deleted PG'}</td>
                        <td>{rev.pg?.owner?.name ?? '—'}</td>
                        <td>{new Date(rev.createdAt).toLocaleString('en-IN')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
        {/* ── Reviews Moderation Tab ─────────────── */}
        {tab === 'reviews' && (
          <div>
            <div style={{ display:'flex', gap:'8px', marginBottom:'1.5rem', flexWrap:'wrap' }}>
              {[['pending','⏳ Pending'], ['approved','✅ Approved'], ['all','📋 All']].map(([val, lbl]) => (
                <button
                  key={val}
                  onClick={() => { setReviewFilter(val); refreshReviews(val) }}
                  style={{
                    padding:'6px 16px', borderRadius:'20px', fontSize:'13px', fontWeight:700,
                    border: reviewFilter === val ? '2px solid var(--color-primary)' : '1.5px solid var(--color-border)',
                    background: reviewFilter === val ? 'var(--color-primary)' : 'transparent',
                    color: reviewFilter === val ? '#fff' : 'var(--color-muted)',
                    cursor:'pointer'
                  }}
                >{lbl}</button>
              ))}
            </div>
            {reviews.length === 0 ? (
              <div style={{ textAlign:'center', padding:'4rem 2rem', color:'var(--color-muted)' }}>
                <span style={{ fontSize:'3rem', display:'block', marginBottom:'1rem' }}>⭐</span>
                <p>No reviews in this filter.</p>
              </div>
            ) : (
              <div className={styles.tableWrapper}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>PG</th><th>Student</th><th>Rating</th>
                      <th>Comment</th><th>Date</th><th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reviews.map(rev => (
                      <tr key={rev.id}>
                        <td style={{ fontWeight:700 }}>{rev.pg?.name ?? '—'}</td>
                        <td>{rev.studentName}</td>
                        <td style={{ fontWeight:700 }}>{'⭐'.repeat(rev.rating)}</td>
                        <td style={{ maxWidth:200, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                          {rev.comment || <em style={{ color:'var(--color-muted)' }}>No comment</em>}
                        </td>
                        <td>{new Date(rev.createdAt).toLocaleDateString('en-IN')}</td>
                        <td>
                          <div style={{ display:'flex', gap:'6px' }}>
                            {!rev.isApproved && (
                              <button
                                onClick={() => reviewAction(rev.id, 'approve')}
                                style={{ padding:'5px 12px', fontSize:'12px', fontWeight:700, borderRadius:'6px',
                                  background:'#d1fae5', color:'#065f46', border:'none', cursor:'pointer' }}
                              >✓ Approve</button>
                            )}
                            <button
                              onClick={() => reviewAction(rev.id, 'reject')}
                              style={{ padding:'5px 12px', fontSize:'12px', fontWeight:700, borderRadius:'6px',
                                background:'#fee2e2', color:'#991b1b', border:'none', cursor:'pointer' }}
                            >✗ Reject</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ── Localities Tab ─────────────────────── */}
        {tab === 'localities' && (
          <div>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'1.25rem', flexWrap:'wrap', gap:'12px' }}>
              <p style={{ color:'var(--color-muted)', fontSize:'13px', margin:0 }}>
                📍 Manage the locality master list linked to PG listings.
              </p>
              <button
                onClick={() => setLocalityForm({ name:'', city:'Bhopal', photoUrl:'', nearbyColleges:'', isActive:true })}
                style={{ padding:'8px 18px', borderRadius:'8px', background:'var(--color-primary)', color:'#fff',
                  border:'none', fontWeight:700, fontSize:'13px', cursor:'pointer' }}
              >+ Add Locality</button>
            </div>

            {/* Inline Add/Edit Form */}
            {localityForm && (
              <div style={{ background:'var(--color-card)', border:'1.5px solid var(--color-border)', borderRadius:'12px',
                padding:'1.25rem', marginBottom:'1.5rem', display:'grid', gap:'12px', gridTemplateColumns:'1fr 1fr' }}>
                <div style={{ gridColumn:'1/-1', fontWeight:800, fontSize:'15px', color:'var(--color-text)' }}>
                  {localityForm.id ? '✏️ Edit Locality' : '➕ New Locality'}
                </div>
                {[['name','Name*'],['city','City'],['photoUrl','Cover Photo URL (e.g., /localities/mp-nagar.jpg)'],['nearbyColleges','Colleges (comma-separated)']].map(([field, label]) => (
                  <div key={field} style={{ display:'flex', flexDirection:'column', gap:'4px' }}>
                    <label style={{ fontSize:'12px', fontWeight:700, color:'var(--color-muted)' }}>{label}</label>
                    <input
                      value={localityForm[field] ?? ''}
                      onChange={e => setLocalityForm(prev => ({ ...prev, [field]: e.target.value }))}
                      style={{ padding:'8px 12px', borderRadius:'8px', border:'1.5px solid var(--color-border)',
                        background:'var(--color-bg)', fontSize:'13px', color:'var(--color-text)' }}
                    />
                  </div>
                ))}
                <div style={{ gridColumn:'1/-1', display:'flex', gap:'10px' }}>
                  <button
                    onClick={() => saveLocality(localityForm)}
                    disabled={!localityForm.name?.trim()}
                    style={{ padding:'8px 20px', borderRadius:'8px', background:'var(--color-primary)', color:'#fff',
                      border:'none', fontWeight:700, fontSize:'13px', cursor:'pointer', opacity: localityForm.name?.trim() ? 1 : 0.5 }}
                  >Save</button>
                  <button onClick={() => setLocalityForm(null)}
                    style={{ padding:'8px 16px', borderRadius:'8px', background:'transparent', color:'var(--color-muted)',
                      border:'1.5px solid var(--color-border)', fontWeight:600, fontSize:'13px', cursor:'pointer' }}
                  >Cancel</button>
                </div>
              </div>
            )}

            {localities.length === 0 ? (
              <div style={{ textAlign:'center', padding:'4rem 2rem', color:'var(--color-muted)' }}>
                <span style={{ fontSize:'3rem', display:'block', marginBottom:'1rem' }}>📍</span>
                <p>No localities found.</p>
              </div>
            ) : (
              <div className={styles.tableWrapper}>
                <table className={styles.table}>
                  <thead><tr>
                    <th>Name</th><th>City</th><th>Colleges</th>
                    <th>PGs</th><th>Status</th><th>Actions</th>
                  </tr></thead>
                  <tbody>
                    {localities.map(loc => (
                      <tr key={loc.id} style={{ opacity: loc.isActive ? 1 : 0.45 }}>
                        <td style={{ fontWeight:700 }}>{loc.name}</td>
                        <td>{loc.city}</td>
                        <td style={{ fontSize:'12px', color:'var(--color-muted)', maxWidth:200 }}>
                          {loc.nearbyColleges.join(', ') || '—'}
                        </td>
                        <td>{loc._count?.pgs ?? 0}</td>
                        <td>
                          <span style={{
                            display:'inline-block', padding:'2px 10px', borderRadius:'20px', fontSize:'11px', fontWeight:700,
                            background: loc.isActive ? '#d1fae5' : '#fee2e2',
                            color: loc.isActive ? '#065f46' : '#991b1b'
                          }}>{loc.isActive ? 'Active' : 'Inactive'}</span>
                        </td>
                        <td>
                          <div style={{ display:'flex', gap:'6px' }}>
                            <button
                              onClick={() => setLocalityForm({
                                id: loc.id, name: loc.name, city: loc.city, photoUrl: loc.photoUrl ?? '',
                                nearbyColleges: loc.nearbyColleges.join(', '), isActive: loc.isActive
                              })}
                              style={{ padding:'5px 10px', fontSize:'12px', fontWeight:700, borderRadius:'6px',
                                background:'#dbeafe', color:'#1d4ed8', border:'none', cursor:'pointer' }}
                            >✏️ Edit</button>
                            {loc.isActive && (
                              <button
                                onClick={() => deactivateLocality(loc.id)}
                                style={{ padding:'5px 10px', fontSize:'12px', fontWeight:700, borderRadius:'6px',
                                  background:'#fee2e2', color:'#991b1b', border:'none', cursor:'pointer' }}
                              >🔒 Deactivate</button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ── Audit Logs ───────────────────────── */}
        {tab === 'audit-logs' && (
          <div>
            {auditLogs.length === 0 ? (
              <div className={styles.emptyState}>
                <div className={styles.emptyIcon}>📋</div>
                <p>No audit logs found.</p>
              </div>
            ) : (
              <div className={styles.tableWrapper}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Timestamp</th>
                      <th>Admin</th>
                      <th>Action</th>
                      <th>Target Type</th>
                      <th>Target Name</th>
                      <th>Reason / Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditLogs.map(log => (
                      <tr key={log.id}>
                        <td style={{ fontSize: '12px', whiteSpace: 'nowrap' }}>
                          {new Date(log.createdAt).toLocaleString('en-IN')}
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{log.admin?.name}</div>
                          <div style={{ fontSize: '11px', color: 'var(--color-muted)' }}>{log.admin?.email}</div>
                        </td>
                        <td>
                          <span style={{
                            padding: '3px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 800,
                            background: log.action === 'APPROVED' ? '#d1fae5' : log.action === 'REJECTED' || log.action === 'SUSPENDED' ? '#fee2e2' : '#dbeafe',
                            color: log.action === 'APPROVED' ? '#065f46' : log.action === 'REJECTED' || log.action === 'SUSPENDED' ? '#991b1b' : '#1d4ed8'
                          }}>
                            {log.action}
                          </span>
                        </td>
                        <td style={{ fontWeight: 700, fontSize: '12px' }}>{log.targetType}</td>
                        <td style={{ fontWeight: 600 }}>{log.targetName}</td>
                        <td style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
                          {log.reason || <span style={{ opacity: 0.4 }}>—</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  )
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
