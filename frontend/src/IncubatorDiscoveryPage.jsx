import { useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  ArrowUpRight,
  Bookmark,
  Building2,
  CalendarDays,
  CheckCircle2,
  Compass,
  ExternalLink,
  MapPin,
  Plus,
  Search,
  X,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import './IncubatorDiscoveryPage.css'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/$/, '')

function getErrorMessage(payload) {
  if (Array.isArray(payload?.detail)) return payload.detail.map((item) => item.msg || 'Invalid input').join(', ')
  return payload?.detail || payload?.message || 'Something went wrong. Please try again.'
}

async function request(token, path, options = {}) {
  const response = await fetch(API_BASE_URL + path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + token,
      ...(options.headers || {}),
    },
  })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(getErrorMessage(payload))
  return payload
}

function formatDate(value) {
  if (!value) return 'Deadline not listed'
  return new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

const EMPTY_OPPORTUNITY = {
  incubator_name: '',
  programme_name: '',
  programme_type: 'Incubation',
  location: '',
  programme_url: '',
  application_deadline: '',
}

export default function IncubatorDiscoveryPage({ token }) {
  const navigate = useNavigate()
  const [opportunities, setOpportunities] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(EMPTY_OPPORTUNITY)
  const [saving, setSaving] = useState(false)
  const [startingId, setStartingId] = useState('')

  async function loadOpportunities() {
    setLoading(true)
    setError('')
    try {
      const records = await request(token, '/api/applications/')
      setOpportunities(records.filter((item) => item.status === 'Saved' && item.source === 'discovery'))
    } catch (loadError) {
      setError(loadError.message || 'Unable to load saved programmes.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadOpportunities()
  }, [token])

  const filteredOpportunities = useMemo(() => opportunities.filter((item) =>
    [item.incubator_name, item.programme_name, item.programme_type, item.location]
      .filter(Boolean).some((value) => value.toLowerCase().includes(search.trim().toLowerCase()))
  ), [opportunities, search])

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
    setError('')
  }

  async function saveOpportunity(event) {
    event.preventDefault()
    if (!form.incubator_name.trim() || !form.programme_name.trim()) {
      setError('Enter the incubator and programme names.')
      return
    }
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      const saved = await request(token, '/api/applications/', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          programme_url: form.programme_url.trim() || null,
          application_deadline: form.application_deadline || null,
          status: 'Saved',
          source: 'discovery',
        }),
      })
      setOpportunities((current) => [saved, ...current])
      setForm(EMPTY_OPPORTUNITY)
      setShowForm(false)
      setSuccess('Programme saved. It is now available in My Applications → Saved Programmes.')
    } catch (saveError) {
      setError(saveError.message || 'Unable to save this programme.')
    } finally {
      setSaving(false)
    }
  }

  async function applyNow(opportunity) {
    setStartingId(opportunity.id)
    setError('')
    try {
      await request(token, '/api/applications/' + opportunity.id + '/start-application', { method: 'POST' })
      navigate('/my-applications/' + opportunity.id)
    } catch (applyError) {
      setError(applyError.message || 'Unable to start this application.')
      setStartingId('')
    }
  }

  return (
    <main className="incubator-discovery-page">
      <div className="incubator-discovery-heading">
        <div>
          <span className="application-eyebrow"><Compass size={14} /> FOUNDER WORKSPACE</span>
          <h1>Incubator Discovery</h1>
          <p>Keep track of incubators, accelerators, grants and startup programmes you find.</p>
        </div>
        <button type="button" className="application-button primary" onClick={() => { setShowForm((current) => !current); setError('') }}>
          {showForm ? <X size={16} /> : <Plus size={16} />}
          {showForm ? 'Close form' : 'Add programme'}
        </button>
      </div>

      <div className="incubator-discovery-notice">
        <AlertCircle size={17} />
        <p>This page currently stores opportunities you add from an official source. It does not yet contain a verified live incubator directory.</p>
      </div>

      {error && <div className="application-error" role="alert"><AlertCircle size={16} /> {error}</div>}
      {success && <div className="application-success" role="status"><CheckCircle2 size={16} /> {success}</div>}

      {showForm && (
        <section className="application-panel incubator-opportunity-form">
          <div className="application-panel-heading">
            <div><span className="application-eyebrow">SAVE AN OPPORTUNITY</span><h2>Add an incubator programme</h2><p>Copy the programme details from its official website.</p></div>
            <button className="application-icon-button" type="button" onClick={() => setShowForm(false)} aria-label="Close"><X size={18} /></button>
          </div>
          <form onSubmit={saveOpportunity}>
            <div className="incubator-opportunity-fields">
              <label><span>Incubator / organisation <b>*</b></span><input value={form.incubator_name} onChange={(event) => update('incubator_name', event.target.value)} placeholder="Organisation name" required /></label>
              <label><span>Programme name <b>*</b></span><input value={form.programme_name} onChange={(event) => update('programme_name', event.target.value)} placeholder="Programme or cohort" required /></label>
              <label><span>Opportunity type</span><select value={form.programme_type} onChange={(event) => update('programme_type', event.target.value)}><option>Incubation</option><option>Acceleration</option><option>Grant / Funding</option><option>Mentorship</option><option>Startup Challenge</option><option>Other</option></select></label>
              <label><span>Location</span><input value={form.location} onChange={(event) => update('location', event.target.value)} placeholder="City, state or online" /></label>
              <label className="incubator-field-wide"><span>Official programme website</span><input type="url" value={form.programme_url} onChange={(event) => update('programme_url', event.target.value)} placeholder="https://..." /></label>
              <label><span>Application deadline</span><input type="date" value={form.application_deadline} onChange={(event) => update('application_deadline', event.target.value)} /></label>
            </div>
            <div className="incubator-opportunity-actions">
              <button type="button" className="application-button secondary" onClick={() => setShowForm(false)}>Cancel</button>
              <button type="submit" className="application-button primary" disabled={saving}><Bookmark size={15} /> {saving ? 'Saving…' : 'Save programme'}</button>
            </div>
          </form>
        </section>
      )}

      <section className="application-panel incubator-opportunity-list">
        <div className="application-panel-heading">
          <div><span className="application-eyebrow">YOUR DISCOVERY LIST</span><h2>Saved opportunities</h2><p>Start an application whenever you are ready.</p></div>
          <span className="application-count">{opportunities.length} saved</span>
        </div>
        <label className="application-search incubator-discovery-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search programmes, incubators or locations" /></label>

        {loading ? <div className="application-loading">Loading saved opportunities…</div> : filteredOpportunities.length ? (
          <div className="incubator-opportunity-grid">
            {filteredOpportunities.map((opportunity) => (
              <article className="incubator-opportunity-card" key={opportunity.id}>
                <div className="incubator-opportunity-icon"><Building2 size={20} /></div>
                <span className="incubator-opportunity-type">{opportunity.programme_type}</span>
                <h3>{opportunity.programme_name}</h3>
                <p className="incubator-opportunity-organisation">{opportunity.incubator_name}</p>
                {opportunity.location && <span className="incubator-opportunity-meta"><MapPin size={13} /> {opportunity.location}</span>}
                <span className="incubator-opportunity-meta"><CalendarDays size={13} /> Deadline: {formatDate(opportunity.application_deadline)}</span>
                <div className="incubator-opportunity-actions">
                  {opportunity.programme_url && <a className="application-button secondary" href={opportunity.programme_url} target="_blank" rel="noreferrer"><ExternalLink size={14} /> Official site</a>}
                  <button type="button" className="application-button primary" onClick={() => applyNow(opportunity)} disabled={startingId === opportunity.id}>
                    {startingId === opportunity.id ? 'Opening…' : 'Apply Now'} <ArrowUpRight size={15} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="application-empty-state">
            <span className="application-empty-icon"><Compass size={23} /></span>
            <h3>No saved programmes yet</h3>
            <p>Add an incubator, accelerator or grant opportunity you find. You can then start its application with one click.</p>
            <button type="button" className="application-button primary" onClick={() => setShowForm(true)}><Plus size={15} /> Add first programme</button>
          </div>
        )}
      </section>

      <div className="incubator-discovery-bottom-link">
        <span>Already preparing an application?</span>
        <button type="button" onClick={() => navigate('/my-applications')}>Go to My Applications <ArrowUpRight size={14} /></button>
      </div>
    </main>
  )
}
