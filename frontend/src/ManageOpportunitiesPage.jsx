import { useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  ArrowUpRight,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  ExternalLink,
  MapPin,
  Pencil,
  Plus,
  Search,
  Save,
  Trash2,
  Users,
  X,
} from 'lucide-react'
import './ManageOpportunitiesPage.css'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/$/, '')

const CATEGORIES = [
  'Incubator Programme',
  'Mentorship',
  'Advisory',
  'Investor',
  'Grant',
  'Hackathon',
  'Corporate Collaboration',
  'Other',
]

const EMPTY_FORM = {
  category: 'Incubator Programme',
  title: '',
  description: '',
  domain: '',
  location: '',
  funding_support: '',
  funding_amount: '',
  eligibility: '',
  duration: '',
  application_deadline: '',
  website_url: '',
}

function errorText(payload) {
  if (Array.isArray(payload?.detail)) return payload.detail.map((item) => item.msg || 'Invalid input').join(', ')
  return payload?.detail || payload?.message || 'Something went wrong. Please try again.'
}

async function apiRequest(token, path, options = {}) {
  const response = await fetch(API_BASE_URL + path, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      Authorization: 'Bearer ' + token,
      ...(options.headers || {}),
    },
  })
  if (response.status === 204) return null
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(errorText(payload))
  return payload
}

