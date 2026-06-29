import Link from 'next/link'
import styles from './not-found.module.css'

export const metadata = { title: '404 — Page Not Found | PGFinder' }

export default function NotFound() {
  return (
    <div className={styles.page}>
      <div className={styles.content}>
        <div className={styles.emoji}>404</div>
        <h2 className={styles.title}>Page Not Found</h2>
        <p className={styles.sub}>
          Looks like this page has moved out. Let&apos;s find you a new one.
        </p>
        <div className={styles.actions}>
          <Link href="/" className="btn btn-primary">Go Home</Link>
          <Link href="/search" className="btn btn-outline">Browse PGs</Link>
        </div>
      </div>
    </div>
  )
}
