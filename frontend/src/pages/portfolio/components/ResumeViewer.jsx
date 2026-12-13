import React, { useEffect, useMemo, useState } from 'react'
import { ensureReadableColor } from '../../../utils/color'
import { cloudinaryAttachmentUrl, cloudinaryPdfPreview } from '../../../utils/media'
import './ResumeViewer.css'

function detectMobilePdfBrowser() {
  if (typeof window === 'undefined') return false
  const coarsePointer = window.matchMedia?.('(pointer: coarse)')?.matches
  const mobileUa = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '')
  return Boolean(coarsePointer || mobileUa)
}

export default function ResumeViewer({ url, fileName = 'Resume', onClose, colors }) {
  const [previewFailed, setPreviewFailed] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const isMobileBrowser = useMemo(() => detectMobilePdfBrowser(), [])

  useEffect(() => {
    if (!url) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [url, onClose])

  const cleanStem = useMemo(() => {
    const cleaned = String(fileName || 'Resume')
      .replace(/\.pdf$/i, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '')
    return cleaned || 'Resume'
  }, [fileName])

  const downloadFilename = `${cleanStem}.pdf`
  const cloudinaryDownloadUrl = useMemo(
    () => (url ? cloudinaryAttachmentUrl(url, cleanStem) : ''),
    [url, cleanStem]
  )
  const mobilePreviewImg = useMemo(
    () => (url && isMobileBrowser ? cloudinaryPdfPreview(url, { width: 1600 }) : ''),
    [url, isMobileBrowser]
  )

  if (!url) return null

  const footerLinkColor = ensureReadableColor(colors?.primary || '#0066cc', '#fcfcfc', '#111827', 4.5)
  const showMobileImage = Boolean(isMobileBrowser && mobilePreviewImg && !previewFailed)
  const iframeSrc = isMobileBrowser
    ? `https://docs.google.com/viewer?url=${encodeURIComponent(url)}&embedded=true`
    : `${url}#toolbar=0&navpanes=0`

  const handleFallbackDownload = async () => {
    if (downloading) return
    setDownloading(true)
    try {
      const response = await fetch(url)
      if (!response.ok) throw new Error('Download failed')
      const blob = await response.blob()
      const objectUrl = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = objectUrl
      link.download = downloadFilename
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
    } catch {
      window.open(url, '_blank', 'noopener,noreferrer')
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div
      className="resume-viewer-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Resume viewer"
      onClick={onClose}
    >
      <div
        className="resume-viewer-container"
        onClick={(e) => e.stopPropagation()}
        style={{ '--accent': footerLinkColor }}
      >
        <div className="resume-viewer-header">
          <h3>Resume / CV</h3>
          <div className="resume-viewer-actions">
            {cloudinaryDownloadUrl ? (
              <a
                href={cloudinaryDownloadUrl}
                download={downloadFilename}
                rel="noopener noreferrer"
                className="resume-download-btn"
                style={{ backgroundColor: 'var(--primary-color)', color: 'var(--theme-on-primary)' }}
              >
                Download PDF
              </a>
            ) : (
              <button
                type="button"
                onClick={handleFallbackDownload}
                disabled={downloading}
                className="resume-download-btn"
                style={{ backgroundColor: 'var(--primary-color)', color: 'var(--theme-on-primary)' }}
              >
                {downloading ? 'Downloading…' : 'Download PDF'}
              </button>
            )}
            <button type="button" className="resume-close-btn" onClick={onClose} aria-label="Close resume viewer">
              &times;
            </button>
          </div>
        </div>
        <div className="resume-viewer-body">
          {showMobileImage ? (
            <div className="resume-mobile-preview">
              <img
                src={mobilePreviewImg}
                alt="Resume preview"
                className="resume-preview-img"
                onError={() => setPreviewFailed(true)}
              />
            </div>
          ) : (
            <iframe
              src={iframeSrc}
              title="Resume Viewer"
              className="resume-iframe"
            />
          )}
        </div>
        <div className="resume-viewer-footer">
          <p>
            {showMobileImage ? 'Want clickable links or full PDF view? ' : 'Trouble viewing? '}
            <a href={url} target="_blank" rel="noopener noreferrer">
              Open in a new tab
            </a>
          </p>
        </div>
      </div>
    </div>
  )
}
