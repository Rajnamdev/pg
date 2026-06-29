'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useRequireAuth } from '@/hooks/useAuth'
import { API_BASE } from '@/lib/config'
import styles from './page.module.css'

const API = API_BASE

export default function AddNotePage() {
  const router = useRouter()
  const { loading } = useRequireAuth('OWNER')

  const [form, setForm]     = useState({ title: '', body: '', tags: '', isPinned: false })
  const [saving, setSaving] = useState(false)
  const [error, setError]   = useState('')

  const set = k => e => setForm(p => ({ ...p, [k]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.body.trim()) { setError('Note content is required.'); return }
    setSaving(true); setError('')
    try {
      const payload = {
        title: form.title.trim() || null,
        body:  form.body.trim(),
        tags:  form.tags ? form.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
        isPinned: form.isPinned,
      }
      const res = await fetch(`${API}/owner/notes`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'Failed to save note.'); return }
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
        <h1 className={styles.title}>New Note</h1>
        <p className={styles.sub}>Jot down anything — tenant reminders, repair tasks, owner notes.</p>
      </div>

      {error && <div className={styles.errorBox}>{error}</div>}

      <form onSubmit={handleSubmit} className={styles.card}>
        <div className="form-group">
          <label className="label">Title (optional)</label>
          <input
            className="input"
            placeholder="e.g. Remind Rahul about rent"
            value={form.title}
            onChange={set('title')}
          />
        </div>

        <div className="form-group">
          <label className="label">Note *</label>
          <textarea
            className="input"
            rows={8}
            placeholder="Write your note here..."
            value={form.body}
            onChange={set('body')}
            style={{ resize: 'vertical' }}
            required
          />
        </div>

        <div className="form-group">
          <label className="label">Tags (comma separated)</label>
          <input
            className="input"
            placeholder="e.g. urgent, rent, repair"
            value={form.tags}
            onChange={set('tags')}
          />
          <p className={styles.hint}>Press enter after each tag — helps you filter notes later.</p>
        </div>

        <div className={styles.pinRow}>
          <label className={styles.pinLabel}>
            <input
              type="checkbox"
              checked={form.isPinned}
              onChange={e => setForm(p => ({ ...p, isPinned: e.target.checked }))}
            />
            <span>📌 Pin this note (shows at top)</span>
          </label>
        </div>

        <div className={styles.btnRow}>
          <Link href="/owner/dashboard" className="btn btn-outline">Cancel</Link>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : '📝 Save Note'}
          </button>
        </div>
      </form>
    </div>
  )
}
