import { API_BASE_URL } from '../services/apiService'

// Matches a Cloudinary image delivery URL and splits it after "/image/upload/".
const CLOUDINARY_IMAGE = /^(https?:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/i

// A path segment made only of Cloudinary transformation parameters, e.g. "c_crop,x_10,w_500".
const TRANSFORM_PARAM = /^(?:a|ac|af|ar|b|bo|br|c|co|cs|d|dl|dn|dpr|du|e|eo|f|fl|fn|fps|g|h|if|ki|l|o|p|pg|q|r|so|sp|t|u|vc|vs|w|x|y|z)_[^/,]+$/i
const isTransformSegment = (segment) => segment.split(',').every((part) => TRANSFORM_PARAM.test(part))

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
