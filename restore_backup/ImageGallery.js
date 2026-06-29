'use client'
import { useState, useEffect } from 'react'
import styles from './page.module.css'

export default function ImageGallery({ photos = [], pgName }) {
  const [activeIndex, setActiveIndex] = useState(0)

  // Ensure active index is valid if photos change
  useEffect(() => {
    if (photos.length > 0 && activeIndex >= photos.length) {
      setActiveIndex(0);
    }
  }, [photos, activeIndex])

  if (!photos.length) {
    return (
      <div className={styles.gallery}>
        <div className={styles.coverPhoto}>
          <div className={styles.photoPlaceholder}>
            🏢
            <span>No Photos Available</span>
          </div>
        </div>
      </div>
    )
  }

  const activePhoto = photos[activeIndex]

  const handlePrev = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setActiveIndex((prev) => (prev === 0 ? photos.length - 1 : prev - 1))
  }

  const handleNext = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setActiveIndex((prev) => (prev === photos.length - 1 ? 0 : prev + 1))
  }

  // Determine thumbnails to display (max 6)
  const maxThumbs = 6
  const displayedPhotos = photos.slice(0, maxThumbs)
  const hasMoreCount = photos.length - maxThumbs

  return (
    <div className={styles.gallery}>
      {/* Large Cover Photo Slider */}
      <div className={styles.coverPhoto}>
        {activePhoto?.url ? (
52
<truncated 732 bytes>
{styles.galleryNavNext}`} onClick={handleNext} aria-label="Next image">
              ›
            </button>
          </>
        )}

        {/* Image Count Indicator */}
        <div className={styles.imageCountBadge}>
          {activeIndex + 1} / {photos.length}
        </div>

        {/* Grid Icon (Top Right) */}
        <button className={styles.gridIconBtn} aria-label="View all photos">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="7" height="7"></rect>
            <rect x="14" y="3" width="7" height="7"></rect>
            <rect x="14" y="14" width="7" height="7"></rect>
            <rect x="3" y="14" width="7" height="7"></rect>
          </svg>
        </button>
      </div>

      {/* Thumbnails list */}
      {photos.length > 1 && (
        <div className={styles.photoGrid}>
          {displayedPhotos.map((photo, i) => {
            const isActive = activeIndex === i
            const isLastWithMore = i === maxThumbs - 1 && hasMoreCount > 0

            return (
              <button
                key={photo.id || i}
                className={`${styles.photoThumb} ${isActive ? styles.photoThumbActive : ''}`}
                onClick={() => setActiveIndex(i)}
                style={{ position: 'relative' }}
              >
                <img src={photo.url} alt={`${pgName} thumbnail ${i + 1}`} />
                {isLastWithMore && (
                  <div className={styles.thumbOverlay}>
                    +{hasMoreCount}
                  </div>
                )}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
The above content shows the entire, complete file contents of the requested file.