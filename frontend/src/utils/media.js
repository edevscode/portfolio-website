import { API_BASE_URL } from '../services/apiService'

// Matches a Cloudinary image, raw, or video delivery URL and splits it after "/upload/".
const CLOUDINARY_IMAGE = /^(https?:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/i
const CLOUDINARY_RAW = /^(https?:\/\/res\.cloudinary\.com\/[^/]+\/raw\/upload\/)(.+)$/i
const CLOUDINARY_VIDEO = /^(https?:\/\/res\.cloudinary\.com\/[^/]+\/video\/upload\/)(.+)$/i
const VIDEO_EXT = /\.(?:mp4|webm|mov|mkv|avi|m4v|ogv)(?=$|\?)/i
const NON_WEB_VIDEO_EXT = /\.(?:mov|mkv|avi|m4v|ogv)(?=$|\?)/i

// A path segment made only of Cloudinary transformation parameters, e.g. "c_crop,x_10,w_500".
const TRANSFORM_PARAM = /^(?:a|ac|af|ar|b|bo|br|c|co|cs|d|dl|dn|dpr|du|e|eo|f|fl|fn|fps|g|h|if|ki|l|o|p|pg|q|r|so|sp|t|u|vc|vs|w|x|y|z)_[^/,]+$/i
const isTransformSegment = (segment) => segment.split(',').every((part) => TRANSFORM_PARAM.test(part))

// Shared responsive presets so hover/idle preloads hit the exact same srcSet candidate
// rendered by ProjectDetailsViewer.
export const PROJECT_COVER_WIDTHS = [640, 960, 1280, 1600]
export const PROJECT_COVER_SIZES = '(max-width: 768px) 100vw, 960px'
export const LIGHTBOX_WIDTHS = [1200, 1600, 2000]
export const LIGHTBOX_SIZES = '96vw'

const preloadedImages = new Set()

function shouldSkipPreload() {
  if (typeof window === 'undefined' || typeof Image === 'undefined') return true
  const conn = typeof navigator !== 'undefined' ? navigator.connection : null
  if (conn?.saveData) return true
  if (conn?.effectiveType === 'slow-2g' || conn?.effectiveType === '2g') return true
  return false
}

/** Turns a stored media path into an absolute URL. */
export function resolveMediaUrl(url) {
  if (!url || typeof url !== 'string') return ''
  if (/^https?:\/\//i.test(url)) return url
  try {
    return `${new URL(API_BASE_URL).origin}${url.startsWith('/') ? '' : '/'}${url}`
  } catch {
    return url
  }
}

function buildTransform({ width, height, crop = 'limit', gravity, page }) {
  const sizing = []
  if (page) sizing.push(`pg_${page}`)
  if (width || height) {
    sizing.push(`c_${crop}`)
    if (gravity) sizing.push(`g_${gravity}`)
    if (width) sizing.push(`w_${Math.round(width)}`)
    if (height) sizing.push(`h_${Math.round(height)}`)
  }
  return [sizing.join(','), 'f_auto,q_auto'].filter(Boolean).join('/')
}

// Adds a transformation after any transformations already stored in the URL
// (e.g. a saved crop), so those still apply first.
function insertTransform(rest, transform) {
  const segments = rest.split('/')
  let i = 0
  while (i < segments.length - 1 && !/^v\d+$/.test(segments[i]) && isTransformSegment(segments[i])) i++
  segments.splice(i, 0, transform)
  return segments.join('/')
}

/**
 * Serves a Cloudinary image resized for display, in the best format and quality
 * the browser supports. Non-Cloudinary URLs and PDFs are returned unchanged.
 */
export function cloudinaryImage(url, options = {}) {
  const abs = resolveMediaUrl(url)
  const match = abs.match(CLOUDINARY_IMAGE)
  if (!match || /\.pdf(?:$|\?)/i.test(abs)) return abs
  return match[1] + insertTransform(match[2], buildTransform(options))
}

/** A srcset of Cloudinary renditions at the given widths, or undefined when not on Cloudinary. */
export function cloudinarySrcSet(url, widths, options = {}) {
  const abs = resolveMediaUrl(url)
  if (!CLOUDINARY_IMAGE.test(abs) || /\.pdf(?:$|\?)/i.test(abs)) return undefined
  return widths.map((w) => `${cloudinaryImage(abs, { ...options, width: w })} ${w}w`).join(', ')
}

/**
 * Page 1 of a PDF stored on Cloudinary as an image, for previews.
 * Returns '' when the file is not a PDF on Cloudinary's image delivery.
 */
export function cloudinaryPdfPreview(url, { width = 480, height } = {}) {
  const abs = resolveMediaUrl(url)
  const match = abs.match(CLOUDINARY_IMAGE)
  if (!match || !/\.pdf(?:$|\?)/i.test(abs)) return ''
  const rest = match[2].replace(/\.pdf(?=$|\?)/i, '.jpg')
  const crop = height ? 'fill' : 'limit'
  return match[1] + insertTransform(rest, buildTransform({ width, height, crop, gravity: height ? 'north' : undefined, page: 1 }))
}

/**
 * Adds Cloudinary's `fl_attachment` flag so cross-origin PDFs/docs trigger a
 * real file download with a clean filename instead of navigating the tab away.
 * Returns '' for non-Cloudinary URLs.
 */
export function cloudinaryAttachmentUrl(url, fileName = '') {
  const abs = resolveMediaUrl(url)
  const imgMatch = abs.match(CLOUDINARY_IMAGE)
  if (imgMatch) {
    const safeName = String(fileName || '')
      .replace(/\.[^.]+$/, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 80)
    const flag = safeName ? `fl_attachment:${safeName}` : 'fl_attachment'
    return imgMatch[1] + insertTransform(imgMatch[2], flag)
  }
  const rawMatch = abs.match(CLOUDINARY_RAW)
  if (rawMatch) {
    return rawMatch[1] + insertTransform(rawMatch[2], 'fl_attachment')
  }
  return ''
}

/**
 * Serves a Cloudinary video compressed and capped to a sensible display width
 * using automatic codec and format selection. Non-Cloudinary URLs are returned unchanged.
 */
export function cloudinaryVideo(url, { width = 1280, quality = 'auto:good' } = {}) {
  const abs = resolveMediaUrl(url)
  const match = abs.match(CLOUDINARY_VIDEO)
  if (!match) return abs
  const parts = []
  if (width) parts.push(`c_limit,w_${Math.round(width)}`)
  parts.push(`vc_auto,f_auto,q_${quality}`)
  const rest = match[2].replace(NON_WEB_VIDEO_EXT, '.mp4')
  return match[1] + insertTransform(rest, parts.join(','))
}

/**
 * Extracts a lightweight JPEG poster frame from a Cloudinary video using
 * automatic interesting-frame selection (`so_auto`). Returns '' for non-Cloudinary URLs.
 */
export function cloudinaryVideoPoster(url, { width = 960, height, crop } = {}) {
  const abs = resolveMediaUrl(url)
  const match = abs.match(CLOUDINARY_VIDEO)
  if (!match) return ''
  const parts = ['so_auto']
  if (width || height) {
    parts.push(`c_${crop || (height ? 'fill' : 'limit')}`)
    if (width) parts.push(`w_${Math.round(width)}`)
    if (height) parts.push(`h_${Math.round(height)}`)
  }
  parts.push('f_auto,q_auto')
  const rest = VIDEO_EXT.test(match[2])
    ? match[2].replace(VIDEO_EXT, '.jpg')
    : match[2].replace(/(?=$|\?)/, '.jpg')
  return match[1] + insertTransform(rest, parts.join(','))
}

/**
 * Resolves the best visual preview for a project card, switcher, or admin row:
 * 1) Explicit thumbnail image
 * 2) First gallery screenshot
 * 3) Auto-generated Cloudinary video poster frame (or raw video fallback)
 */
export function getProjectPreviewMedia(project, { width = 720, height, crop, widths } = {}) {
  if (!project) return { type: 'none', src: '', rawUrl: '', isVideoPoster: false }

  const thumb = resolveMediaUrl(project.thumbnail)
  const firstImage = !thumb
    ? resolveMediaUrl(
        (Array.isArray(project.image_items) && project.image_items.length > 0
          ? project.image_items.slice().sort((a, b) => (a.order ?? 0) - (b.order ?? 0))[0]?.image
          : '') ||
        (Array.isArray(project.images) ? project.images[0] : '')
      )
    : ''

  const imageUrl = thumb || firstImage
  if (imageUrl) {
    const opts = { width, height, crop: crop || (height ? 'fill' : 'limit') }
    return {
      type: 'image',
      src: cloudinaryImage(imageUrl, opts),
      srcSet: !height && widths ? cloudinarySrcSet(imageUrl, widths) : undefined,
      rawUrl: imageUrl,
      isVideoPoster: false,
    }
  }

  const firstVideo = resolveMediaUrl(
    Array.isArray(project.video_items) && project.video_items.length > 0
      ? project.video_items.slice().sort((a, b) => (a.order ?? 0) - (b.order ?? 0))[0]?.video
      : ''
  )
  if (firstVideo) {
    const poster = cloudinaryVideoPoster(firstVideo, { width, height, crop })
    if (poster) {
      return {
        type: 'image',
        src: poster,
        srcSet: undefined,
        rawUrl: firstVideo,
        isVideoPoster: true,
      }
    }
    return {
      type: 'video',
      src: firstVideo,
      srcSet: undefined,
      rawUrl: firstVideo,
      isVideoPoster: false,
    }
  }

  return { type: 'none', src: '', srcSet: undefined, rawUrl: '', isVideoPoster: false }
}

/**
 * Warms the browser cache for an image (with optional responsive srcSet/sizes)
 * ahead of route transition or lightbox open. Deduplicated and respects Data Saver.
 */
export function preloadImage(url, { srcSet, sizes } = {}) {
  if (!url || shouldSkipPreload()) return
  const key = srcSet ? `${url}|${sizes || ''}` : url
  if (preloadedImages.has(key)) return
  preloadedImages.add(key)

  const img = new Image()
  img.decoding = 'async'
  if (sizes) img.sizes = sizes
  if (srcSet) img.srcset = srcSet
  img.src = url
}

/**
 * Preloads the above-the-fold media for a project detail page (cover, first
 * gallery screenshot, and first video poster) on hover/focus or browser idle.
 */
export function warmProjectMedia(project) {
  if (!project || shouldSkipPreload()) return

  const cover = resolveMediaUrl(project.thumbnail)
  const imageItems = Array.isArray(project.image_items)
    ? project.image_items.slice().sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    : []
  const videoItems = Array.isArray(project.video_items)
    ? project.video_items.slice().sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    : []

  const firstGalleryImg = resolveMediaUrl(
    imageItems[0]?.image || (Array.isArray(project.images) ? project.images[0] : '')
  )

  const primaryStageImg = cover || firstGalleryImg
  if (primaryStageImg) {
    preloadImage(cloudinaryImage(primaryStageImg, { width: 1280 }), {
      srcSet: cloudinarySrcSet(primaryStageImg, PROJECT_COVER_WIDTHS),
      sizes: PROJECT_COVER_SIZES,
    })
  }

  if (firstGalleryImg && firstGalleryImg !== primaryStageImg) {
    preloadImage(cloudinaryImage(firstGalleryImg, { width: 1280 }), {
      srcSet: cloudinarySrcSet(firstGalleryImg, PROJECT_COVER_WIDTHS),
      sizes: PROJECT_COVER_SIZES,
    })
  }

  const firstVideo = resolveMediaUrl(videoItems[0]?.video)
  if (firstVideo) {
    const poster = cloudinaryVideoPoster(firstVideo, { width: 960 })
    if (poster) preloadImage(poster)
  }
}
