'use client'
import { useCompare } from '@/context/CompareContext'
import { useRouter } from 'next/navigation'
import styles from './CompareBar.module.css'

export default function CompareBar() {
  const { items, remove, clear } = useCompare()
  const router = useRouter()

  if (items.length === 0) return null

  return (
    <div className={styles.bar} role="complementary" aria-label="PG comparison bar">
      <div className={styles.inner}>
        <div className={styles.label}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
            <rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
          </svg>
          <span>Compare ({items.length}/3)</span>
        </div>

        <div className={styles.chips}>
          {items.map(pg => (
            <div key={pg.id} className={styles.chip}>
              <span className={styles.chipName}>{pg.name}</span>
              <button
                className={styles.chipRemove}
                onClick={() => remove(pg.id)}
                aria-label={`Remove ${pg.name}`}
              >
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                  <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </div>
          ))}
          {/* Empty slots */}
          {Array.from({ length: 3 - items.length }).map((_, i) => (
            <div key={`empty-${i}`} className={styles.emptySlot}>
              <span>+ Add PG</span>
            </div>
          ))}
        </div>

        <div className={styles.actions}>
          <button className={styles.clearBtn} onClick={clear}>Clear</button>
          <button
            className={styles.compareBtn}
            disabled={items.length < 2}
            onClick={() => router.push(`/compare?ids=${items.map(p => p.id).join(',')}`)}
          >
            Compare Now
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}
