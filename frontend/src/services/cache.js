const store = new Map()
const listeners = new Set()
const seenEventIds = new Set()

const CHANNEL_NAME = 'portfolio-cache-sync'
const STORAGE_KEY = '__portfolio_cache_sync__'
const TAB_ID = typeof Math !== 'undefined' ? Math.random().toString(36).slice(2, 10) : 'tab'
let eventSeq = 0

function notifyListeners(keys, source) {
  listeners.forEach((fn) => {
    try {
      fn({ keys, source })
    } catch {
      // ignore subscriber errors
    }
  })
}

function handleRemoteEvent(payload) {
  if (!payload || payload.sender === TAB_ID || !payload.id || seenEventIds.has(payload.id)) {
    return
  }
  seenEventIds.add(payload.id)
  if (seenEventIds.size > 30) {
    const first = seenEventIds.values().next().value
    if (first) seenEventIds.delete(first)
  }

  const keys = payload.keys === null ? null : (Array.isArray(payload.keys) ? payload.keys : null)
  if (keys === null) {
    store.clear()
  } else {
    keys.forEach((k) => store.delete(k))
  }
  notifyListeners(keys, 'remote')
}

let channel = null
if (typeof window !== 'undefined') {
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      channel = new BroadcastChannel(CHANNEL_NAME)
      channel.onmessage = (e) => handleRemoteEvent(e?.data)
    } catch {
      channel = null
    }
  }

  window.addEventListener('storage', (e) => {
    if (e.key !== STORAGE_KEY || !e.newValue) return
    try {
      handleRemoteEvent(JSON.parse(e.newValue))
    } catch {
      // ignore malformed storage payload
    }
  })
}

function broadcastInvalidation(keys) {
  if (typeof window === 'undefined') return
  const payload = {
    id: `${TAB_ID}-${Date.now()}-${++eventSeq}`,
    sender: TAB_ID,
    keys,
    ts: Date.now(),
  }
  if (channel) {
    try {
      channel.postMessage(payload)
    } catch {
      // ignore closed channel errors
    }
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
  } catch {
    // ignore storage quota / private mode errors
  }
}

export const cache = {
  get(key) {
    const entry = store.get(key)
    if (!entry) return null
    if (Date.now() > entry.expiresAt) {
      store.delete(key)
      return null
    }
    return entry.data
  },

  set(key, data, ttlMs) {
    store.set(key, { data, expiresAt: Date.now() + ttlMs })
  },

  has(key) {
    const entry = store.get(key)
    if (!entry) return false
    if (Date.now() > entry.expiresAt) {
      store.delete(key)
      return false
    }
    return true
  },

  invalidate(key) {
    store.delete(key)
    notifyListeners([key], 'local')
    broadcastInvalidation([key])
  },

  invalidateKeys(keys) {
    const list = Array.isArray(keys) ? keys.filter(Boolean) : []
    if (list.length === 0) return
    list.forEach((k) => store.delete(k))
    notifyListeners(list, 'local')
    broadcastInvalidation(list)
  },

  invalidateAll() {
    store.clear()
    notifyListeners(null, 'local')
    broadcastInvalidation(null)
  },

  subscribe(listener) {
    if (typeof listener !== 'function') return () => {}
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
}

// Cache key builders
export const CACHE_KEYS = {
  portfolio: 'portfolio:all',
  project: (slug) => `project:${String(slug)}`,
}

// TTL values
export const CACHE_TTL = {
  portfolio: 5 * 60 * 1000,   // 5 minutes
  project: 10 * 60 * 1000,    // 10 minutes
}
