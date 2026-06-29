'use client'
import { Suspense, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import Navbar from '@/components/layout/Navbar'
import { useStudentAuth } from '@/hooks/useStudentAuth'
import { CompareProvider } from '@/context/CompareContext'
import CompareBar from '@/components/ui/CompareBar'
import styles from './layout.module.css'

function MobileBottomNav({ mobileMenuOpen, setMobileMenuOpen }) {
  const pathname = usePathname()
  const { student, setLoginModalOpen } = useStudentAuth()
  const isHome = pathname === '/'
  const isSearch = pathname === '/search'
  const isSaved = pathname === '/student/saved'

  const handleProfileClick = (e) => {
    e.preventDefault()
    if (student) {
      setMobileMenuOpen(!mobileMenuOpen)
    } else {
      setLoginModalOpen(true)
    }
  }

  return (
    <nav className={styles.mobileNav} aria-label="Mobile navigation">
      <Link href="/" className={`${styles.mobileNavItem} ${isHome ? styles.mobileNavActive : ''}`} id="mob-nav-home">
        <svg width="22" height="22" viewBox="0 0 24 24" fill={isHome ? '#6C4DFF' : 'none'} stroke={isHome ? '#6C4DFF' : '#94a3b8'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <polyline points="9 22 9 12 15 12 15 22" />
        </svg>
        <span>Home</span>
      </Link>
      <Link href="/search" className={`${styles.mobileNavItem} ${isSearch ? styles.mobileNavActive : ''}`} id="mob-nav-search">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={isSearch ? '#6C4DFF' : '#94a3b8'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
        <span>Search</span>
      </Link>
      <Link href="/student/saved" className={`${styles.mobileNavItem} ${isSaved ? styles.mobileNavActive : ''}`} id="mob-nav-wishlist">
        <svg width="22" height="22" viewBox="0 0 24 24" fill={isSaved ? '#6C4DFF' : 'none'} stroke={isSaved ? '#6C4DFF' : '#94a3b8'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
        </svg>
        <span>Wishlist</span>
      </Link>
      <button 
        onClick={handleProfileClick} 
        className={`${styles.mobileNavItem} ${mobileMenuOpen ? styles.mobileNavActive : ''}`} 
        id="mob-nav-profile"
        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill={mobileMenuOpen ? '#6C4DFF' : 'none'} stroke={mobileMenuOpen ? '#6C4DFF' : '#94a3b8'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </svg>
        <span>Profile</span>
      </button>
    </nav>
  )
}

export default function PublicLayout({ children }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  return (
    <CompareProvider>
      <Suspense fallback={<header style={{ height: '70px', background: '#fff' }} />}>
        <Navbar mobileMenuOpen={mobileMenuOpen} setMobileMenuOpen={setMobileMenuOpen} />
      </Suspense>
      <div className={styles.content}>{children}</div>

      <footer className={styles.footer}>
        <div className="container">
          <div className={styles.footerGrid}>

            {/* Brand */}
            <div className={styles.brand}>
              <p className={styles.brandName}>PGFinder</p>
              <p className={styles.brandTag}>
                Bhopal&apos;s trusted PG platform for students.
                <br />Zero brokerage. 100% verified.
              </p>
              <div className={styles.contacts}>
                <a href="tel:8976487428" className={styles.contact}>89764 87428</a>
                <a href="https://wa.me/918976487428" target="_blank" rel="noopener noreferrer"
                  className={styles.contact}>WhatsApp</a>
              </div>
            </div>

            {/* Browse */}
            <div>
              <p className={styles.col}>Browse PGs</p>
              <ul className={styles.links}>
                <li><Link href="/search">All PGs in Bhopal</Link></li>
                <li><Link href="/search?gender=BOYS">Boys PG Bhopal</Link></li>
                <li><Link href="/search?gender=GIRLS">Girls PG Bhopal</Link></li>
                <li><Link href="/search?roomType=SINGLE">Single Room PG</Link></li>
                <li><Link href="/search?roomType=DOUBLE">Double Sharing PG</Link></li>
                <li><Link href="/search?ac=true">AC Room PG</Link></li>
              </ul>
            </div>

            {/* Near college */}
            <div>
              <p className={styles.col}>Near Your College</p>
              <ul className={styles.links}>
                <li><Link href="/search?q=MANIT">PG near MANIT</Link></li>
                <li><Link href="/search?q=LNCT">PG near LNCT</Link></li>
                <li><Link href="/search?q=Barkatullah">PG near BU</Link></li>
                <li><Link href="/search?q=SIRT">PG near SIRT</Link></li>
                <li><Link href="/search?q=Medi-Caps">PG near Medi-Caps</Link></li>
              </ul>
            </div>
          </div>

          <div className={styles.footerBottom}>
            <p suppressHydrationWarning>
              © {new Date().getFullYear()} PGFinder — Free for all students in Bhopal
            </p>
          </div>
        </div>
      </footer>

      {/* Mobile-only bottom navigation */}
      <MobileBottomNav mobileMenuOpen={mobileMenuOpen} setMobileMenuOpen={setMobileMenuOpen} />

      {/* Floating PG Comparison Bar */}
      <CompareBar />
    </CompareProvider>
  )
}