function formatDate(value) {
  if (!value) return 'No deadline'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export default function ManageOpportunitiesPage({ token, user }) {
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [reloadCount, setReloadCount] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)

  async function loadRecords() {
    setLoading(true)
    setLoadFailed(false)
    setError('')
    try {
      const data = await apiRequest(token, '/api/opportunities/mine')
      setRecords(data)
    } catch (loadError) {
      setError(loadError.message || 'Unable to load your opportunities.')
      setLoadFailed(true)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadRecords()
  }, [token, reloadCount])

  const filteredRecords = useMemo(() => records.filter((record) => {
    const matchesSearch = !search.trim() || [
      record.title, record.category, record.domain, record.location,
    ].filter(Boolean).some((value) => value.toLowerCase().includes(search.trim().toLowerCase()))
    const matchesStatus = statusFilter === 'All' || record.status === statusFilter
    return matchesSearch && matchesStatus
  }), [records, search, statusFilter])

  function openNewForm() {
    setEditingId(null)
    setForm({ ...EMPTY_FORM, location: user?.organisation_location || '' })
    setShowForm(true)
    setError('')
  }

  function openEditForm(record) {
    setEditingId(record.id)
    setForm({
      category: record.category || 'Incubator Programme',
      title: record.title || '',
      description: record.description || '',
      domain: record.domain || '',
      location: record.location || '',
      funding_support: record.funding_support || '',
      funding_amount: record.funding_amount || '',
      eligibility: record.eligibility || '',
      duration: record.duration || '',
      application_deadline: record.application_deadline || '',
      website_url: record.website_url || '',
    })
    setShowForm(true)
    setError('')
  }

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
    setError('')
  }

  async function saveRecord(event, status) {
    event.preventDefault()
    if (form.title.trim().length < 3 || form.description.trim().length < 20) {
      setError('Enter a title and a description with at least 20 characters.')
      return
    }
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      const payload = {
        ...form,
        title: form.title.trim(),
        description: form.description.trim(),
        domain: form.domain.trim() || null,
        location: form.location.trim() || null,
        funding_support: form.funding_support.trim() || null,
        funding_amount: form.funding_amount.trim() || null,
        eligibility: form.eligibility.trim() || null,
        duration: form.duration.trim() || null,
        application_deadline: form.application_deadline || null,
        website_url: form.website_url.trim() || null,
      }
      const record = editingId
        ? await apiRequest(token, '/api/opportunities/' + editingId, { method: 'PUT', body: JSON.stringify(payload) })
        : await apiRequest(token, '/api/opportunities/', { method: 'POST', body: JSON.stringify({ ...payload, status }) })
      setRecords((current) => [record, ...current.filter((item) => item.id !== record.id)])
      setShowForm(false)
      setEditingId(null)
      const discoveryName = form.category === 'Incubator Programme' ? 'Incubator Discovery' : 'Opportunity Discovery'
      setSuccess(status === 'Published' && !editingId ? `Opportunity published and visible in ${discoveryName}.` : 'Opportunity saved.')
    } catch (saveError) {
      setError(saveError.message || 'Unable to save this opportunity.')
    } finally {
      setSaving(false)
    }
  }

  async function changeStatus(record, nextStatus) {
    setError('')
    setSuccess('')
    try {
      const updated = await apiRequest(token, '/api/opportunities/' + record.id + '/status', {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      })
      setRecords((current) => current.map((item) => item.id === updated.id ? updated : item))
      const discoveryName = record.category === 'Incubator Programme' ? 'Incubator Discovery' : 'Opportunity Discovery'
      setSuccess(nextStatus === 'Published' ? `Opportunity published. Founders can now see it in ${discoveryName}.` : nextStatus === 'Closed' ? 'Opportunity closed.' : 'Opportunity moved to draft.')
    } catch (statusError) {
      setError(statusError.message || 'Unable to update this opportunity.')
    }
  }

  async function deleteRecord(record) {
    if (!window.confirm('Delete this opportunity?')) return
    setError('')
    try {
      await apiRequest(token, '/api/opportunities/' + record.id, { method: 'DELETE' })
      setRecords((current) => current.filter((item) => item.id !== record.id))
      setSuccess('Opportunity deleted.')
    } catch (deleteError) {
      setError(deleteError.message || 'Unable to delete this opportunity.')
    }
  }

  const publishedCount = records.filter((item) => item.status === 'Published').length
  const activeApplications = records.reduce((total, item) => total + (item.application_count || 0), 0)

  return (
    <main className="manage-opportunities-page">
      <div className="manage-opportunities-heading">
        <div>
          <span className="application-eyebrow"><Building2 size={14} /> ORGANISATION WORKSPACE</span>
          <h1>Manage Opportunities</h1>
          <p>Create and publish opportunities for startups across the platform.</p>
          <span className="manage-organisation-name">{user?.organisation_name || 'Organisation account'}</span>
        </div>
        <button type="button" className="application-button primary" onClick={openNewForm}><Plus size={16} /> Add opportunity</button>
      </div>

      {error && !loadFailed && <div className="application-error" role="alert"><AlertCircle size={16} /> {error}</div>}
      {success && <div className="application-success" role="status"><CheckCircle2 size={16} /> {success}</div>}

      <section className="manage-opportunity-stats">
        <article><span><Building2 size={17} /></span><strong>{records.length}</strong><small>Total opportunities</small></article>
        <article><span><CheckCircle2 size={17} /></span><strong>{publishedCount}</strong><small>Published and visible</small></article>
        <article><span><Users size={17} /></span><strong>{activeApplications}</strong><small>Active applications</small></article>
      </section>

      {showForm && (
        <section className="application-panel manage-opportunity-editor">
          <div className="application-panel-heading">
            <div>
              <span className="application-eyebrow">{editingId ? 'EDIT LISTING' : 'NEW LISTING'}</span>
              <h2>{editingId ? 'Update opportunity' : 'Create an opportunity'}</h2>
              <p>Published listings appear in Incubator Discovery for programmes, or Opportunity Discovery for all other categories.</p>
            </div>
            <button type="button" className="application-icon-button" aria-label="Close form" onClick={() => setShowForm(false)}><X size={18} /></button>
          </div>
          <form onSubmit={(event) => saveRecord(event, 'Draft')}>
            <div className="manage-opportunity-form-grid">
              <label><span>Opportunity category <b>*</b></span><select value={form.category} onChange={(event) => updateField('category', event.target.value)}>{CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select></label>
              <label><span>Title / programme name <b>*</b></span><input required minLength={3} maxLength={255} value={form.title} onChange={(event) => updateField('title', event.target.value)} placeholder="e.g. Startup Incubation Cohort 2027" /></label>
              <label className="manage-opportunity-wide"><span>Description <b>*</b></span><textarea required minLength={20} maxLength={10000} rows={4} value={form.description} onChange={(event) => updateField('description', event.target.value)} placeholder="Describe the opportunity, support offered and what startups can expect." /></label>
              <label><span>Domain / industry</span><input value={form.domain} onChange={(event) => updateField('domain', event.target.value)} placeholder="e.g. AI, HealthTech, Agriculture" /></label>
              <label><span>Location</span><input value={form.location} onChange={(event) => updateField('location', event.target.value)} placeholder="City, state or online" /></label>
              <label><span>Support offered</span><input value={form.funding_support} onChange={(event) => updateField('funding_support', event.target.value)} placeholder="Mentoring, funding, workspace…" /></label>
              <label><span>Funding / grant amount</span><input value={form.funding_amount} onChange={(event) => updateField('funding_amount', event.target.value)} placeholder="e.g. Up to ₹10 lakh / Equity" /></label>
              <label><span>Duration</span><input value={form.duration} onChange={(event) => updateField('duration', event.target.value)} placeholder="e.g. 6 months" /></label>
              <label><span>Application deadline</span><input type="date" value={form.application_deadline} onChange={(event) => updateField('application_deadline', event.target.value)} /></label>
              <label className="manage-opportunity-wide"><span>Eligibility</span><textarea rows={3} maxLength={5000} value={form.eligibility} onChange={(event) => updateField('eligibility', event.target.value)} placeholder="Who can apply? Mention stage, sector or location requirements." /></label>
              <label className="manage-opportunity-wide"><span>Official application / information link</span><input type="url" value={form.website_url} onChange={(event) => updateField('website_url', event.target.value)} placeholder="https://..." /></label>
            </div>
            <div className="manage-opportunity-form-actions">
              <button type="button" className="application-button secondary" onClick={() => setShowForm(false)}>Cancel</button>
              <button type="submit" className="application-button secondary" disabled={saving}><Save size={14} /> {saving ? 'Saving…' : 'Save as draft'}</button>
              {!editingId && <button type="button" className="application-button primary" disabled={saving} onClick={(event) => saveRecord(event, 'Published')}><ArrowUpRight size={14} /> {saving ? 'Publishing…' : 'Publish opportunity'}</button>}
              {editingId && <button type="submit" className="application-button primary" disabled={saving}><Save size={14} /> {saving ? 'Saving…' : 'Save changes'}</button>}
            </div>
          </form>
        </section>
      )}

      <section className="application-panel manage-opportunity-list">
        <div className="application-panel-heading">
          <div><span className="application-eyebrow">YOUR LISTINGS</span><h2>Published and draft opportunities</h2><p>Published listings are visible to founder accounts.</p></div>
          <span className="application-count">{records.length} listings</span>
        </div>
        <div className="manage-opportunity-filters">
          <label className="application-search"><Search size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search your listings" /></label>
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter by status"><option>All</option><option>Draft</option><option>Published</option><option>Closed</option></select>
        </div>
        {loading ? <div className="application-loading">Loading your opportunities…</div> : loadFailed ? (
          <div className="application-empty-state" role="alert">
            <span className="application-empty-icon"><AlertCircle size={23} /></span>
            <h3>Could not load your listings</h3>
            <p>{error || 'Check your connection and try again.'}</p>
            <button type="button" className="application-button secondary" onClick={() => setReloadCount((count) => count + 1)}>Try again</button>
          </div>
        ) : filteredRecords.length ? (
          <div className="manage-opportunity-records">
            {filteredRecords.map((record) => (
              <article className="manage-opportunity-record" key={record.id}>
                <div className="manage-opportunity-record-main">
                  <span className="manage-opportunity-category">{record.category}</span>
                  <span className={'manage-opportunity-status status-' + record.status.toLowerCase()}>{record.status}</span>
                  <h3>{record.title}</h3>
                  <p>{record.description}</p>
                  <div className="manage-opportunity-metadata">
                    {record.location && <span><MapPin size={13} /> {record.location}</span>}
                    {record.domain && <span><Building2 size={13} /> {record.domain}</span>}
                    <span><CalendarDays size={13} /> Deadline: {formatDate(record.application_deadline)}</span>
                    <span><Users size={13} /> {record.application_count || 0} active applications</span>
                  </div>
                </div>
                <div className="manage-opportunity-record-actions">
                  {record.website_url && <a href={record.website_url} target="_blank" rel="noreferrer" className="application-button secondary"><ExternalLink size={13} /> Official link</a>}
                  {record.status !== 'Closed' && <button type="button" className="application-button secondary" onClick={() => openEditForm(record)}><Pencil size={13} /> Edit</button>}
                  {record.status === 'Draft' && <button type="button" className="application-button primary" onClick={() => changeStatus(record, 'Published')}><ArrowUpRight size={14} /> Publish</button>}
                  {record.status === 'Published' && <button type="button" className="application-button secondary" onClick={() => changeStatus(record, 'Closed')}><Clock3 size={14} /> Close</button>}
                  {record.status === 'Closed' && <button type="button" className="application-button secondary" onClick={() => changeStatus(record, 'Draft')}>Reopen as draft</button>}
                  {record.application_count === 0 && <button type="button" className="application-button danger-outline" onClick={() => deleteRecord(record)}><Trash2 size={13} /> Delete</button>}
                </div>
              </article>
            ))}
          </div>
        ) : records.length ? (
          <div className="application-empty-state">
            <span className="application-empty-icon"><Search size={23} /></span>
            <h3>No matching listings</h3>
            <p>Try another search term or change the status filter.</p>
            <button type="button" className="application-button secondary" onClick={() => { setSearch(''); setStatusFilter('All') }}>Clear filters</button>
          </div>
        ) : (
          <div className="application-empty-state">
            <span className="application-empty-icon"><Building2 size={23} /></span>
            <h3>No opportunities yet</h3>
            <p>Create your first listing. Incubator programmes appear in Incubator Discovery; all other categories appear in Opportunity Discovery.</p>
          </div>
        )}
      </section>
    </main>
  )
}
