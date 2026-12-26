import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft, ArrowUpRight, BriefcaseBusiness, Building2, CalendarDays,
  ExternalLink, Filter, Globe2, Lightbulb, MapPin, Presentation, Search, Sparkles,
  Users, X
} from 'lucide-react'
import './ViewDashboard.css'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/$/, '')
const NAV_ITEMS = [
  { id: 'home', label: 'Home', icon: Building2 },
  { id: 'startups', label: 'Explore Startups', icon: Search },
  { id: 'pitches', label: 'Startup Pitches', icon: Presentation },
  { id: 'jobs', label: 'Job Openings', icon: BriefcaseBusiness },
  { id: 'opportunities', label: 'Opportunity Discovery', icon: Lightbulb },
]

async function getPublicData(path) {
  const response = await fetch(`${API_BASE_URL}/api/public${path}`)
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(payload.detail || 'Unable to load public information.')
  return payload
}

function EmptyState({ title, message }) {
  return <div className="vd-empty"><span><Search size={22} /></span><strong>{title}</strong><p>{message}</p></div>
}

function StartupCard({ startup, onOpen }) {
  return (
    <button type="button" className="vd-startup-card" onClick={() => onOpen(startup.id)}>
      <div className="vd-card-brand">
        {startup.company_logo ? <img src={startup.company_logo} alt="" /> : <span><Building2 size={25} /></span>}
        <span className="vd-card-arrow"><ArrowUpRight size={17} /></span>
      </div>
      <h3>{startup.startup_name}</h3>
      <p>{startup.about_company || 'Startup profile'}</p>
      <div className="vd-card-meta">
        {startup.industry_sector && <span>{startup.industry_sector}</span>}
        {(startup.district || startup.state || startup.country) && <span><MapPin size={13} /> {[startup.district, startup.state, startup.country].filter(Boolean).join(', ')}</span>}
      </div>
    </button>
  )
}

function ListingCard({ item, kind, onOpen }) {
  const title = item.title || item.role_title || item.startup_name || 'Opportunity'
  const subtitle = item.organisation_name || item.company_name || item.startup_name || ''
  const description = item.description || item.role_details || item.about_company || ''
  return (
    <article className="vd-listing-card">
      <div className="vd-listing-top"><span className="vd-listing-type">{kind}</span>{item.category && <span>{item.category}</span>}</div>
      <h3>{title}</h3>
      {subtitle && <p className="vd-listing-subtitle">{subtitle}</p>}
      <p>{description}</p>
      <div className="vd-card-meta">
        {item.location && <span><MapPin size={13} />{item.location}</span>}
        {item.application_deadline && <span><CalendarDays size={13} />Deadline: {new Date(item.application_deadline).toLocaleDateString('en-IN')}</span>}
        {item.employment_type && <span>{item.employment_type}</span>}
      </div>
      {item.website_url && <a href={item.website_url} target="_blank" rel="noreferrer" className="vd-external-link">Application details <ExternalLink size={14} /></a>}
      {(kind === 'Job opening' || kind === 'Opportunity') && <Link className="vd-text-button" to="/login">Log in to apply <ArrowUpRight size={15} /></Link>}
      {onOpen && <button className="vd-text-button" type="button" onClick={() => onOpen(item.id)}>View details <ArrowUpRight size={15} /></button>}
    </article>
  )
}

