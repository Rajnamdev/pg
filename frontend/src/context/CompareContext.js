'use client'
import { createContext, useContext, useState, useCallback, useEffect } from 'react'

const CompareContext = createContext(null)
const MAX_COMPARE = 3
const STORAGE_KEY = 'bhopalpg_compare'

export function CompareProvider({ children }) {
  const [items, setItems] = useState([]) // [{ id, name, slug }]

  // Hydrate from localStorage
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
      if (Array.isArray(saved)) setItems(saved.slice(0, MAX_COMPARE))
    } catch {}
  }, [])

  const persist = (next) => {
    setItems(next)
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)) } catch {}
  }

  const add = useCallback((pg) => {
    setItems(prev => {
      if (prev.length >= MAX_COMPARE) return prev
      if (prev.find(p => p.id === pg.id)) return prev
      const next = [...prev, { id: pg.id, name: pg.name, slug: pg.slug }]
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)) } catch {}
      return next
    })
  }, [])

  const remove = useCallback((id) => {
    setItems(prev => {
      const next = prev.filter(p => p.id !== id)
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)) } catch {}
      return next
    })
  }, [])

  const toggle = useCallback((pg) => {
    setItems(prev => {
      if (prev.find(p => p.id === pg.id)) {
        const next = prev.filter(p => p.id !== pg.id)
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)) } catch {}
        return next
      }
      if (prev.length >= MAX_COMPARE) return prev
      const next = [...prev, { id: pg.id, name: pg.name, slug: pg.slug }]
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)) } catch {}
      return next
    })
  }, [])

  const clear = useCallback(() => persist([]), [])

  const isSelected = useCallback((id) => items.some(p => p.id === id), [items])
  const isFull     = items.length >= MAX_COMPARE

  return (
    <CompareContext.Provider value={{ items, add, remove, toggle, clear, isSelected, isFull, MAX_COMPARE }}>
      {children}
    </CompareContext.Provider>
  )
}

export function useCompare() {
  const ctx = useContext(CompareContext)
  if (!ctx) throw new Error('useCompare must be inside <CompareProvider>')
  return ctx
}
