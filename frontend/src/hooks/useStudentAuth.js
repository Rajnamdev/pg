'use client'
import { createContext, useContext, useState, useEffect } from 'react'
import { API_BASE } from '@/lib/config'

const StudentAuthContext = createContext(null)

export function StudentAuthProvider({ children, initialStudent = null }) {
  const [student, setStudent] = useState(initialStudent)
  const [loading, setLoading] = useState(!initialStudent)
  const [savedPgs, setSavedPgs] = useState([])
  const [savedPgIds, setSavedPgIds] = useState(new Set())
  const [loginModalOpen, setLoginModalOpen] = useState(false)

  const API = API_BASE

  // Fetch current student profile & saved PGs on mount
  useEffect(() => {
    async function initSession() {
      try {
        const res = await fetch(`${API}/student/me`, { credentials: 'include' })
        if (res.ok) {
          const d = await res.json()
          if (d.success && d.student) {
            setStudent(d.student)
            // Fetch saved PGs list
            const savedRes = await fetch(`${API}/student/saved`, { credentials: 'include' })
            if (savedRes.ok) {
              const savedData = await savedRes.json()
              if (savedData.success) {
                setSavedPgs(savedData.savedPgs || [])
                setSavedPgIds(new Set((savedData.savedPgs || []).map(p => p.id)))
              }
            }
          }
        }
      } catch {
        // Silent fail — session simply not active
      } finally {
        setLoading(false)
      }
    }

    if (!initialStudent) {
      initSession()
    } else {
      // Fetch saved PGs since we have initial student
      fetch(`${API}/student/saved`, { credentials: 'include' })
        .then(r => r.json())
        .then(d => {
          if (d.success) {
            setSavedPgs(d.savedPgs || [])
            setSavedPgIds(new Set((d.savedPgs || []).map(p => p.id)))
          }
        })
        .catch(() => {})
        .finally(() => setLoading(false))
    }
  }, [API, initialStudent])

  // Request OTP
  const requestOtp = async (email, name = '', phone = '') => {
    const res = await fetch(`${API}/student/otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, name, phone })
    })
    return res
  }

  // Verify OTP
  const verifyOtp = async (email, otp) => {
    const res = await fetch(`${API}/student/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, otp }),
      credentials: 'include'
    })

    if (res.ok) {
      const d = await res.json()
      if (d.success) {
        setStudent(d.student)
        // Load bookmarks
        const savedRes = await fetch(`${API}/student/saved`, { credentials: 'include' })
        if (savedRes.ok) {
          const savedData = await savedRes.json()
          if (savedData.success) {
            setSavedPgs(savedData.savedPgs || [])
            setSavedPgIds(new Set((savedData.savedPgs || []).map(p => p.id)))
          }
        }
      }
      return d
    }
    const errData = await res.json()
    throw new Error(errData.error || 'Failed to verify OTP')
  }

  // Logout
  const logout = async () => {
    try {
      await fetch(`${API}/student/logout`, { method: 'POST', credentials: 'include' })
    } catch {}
    setStudent(null)
    setSavedPgs([])
    setSavedPgIds(new Set())
  }

  // Toggle bookmark / save listing
  const toggleSavePg = async (pgId) => {
    if (!student) return false

    const res = await fetch(`${API}/student/saved`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pgId }),
      credentials: 'include'
    })

    if (res.ok) {
      const d = await res.json()
      if (d.success) {
        setSavedPgIds(prev => {
          const next = new Set(prev)
          if (d.saved) {
            next.add(pgId)
          } else {
            next.delete(pgId)
          }
          return next
        })

        // Reload full listings
        const savedRes = await fetch(`${API}/student/saved`, { credentials: 'include' })
        if (savedRes.ok) {
          const savedData = await savedRes.json()
          if (savedData.success) {
            setSavedPgs(savedData.savedPgs || [])
          }
        }
        return d.saved
      }
    }
    return false
  }

  // Reveal contact click logger
  const revealContact = async (pgId) => {
    if (!student) throw new Error('Authentication required')

    const res = await fetch(`${API}/student/reveal`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pgId }),
      credentials: 'include'
    })

    // Read body ONCE — avoid "body already consumed" error
    const d = await res.json()

    if (res.ok && d.success) {
      return d.phone
    }
    throw new Error(d.error || 'Failed to reveal contact')
  }

  return (
    <StudentAuthContext.Provider
      value={{
        student,
        loading,
        savedPgs,
        savedPgIds,
        requestOtp,
        verifyOtp,
        logout,
        toggleSavePg,
        revealContact,
        loginModalOpen,
        setLoginModalOpen
      }}
    >
      {children}
    </StudentAuthContext.Provider>
  )
}

export function useStudentAuth() {
  const context = useContext(StudentAuthContext)
  if (!context) {
    throw new Error('useStudentAuth must be used within a StudentAuthProvider')
  }
  return context
}