export default function ViewDashboard() {
  const [active, setActive] = useState('home')
  const [search, setSearch] = useState('')
  const [industryFilter, setIndustryFilter] = useState('')
  const [locationFilter, setLocationFilter] = useState('')
  const [businessModelFilter, setBusinessModelFilter] = useState('')
  const [jobTypeFilter, setJobTypeFilter] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [sortBy, setSortBy] = useState('recent')
  const [data, setData] = useState({ startups: [], pitches: [], jobs: [], opportunities: [], stats: {} })
  const [selectedStartup, setSelectedStartup] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadSection = useCallback(async (section = active, query = search) => {
    setLoading(true)
    setError('')
    try {
      if (section === 'home') {
        const result = await getPublicData('/home')
        setData((current) => ({ ...current, ...result }))
      } else {
        const endpoint = section === 'startups' ? '/startups' : section === 'pitches' ? '/pitches' : section === 'jobs' ? '/jobs' : '/opportunities'
        const params = new URLSearchParams({ search: query, sort_by: sortBy })
        if (industryFilter) params.set('industry', industryFilter)
        if (locationFilter) params.set('location', locationFilter)
        if (businessModelFilter) params.set('business_model', businessModelFilter)
        if (jobTypeFilter) params.set('job_type', jobTypeFilter)
        if (categoryFilter) params.set('category', categoryFilter)
        const result = await getPublicData(`${endpoint}?${params.toString()}`)
        setData((current) => ({ ...current, [section]: Array.isArray(result) ? result : result.items || [] }))
      }
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }, [active, search, industryFilter, locationFilter, businessModelFilter, jobTypeFilter, categoryFilter, sortBy])

  useEffect(() => { loadSection() }, [loadSection])

  async function openStartup(id) {
    try {
      setLoading(true)
      setSelectedStartup(await getPublicData(`/startups/${id}`))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  const currentItems = data[active] || []
  const pageTitle = NAV_ITEMS.find((item) => item.id === active)?.label || 'Home'
  const filterOptions = (field) => [...new Set(currentItems.map((item) => item[field]).filter(Boolean).map(String))].sort((a, b) => a.localeCompare(b))
  const clearFilters = () => { setIndustryFilter(''); setLocationFilter(''); setBusinessModelFilter(''); setJobTypeFilter(''); setCategoryFilter(''); setSortBy('recent'); setSearch('') }

  return (
    <main className="vd-page">
      <header className="vd-header">
        <Link to="/" className="vd-brand"><span className="vd-brand-mark"><Sparkles size={19} /></span><span>Startup Mission <small>PUBLIC DISCOVERY</small></span></Link>
        <nav className="vd-account-links"><Link to="/login">Log in</Link><Link to="/register" className="vd-register">Create account <ArrowUpRight size={15} /></Link></nav>
      </header>

      <section className="vd-hero">
        <div className="vd-hero-copy">
          <span className="vd-eyebrow">DISCOVER · CONNECT · GROW</span>
          <h1>Discover startups.<br /><em>Find what’s next.</em></h1>
          <p>Explore founder-published startups, pitches, job openings and opportunities across the startup ecosystem.</p>
          <button type="button" onClick={() => { setActive('startups'); setSelectedStartup(null) }}>Explore startups <ArrowUpRight size={17} /></button>
        </div>
        <div className="vd-hero-art"><div className="vd-orbit vd-orbit-one" /><div className="vd-orbit vd-orbit-two" /><div className="vd-art-card"><span><Building2 size={26} /></span><strong>Ideas become ventures.</strong><small>Explore the startup ecosystem</small><div className="vd-art-bars"><i /><i /><i /><i /><i /></div></div><span className="vd-art-spark">✦</span></div>
      </section>

      <div className="vd-dashboard-layout">
        <aside className="vd-sidebar">
          <span className="vd-sidebar-label">DISCOVER</span>
          <nav className="vd-nav" aria-label="Public dashboard navigation">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => <button key={id} type="button" title={label} aria-current={active === id ? 'page' : undefined} className={active === id ? 'active' : ''} onClick={() => { setActive(id); setSelectedStartup(null); clearFilters() }}><Icon size={18} /><span>{label}</span></button>)}
          </nav>
          <div className="vd-sidebar-bottom"><span>STARTUP MISSION</span><small>Public discovery</small></div>
        </aside>

        <section className="vd-content">
        {selectedStartup ? (
          <div className="vd-detail-view"><div className="vd-readonly-note"><Globe2 size={15} /> Public profile · Read-only information shared by the founder</div>
            <button type="button" className="vd-back" onClick={() => setSelectedStartup(null)}><ArrowLeft size={16} /> Back to startups</button>
            <div className="vd-profile-heading">
              {selectedStartup.company_logo ? <img src={selectedStartup.company_logo} alt="" /> : <span><Building2 size={30} /></span>}
              <div><span className="vd-eyebrow">STARTUP PROFILE</span><h2>{selectedStartup.startup_name}</h2><p>{[selectedStartup.district, selectedStartup.state, selectedStartup.country].filter(Boolean).join(', ')}</p></div>
            </div>
            <div className="vd-profile-grid">
              <section><h3>About the Company</h3><p>{selectedStartup.about_company || 'No public description provided.'}</p><div className="vd-profile-tags">{selectedStartup.industry_sector && <span>{selectedStartup.industry_sector}</span>}{selectedStartup.business_model && <span>{selectedStartup.business_model}</span>}</div></section>
              <section><h3>Problem Addressed</h3><p>{selectedStartup.main_problem || 'No public information provided.'}</p>{selectedStartup.ideal_customer_profile && <p><strong>Target users:</strong> {selectedStartup.ideal_customer_profile}</p>}</section>
              <section><h3>Solution Details</h3><p>{selectedStartup.solution_brief || 'No public information provided.'}</p>{(selectedStartup.services || []).map((item, i) => <p key={i}><strong>{item.name}</strong> — {item.description}</p>)}{(selectedStartup.products || []).map((item, i) => <p key={i}><strong>{item.name}</strong> — {item.description}</p>)}</section>
              <section><h3>Technology & Product Details</h3>{(selectedStartup.products || []).length ? selectedStartup.products.map((item, i) => <div key={i}><strong>{item.name}</strong><p>{item.description}</p><small>{item.technology_stack}</small></div>) : <p>No public product details provided.</p>}</section>
              <section><h3>Founding Team</h3><p>{selectedStartup.founder_name || 'Founder information not provided.'}</p>{(selectedStartup.public_team || []).map((member, i) => <p key={i}><strong>{member.name}</strong>{member.designation ? ` · ${member.designation}` : ''}</p>)}</section>
              <section><h3>Online Presence</h3><div className="vd-profile-links">{selectedStartup.company_website && <a href={selectedStartup.company_website} target="_blank" rel="noreferrer"><Globe2 size={16} /> Company Website <ExternalLink size={13} /></a>}{selectedStartup.linkedin_url && <a href={selectedStartup.linkedin_url} target="_blank" rel="noreferrer"><Users size={16} /> LinkedIn Company Profile <ExternalLink size={13} /></a>}</div></section>
              <section><h3>Connect with this startup</h3><p>Sign in to access restricted connection features when available.</p><Link className="vd-text-button" to="/login">Log in to connect <ArrowUpRight size={15} /></Link></section>
            </div>
          </div>
        ) : (
          <>
            <div className="vd-section-heading"><div><span className="vd-eyebrow">STARTUP ECOSYSTEM</span><h2>{active === 'home' ? 'Explore the ecosystem' : pageTitle}</h2><p>{active === 'home' ? 'Find promising ventures, ideas and opportunities.' : `Discover publicly shared ${pageTitle.toLowerCase()}.`}</p></div>{active !== 'home' && <div className="vd-search"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={`Search ${pageTitle.toLowerCase()}...`} /><button type="button" onClick={() => setSearch('')} aria-label="Clear search"><X size={15} /></button></div>}</div>
            {active !== 'home' && <div className="vd-filter-panel">
              <div className="vd-filter-title"><Filter size={16} /> Filters and sorting</div>
              <div className="vd-filter-controls">
                {(active === 'startups' || active === 'pitches') && <label>Industry<select value={industryFilter} onChange={(event) => setIndustryFilter(event.target.value)}><option value="">All industries</option>{filterOptions('industry_sector').map((value) => <option key={value}>{value}</option>)}</select></label>}
                {active === 'startups' && <label>Business model<select value={businessModelFilter} onChange={(event) => setBusinessModelFilter(event.target.value)}><option value="">All business models</option>{filterOptions('business_model').map((value) => <option key={value}>{value}</option>)}</select></label>}
                {(active === 'startups' || active === 'jobs' || active === 'opportunities') && <label>Location<select value={locationFilter} onChange={(event) => setLocationFilter(event.target.value)}><option value="">All locations</option>{filterOptions('location').concat(active === 'startups' ? filterOptions('state') : []).filter((value, index, all) => all.indexOf(value) === index).map((value) => <option key={value}>{value}</option>)}</select></label>}
                {active === 'jobs' && <label>Job type<select value={jobTypeFilter} onChange={(event) => setJobTypeFilter(event.target.value)}><option value="">All job types</option>{filterOptions('employment_type').concat(filterOptions('opening_type')).filter((value, index, all) => all.indexOf(value) === index).map((value) => <option key={value}>{value}</option>)}</select></label>}
                {active === 'opportunities' && <label>Category<select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}><option value="">All categories</option>{filterOptions('category').map((value) => <option key={value}>{value}</option>)}</select></label>}
                <label>Sort by<select value={sortBy} onChange={(event) => setSortBy(event.target.value)}><option value="recent">Recently added</option><option value="alphabetical">Alphabetical</option><option value="category">Category / industry</option></select></label>
                <button type="button" className="vd-clear-filters" onClick={clearFilters}>Clear filters</button>
              </div>
            </div>}
            {error && <div className="vd-error">{error}</div>}
            {loading ? <div className="vd-loading">Loading public information…</div> : active === 'home' ? (
              <>
                <div className="vd-stats">{[{label:'Published startups',value:data.stats?.startups ?? 0},{label:'Startup pitches',value:data.stats?.pitches ?? 0},{label:'Job openings',value:data.stats?.jobs ?? 0},{label:'Opportunities',value:data.stats?.opportunities ?? 0}].map((item) => <div key={item.label}><strong>{item.value}</strong><span>{item.label}</span></div>)}</div>
                <div className="vd-home-grid">
                  <section><div className="vd-subheading"><h3>Featured Startups</h3><button onClick={() => setActive('startups')}>View all <ArrowUpRight size={14} /></button></div><div className="vd-startup-grid">{(data.startups || []).slice(0,3).map((item) => <StartupCard key={item.id} startup={item} onOpen={openStartup} />)}</div>{!data.startups?.length && <EmptyState title="No published startups yet" message="Founder-published startup profiles will appear here." />}</section>
                  <section><div className="vd-subheading"><h3>Latest Startup Pitches</h3><button onClick={() => setActive('pitches')}>View all <ArrowUpRight size={14} /></button></div>{(data.pitches || []).slice(0,3).map((item) => <ListingCard key={item.id} item={item} kind="Startup pitch" onOpen={() => openStartup(item.id)} />)}{!data.pitches?.length && <EmptyState title="No public pitches yet" message="Public startup pitches will appear here." />}</section>
                </div>
                <div className="vd-home-grid vd-home-grid-lower">
                  <section><div className="vd-subheading"><h3>Latest Job Openings</h3><button onClick={() => setActive('jobs')}>View all <ArrowUpRight size={14} /></button></div>{(data.jobs || []).slice(0,2).map((item,i) => <ListingCard key={item.id || i} item={item} kind="Job opening" />)}{!data.jobs?.length && <EmptyState title="No active jobs yet" message="Published job openings will appear here." />}</section>
                  <section><div className="vd-subheading"><h3>Latest Opportunities</h3><button onClick={() => setActive('opportunities')}>View all <ArrowUpRight size={14} /></button></div>{(data.opportunities || []).slice(0,2).map((item) => <ListingCard key={item.id} item={item} kind="Opportunity" />)}{!data.opportunities?.length && <EmptyState title="No published opportunities yet" message="Published opportunities will appear here." />}</section>
                </div>
              </>
            ) : (
              <div className={active === 'startups' ? 'vd-startup-grid vd-startup-grid-large' : 'vd-listing-grid'}>
                {currentItems.map((item, index) => active === 'startups' ? <StartupCard key={item.id} startup={item} onOpen={openStartup} /> : <ListingCard key={item.id || index} item={item} kind={active === 'pitches' ? 'Startup pitch' : active === 'jobs' ? 'Job opening' : 'Opportunity'} onOpen={active === 'pitches' ? () => openStartup(item.id) : null} />)}
                {!currentItems.length && <EmptyState title="Nothing to show yet" message="Try another search, or check back when new public listings are available." />}
              </div>
            )}
          </>
        )}
        </section>
      </div>
      <footer className="vd-footer"><span>© {new Date().getFullYear()} Startup Mission Platform</span><span>Public discovery · Founder-controlled visibility</span><Link to="/">Platform home</Link></footer>
    </main>
  )
}
