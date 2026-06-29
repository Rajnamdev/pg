'use client'
import { useStudentAuth } from '@/hooks/useStudentAuth'
import { useState, useEffect } from 'react'

export default function SaveButton({ pgId, variant = 'icon', style = {} }) {
  const { student, savedPgIds, toggleSavePg, setLoginModalOpen } = useStudentAuth()
  const [active, setActive] = useState(false)
  const [hovered, setHovered] = useState(false)

  useEffect(() => {
    setActive(savedPgIds?.has(pgId) || false)
  }, [savedPgIds, pgId])

  const handleToggle = async (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (!student) {
      setLoginModalOpen(true)
      return
    }
    const next = await toggleSavePg(pgId)
    setActive(next)
  }

  // Common Bookmark SVG component
  const BookmarkIcon = () => (
    <svg
      width={variant === 'text' ? '16' : '17'}
      height={variant === 'text' ? '16' : '17'}
      viewBox="0 0 24 24"
      fill={active ? '#f5a623' : 'none'}
      stroke={active ? '#d97706' : 'var(--color-primary, #6c4dff)'}
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{
        transition: 'fill 0.2s ease, stroke 0.2s ease, transform 0.25s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
        transform: active ? 'scale(1.05)' : 'scale(1)',
      }}
    >
      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
    </svg>
  )

  if (variant === 'text') {
    return (
      <button
        onClick={handleToggle}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
          padding: '0.5rem 1rem',
          borderRadius: '20px',
          border: active ? '1.5px solid #d97706' : '1.5px solid var(--color-primary, #6c4dff)',
          background: active ? 'rgba(245, 166, 35, 0.08)' : '#ffffff',
          color: active ? '#b45309' : 'var(--color-primary, #6c4dff)',
          fontSize: '0.85rem',
          fontWeight: '700',
          cursor: 'pointer',
          transition: 'all 0.2s ease',
          boxShadow: hovered ? '0 4px 10px rgba(0,0,0,0.05)' : 'none',
          outline: 'none',
          ...style
        }}
      >
        <BookmarkIcon />
        <span>{active ? 'Saved Listing' : 'Save PG'}</span>
      </button>
    )
  }

  // Default 'icon' circular floating button
  return (
    <button
      onClick={handleToggle}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      aria-label={active ? 'Remove from saved' : 'Save PG'}
      style={{
        background: 'rgba(255, 255, 255, 0.9)',
        backdropFilter: 'blur(4px)',
        border: '1px solid rgba(0, 0, 0, 0.06)',
        cursor: 'pointer',
        width: '32px',
        height: '32px',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: '50%',
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)',
        transition: 'transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275), background-color 0.2s ease, box-shadow 0.2s ease',
        transform: hovered ? 'scale(1.1)' : 'scale(1)',
        outline: 'none',
        ...style
      }}
    >
      <BookmarkIcon />
    </button>
  )
}
