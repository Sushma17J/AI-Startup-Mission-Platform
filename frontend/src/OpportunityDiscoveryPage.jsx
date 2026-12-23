import { useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  ArrowUpRight,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Compass,
  ExternalLink,
  Filter,
  MapPin,
  Search,
  Users,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import './IncubatorDiscoveryPage.css'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/$/, '')

const CATEGORIES = [
  'Mentorship',
  'Advisory',
  'Investor',
  'Grant',
  'Hackathon',
  'Corporate Collaboration',
  'Other',
]

const ACTIVE_STATUSES = ['Submitted', 'Under Review', 'Shortlisted', 'Interview Scheduled', 'Waitlisted']

function getErrorMessage(payload) {
  if (Array.isArray(payload?.detail)) return payload.detail.map((item) => item.msg || 'Invalid input').join(', ')
  return payload?.detail || payload?.message || 'Something went wrong. Please try again.'
}

async function request(token, path, options = {}) {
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
  if (!response.ok) throw new Error(getErrorMessage(payload))
  return payload
}

function formatDate(value) {
  if (!value) return 'Deadline not listed'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

function categoryDescription(category) {
  return {
    'Incubator Programme': 'Incubation and acceleration support',
    Mentorship: 'Mentors and domain experts',
    Advisory: 'Business and specialist advisory',
    Investor: 'Investor discovery and funding conversations',
    Grant: 'Government and private grants',
    Hackathon: 'Government and private hackathons',
    'Corporate Collaboration': 'Corporate challenges and partnerships',
    Other: 'Other startup opportunities',
  }[category] || 'Startup opportunity'
}

export default function IncubatorDiscoveryPage({ token }) {
  const navigate = useNavigate()
  const [opportunities, setOpportunities] = useState([])
  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [reloadCount, setReloadCount] = useState(0)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All categories')
  const [location, setLocation] = useState('')
  const [domain, setDomain] = useState('')
  const [busyId, setBusyId] = useState('')

  async function loadData() {
    setLoading(true)
    setLoadFailed(false)
    setError('')
    try {
      const [opportunityData, applicationData] = await Promise.all([
        request(token, '/api/opportunities/'),
        request(token, '/api/applications/'),
      ])
      setOpportunities(opportunityData.filter((item) => item.category !== 'Incubator Programme'))
      setApplications(applicationData)
    } catch (loadError) {
      setError(loadError.message || 'Unable to load published opportunities.')
      setLoadFailed(true)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [token, reloadCount])

  const filteredOpportunities = useMemo(() => opportunities.filter((item) => {
    const searchText = search.trim().toLowerCase()
    const matchesSearch = !searchText || [
      item.title, item.organisation_name, item.category, item.description, item.domain, item.location,
    ].filter(Boolean).some((value) => value.toLowerCase().includes(searchText))
    const matchesCategory = category === 'All categories' || item.category === category
    const matchesLocation = !location.trim() || (item.location || '').toLowerCase().includes(location.trim().toLowerCase())
    const matchesDomain = !domain.trim() || (item.domain || '').toLowerCase().includes(domain.trim().toLowerCase())
    return matchesSearch && matchesCategory && matchesLocation && matchesDomain
  }), [opportunities, search, category, location, domain])

  const opportunityIds = new Set(opportunities.map((item) => item.id))
  const activeApplicationCount = applications.filter((item) => opportunityIds.has(item.opportunity_id) && ACTIVE_STATUSES.includes(item.status)).length
  const investorCount = opportunities.filter((item) => item.category === 'Investor').length
  const grantCount = opportunities.filter((item) => item.category === 'Grant').length

  function updateOpportunityApplication(opportunityId, application) {
    setOpportunities((current) => current.map((item) => item.id === opportunityId ? {
      ...item,
      my_application_number: application.application_number,
      my_application_status: application.status,
    } : item))
    setApplications((current) => [application, ...current.filter((item) => item.id !== application.id)])
  }

  async function saveOpportunity(opportunity) {
    setBusyId(opportunity.id)
    setError('')
    setSuccess('')
    try {
      const application = await request(token, '/api/opportunities/' + opportunity.id + '/save', { method: 'POST' })
      updateOpportunityApplication(opportunity.id, application)
      setSuccess('Opportunity saved to My Applications as ' + application.application_number + '.')
      return application
    } catch (saveError) {
      setError(saveError.message || 'Unable to save this opportunity.')
      return null
    } finally {
      setBusyId('')
    }
  }

  async function applyNow(opportunity) {
    setBusyId(opportunity.id)
    setError('')
    setSuccess('')
    try {
      let application
      if (opportunity.my_application_number) {
        application = applications.find((item) => item.opportunity_id === opportunity.id)
      } else {
        application = await request(token, '/api/opportunities/' + opportunity.id + '/save', { method: 'POST' })
        updateOpportunityApplication(opportunity.id, application)
      }
      if (!application) {
        application = await request(token, '/api/opportunities/' + opportunity.id + '/save', { method: 'POST' })
      }
      if (application.status === 'Saved') {
        application = await request(token, '/api/applications/' + application.id + '/start-application', { method: 'POST' })
        updateOpportunityApplication(opportunity.id, application)
      }
      navigate('/my-applications/' + application.id)
    } catch (applyError) {
      setError(applyError.message || 'Unable to open this application.')
    } finally {
      setBusyId('')
    }
  }

  return (
    <main className="incubator-discovery-page">
      <div className="incubator-discovery-heading">
        <div>
          <span className="application-eyebrow"><Compass size={14} /> FOUNDER WORKSPACE</span>
          <h1>Opportunity Discovery</h1>
          <p>Explore mentorship, advisory, investor connections, grants, hackathons and corporate collaborations for your startup.</p>
        </div>
        <button type="button" className="application-button secondary" onClick={() => navigate('/my-applications')}>My Applications <ArrowUpRight size={14} /></button>
      </div>

      {error && !loadFailed && <div className="application-error" role="alert"><AlertCircle size={16} /> {error}</div>}
      {success && <div className="application-success" role="status"><CheckCircle2 size={16} /> {success}</div>}

      <section className="incubator-discovery-stats">
        <article><span><Compass size={17} /></span><strong>{opportunities.length}</strong><small>Published opportunities</small></article>
        <article><span><Users size={17} /></span><strong>{activeApplicationCount}</strong><small>Your active applications</small></article>
        <article><span><Building2 size={17} /></span><strong>{investorCount}</strong><small>Active investor listings</small></article>
        <article><span><CheckCircle2 size={17} /></span><strong>{grantCount}</strong><small>Grant opportunities</small></article>
      </section>

      <section className="application-panel incubator-discovery-browser">
        <div className="application-panel-heading">
          <div>
            <span className="application-eyebrow">EXPLORE THE STARTUP ECOSYSTEM</span>
            <h2>Find startup opportunities</h2>
            <p>Explore published listings beyond incubator programmes. New opportunities appear here when organisations publish them.</p>
          </div>
          <span className="application-count">{filteredOpportunities.length} results</span>
        </div>

        <div className="incubator-discovery-filters">
          <label className="application-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search title, organisation or support" /></label>
          <label className="incubator-filter-control"><Filter size={14} /><select value={category} onChange={(event) => setCategory(event.target.value)}><option>All categories</option>{CATEGORIES.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label className="incubator-filter-control"><MapPin size={14} /><input value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Location" /></label>
          <label className="incubator-filter-control incubator-filter-domain"><Building2 size={14} /><input value={domain} onChange={(event) => setDomain(event.target.value)} placeholder="Domain / industry" /></label>
        </div>

        {loading ? <div className="application-loading">Loading published opportunities…</div> : loadFailed ? (
          <div className="application-empty-state" role="alert">
            <span className="application-empty-icon"><AlertCircle size={23} /></span>
            <h3>Could not load startup opportunities</h3>
            <p>{'{error || "Check your connection and try again."}'}</p>
            <button type="button" className="application-button secondary" onClick={() => setReloadCount((count) => count + 1)}>Try again</button>
          </div>
        ) : filteredOpportunities.length ? (
          <div className="incubator-opportunity-grid">
            {filteredOpportunities.map((opportunity) => (
              <article className="incubator-opportunity-card" key={opportunity.id}>
                <div className="incubator-opportunity-card-top">
                  <span className="incubator-opportunity-icon"><Building2 size={20} /></span>
                  <span className="incubator-opportunity-type">{opportunity.category}</span>
                </div>
                <h3>{opportunity.title}</h3>
                <p className="incubator-opportunity-organisation">{opportunity.organisation_name}</p>
                <p className="incubator-opportunity-description">{opportunity.description}</p>
                <div className="incubator-opportunity-details">
                  {opportunity.location && <span><MapPin size={13} /> {opportunity.location}</span>}
                  {opportunity.domain && <span><Building2 size={13} /> {opportunity.domain}</span>}
                  {opportunity.funding_support && <span><CheckCircle2 size={13} /> {opportunity.funding_support}</span>}
                  {opportunity.funding_amount && <span><strong>Support:</strong> {opportunity.funding_amount}</span>}
                  {opportunity.duration && <span><Clock3 size={13} /> {opportunity.duration}</span>}
                  <span><CalendarDays size={13} /> Deadline: {formatDate(opportunity.application_deadline)}</span>
                  <span><Users size={13} /> {opportunity.application_count || 0} active applications</span>
                </div>
                {opportunity.eligibility && <div className="incubator-opportunity-eligibility"><strong>Eligibility:</strong> {opportunity.eligibility}</div>}
                <div className="incubator-opportunity-actions">
                  {opportunity.website_url && <a className="application-button secondary" href={opportunity.website_url} target="_blank" rel="noreferrer"><ExternalLink size={14} /> Official details</a>}
                  {opportunity.my_application_number ? (
                    <span className="incubator-application-reference">
                      <CheckCircle2 size={13} /> {opportunity.my_application_number} · {opportunity.my_application_status}
                    </span>
                  ) : (
                    <button type="button" className="application-button secondary" onClick={() => saveOpportunity(opportunity)} disabled={busyId === opportunity.id}>
                      {busyId === opportunity.id ? 'Saving…' : 'Save opportunity'}
                    </button>
                  )}
                  <button type="button" className="application-button primary" onClick={() => applyNow(opportunity)} disabled={busyId === opportunity.id}>
                    {busyId === opportunity.id ? 'Opening…' : opportunity.my_application_number ? 'Continue application' : 'Apply Now'} <ArrowUpRight size={14} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="application-empty-state">
            <span className="application-empty-icon"><Compass size={23} /></span>
            <h3>{opportunities.length ? 'No matching opportunities' : 'No published opportunities yet'}</h3>
            <p>{opportunities.length ? 'Try changing the search, category, location or domain filters.' : 'When an organisation publishes mentorship, advisory, funding, hackathon or collaboration opportunities, they will appear here.'}</p>
            {opportunities.length > 0 && <button type="button" className="application-button secondary" onClick={() => { setSearch(''); setCategory('All categories'); setLocation(''); setDomain('') }}>Clear filters</button>}
          </div>
        )}
      </section>

      <div className="incubator-discovery-bottom-link">
        <span>{category === 'All categories' ? 'Mentorship, advisory, funding and ecosystem opportunities' : categoryDescription(category)}</span>
        <button type="button" onClick={() => navigate('/my-applications')}>View application IDs and status <ArrowUpRight size={14} /></button>
      </div>
    </main>
  )
}
