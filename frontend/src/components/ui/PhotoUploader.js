'use client'

import { useState } from 'react'
import styles from './PhotoUploader.module.css'

export default function PhotoUploader({ photos, onChange, maxFiles = 10, maxSizeMb = 5 }) {
  const [isDragActive, setIsDragActive] = useState(false)
  const [error, setError] = useState('')

  const processFiles = (files) => {
    setError('')
    const fileList = Array.from(files)
    if (photos.length + fileList.length > maxFiles) {
      setError(`You can only upload up to ${maxFiles} photos in total.`)
      return
    }

    fileList.forEach(file => {
      if (file.size > maxSizeMb * 1024 * 1024) {
        setError(`File "${file.name}" is too large. Max size is ${maxSizeMb}MB.`)
        return
      }

      const reader = new FileReader()
      reader.onloadend = () => {
        onChange(prev => {
          const alreadyHasCover = prev.some(p => p.isCover)
          return [
            ...prev,
            {
              url: reader.result,
              isCover: !alreadyHasCover, // First photo is default cover
              name: file.name
            }
          ]
        })
      }
      reader.readAsDataURL(file)
    })
  }

  const handleDrag = (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragActive(true)
    } else if (e.type === 'dragleave') {
      setIsDragActive(false)
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragActive(false)
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFiles(e.dataTransfer.files)
    }
  }

  const handleFileInputChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      processFiles(e.target.files)
    }
  }

  const removePhoto = (index) => {
    onChange(prev => {
      const filtered = prev.filter((_, i) => i !== index)
      if (prev[index]?.isCover && filtered.length > 0) {
        filtered[0].isCover = true // Make first remaining photo the cover
      }
      return filtered
    })
  }

  const setAsCover = (index) => {
    onChange(prev => prev.map((p, i) => ({
      ...p,
      isCover: i === index
    })))
  }

  return (
    <div className={styles.uploaderContainer}>
      <div 
        className={`${styles.dropzone} ${isDragActive ? styles.dragActive : ''}`}
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={() => document.getElementById('uploader-file-input').click()}
      >
        <input 
          type="file" 
          id="uploader-file-input"
          multiple 
          accept="image/*" 
          className={styles.fileInput} 
          onChange={handleFileInputChange}
        />
        <div className={styles.dropzoneContent}>
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={styles.uploadIcon}>
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
          <p className={styles.mainPrompt}>Drag & drop photos here or <span className={styles.browseText}>browse</span></p>
          <p className={styles.subPrompt}>Supports JPEG, PNG (Max {maxSizeMb}MB per file, up to {maxFiles} photos)</p>
        </div>
      </div>

      {error && <p className={styles.errorText}>⚠️ {error}</p>}

      {photos.length > 0 && (
        <div className={styles.previewGrid}>
          {photos.map((photo, idx) => (
            <div key={idx} className={`${styles.previewCard} ${photo.isCover ? styles.coverCard : ''}`}>
              <img src={photo.url} alt={photo.name || 'PG Photo'} className={styles.thumbnail} />
              
              {photo.isCover && <span className={styles.coverBadge}>Cover Photo</span>}
              
              <div className={styles.cardOverlay}>
                {!photo.isCover && (
                  <button 
                    type="button" 
                    className={styles.actionBtn}
                    onClick={(e) => { e.stopPropagation(); setAsCover(idx) }}
                  >
                    ⭐ Set Cover
                  </button>
                )}
                <button 
                  type="button" 
                  className={`${styles.actionBtn} ${styles.deleteBtn}`}
                  onClick={(e) => { e.stopPropagation(); removePhoto(idx) }}
                >
                  🗑️ Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
