import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Plus, Layers, Search, X, AlertTriangle } from 'lucide-react'
import { apiService } from '../../../services/apiService'
import { SERVICE_ICON_OPTIONS, getServiceIcon } from '../../../utils/serviceIcons'
import { AdminToast, ConfirmDialog, FormField, ModalForm, Table } from './Form'
import './Manager.css'

const EMPTY_FORM = {
  title: '',
  description: '',
  icon: 'layout',
  tools: '',
  example_project_slug: '',
  order: 1,
  is_visible: true,
}

function formatToolsString(tools) {
  if (Array.isArray(tools)) return tools.join(', ')
  if (typeof tools === 'string') return tools
  return ''
}

function isMissingTableError(error) {
  const code = error?.response?.data?.code || error?.code || ''
  const msg = String(error?.message || '').toLowerCase()
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('could not find the table') ||
    msg.includes('does not exist')
  )
}

export default function ServicesManager() {
  const [services, setServices] = useState([])
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [migrationMissing, setMigrationMissing] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [deleteTargetId, setDeleteTargetId] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [togglingId, setTogglingId] = useState(null)
  const [reordering, setReordering] = useState(false)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [toast, setToast] = useState(null)
  const toastTimer = useRef(null)
  const [formData, setFormData] = useState(EMPTY_FORM)

  const showToast = useCallback((message, type = 'success') => {
    clearTimeout(toastTimer.current)
    setToast({ message, type })
    toastTimer.current = setTimeout(() => setToast(null), 3200)
  }, [])

  const refreshServices = useCallback(async () => {
    try {
      setLoading(true)
      const [servicesRes, projectsRes] = await Promise.allSettled([
        apiService.getServices(),
        apiService.getProjects(),
      ])

      if (servicesRes.status === 'fulfilled') {
        setServices(servicesRes.value.data || [])
        setMigrationMissing(false)
      } else if (isMissingTableError(servicesRes.reason)) {
        setMigrationMissing(true)
        setServices([])
      } else {
        console.error('Failed to load services:', servicesRes.reason)
        showToast('Failed to load services', 'error')
      }

      if (projectsRes.status === 'fulfilled') {
        setProjects(projectsRes.value.data || [])
      }
    } finally {
      setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    let cancelled = false
    const init = async () => {
      try {
        setLoading(true)
        const [servicesRes, projectsRes] = await Promise.allSettled([
          apiService.getServices(),
          apiService.getProjects(),
        ])
        if (cancelled) return

        if (servicesRes.status === 'fulfilled') {
          setServices(servicesRes.value.data || [])
          setMigrationMissing(false)
        } else if (isMissingTableError(servicesRes.reason)) {
          setMigrationMissing(true)
          setServices([])
        } else {
          console.error('Failed to load services:', servicesRes.reason)
          showToast('Failed to load services', 'error')
        }

        if (projectsRes.status === 'fulfilled') {
          setProjects(projectsRes.value.data || [])
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void init()
    return () => {
      cancelled = true
      clearTimeout(toastTimer.current)
    }
  }, [showToast])

  const projectTitleBySlug = useMemo(() => {
    const map = new Map()
    for (const p of projects) {
      if (p?.slug) map.set(p.slug, p.title || p.slug)
    }
    return map
  }, [projects])

  const projectOptions = useMemo(
    () => [
      { value: '', label: 'None (no linked example)' },
      ...projects
        .filter((p) => p?.slug)
        .map((p) => ({
          value: p.slug,
          label: `${p.title}${p.is_published ? '' : ' (Draft)'}`,
        })),
    ],
    [projects]
  )

  const iconOptions = useMemo(
    () => SERVICE_ICON_OPTIONS.map(({ value, label }) => ({ value, label })),
    []
  )

  const handleAdd = () => {
    setFormData({
      ...EMPTY_FORM,
      order: services.length === 0 ? 1 : Math.max(...services.map((s) => s.order ?? 0)) + 1,
    })
    setEditingId(null)
    setShowForm(true)
  }

  const handleEdit = (service) => {
    setFormData({
      title: service.title || '',
      description: service.description || '',
      icon: service.icon || 'layout',
      tools: formatToolsString(service.tools),
      example_project_slug: service.example_project_slug || '',
      order: service.order ?? 0,
      is_visible: service.is_visible !== false,
    })
    setEditingId(service.id)
    setShowForm(true)
  }

  const confirmDelete = async () => {
    if (!deleteTargetId) return
    setDeleting(true)
    try {
      await apiService.deleteService(deleteTargetId)
      setServices((prev) => prev.filter((s) => s.id !== deleteTargetId))
      setDeleteTargetId(null)
      showToast('Service deleted')
    } catch (error) {
      console.error('Failed to delete service:', error)
      showToast('Failed to delete service', 'error')
    } finally {
      setDeleting(false)
    }
  }

  const handleToggleVisible = async (service) => {
    if (togglingId === service.id) return
    const nextVal = !(service.is_visible !== false)
    setTogglingId(service.id)
    setServices((prev) =>
      prev.map((s) => (s.id === service.id ? { ...s, is_visible: nextVal } : s))
    )
    try {
      await apiService.updateService(service.id, { is_visible: nextVal })
      showToast(nextVal ? 'Service shown on portfolio' : 'Service hidden from portfolio')
    } catch (error) {
      console.error('Failed to toggle service visibility:', error)
      setServices((prev) =>
        prev.map((s) => (s.id === service.id ? { ...s, is_visible: !nextVal } : s))
      )
      showToast('Failed to update visibility', 'error')
    } finally {
      setTogglingId(null)
    }
  }

  const handleMove = async (service, direction) => {
    if (reordering) return
    const idx = services.findIndex((s) => s.id === service.id)
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1
    if (idx === -1 || swapIdx < 0 || swapIdx >= services.length) return

    const target = services[swapIdx]
    const orderA = service.order ?? idx
    const orderB = target.order ?? swapIdx
    const nextOrderA = orderA === orderB ? swapIdx + 1 : orderB
    const nextOrderB = orderA === orderB ? idx + 1 : orderA

    const previous = services
    const reordered = [...services]
    reordered[idx] = { ...target, order: nextOrderB }
    reordered[swapIdx] = { ...service, order: nextOrderA }

    setReordering(true)
    setServices(reordered)
    try {
      await Promise.all([
        apiService.updateService(service.id, { order: nextOrderA }),
        apiService.updateService(target.id, { order: nextOrderB }),
      ])
      showToast('Display order updated')
    } catch (error) {
      console.error('Failed to reorder services:', error)
      setServices(previous)
      showToast('Failed to update order', 'error')
    } finally {
      setReordering(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting) return
    setSubmitting(true)
    try {
      const targetOrder = Number(formData.order) || 0
      const toShift = services
        .filter((s) => (s.order ?? 0) >= targetOrder && s.id !== editingId)
        .sort((a, b) => (b.order ?? 0) - (a.order ?? 0))
      for (const s of toShift) {
        await apiService.updateService(s.id, { order: (s.order ?? 0) + 1 })
      }

      const payload = {
        title: formData.title,
        description: formData.description,
        icon: formData.icon || 'layout',
        tools: formData.tools,
        example_project_slug: formData.example_project_slug || null,
        order: targetOrder,
        is_visible: Boolean(formData.is_visible),
      }

      if (editingId) {
        await apiService.updateService(editingId, payload)
        showToast('Service updated')
      } else {
        await apiService.createService(payload)
        showToast('Service added')
      }

      setShowForm(false)
      await refreshServices()
    } catch (error) {
      console.error('Failed to save service:', error)
      showToast('Failed to save service', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const filteredServices = useMemo(() => {
    const q = search.trim().toLowerCase()
    return services.filter((s) => {
      const visible = s.is_visible !== false
      if (filter === 'visible' && !visible) return false
      if (filter === 'hidden' && visible) return false
      if (!q) return true
      const toolsStr = formatToolsString(s.tools).toLowerCase()
      return (
        (s.title || '').toLowerCase().includes(q) ||
        (s.description || '').toLowerCase().includes(q) ||
        toolsStr.includes(q)
      )
    })
  }, [services, search, filter])

  const canReorder = !search.trim() && filter === 'all' && services.length > 1
  const visibleCount = services.filter((s) => s.is_visible !== false).length

  const columns = [
    {
      key: 'title',
      label: 'Service',
      render: (val, row) => {
        const Icon = getServiceIcon(row.icon)
        return (
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
            <span
              style={{
                width: 30,
                height: 30,
                borderRadius: 8,
                background: 'var(--admin-accent-soft, #eef2ff)',
                color: 'var(--admin-accent, #6366f1)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                marginTop: 1,
              }}
              aria-hidden="true"
            >
              <Icon size={15} />
            </span>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 600, color: 'var(--admin-text, #111827)' }}>{val}</div>
              {row.description && (
                <div
                  style={{
                    fontSize: 12.5,
                    color: 'var(--admin-text-muted, #6b7280)',
                    marginTop: 2,
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {row.description}
                </div>
              )}
            </div>
          </div>
        )
      },
    },
    {
      key: 'tools',
      label: 'Tools',
      render: (val) => {
        const list = Array.isArray(val) ? val : []
        if (!list.length) return <span className="muted-dash">—</span>
        return (
          <span style={{ fontSize: 12.5, color: 'var(--admin-text-muted, #4b5563)' }}>
            {list.join(' · ')}
          </span>
        )
      },
    },
    {
      key: 'example_project_slug',
      label: 'Example Project',
      render: (slug) => {
        if (!slug) return <span className="muted-dash">—</span>
        const title = projectTitleBySlug.get(slug)
        return (
          <span style={{ fontSize: 12.5, color: 'var(--admin-text, #1f2937)' }}>
            {title || slug}
          </span>
        )
      },
    },
    {
      key: 'is_visible',
      label: 'Status',
      render: (val, row) => {
        const isVisible = val !== false
        return (
          <button
            type="button"
            className={`badge badge-toggle ${isVisible ? 'badge-success' : 'badge-neutral'}`}
            onClick={() => handleToggleVisible(row)}
            disabled={togglingId === row.id}
            title={isVisible ? 'Click to hide from portfolio' : 'Click to show on portfolio'}
          >
            {isVisible ? 'Visible' : 'Hidden'}
          </button>
        )
      },
    },
  ]

  const deleteTarget = services.find((s) => s.id === deleteTargetId)

  return (
    <div className="manager-container">
      {migrationMissing && (
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 12,
            padding: '14px 16px',
            marginBottom: 16,
            borderRadius: 10,
            border: '1px solid #f59e0b',
            background: '#fffbeb',
            color: '#92400e',
            fontSize: 13.5,
            lineHeight: 1.5,
          }}
          role="alert"
        >
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Database table not created yet.</strong> Run{' '}
            <code>supabase/migrations/20261210_add_services.sql</code> in your Supabase SQL Editor
            to enable Admin-managed Services, then refresh this page. Until then, the public
            portfolio displays the built-in default services.
          </div>
        </div>
      )}

      <div className="manager-toolbar">
        <div className="toolbar-search">
          <Search size={15} className="toolbar-search-icon" aria-hidden="true" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search services or tools…"
            aria-label="Search services"
          />
          {search && (
            <button
              type="button"
              className="toolbar-search-clear"
              onClick={() => setSearch('')}
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="toolbar-filters" role="group" aria-label="Filter services">
          {[
            { id: 'all',     label: `All (${services.length})` },
            { id: 'visible', label: `Visible (${visibleCount})` },
            { id: 'hidden',  label: `Hidden (${services.length - visibleCount})` },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`toolbar-pill${filter === opt.id ? ' active' : ''}`}
              onClick={() => setFilter(opt.id)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="toolbar-right">
          <span className="toolbar-count">
            {filteredServices.length} {filteredServices.length === 1 ? 'service' : 'services'}
          </span>
          <button
            type="button"
            className="btn-primary"
            onClick={handleAdd}
            disabled={migrationMissing}
          >
            <Plus size={16} /> Add Service
          </button>
        </div>
      </div>

      <Table
        columns={columns}
        data={filteredServices}
        onEdit={handleEdit}
        onDelete={(id) => setDeleteTargetId(id)}
        onMoveUp={canReorder ? (row) => handleMove(row, 'up') : undefined}
        onMoveDown={canReorder ? (row) => handleMove(row, 'down') : undefined}
        reordering={reordering}
        loading={loading}
        emptyIcon={Layers}
        emptyText={search || filter !== 'all' ? 'No matching services' : 'No services yet'}
        emptyDescription={
          search || filter !== 'all'
            ? 'Try clearing your search or switching the visibility filter.'
            : 'Add the services you offer so visitors know how you can help—and the Contact form dropdown updates automatically.'
        }
        emptyAction={
          !search && filter === 'all' && !migrationMissing ? (
            <button type="button" className="btn-primary" onClick={handleAdd}>
              <Plus size={16} /> Add First Service
            </button>
          ) : null
        }
      />

      {showForm && (
        <ModalForm
          title={editingId ? 'Edit Service' : 'Add Service'}
          onSubmit={handleSubmit}
          onClose={() => setShowForm(false)}
          submitting={submitting}
        >
          <FormField
            label="Service Title"
            name="title"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            placeholder="e.g. Custom Software Systems"
            required
            autoFocus
          />

          <FormField
            label="Description"
            name="description"
            type="textarea"
            rows={3}
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="Briefly explain what you build or solve for clients…"
            required
          />

          <div className="form-row">
            <FormField
              label="Icon"
              name="icon"
              type="select"
              value={formData.icon}
              onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
              options={iconOptions}
            />

            <FormField
              label="Display Order"
              name="order"
              type="number"
              min={0}
              value={formData.order}
              onChange={(e) => setFormData({ ...formData, order: Number(e.target.value) })}
            />
          </div>

          <FormField
            label="Tools / Stack (comma-separated)"
            name="tools"
            value={formData.tools}
            onChange={(e) => setFormData({ ...formData, tools: e.target.value })}
            placeholder="e.g. Python, Playwright, n8n, APIs & Webhooks"
          />

          <FormField
            label="Linked Example Project (optional)"
            name="example_project_slug"
            type="select"
            value={formData.example_project_slug}
            onChange={(e) => setFormData({ ...formData, example_project_slug: e.target.value })}
            options={projectOptions}
          />

          <div className="form-checkbox-row">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={formData.is_visible}
                onChange={(e) => setFormData({ ...formData, is_visible: e.target.checked })}
              />
              <span>Visible on public portfolio (also appears in Contact form inquiry options)</span>
            </label>
          </div>
        </ModalForm>
      )}

      <ConfirmDialog
        open={Boolean(deleteTargetId)}
        title="Delete service?"
        message={
          deleteTarget
            ? `Remove "${deleteTarget.title}" from your portfolio? This cannot be undone.`
            : 'Remove this service from your portfolio?'
        }
        confirmText="Delete"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTargetId(null)}
      />

      <AdminToast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  )
}
