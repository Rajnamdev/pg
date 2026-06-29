'use client'
import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { useStudentAuth } from '@/hooks/useStudentAuth'
import StudentLoginModal from './StudentLoginModal'
import styles from './Navbar.module.css'

export default function Navbar({ mobileMenuOpen: externalMobileMenuOpen, setMobileMenuOpen: externalSetMobileMenuOpen }) {
  const { student, logout, loginModalOpen, setLoginModalOpen } = useStudentAuth()
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const dropdownRef = useRef(null)
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const genderParam = searchParams ? searchParams.get('gender') : null

  const [localMobileMenuOpen, localSetMobileMenuOpen] = useState(false)
  const mobileMenuOpen = externalMobileMenuOpen !== undefined ? externalMobileMenuOpen : localMobileMenuOpen
  const setMobileMenuOpen = externalSetMobileMenuOpen !== undefined ? externalSetMobileMenuOpen : localSetMobileMenuOpen

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Close mobile menu on navigation
  useEffect(() => {
    setDropdownOpen(false)
    setMobileMenuOpen(false)
  }, [pathname])

  const getFirstName = (name) => {
    if (!name) return 'Student'
    return name.split(' ')[0]
  }

  return (
    <header className={styles.header}>
      <div className={`${styles.nav} container`} suppressHydrationWarning>
        <Link href="/" className={styles.logo}>
          <span className={styles.logoText}>PG<span className={styles.logoAccent}>Finder</span></span>
        </Link>

        {/* Hamburger Menu Icon (Mobile Only) */}
        <button 
          className={styles.hamburger} 
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle menu"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            {mobileMenuOpen ? (
              <>
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </>
            ) : (
              <>
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </>
            )}
          </svg>
        </button>

        <nav className={styles.navLinks}>
          <Link href="/search" className={`${styles.navLink} ${pathname === '/search' && !genderParam ? styles.active : ''}`}>
            Find PGs
          </Link>
          <Link href="/search?gender=BOYS" className={`${styles.navLink} ${pathname === '/search' && genderParam === 'BOYS' ? styles.active : ''}`}>
            Boys PG
          </Link>
          <Link href="/search?gender=GIRLS" className={`${styles.navLink} ${pathname === '/search' && genderParam === 'GIRLS' ? styles.active : ''}`}>
            Girls PG
          </Link>
          {student && (
            <Link href="/student/saved" className={`${styles.navLink} ${pathname === '/student/saved' ? styles.active : ''}`}>
              Saved PGs
            </Link>
          )}
        </nav>

        <div className={styles.authActions} suppressHydrationWarning>
          {student ? (
            <div className={styles.profileDropdown} ref={dropdownRef}>
              <button 
                className={styles.profileBtn}
                onClick={() => setDropdownOpen(!dropdownOpen)}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
                {getFirstName(student.name)} <span className={styles.arrow}>{dropdownOpen ? '▲' : '▼'}</span>
              </button>

              {dropdownOpen && (
                <div className={styles.dropdownMenu}>
                  <div className={styles.menuHeader}>
                    <p className={styles.menuName}>{student.name}</p>
                    <p className={styles.menuEmail}>{student.email}</p>
                  </div>
                  <hr className={styles.divider} />
                  <Link href="/student/saved" className={styles.menuItem}>
                    Saved PGs
                  </Link>
                  <button onClick={logout} className={`${styles.menuItem} ${styles.logoutBtn}`}>
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button 
              className={styles.loginBtn}
              onClick={() => setLoginModalOpen(true)}
            >
              Login
            </button>
          )}
        </div>
      </div>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className={styles.mobileOverlay} onClick={() => setMobileMenuOpen(false)} />
      )}

      {/* Mobile Menu Drawer */}
      <div className={`${styles.mobileMenu} ${mobileMenuOpen ? styles.mobileMenuOpen : ''}`}>
        <button 
          className={styles.mobileCloseBtn} 
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close menu"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>

        <Link href="/search" className={`${styles.mobileNavLink} ${pathname === '/search' && !genderParam ? styles.active : ''}`}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={styles.mobileNavLinkIcon}>
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          Find PGs
        </Link>
        <Link href="/search?gender=BOYS" className={`${styles.mobileNavLink} ${pathname === '/search' && genderParam === 'BOYS' ? styles.active : ''}`}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={styles.mobileNavLinkIcon}>
            <circle cx="10" cy="14" r="5" />
            <path d="M19 5l-5 5" />
            <path d="M14 5h5v5" />
          </svg>
          Boys PG
        </Link>
        <Link href="/search?gender=GIRLS" className={`${styles.mobileNavLink} ${pathname === '/search' && genderParam === 'GIRLS' ? styles.active : ''}`}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={styles.mobileNavLinkIcon}>
            <circle cx="12" cy="9" r="5" />
            <path d="M12 14v7" />
            <path d="M9 18h6" />
          </svg>
          Girls PG
        </Link>
        {student && (
          <Link href="/student/saved" className={`${styles.mobileNavLink} ${pathname === '/student/saved' ? styles.active : ''}`}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={styles.mobileNavLinkIcon}>
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
            </svg>
            Saved PGs
          </Link>
        )}

        <div className={styles.mobileAuthSection}>
          {student ? (
            <div className={styles.mobileProfile}>
              <div className={styles.mobileProfileHeader}>
                <span className={styles.mobileUserAvatar}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                </span>
                <div className={styles.mobileUserInfo}>
                  <p className={styles.mobileProfileName}>{student.name}</p>
                  <p className={styles.mobileProfileEmail}>{student.email}</p>
                </div>
              </div>
              <Link href="/student/saved" className={styles.mobileProfileBtn}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                </svg>
                Saved PGs
              </Link>
              <button onClick={logout} className={styles.mobileLogoutBtn}>
                Logout
              </button>
            </div>
          ) : (
            <button 
              className={styles.mobileLoginBtn}
              onClick={() => setLoginModalOpen(true)}
            >
              Login
            </button>
          )}
        </div>
      </div>

      <StudentLoginModal isOpen={loginModalOpen} onClose={() => setLoginModalOpen(false)} />
    </header>
  )
}