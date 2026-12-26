import { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  Bell,
  Building2,
  CalendarDays,
  ClipboardList,
  Compass,
  FileText,
  CheckCircle2,
  ChevronRight,
  Search,
  Save,
  Plus,
  Trash2,
  Pencil,
  X,
  Globe,
  Phone,
  Eye,
  EyeOff,
  LayoutDashboard,
  LockKeyhole,
  LogOut,
  Mail,
  Rocket,
  ShieldCheck,
  Sparkles,
  UserRound,
} from 'lucide-react'
import {
  BrowserRouter,
  Link,
  Navigate,
  NavLink,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import './App.css'
import pragyanAiLogoBase64 from './pragyan-ai-logo.webp.b64?raw'
import FoundingTeamTab from './FoundingTeamTab.jsx'
import StartupPitchPage from './StartupPitchPage.jsx'
import JobOpeningsPage from './JobOpeningsPage.jsx'
import MyApplicationsPage from './MyApplicationsPage.jsx'
import IncubatorDiscoveryPage from './IncubatorDiscoveryPage.jsx'
import OpportunityDiscoveryPage from './OpportunityDiscoveryPage.jsx'
import ManageOpportunitiesPage from './ManageOpportunitiesPage.jsx'
import ViewDashboard from './view-dashboard/ViewDashboard.jsx'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/$/, '')
const TOKEN_KEY = 'startup_mission_access_token'
const PRAGYAN_LOGO_SRC = `data:image/webp;base64,${pragyanAiLogoBase64.trim()}`

function getErrorMessage(payload) {
  if (Array.isArray(payload?.detail)) {
    return payload.detail.map((item) => item.msg || 'Invalid input').join(', ')
  }
  return payload?.detail || payload?.message || 'Something went wrong. Please try again.'
}


function getDeadlineDayDifference(value) {
  if (!value) return null
  const [year, month, day] = String(value).slice(0, 10).split('-').map(Number)
  if (!year || !month || !day) return null

  const target = new Date(year, month - 1, day)
  const today = new Date()
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  return Math.round((target - todayStart) / 86400000)
}

function formatDeadlineDate(value) {
  if (!value) return 'Date not set'
  const [year, month, day] = String(value).slice(0, 10).split('-').map(Number)
  if (!year || !month || !day) return String(value)
  return new Date(year, month - 1, day).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function getDeadlineMessage(item) {
  if (item.isOverdue) return 'Deadline passed'
  if (item.daysRemaining === 0) return 'Closes today'
  if (item.daysRemaining === 1) return 'Closes tomorrow'
  return `${item.daysRemaining} days left`
}

function buildDeadlineItems(applications = [], opportunities = []) {
  const linkedOpportunityIds = new Set(
    applications.map((application) => application.opportunity_id).filter(Boolean)
  )

  const applicationItems = applications.flatMap((application) => {
    const daysRemaining = getDeadlineDayDifference(application.application_deadline)
    if (daysRemaining === null) return []

    const status = application.status || 'Saved'
    const isStillBeingPrepared = ['Saved', 'Draft'].includes(status)
    if (!isStillBeingPrepared) return []
    const isOverdue = daysRemaining < 0

    return [{
      id: `application-${application.id}`,
      title: application.programme_name || 'Startup application',
      subtitle: application.incubator_name || 'Saved application',
      deadline: application.application_deadline,
      daysRemaining,
      isOverdue,
      kind: 'application',
      to: '/my-applications',
    }]
  })

  const opportunityItems = opportunities.flatMap((opportunity) => {
    if (linkedOpportunityIds.has(opportunity.id)) return []
    const daysRemaining = getDeadlineDayDifference(opportunity.application_deadline)
    if (daysRemaining === null || daysRemaining < 0) return []

    const isIncubator = opportunity.category === 'Incubator Programme'
    return [{
      id: `opportunity-${opportunity.id}`,
      title: opportunity.title || 'Startup opportunity',
      subtitle: opportunity.organisation_name || opportunity.category || 'Published opportunity',
      deadline: opportunity.application_deadline,
      daysRemaining,
      isOverdue: false,
      kind: 'opportunity',
      to: isIncubator ? '/incubator-discovery' : '/opportunity-discovery',
    }]
  })

  return [...applicationItems, ...opportunityItems].sort((a, b) => {
    if (a.isOverdue !== b.isOverdue) return a.isOverdue ? -1 : 1
    return a.daysRemaining - b.daysRemaining
  })
}

function SiteHeader({ user, onLogout, deadlineAlerts = [] }) {
  const navigate = useNavigate()
  const [searchValue, setSearchValue] = useState('')
  const [notificationsOpen, setNotificationsOpen] = useState(false)

  const visibleModules = user?.role === 'startup' ? dashboardModules : partnerModules
  const matchingModules = visibleModules.filter((module) =>
    module.label.toLowerCase().includes(searchValue.trim().toLowerCase())
  )

  function openModule(module) {
    navigate(module.to)
    setSearchValue('')
  }

  function handleSearchKeyDown(event) {
    if (event.key === 'Enter' && matchingModules.length > 0) {
      event.preventDefault()
      openModule(matchingModules[0])
    }
    if (event.key === 'Escape') {
      setSearchValue('')
    }
  }

  const accountLabel = user?.role === 'startup' ? (user?.founder_name || 'Founder') : (user?.organisation_name || 'Organisation')
  const initials = accountLabel.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()
  const workspaceHome = user?.role === 'startup' ? '/dashboard' : '/manage-opportunities'

  return (
    <header className="site-header">
      <div className="header-main">
        <div className="header-brand-area">
          <Link className="brand" to={user ? workspaceHome : "/"} aria-label="AI Startup Mission Platform home">
            <img className="brand-pragyan-logo" src={PRAGYAN_LOGO_SRC} alt="Pragyan AI — Grow with Gyan" />
          </Link>

          {user && (
            <div className="header-breadcrumb">
              <span>{user.role === 'startup' ? 'Founder' : 'Organisation'}</span>
              <ChevronRight size={14} />
              <strong>Workspace</strong>
            </div>
          )}
        </div>

        {user ? (
          <div className="header-tools">
            <div className="header-search-wrap">
              <Search size={16} />
              <input
                type="search"
                value={searchValue}
                onChange={(event) => setSearchValue(event.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search workspace..."
                aria-label="Search dashboard sections"
              />
              {searchValue.trim() && (
                <div className="header-search-results">
                  {matchingModules.length > 0 ? matchingModules.map((module) => {
                    const Icon = module.icon
                    return (
                      <button key={module.to} type="button" onClick={() => openModule(module)}>
                        <Icon size={15} />
                        <span>{module.label}</span>
                      </button>
                    )
                  }) : <span className="no-search-results">No matching section</span>}
                </div>
              )}
            </div>

            {user.role === 'startup' && (
              <div className="header-notifications">
                <button
                  className="header-notification-button"
                  type="button"
                  onClick={() => setNotificationsOpen((open) => !open)}
                  aria-label={`Deadline alerts: ${deadlineAlerts.length}`}
                  aria-expanded={notificationsOpen}
                >
                  <Bell size={18} />
                  {deadlineAlerts.length > 0 && (
                    <span className="header-notification-count">
                      {deadlineAlerts.length > 9 ? '9+' : deadlineAlerts.length}
                    </span>
                  )}
                </button>
                {notificationsOpen && (
                  <div className="header-notification-panel">
                    <div className="header-notification-heading">
                      <div>
                        <strong>Deadline alerts</strong>
                        <small>Important dates in your startup workspace</small>
                      </div>
                      <span>{deadlineAlerts.length}</span>
                    </div>
                    {deadlineAlerts.length > 0 ? (
                      <div className="header-notification-list">
                        {deadlineAlerts.map((item) => (
                          <button
                            type="button"
                            className={`header-notification-item${item.isOverdue ? ' overdue' : ''}`}
                            key={item.id}
                            onClick={() => {
                              navigate(item.to)
                              setNotificationsOpen(false)
                            }}
                          >
                            <span className="header-notification-icon"><CalendarDays size={16} /></span>
                            <span className="header-notification-copy">
                              <strong>{item.title}</strong>
                              <small>{item.subtitle}</small>
                              <em>{getDeadlineMessage(item)} · {formatDeadlineDate(item.deadline)}</em>
                            </span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="header-notification-empty">No urgent deadlines. New alerts will appear here when a published listing or saved application has a closing date within 7 days.</p>
                    )}
                    <Link
                      className="header-notification-footer"
                      to="/my-applications"
                      onClick={() => setNotificationsOpen(false)}
                    >
                      View my applications <ArrowRight size={14} />
                    </Link>
                  </div>
                )}
              </div>
            )}

            <div className="header-user">
              <span className="header-avatar">{initials}</span>
              <span className="header-user-copy">
                <strong>{accountLabel}</strong>
                <small>{user.role === 'startup' ? 'Startup Founder' : 'Organisation Partner'}</small>
              </span>
            </div>

            <button className="nav-logout" type="button" onClick={onLogout}>
              <LogOut size={16} />
              <span>Sign out</span>
            </button>
          </div>
        ) : (
          <nav className="top-nav auth-top-nav" aria-label="Account navigation">
            <Link className="nav-login" to="/login">Log in</Link>
            <Link className="nav-register" to="/register">Create account <ArrowUpRight size={15} /></Link>
          </nav>
        )}
      </div>

      {user && <DashboardNavigation user={user} />}
    </header>
  )
}

function LandingPage() {
  return (
    <main>
      <section className="landing-hero">
        <div className="hero-copy">
          <span className="eyebrow"><Sparkles size={15} /> YOUR STARTUP JOURNEY STARTS HERE</span>
          <h1>Build what’s next.<br /><span>We’ll help you get there.</span></h1>
          <p className="hero-description">
            One place to shape your idea, connect with incubators, meet mentors
            and find the right opportunities to grow your startup.
          </p>
          <div className="hero-actions">
            <Link className="button-primary" to="/register">Start your journey <ArrowRight size={18} /></Link>
            <Link className="button-secondary" to="/login">Already registered? Log in</Link>
          </div>
          <p className="public-explore-link"><Link to="/view-dashboard">Explore published startups and opportunities <ArrowUpRight size={15} /></Link></p>
          <div className="trust-note"><ShieldCheck size={17} /> A guided platform for founders and innovators</div>
        </div>

        <div className="hero-visual" aria-label="Startup growth illustration">
          <div className="visual-orbit orbit-one" />
          <div className="visual-orbit orbit-two" />
          <div className="visual-glow" />
          <div className="visual-main-card">
            <div className="visual-card-top"><span className="visual-dot" /><span>STARTUP JOURNEY</span><span className="visual-menu">•••</span></div>
            <div className="visual-rocket"><Rocket size={42} strokeWidth={1.5} /></div>
            <span className="visual-stage">YOUR NEXT CHAPTER</span>
            <strong>From idea to impact</strong>
            <div className="journey-progress"><span /></div>
            <div className="journey-labels"><span>IDEA</span><span>GROWTH</span></div>
          </div>
          <div className="floating-chip chip-mentor"><span><UserRound size={17} /></span><div><strong>Expert mentors</strong><small>Guidance that matters</small></div></div>
          <div className="floating-chip chip-opportunity"><span><Building2 size={17} /></span><div><strong>New opportunities</strong><small>Find your next step</small></div></div>
          <div className="visual-spark spark-a">✳</div>
          <div className="visual-spark spark-b">✦</div>
        </div>
      </section>

      <section className="value-strip" id="how-it-works">
        <div><span className="value-icon"><CheckCircle2 size={19} /></span><p><strong>Build your profile</strong><small>Put your startup on the map</small></p></div>
        <div><span className="value-icon"><Building2 size={19} /></span><p><strong>Find the right incubator</strong><small>Explore support and applications</small></p></div>
        <div id="opportunities"><span className="value-icon"><Sparkles size={19} /></span><p><strong>Unlock opportunities</strong><small>Connect, learn and grow</small></p></div>
      </section>
    </main>
  )
}

function AuthLayout({ mode, children }) {
  const isRegister = mode === 'register'
  return (
    <main className="auth-page">
      <div className="auth-card">
        <section className="auth-form-panel">
          <Link className="back-home" to="/">← Back to home</Link>
          <div className="auth-heading">
            <span className="auth-kicker">{isRegister ? 'GET STARTED' : 'WELCOME BACK'}</span>
            <h1>{isRegister ? 'Create your founder account' : 'Welcome back, founder'}</h1>
            <p>{isRegister ? 'Create your account and take the first step toward building your startup.' : 'Sign in to continue your startup journey.'}</p>
          </div>
          {children}
        </section>
        <aside className="auth-aside">
          <div className="aside-decoration aside-decoration-one" />
          <div className="aside-decoration aside-decoration-two" />
          <div className="aside-content">
            <span className="aside-icon"><Rocket size={26} /></span>
            <span className="aside-label">YOUR IDEA. YOUR FUTURE.</span>
            <h2>{isRegister ? 'Every great venture begins with one step.' : 'Your next milestone is waiting.'}</h2>
            <p>Access the ecosystem, expertise and opportunities that can move your idea forward.</p>
            <div className="aside-checks">
              <div><CheckCircle2 size={17} /> Connect with incubators</div>
              <div><CheckCircle2 size={17} /> Learn from experienced mentors</div>
              <div><CheckCircle2 size={17} /> Discover funding opportunities</div>
            </div>
          </div>
          <div className="aside-footer"><span>STARTUP MISSION PLATFORM</span><span>01 / 03</span></div>
        </aside>
      </div>
    </main>
  )
}

function PasswordField({ value, onChange, placeholder = 'Enter your password', autoComplete, minLength = 8 }) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="password-wrap">
      <LockKeyhole className="field-icon" size={17} />
      <input
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required
        aria-required="true"
        minLength={minLength}
      />
      <button className="password-toggle" type="button" onClick={() => setVisible((current) => !current)} aria-label={visible ? 'Hide password' : 'Show password'}>
        {visible ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </div>
  )
}

function RequiredNote() {
  return <p className="required-note"><span>*</span> All fields are compulsory.</p>
}

function RegisterPage() {
  const navigate = useNavigate()
  const [accountType, setAccountType] = useState('startup')
  const [form, setForm] = useState({
    founder_name: '',
    startup_name: '',
    organisation_name: '',
    organisation_website: '',
    organisation_location: '',
    email: '',
    password: '',
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    const isStartup = accountType === 'startup'
    if (!form.email.trim() || !form.password ||
      (isStartup && (!form.founder_name.trim() || !form.startup_name.trim())) ||
      (!isStartup && !form.organisation_name.trim())) {
      setError('Please complete every required field.')
      return
    }
    if (isStartup && (form.founder_name.trim().length < 2 || form.startup_name.trim().length < 2)) {
      setError('Founder name and startup name must each contain at least 2 characters.')
      return
    }
    if (!isStartup && form.organisation_name.trim().length < 2) {
      setError('Organisation name must contain at least 2 characters.')
      return
    }

    setLoading(true)
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/${isStartup ? 'register' : 'register-organisation'}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(isStartup ? {
          founder_name: form.founder_name.trim(),
          startup_name: form.startup_name.trim(),
          email: form.email.trim().toLowerCase(),
          password: form.password,
        } : {
          organisation_name: form.organisation_name.trim(),
          organisation_website: form.organisation_website.trim() || null,
          organisation_location: form.organisation_location.trim() || null,
          email: form.email.trim().toLowerCase(),
          password: form.password,
        }),
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(getErrorMessage(payload))
      navigate('/login', { state: { registered: true, email: form.email.trim().toLowerCase() } })
    } catch (requestError) {
      setError(requestError.message || 'Unable to create your account.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout mode="register">
      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="account-type-switch" role="group" aria-label="Choose account type">
          <button type="button" className={accountType === 'startup' ? 'active' : ''} onClick={() => setAccountType('startup')}>Startup Founder</button>
          <button type="button" className={accountType === 'organisation' ? 'active' : ''} onClick={() => setAccountType('organisation')}>Incubator / Organisation</button>
        </div>
        <RequiredNote />
        {accountType === 'startup' ? (
          <>
            <label htmlFor="founder_name">Founder name <span className="required-star">*</span></label>
            <div className="input-wrap"><UserRound className="field-icon" size={17} /><input id="founder_name" name="founder_name" value={form.founder_name} onChange={updateField} placeholder="Enter your full name" autoComplete="name" minLength={2} maxLength={255} required aria-required="true" /></div>
            <label htmlFor="startup_name">Startup name <span className="required-star">*</span></label>
            <div className="input-wrap"><Building2 className="field-icon" size={17} /><input id="startup_name" name="startup_name" value={form.startup_name} onChange={updateField} placeholder="Enter your startup name" minLength={2} maxLength={255} required aria-required="true" /></div>
          </>
        ) : (
          <>
            <label htmlFor="organisation_name">Organisation / incubator name <span className="required-star">*</span></label>
            <div className="input-wrap"><Building2 className="field-icon" size={17} /><input id="organisation_name" name="organisation_name" value={form.organisation_name} onChange={updateField} placeholder="Enter organisation name" minLength={2} maxLength={255} required aria-required="true" /></div>
            <label htmlFor="organisation_website">Organisation website</label>
            <div className="input-wrap"><Globe className="field-icon" size={17} /><input id="organisation_website" name="organisation_website" type="url" value={form.organisation_website} onChange={updateField} placeholder="https://..." /></div>
            <label htmlFor="organisation_location">Location</label>
            <div className="input-wrap"><Building2 className="field-icon" size={17} /><input id="organisation_location" name="organisation_location" value={form.organisation_location} onChange={updateField} placeholder="City, state" /></div>
            <p className="organisation-registration-note">Organisation accounts can publish incubator programmes, mentorship, advisory, investor, grant, hackathon and corporate collaboration opportunities.</p>
          </>
        )}

        <label htmlFor="register_email">Email address <span className="required-star">*</span></label>
        <div className="input-wrap"><Mail className="field-icon" size={17} /><input id="register_email" name="email" type="email" value={form.email} onChange={updateField} placeholder="you@example.com" autoComplete="email" required aria-required="true" /></div>

        <label htmlFor="register_password">Password <span className="required-star">*</span></label>
        <PasswordField value={form.password} onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))} autoComplete="new-password" minLength={8} />
        <small className="field-hint">Use at least 8 characters.</small>

        {error && <div className="form-alert" role="alert">{error}</div>}
        <button className="button-primary auth-submit" type="submit" disabled={loading}>
          {loading ? 'Creating account…' : accountType === 'startup' ? 'Create founder account' : 'Create organisation account'} {!loading && <ArrowRight size={18} />}
        </button>
        <p className="auth-switch">Already have an account? <Link to="/login">Log in</Link></p>
      </form>
    </AuthLayout>
  )
}

function LoginPage({ onLogin }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState(location.state?.email || '')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.')
      return
    }
    setLoading(true)
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(getErrorMessage(payload))
      onLogin(payload)
      navigate(payload.user?.role === 'startup' ? '/dashboard' : '/manage-opportunities', { replace: true })
    } catch (requestError) {
      setError(requestError.message || 'Unable to log in.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout mode="login">
      {location.state?.registered && <div className="success-alert" role="status"><CheckCircle2 size={18} /> Account created. Please log in.</div>}
      <form className="auth-form" onSubmit={handleSubmit}>
        <label htmlFor="login_email">Email address <span className="required-star">*</span></label>
        <div className="input-wrap"><Mail className="field-icon" size={17} /><input id="login_email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" autoComplete="email" required aria-required="true" /></div>

        <div className="password-label-row"><label htmlFor="login_password">Password <span className="required-star">*</span></label></div>
        <PasswordField value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" autoComplete="current-password" minLength={1} />

        {error && <div className="form-alert" role="alert">{error}</div>}
        <button className="button-primary auth-submit" type="submit" disabled={loading}>
          {loading ? 'Signing in…' : 'Log in to your account'} {!loading && <ArrowRight size={18} />}
        </button>
        <p className="auth-switch">New to Startup Mission? <Link to="/register">Create an account</Link></p>
      </form>
    </AuthLayout>
  )
}

const dashboardModules = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/company-profile", label: "Company Profile", icon: Building2 },
  { to: "/startup-pitch", label: "Startup Pitch", icon: FileText },
  { to: "/my-applications", label: "My Applications", icon: ClipboardList },
  { to: "/incubator-discovery", label: "Incubator Discovery", icon: Building2 },
  { to: "/job-openings", label: "Job Openings", icon: Briefcase },
  { to: "/opportunity-discovery", label: "Opportunity Discovery", icon: Compass },
]

const partnerModules = [
  { to: "/manage-opportunities", label: "Manage Opportunities", icon: Building2 },
]

function DashboardNavigation({ user }) {
  const modules = user?.role === 'startup' ? dashboardModules : partnerModules
  return (
    <nav className="workspace-nav" aria-label={user?.role === 'startup' ? 'Founder workspace navigation' : 'Organisation workspace navigation'}>
      {modules.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === "/dashboard" || to === "/manage-opportunities"}
          className={({ isActive }) => `workspace-nav-link${isActive ? " active" : ""}`}
        >
          <Icon size={17} />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}

const SUSTAINABLE_DEVELOPMENT_GOALS = [
  { id: 1, name: 'No Poverty', color: '#E5243B' },
  { id: 2, name: 'Zero Hunger', color: '#DDA63A' },
  { id: 3, name: 'Good Health and Well-being', color: '#4C9F38' },
  { id: 4, name: 'Quality Education', color: '#C5192D' },
  { id: 5, name: 'Gender Equality', color: '#FF3A21' },
  { id: 6, name: 'Clean Water and Sanitation', color: '#26BDE2' },
  { id: 7, name: 'Affordable and Clean Energy', color: '#FCC30B' },
  { id: 8, name: 'Decent Work and Economic Growth', color: '#A21942' },
  { id: 9, name: 'Industry, Innovation and Infrastructure', color: '#FD6925' },
  { id: 10, name: 'Reduced Inequalities', color: '#DD1367' },
  { id: 11, name: 'Sustainable Cities and Communities', color: '#FD9D24' },
  { id: 12, name: 'Responsible Consumption and Production', color: '#BF8B2E' },
  { id: 13, name: 'Climate Action', color: '#3F7E44' },
  { id: 14, name: 'Life Below Water', color: '#0A97D9' },
  { id: 15, name: 'Life on Land', color: '#56C02B' },
  { id: 16, name: 'Peace, Justice and Strong Institutions', color: '#00689D' },
  { id: 17, name: 'Partnerships for the Goals', color: '#19486A' },
]

function createEmptyService() { return { name: '', description: '', pricing_type: '', price_amount: '', currency: 'INR', pricing_details: '' } }
function createEmptyProduct() { return { name: '', description: '', technology_stack: '', apis_integrations: '', product_domain: '', interface_details: '' } }

function createEmptyCompanyForm() {
  return {
    startup_name: '',
    company_logo: '',
    country: '',
    state: '',
    district: '',
    year_of_registration: '',
    about_company: '',
    industry_sector: '',
    business_model: '',
    vision: '',
    mission: '',
    company_goals: '',
    sdg_goals: [],
    company_website: '',
    linkedin_url: '',
    instagram_link: '',
    twitter_link: '',
    facebook_link: '',
    youtube_link: '',
    contact_person_name: '',
    contact_email: '',
    contact_phone: '',
    main_problem: '',
    ideal_customer_profile: '',
    secondary_problems: [],
    solution_addressed_problems: [],
    solution_brief: '',
    impact_of_solution: '',
    solution_type: '',
    services: [createEmptyService()],
    products: [createEmptyProduct()],
    technology_stack: '',
    apis_integrations: '',
    product_domain: '',
    interface_details: '',
    customer_feedback: '',
    demo_video_link: '',
    supporting_links: '',
  }
}

function companyFormFromApi(payload) {
  return {
    startup_name: payload.startup_name || '',
    company_logo: payload.company_logo || '',
    country: payload.country || '',
    state: payload.state || '',
    district: payload.district || '',
    year_of_registration: payload.year_of_registration ?? '',
    about_company: payload.about_company || '',
    industry_sector: payload.industry_sector || '',
    business_model: payload.business_model || '',
    vision: payload.vision || '',
    mission: payload.mission || '',
    company_goals: payload.company_goals || '',
    sdg_goals: payload.sdg_goals || [],
    company_website: payload.company_website || '',
    linkedin_url: payload.linkedin_url || '',
    instagram_link: payload.instagram_link || '',
    twitter_link: payload.twitter_link || '',
    facebook_link: payload.facebook_link || '',
    youtube_link: payload.youtube_link || '',
    contact_person_name: payload.contact_person_name || '',
    contact_email: payload.contact_email || '',
    contact_phone: payload.contact_phone || '',
    main_problem: payload.main_problem || '',
    ideal_customer_profile: payload.ideal_customer_profile || '',
    secondary_problems: payload.secondary_problems || [],
    solution_addressed_problems: payload.solution_addressed_problems || [],
    solution_brief: payload.solution_brief || '',
    impact_of_solution: payload.impact_of_solution || '',
    solution_type: payload.solution_type || '',
    services: payload.services?.length ? payload.services.map((item) => ({ ...createEmptyService(), ...item, price_amount: item.price_amount ?? '', pricing_details: item.pricing_details ?? '', currency: item.currency || 'INR' })) : [createEmptyService()],
    products: payload.products?.length ? payload.products : (payload.technology_stack || payload.apis_integrations || payload.product_domain || payload.interface_details ? [{ name: payload.product_domain || '', description: payload.interface_details || '', technology_stack: payload.technology_stack || '', apis_integrations: payload.apis_integrations || '', product_domain: payload.product_domain || '', interface_details: payload.interface_details || '' }] : [createEmptyProduct()]),
    technology_stack: payload.technology_stack || '',
    apis_integrations: payload.apis_integrations || '',
    product_domain: payload.product_domain || '',
    interface_details: payload.interface_details || '',
    customer_feedback: payload.customer_feedback || '',
    demo_video_link: payload.demo_video_link || '',
    supporting_links: payload.supporting_links || '',
  }
}

function SavedFoundingTeamPhoto({ photoUrl, token, label }) {
  const [imageUrl, setImageUrl] = useState('')
  const filename = String(photoUrl || '').split('/').pop()
  useEffect(() => {
    let cancelled = false
    let objectUrl = ''
    if (!token || !/^[a-f0-9]{32}\.(jpg|png|webp)$/.test(filename)) {
      setImageUrl('')
      return () => { cancelled = true }
    }
    fetch(API_BASE_URL + '/api/founding-team/photo/' + filename, {
      headers: { Authorization: 'Bearer ' + token },
    })
      .then((response) => {
        if (!response.ok) throw new Error('Photo unavailable')
        return response.blob()
      })
      .then((blob) => {
        if (cancelled) return
        objectUrl = URL.createObjectURL(blob)
        setImageUrl(objectUrl)
      })
      .catch(() => { if (!cancelled) setImageUrl('') })
    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [filename, token])
  return imageUrl
    ? <img className="company-saved-team-photo" src={imageUrl} alt={label + ' profile'} />
    : <div className="company-saved-team-photo-placeholder">No photo</div>
}

function CompanyProfileView({ form, token, onEdit, onDelete, deleting, onReturn }) {
  const [teamData, setTeamData] = useState(null)
  const [teamLoading, setTeamLoading] = useState(true)
  const [teamError, setTeamError] = useState('')

  useEffect(() => {
    let cancelled = false
    async function loadTeamDetails() {
      setTeamLoading(true)
      setTeamError('')
      try {
        const response = await fetch(`${API_BASE_URL}/api/founding-team/`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        const payload = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(getErrorMessage(payload))
        if (!cancelled) setTeamData(payload)
      } catch (requestError) {
        if (!cancelled) setTeamError(requestError.message || 'Unable to load founding team details.')
      } finally {
        if (!cancelled) setTeamLoading(false)
      }
    }
    loadTeamDetails()
    return () => { cancelled = true }
  }, [token])

  const display = (value) => {
    if (Array.isArray(value)) return value.length ? value.filter(Boolean).join(', ') : 'Not provided'
    return value === null || value === undefined || String(value).trim() === '' ? 'Not provided' : String(value)
  }
  const fields = (items) => (
    <div className="company-saved-grid">
      {items.map(([label, value]) => (
        <div className="company-saved-item" key={label}>
          <span>{label}</span>
          <p>{display(value)}</p>
        </div>
      ))}
    </div>
  )
  return (
    <main className="dashboard-page company-profile-page company-saved-view">
      <div className="company-saved-heading">
        <span className="eyebrow">SAVED INFORMATION</span>
        <h1>{display(form.startup_name)}</h1>
        <p>{display(form.industry_sector)} · {display(form.business_model)}</p>
      </div>
      <section className="company-form-card">
        <h2>Company information</h2>
        {form.company_logo && <div className="company-saved-logo-wrap"><img className="company-saved-logo" src={form.company_logo} alt="Company logo" /></div>}
        {fields([
          ['Startup name', form.startup_name], ['Year of registration', form.year_of_registration],
          ['Country', form.country], ['State', form.state], ['District', form.district],
          ['Brief about company', form.about_company], ['Industry sector', form.industry_sector],
          ['Business model', form.business_model], ['Vision', form.vision], ['Mission', form.mission],
          ['Company goals', form.company_goals], ['SDG goals', form.sdg_goals],
        ])}
      </section>
      <section className="company-form-card">
        <h2>Website and social media</h2>
        {fields([
          ['Website', form.company_website], ['LinkedIn', form.linkedin_url],
          ['Instagram', form.instagram_link], ['Facebook', form.facebook_link],
          ['YouTube', form.youtube_link], ['X (Twitter)', form.twitter_link],
        ])}
      </section>
      <section className="company-form-card">
        <h2>Contact information</h2>
        {fields([
          ['Contact person', form.contact_person_name], ['Contact email', form.contact_email],
          ['Contact phone', form.contact_phone],
        ])}
      </section>
      <section className="company-form-card company-saved-team-section">
        <h2>Founding Team</h2>
        {teamLoading ? (
          <p>Loading founding team details…</p>
        ) : teamError ? (
          <p>{teamError}</p>
        ) : (
          <>
            <div className="company-saved-grid">
              <div className="company-saved-item">
                <span>Total interns</span>
                <p>{display(teamData?.intern_total_count)}</p>
              </div>
              <div className="company-saved-item">
                <span>Total team members</span>
                <p>{display(teamData?.total_team_members)}</p>
              </div>
            </div>
            {teamData?.founder_details && (
              <div className="company-saved-subcard">
                <div className="company-saved-team-person-heading"><SavedFoundingTeamPhoto photoUrl={teamData.founder_details.photo_url} token={token} label="Founder" /><h3>Founder Details</h3></div>
                {fields([
                  ['Name', teamData.founder_details.name], ['Introduction', teamData.founder_details.one_liner],
                  ['Gender', teamData.founder_details.gender],
                  ['State', teamData.founder_details.state], ['District', teamData.founder_details.district],
                  ['Category', teamData.founder_details.category],
                  ['Shareholding in company (%)', teamData.founder_details.shareholding_percentage],
                  ['Years of experience', teamData.founder_details.years_of_experience],
                  ['Email', teamData.founder_details.email], ['Phone', teamData.founder_details.phone],
                  ['LinkedIn', teamData.founder_details.linkedin_url], ['Website / portfolio', teamData.founder_details.website_url],
                  ['Education', teamData.founder_details.education], ['Certifications', teamData.founder_details.certifications],
                  ['Professional experience', teamData.founder_details.experience],
                  ['Company work / contributions', teamData.founder_details.company_work],
                  ['Key roles and responsibilities', teamData.founder_details.key_roles],
                ])}
              </div>
            )}
            {(teamData?.co_founders || []).map((member, index) => (
              <div className="company-saved-subcard" key={member.email || index}>
                <div className="company-saved-team-person-heading"><SavedFoundingTeamPhoto photoUrl={member.photo_url} token={token} label="Co-founder" /><h3>Co-founder {index + 1}: {display(member.name)}</h3></div>
                {fields([
                  ['Introduction', member.one_liner], ['Gender', member.gender],
                  ['State', member.state], ['District', member.district], ['Category', member.category],
                  ['Shareholding in company (%)', member.shareholding_percentage],
                  ['Years of experience', member.years_of_experience], ['Email', member.email],
                  ['Phone', member.phone], ['LinkedIn', member.linkedin_url],
                  ['Website / portfolio', member.website_url], ['Education', member.education],
                  ['Certifications', member.certifications], ['Professional experience', member.experience],
                  ['Company work / contributions', member.company_work],
                  ['Key roles and responsibilities', member.key_roles],
                ])}
              </div>
            ))}
            {(teamData?.team_members || []).map((member, index) => (
              <div className="company-saved-subcard" key={member.email || index}>
                <div className="company-saved-team-person-heading"><SavedFoundingTeamPhoto photoUrl={member.photo_url} token={token} label="Team member" /><h3>Team Member {index + 1}: {display(member.name)}</h3></div>
                {fields([
                  ['Introduction', member.one_liner], ['Gender', member.gender],
                  ['Years of experience', member.years_of_experience], ['Email', member.email],
                  ['Phone', member.phone], ['LinkedIn', member.linkedin_url],
                  ['Website / portfolio', member.website_url], ['Education', member.education],
                  ['Certifications', member.certifications], ['Professional experience', member.experience],
                  ['Company work / contributions', member.company_work],
                  ['Key roles and responsibilities', member.key_roles],
                ])}
              </div>
            ))}
            {!teamData?.founder_details && !(teamData?.co_founders || []).length && !(teamData?.team_members || []).length && (
              <p>Founding team details have not been added yet.</p>
            )}
          </>
        )}
      </section>
      <section className="company-form-card">
        <h2>Problem addressed</h2>
        {fields([
          ['Main problem', form.main_problem], ['Ideal customer profile', form.ideal_customer_profile],
          ['Secondary problems', form.secondary_problems],
        ])}
      </section>
      <section className="company-form-card">
        <h2>Solution details</h2>
        {fields([
          ['Problems addressed by solution', form.solution_addressed_problems],
          ['Detailed solution', form.solution_brief], ['Impact of solution', form.impact_of_solution],
          ['Type of solution', form.solution_type],
        ])}
        {form.services?.some((item) => item.name || item.description) && (
          <>
            <h3>Services</h3>
            {form.services.filter((item) => item.name || item.description).map((item, index) => (
              <div className="company-saved-subcard" key={index}>
                <h4>Service {index + 1}: {display(item.name)}</h4>
                {fields([['Description', item.description], ['Pricing type', item.pricing_type], ['Amount', item.price_amount], ['Pricing details', item.pricing_details]])}
              </div>
            ))}
          </>
        )}
      </section>
      <section className="company-form-card">
        <h2>Technology and product details</h2>
        {form.products?.some((item) => item.name || item.description || item.technology_stack) ? form.products.filter((item) => item.name || item.description || item.technology_stack).map((item, index) => (
          <div className="company-saved-subcard" key={index}>
            <h3>Product {index + 1}: {display(item.name)}</h3>
            {fields([
              ['Product description', item.description], ['Product domain', item.product_domain],
              ['Technology stack', item.technology_stack], ['APIs / integrations', item.apis_integrations],
              ['Interface / product experience', item.interface_details],
            ])}
          </div>
        )) : fields([
          ['Technology stack', form.technology_stack], ['APIs / integrations', form.apis_integrations],
          ['Product domain', form.product_domain], ['Interface details', form.interface_details],
        ])}
      </section>
      <section className="company-form-card">
        <h2>References and customer validation</h2>
        {fields([
          ['Customer feedback', form.customer_feedback], ['Demo / presentation video', form.demo_video_link],
          ['Supporting links', form.supporting_links],
        ])}
      </section>
      <div className="company-saved-view-footer">
        <div className="company-profile-view-actions">
          <button className="button-primary company-edit-button" type="button" onClick={onEdit}><Pencil size={16} /> Edit Profile</button>
          <button className="company-delete-startup-button" type="button" onClick={onDelete} disabled={deleting}><Trash2 size={16} /> {deleting ? 'Deleting profile…' : 'Delete Profile'}</button>
        </div>
        <button className="company-cancel-button company-saved-return-button" type="button" onClick={onReturn}>Return</button>
      </div>
    </main>
  )
}

function CompanyProfilePage({ user, token }) {
  const [form, setForm] = useState(() => createEmptyCompanyForm())
  const [savedForm, setSavedForm] = useState(() => createEmptyCompanyForm())
  const [loading, setLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [reloadCount, setReloadCount] = useState(0)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState(true)
  const [viewingProfile, setViewingProfile] = useState(false)
  const [profileCompleted, setProfileCompleted] = useState(false)
  const [isPublic, setIsPublic] = useState(false)
  const [visibilitySaving, setVisibilitySaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [activeProfileTab, setActiveProfileTab] = useState('company')
  const [solutionProblemPickerOpen, setSolutionProblemPickerOpen] = useState(false)
  const [foundingTeamTabOpened, setFoundingTeamTabOpened] = useState(false)
  const [foundingTeamViewRequested, setFoundingTeamViewRequested] = useState(0)

  useEffect(() => {
    let cancelled = false

    async function loadCompanyProfile() {
      setLoading(true)
      setLoadFailed(false)
      setError('')
      try {
        const response = await fetch(`${API_BASE_URL}/api/company-profile/`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        const payload = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(getErrorMessage(payload))

        const loadedForm = companyFormFromApi(payload)
        if (!cancelled) {
          setForm(loadedForm)
          setSavedForm(loadedForm)
          setProfileCompleted(Boolean(payload.profile_completed))
          setIsPublic(Boolean(payload.is_public))
          setEditing(true)
        }
      } catch (requestError) {
        if (!cancelled) {
          setError(requestError.message || 'Unable to load your company profile.')
          setLoadFailed(true)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadCompanyProfile()
    return () => { cancelled = true }
  }, [token, user, reloadCount])

  async function handlePublicVisibilityChange() {
    setVisibilitySaving(true)
    setError('')
    setSuccess('')
    try {
      const response = await fetch(`${API_BASE_URL}/api/public/visibility`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ is_public: !isPublic }),
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(getErrorMessage(payload))
      setIsPublic(Boolean(payload.is_public))
      setSuccess(payload.is_public ? 'Your startup is now visible on the public View Dashboard.' : 'Your startup has been hidden from the public View Dashboard.')
    } catch (requestError) {
      setError(requestError.message || 'Unable to update public visibility.')
    } finally {
      setVisibilitySaving(false)
    }
  }

  function handleCompanyLogoChange(event) {
    const file = event.target.files?.[0]
    if (!file) return
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Upload the company logo as PNG, JPG or WEBP.')
      event.target.value = ''
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Company logo must be 2 MB or smaller.')
      event.target.value = ''
      return
    }
    const reader = new FileReader()
    reader.onload = () => { updateField('company_logo', String(reader.result || '')); setError('') }
    reader.onerror = () => setError('Unable to read the company logo. Please try again.')
    reader.readAsDataURL(file)
  }

  function updateField(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
      ...(field === 'main_problem' && current.main_problem !== value
        ? { solution_addressed_problems: current.solution_addressed_problems.filter((problem) => problem !== current.main_problem) }
        : {}),
    }))
    setSuccess('')
  }

  function updateService(index, field, value) { setForm((current) => ({ ...current, services: current.services.map((item, i) => i === index ? { ...item, [field]: value } : item) })); setSuccess('') }
  function addService() { setForm((current) => current.services.length >= 20 ? current : { ...current, services: [...current.services, createEmptyService()] }) }
  function removeService(index) { setForm((current) => ({ ...current, services: current.services.filter((_, i) => i !== index) })) }
  function updateProduct(index, field, value) { setForm((current) => ({ ...current, products: current.products.map((item, i) => i === index ? { ...item, [field]: value } : item) })); setSuccess('') }
  function addProduct() { setForm((current) => current.products.length >= 20 ? current : { ...current, products: [...current.products, createEmptyProduct()] }) }
  function removeProduct(index) { setForm((current) => ({ ...current, products: current.products.filter((_, i) => i !== index) })) }
  function removeMainProblem() {
    setForm((current) => {
      const remaining = current.secondary_problems.map((problem) => problem.trim()).filter(Boolean)
      if (!remaining.length) return current
      const [promotedProblem, ...otherProblems] = remaining
      return { ...current, main_problem: promotedProblem, secondary_problems: otherProblems, solution_addressed_problems: current.solution_addressed_problems.filter((problem) => problem !== current.main_problem) }
    })
    setSuccess('')
  }

  function updateRegistrationYear(value) {
    const currentYear = new Date().getFullYear()
    const selectedYear = Number(value)

    if (value && selectedYear > currentYear) {
      setForm((current) => ({ ...current, year_of_registration: '' }))
      setError(`Registration year cannot be in the future. The latest allowed year is ${currentYear}.`)
      setSuccess('')
      return
    }

    updateField('year_of_registration', value)
    setError('')
  }

  function updateSecondaryProblem(index, value) {
    setForm((current) => {
      const previousProblem = current.secondary_problems[index]
      return {
        ...current,
        secondary_problems: current.secondary_problems.map((problem, problemIndex) =>
          problemIndex === index ? value : problem
        ),
        solution_addressed_problems: previousProblem === value
          ? current.solution_addressed_problems
          : current.solution_addressed_problems.filter((problem) => problem !== previousProblem),
      }
    })
    setSuccess('')
  }

  function addSecondaryProblem() {
    setForm((current) => {
      if (current.secondary_problems.length >= 10) return current
      return { ...current, secondary_problems: [...current.secondary_problems, ''] }
    })
  }

  function removeSecondaryProblem(index) {
    setForm((current) => {
      const removedProblem = current.secondary_problems[index]
      const remainingProblems = current.secondary_problems.filter((_, problemIndex) => problemIndex !== index)
      return {
        ...current,
        secondary_problems: remainingProblems,
        solution_addressed_problems: current.solution_addressed_problems.filter(
          (problem) => problem !== removedProblem
        ),
      }
    })
  }

  function toggleSolutionProblem(problem, checked) {
    setForm((current) => ({
      ...current,
      solution_addressed_problems: checked
        ? [...current.solution_addressed_problems, problem]
        : current.solution_addressed_problems.filter((item) => item !== problem),
    }))
    setSuccess('')
  }

  function toggleSdgGoal(goalId, checked) {
    setForm((current) => ({
      ...current,
      sdg_goals: checked
        ? [...current.sdg_goals, goalId]
        : current.sdg_goals.filter((goal) => goal !== goalId),
    }))
    setSuccess('')
  }

  function handleCancelEdit() {
    setForm(savedForm)
    setEditing(false)
    setError('')
    setSuccess('')
  }

  async function handleSave(event) {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (activeProfileTab === 'company') {
      const currentYear = new Date().getFullYear()
      const registrationYear = Number(form.year_of_registration)
      if (!Number.isInteger(registrationYear) || registrationYear < 1800 || registrationYear > currentYear) {
        setError(`Enter a valid registration year between 1800 and ${currentYear}. Future years are not allowed.`)
        return
      }
    }

    const secondaryProblems = form.secondary_problems.map((problem) => problem.trim()).filter(Boolean)
    const cleanServices = form.services.map((item) => ({ ...item, name: (item.name || '').trim(), description: (item.description || '').trim(), price_amount: (item.price_amount || '').trim(), currency: (item.currency || 'INR').trim().toUpperCase(), pricing_details: (item.pricing_details || '').trim() })).filter((item) => item.name || item.description || item.pricing_type)
    const cleanProducts = form.products.map((item) => ({ ...item, name: (item.name || '').trim(), description: (item.description || '').trim(), technology_stack: (item.technology_stack || '').trim(), apis_integrations: (item.apis_integrations || '').trim(), product_domain: (item.product_domain || '').trim(), interface_details: (item.interface_details || '').trim() })).filter((item) => item.name || item.description || item.technology_stack || item.product_domain)
    if (activeProfileTab === 'company') {
      if (!form.startup_name.trim() || !form.company_logo || !form.country.trim() || !form.state.trim() || !form.district.trim() || !form.year_of_registration || !form.about_company.trim()
        || !form.industry_sector.trim() || !form.business_model.trim()
        || !form.vision.trim() || !form.mission.trim() || !form.company_goals.trim()
        || !form.company_website.trim() || !form.linkedin_url.trim()
        || !form.contact_person_name.trim() || !form.contact_email.trim() || !form.contact_phone.trim()) {
        setError('Please complete all required fields in Company Details.')
        return
      }
    }

    if (activeProfileTab === 'need-innovation') {
      if (!form.main_problem.trim() || !form.solution_brief.trim() || !form.impact_of_solution.trim() || !form.solution_type) {
        setError('Please complete all required fields in Need & Innovation.')
        return
      }
      if (form.solution_addressed_problems.length === 0) {
        setError('Select at least one problem that your solution addresses.')
        return
      }
      const allowedProblems = [form.main_problem.trim(), ...secondaryProblems]
      if (form.solution_addressed_problems.some((problem) => !allowedProblems.includes(problem))) {
        setError('Please review the selected problems addressed by your solution.')
        return
      }
      if (['Service', 'Both'].includes(form.solution_type) && (!cleanServices.length || cleanServices.some((item) => !item.name || !item.description || !item.pricing_type || (['Fixed Price', 'Hourly Rate', 'Subscription'].includes(item.pricing_type) && (!item.price_amount || Number(item.price_amount) <= 0))))) {
        setError('Complete every service name, description and pricing. Paid pricing types need a valid amount.')
        return
      }
    }

    if (activeProfileTab === 'innovation-showcase' && ['Product', 'Both'].includes(form.solution_type)
      && (!cleanProducts.length || cleanProducts.some((item) => !item.name || !item.description || !item.technology_stack || !item.apis_integrations || !item.product_domain || !item.interface_details))) {
      setError('Complete all product and technology details for every product.')
      return
    }

    setSaving(true)
    try {
      const requestBody = {
        ...form,
        startup_name: form.startup_name.trim(),
        year_of_registration: Number(form.year_of_registration),
        company_logo: form.company_logo,
        country: form.country.trim(),
        state: form.state.trim(),
        district: form.district.trim(),
        about_company: form.about_company.trim(),
        industry_sector: form.industry_sector.trim(),
        business_model: form.business_model.trim(),
        vision: form.vision.trim(),
        mission: form.mission.trim(),
        company_goals: form.company_goals.trim(),
        sdg_goals: form.sdg_goals,
        company_website: form.company_website.trim(),
        linkedin_url: form.linkedin_url.trim(),
        instagram_link: form.instagram_link.trim() || null,
        twitter_link: form.twitter_link.trim() || null,
        facebook_link: form.facebook_link.trim() || null,
        youtube_link: form.youtube_link.trim() || null,
        contact_person_name: form.contact_person_name.trim(),
        contact_email: form.contact_email.trim().toLowerCase(),
        contact_phone: form.contact_phone.trim(),
        main_problem: form.main_problem.trim(),
        ideal_customer_profile: form.ideal_customer_profile.trim() || null,
        secondary_problems: secondaryProblems,
        solution_addressed_problems: form.solution_addressed_problems,
        solution_brief: form.solution_brief.trim(),
        impact_of_solution: form.impact_of_solution.trim(),
        services: cleanServices,
        products: cleanProducts,
        technology_stack: cleanProducts[0]?.technology_stack || '',
        apis_integrations: cleanProducts[0]?.apis_integrations || '',
        product_domain: cleanProducts[0]?.product_domain || '',
        interface_details: cleanProducts[0]?.interface_details || '',
        customer_feedback: form.customer_feedback.trim() || null,
        demo_video_link: form.demo_video_link.trim() || null,
        supporting_links: form.supporting_links.trim() || null,
      }

      const sectionFieldGroups = {
        company: ['startup_name', 'year_of_registration', 'company_logo', 'country', 'state', 'district', 'about_company', 'industry_sector', 'business_model', 'vision', 'mission', 'company_goals', 'sdg_goals', 'company_website', 'linkedin_url', 'instagram_link', 'twitter_link', 'facebook_link', 'youtube_link', 'contact_person_name', 'contact_email', 'contact_phone'],
        'need-innovation': ['main_problem', 'ideal_customer_profile', 'secondary_problems', 'solution_addressed_problems', 'solution_brief', 'impact_of_solution', 'solution_type', 'services'],
        'innovation-showcase': ['products', 'customer_feedback', 'demo_video_link', 'supporting_links'],
      }
      const requestFields = sectionFieldGroups[activeProfileTab] || []
      const sectionRequestBody = Object.fromEntries(requestFields.map((field) => [field, requestBody[field]]))

      const response = await fetch(`${API_BASE_URL}/api/company-profile/`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(sectionRequestBody),
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(getErrorMessage(payload))

      const updatedForm = companyFormFromApi(payload)
      setForm(updatedForm)
      setSavedForm(updatedForm)
      setProfileCompleted(Boolean(payload.profile_completed))
      setEditing(true)
      setSuccess(activeProfileTab === 'company' ? 'Company Details saved successfully.' : activeProfileTab === 'need-innovation' ? 'Need & Innovation saved successfully.' : 'Innovation Showcase saved successfully.')
    } catch (requestError) {
      setError(requestError.message || 'Unable to save your company profile.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteStartup() {
    const confirmed = window.confirm(
      'Delete this startup profile permanently? This will remove the company profile, founding team details, startup pitch data and linked application records. Your login account will remain active. This action cannot be undone.'
    )
    if (!confirmed) return

    setDeleting(true)
    setError('')
    setSuccess('')
    try {
      const response = await fetch(`${API_BASE_URL}/api/company-profile/`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(getErrorMessage(payload))
      setForm(createEmptyCompanyForm())
      setSavedForm(createEmptyCompanyForm())
      setProfileCompleted(false)
      setEditing(true)
      setSuccess(payload.message || 'Startup profile deleted successfully.')
    } catch (deleteError) {
      setError(deleteError.message || 'Unable to delete the startup profile.')
    } finally {
      setDeleting(false)
    }
  }

  const problemOptions = [
    ...(form.main_problem.trim() ? [form.main_problem.trim()] : []),
    ...form.secondary_problems.map((problem) => problem.trim()).filter(Boolean),
  ].filter((problem, index, all) => all.indexOf(problem) === index)

  const fieldDisabled = !editing

  if (viewingProfile) {
    return <CompanyProfileView form={savedForm} token={token} onEdit={() => { setForm(savedForm); setEditing(true); setViewingProfile(false); setError(''); setSuccess('') }} onDelete={handleDeleteStartup} deleting={deleting} onReturn={() => { setForm(savedForm); setEditing(true); setViewingProfile(false); setError(''); setSuccess('') }} />
  }

  return (
    <main className="dashboard-page company-profile-page">
      <div className="company-profile-topline">
        <div className="company-page-heading">
          <span className="eyebrow"><Building2 size={15} /> FOUNDER WORKSPACE / COMPANY PROFILE</span>
          <h1>Company Profile</h1>
          <p>Complete your startup information so incubators and partners can understand your company.</p>
        </div>
        <div className="company-profile-actions">
          <span className={profileCompleted ? 'company-completion complete' : 'company-completion'}>
            <CheckCircle2 size={15} /> {profileCompleted ? 'Profile completed' : 'Profile required'}
          </span>
          <button className="company-cancel-button" type="button" onClick={handlePublicVisibilityChange} disabled={visibilitySaving || !profileCompleted}>
            <Globe size={16} /> {visibilitySaving ? 'Updating…' : isPublic ? 'Unpublish Startup' : 'Publish Startup'}
          </button>
          {activeProfileTab !== 'founding-team' && editing && (
            <button className="company-cancel-button" type="button" onClick={() => { setForm(savedForm); setEditing(false); setViewingProfile(true); setError(''); setSuccess('') }} disabled={saving}>
              <Eye size={16} /> {activeProfileTab === 'company' ? 'View Company Details' : activeProfileTab === 'need-innovation' ? 'View Need & Innovation' : 'View Innovation Showcase'}
            </button>
          )}
        </div>
      </div>

      <div className="company-profile-tabs" role="tablist" aria-label="Company details tabs">
        <button type="button" role="tab" aria-selected={activeProfileTab === 'company'} className={activeProfileTab === 'company' ? 'active' : ''} onClick={() => setActiveProfileTab('company')}>
          <Building2 size={17} /> Company Details
        </button>
        <button type="button" role="tab" aria-selected={activeProfileTab === 'founding-team'} className={activeProfileTab === 'founding-team' ? 'active' : ''} onClick={() => { setActiveProfileTab('founding-team'); setFoundingTeamTabOpened(true) }}>
          <UserRound size={17} /> Founding Team
        </button>
        <button type="button" role="tab" aria-selected={activeProfileTab === 'need-innovation'} className={activeProfileTab === 'need-innovation' ? 'active' : ''} onClick={() => setActiveProfileTab('need-innovation')}>
          <ClipboardList size={17} /> Need &amp; Innovation
        </button>
        <button type="button" role="tab" aria-selected={activeProfileTab === 'innovation-showcase'} className={activeProfileTab === 'innovation-showcase' ? 'active' : ''} onClick={() => setActiveProfileTab('innovation-showcase')}>
          <Sparkles size={17} /> Innovation Showcase
        </button>
      </div>

      <div hidden={activeProfileTab === 'founding-team'}>
      {loading ? (
        <section className="company-form-card">
          <div className="company-loading">Loading your company information…</div>
        </section>
      ) : loadFailed ? (
        <section className="company-form-card company-load-error" role="alert">
          <h2>Could not load your company profile</h2>
          <p>{error || 'Check your connection and try again. Your saved company information has not been changed.'}</p>
          <button type="button" className="company-add-button" onClick={() => setReloadCount((count) => count + 1)}>Try again</button>
        </section>
      ) : (
        <form className="company-profile-form" onSubmit={handleSave}>
          <fieldset className="company-profile-fieldset" disabled={fieldDisabled}>
                        {activeProfileTab === 'company' && <>
<section className="company-form-card">
              <div className="company-form-title">
                <span className="company-section-icon"><Building2 size={18} /></span>
                <div>
                  <h2>Company Identity</h2>
                  <p>Official information, business direction and online presence.</p>
                </div>
              </div>

              <div className="company-fields-grid">
                <div className="company-field">
                  <label htmlFor="company_startup_name">Startup name <span className="required-star">*</span></label>
                  <input id="company_startup_name" type="text" value={form.startup_name} onChange={(event) => updateField('startup_name', event.target.value)} placeholder="Enter your startup name" minLength={2} maxLength={255} required />
                </div>

                <div className="company-field">
                  <label htmlFor="company_logo">Company logo <span className="required-star">*</span></label>
                  <input id="company_logo" type="file" accept="image/png,image/jpeg,image/webp" onChange={handleCompanyLogoChange} required={!form.company_logo} />
                  <small>PNG, JPG or WEBP · Maximum 2 MB.</small>
                  {form.company_logo && <img className="company-logo-preview" src={form.company_logo} alt="Company logo preview" />}
                </div>

                <div className="company-field">
                  <label htmlFor="company_country">Country <span className="required-star">*</span></label>
                  <input id="company_country" type="text" value={form.country} onChange={(event) => updateField('country', event.target.value)} placeholder="Enter country" maxLength={120} required />
                </div>

                <div className="company-field">
                  <label htmlFor="company_state">State <span className="required-star">*</span></label>
                  <input id="company_state" type="text" value={form.state} onChange={(event) => updateField('state', event.target.value)} placeholder="Enter state" maxLength={120} required />
                </div>

                <div className="company-field">
                  <label htmlFor="company_district">District <span className="required-star">*</span></label>
                  <input id="company_district" type="text" value={form.district} onChange={(event) => updateField('district', event.target.value)} placeholder="Enter district" maxLength={120} required />
                </div>

                <div className="company-field">
                  <label htmlFor="company_registration_year">Year of registration <span className="required-star">*</span></label>
                  <div className="company-year-input">
                    <CalendarDays size={17} />
                    <input id="company_registration_year" type="number" inputMode="numeric" min="1800" max={new Date().getFullYear()} value={form.year_of_registration} onChange={(event) => updateRegistrationYear(event.target.value)} placeholder="e.g. 2024" required />
                  </div>
                  
                </div>

                <div className="company-field company-field-full">
                  <label htmlFor="company_about">Brief about company <span className="required-star">*</span></label>
                  <textarea id="company_about" value={form.about_company} onChange={(event) => updateField('about_company', event.target.value)} placeholder="Briefly describe what your company does, who it serves, and the value it provides." rows={4} minLength={5} maxLength={5000} required />
                </div>

                <div className="company-field">
                  <label htmlFor="company_industry">Industry / sector <span className="required-star">*</span></label>
                  <input id="company_industry" type="text" value={form.industry_sector} onChange={(event) => updateField('industry_sector', event.target.value)} placeholder="e.g. HealthTech, EdTech, Agriculture" maxLength={150} required />
                </div>

                <div className="company-field">
                  <label htmlFor="company_business_model">Business model <span className="required-star">*</span></label>
                  <input id="company_business_model" type="text" value={form.business_model} onChange={(event) => updateField('business_model', event.target.value)} placeholder="e.g. B2B, B2C, SaaS, Marketplace" maxLength={120} required />
                </div>

                <div className="company-field company-field-full">
                  <label htmlFor="company_vision">Vision <span className="required-star">*</span></label>
                  <textarea id="company_vision" value={form.vision} onChange={(event) => updateField('vision', event.target.value)} placeholder="What long-term change does your company want to create?" rows={3} maxLength={3000} required />
                </div>

                <div className="company-field company-field-full">
                  <label htmlFor="company_mission">Mission <span className="required-star">*</span></label>
                  <textarea id="company_mission" value={form.mission} onChange={(event) => updateField('mission', event.target.value)} placeholder="What does your company do and why?" rows={3} maxLength={3000} required />
                </div>

                <div className="company-field company-field-full">
                  <label htmlFor="company_goals">Company goals <span className="required-star">*</span></label>
                  <textarea id="company_goals" value={form.company_goals} onChange={(event) => updateField('company_goals', event.target.value)} placeholder="Describe the key goals your company wants to achieve." rows={3} maxLength={5000} required />
                </div>

                <div className="company-sdg-section company-field-full">
                  <div className="company-sdg-heading">
                    <div>
                      <label>UN Sustainable Development Goals (SDGs)</label>
                      <p>Select the goals that your company contributes to. You can select more than one.</p>
                    </div>
                    <span>{form.sdg_goals.length} of 17 selected</span>
                  </div>
                  <div className="company-sdg-grid">
                    {SUSTAINABLE_DEVELOPMENT_GOALS.map((goal) => (
                      <label
                        className={`company-sdg-option${form.sdg_goals.includes(goal.id) ? ' selected' : ''}`}
                        key={goal.id}
                        style={{ '--sdg-color': goal.color }}
                      >
                        <input
                          type="checkbox"
                          checked={form.sdg_goals.includes(goal.id)}
                          onChange={(event) => toggleSdgGoal(goal.id, event.target.checked)}
                        />
                        <span className="company-sdg-number">{goal.id}</span>
                        <strong>{goal.name}</strong>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="company-field">
                  <label htmlFor="company_website">Company website <span className="required-star">*</span></label>
                  <div className="company-icon-input"><Globe size={17} /><input id="company_website" type="url" value={form.company_website} onChange={(event) => updateField('company_website', event.target.value)} placeholder="https://yourcompany.com" required /></div>
                </div>

                <div className="company-field">
                  <label htmlFor="company_linkedin">LinkedIn URL <span className="required-star">*</span></label>
                  <div className="company-icon-input"><Globe size={17} /><input id="company_linkedin" type="url" value={form.linkedin_url} onChange={(event) => updateField('linkedin_url', event.target.value)} placeholder="https://linkedin.com/company/..." required /></div>
                </div>

                <div className="company-field">
                  <label htmlFor="company_instagram">Instagram link </label>
                  <input id="company_instagram" type="url" value={form.instagram_link} onChange={(event) => updateField('instagram_link', event.target.value)} placeholder="https://instagram.com/yourcompany" />
                </div>

                <div className="company-field">
                  <label htmlFor="company_twitter">Twitter link </label>
                  <input id="company_twitter" type="url" value={form.twitter_link} onChange={(event) => updateField('twitter_link', event.target.value)} placeholder="https://twitter.com/yourcompany" />
                </div>

                <div className="company-field">
                  <label htmlFor="company_facebook">Facebook link </label>
                  <input id="company_facebook" type="url" value={form.facebook_link} onChange={(event) => updateField('facebook_link', event.target.value)} placeholder="https://facebook.com/yourcompany" />
                </div>

                <div className="company-field">
                  <label htmlFor="company_youtube">YouTube link </label>
                  <input id="company_youtube" type="url" value={form.youtube_link} onChange={(event) => updateField('youtube_link', event.target.value)} placeholder="https://youtube.com/@yourcompany" />
                </div>
              </div>
            </section>

            <section className="company-form-card">
              <div className="company-form-title">
                <span className="company-section-icon"><UserRound size={18} /></span>
                <div>
                  <h2>Company Contact Details</h2>
                  <p>How incubators and partners can contact your company.</p>
                </div>
              </div>

              <div className="company-fields-grid">
                <div className="company-field">
                  <label htmlFor="contact_person">Person name <span className="required-star">*</span></label>
                  <input id="contact_person" type="text" value={form.contact_person_name} onChange={(event) => updateField('contact_person_name', event.target.value)} placeholder="Enter contact person's name" minLength={2} maxLength={255} required />
                </div>

                <div className="company-field">
                  <label htmlFor="contact_email">Contact email <span className="required-star">*</span></label>
                  <div className="company-icon-input"><Mail size={17} /><input id="contact_email" type="email" value={form.contact_email} onChange={(event) => updateField('contact_email', event.target.value)} placeholder="contact@yourcompany.com" required /></div>
                </div>

                <div className="company-field">
                  <label htmlFor="contact_phone">Phone number <span className="required-star">*</span></label>
                  <div className="company-icon-input"><Phone size={17} /><input id="contact_phone" type="tel" value={form.contact_phone} onChange={(event) => updateField('contact_phone', event.target.value)} placeholder="+91 98765 43210" minLength={7} maxLength={30} required /></div>
                </div>
              </div>
            </section>

                        </>}

            {activeProfileTab === 'need-innovation' && <>
<section className="company-form-card">
              <div className="company-form-title">
                <span className="company-section-icon"><ClipboardList size={18} /></span>
                <div>
                  <h2>Problem Addressed</h2>
                  <p>Explain the problems your startup is working to solve.</p>
                </div>
              </div>

              <div className="company-field company-field-full company-problem-main">
                <label htmlFor="main_problem">Main problem <span className="required-star">*</span></label>
                <textarea id="main_problem" value={form.main_problem} onChange={(event) => updateField('main_problem', event.target.value)} placeholder="Describe the main problem your target users or customers face." rows={4} maxLength={5000} required />
                {editing && form.secondary_problems.some((problem) => problem.trim()) && <button className="company-remove-button problem-main-remove" type="button" onClick={removeMainProblem}><Trash2 size={15} /> Delete main problem (promote next problem)</button>}
              </div>

              <div className="company-field company-field-full">
                <label htmlFor="ideal_customer_profile">Target Users</label>
                <textarea id="ideal_customer_profile" value={form.ideal_customer_profile} onChange={(event) => updateField('ideal_customer_profile', event.target.value)} placeholder="Describe the people or organisations your product or service is designed for, such as students, farmers, small businesses or healthcare providers." rows={3} maxLength={5000} />
                <small className="company-helper-text">Describe the specific people, groups or organisations who will use or benefit from your solution.</small>
              </div>

              <div className="company-secondary-heading">
                <div>
                  <label>Secondary problems </label>
                  <small>Add, edit or remove additional problems. You can promote a secondary problem to become the main problem.</small>
                </div>
                {editing && form.secondary_problems.length < 10 && (
                  <button className="company-add-button" type="button" onClick={addSecondaryProblem}><Plus size={16} /> Add another problem</button>
                )}
              </div>

              <div className="company-secondary-list">
                {form.secondary_problems.map((problem, index) => (
                  <div className="company-secondary-row" key={index}>
                    <span className="secondary-index">{String(index + 1).padStart(2, '0')}</span>
                    <input type="text" value={problem} onChange={(event) => updateSecondaryProblem(index, event.target.value)} placeholder={`Enter secondary problem ${index + 1}`} minLength={5} maxLength={5000} required />
                    {editing && (
                      <button className="company-remove-button" type="button" onClick={() => removeSecondaryProblem(index)} aria-label={`Remove secondary problem ${index + 1}`}><Trash2 size={16} /></button>
                    )}
                  </div>
                ))}
              </div>
            </section>

            <section className="company-form-card">
              <div className="company-form-title">
                <span className="company-section-icon"><Rocket size={18} /></span>
                <div>
                  <h2>Solution Details</h2>
                  <p>Connect your solution to the problems listed above.</p>
                </div>
              </div>

                <div className="company-field company-field-full">
                  <label htmlFor="solution_brief">Detailed solution <span className="required-star">*</span></label>
                  <textarea id="solution_brief" value={form.solution_brief} onChange={(event) => updateField('solution_brief', event.target.value)} placeholder="Explain in detail how your product or service solves the selected problem(s)." rows={5} maxLength={5000} required />
                </div>

              <div className="company-field company-field-full">
                <label>Which problem does your solution address? <span className="required-star">*</span></label>
                {problemOptions.length ? (
                  <>
                    <button
                      type="button"
                      className="solution-problem-picker-trigger"
                      onClick={() => setSolutionProblemPickerOpen((open) => !open)}
                      aria-expanded={solutionProblemPickerOpen}
                    >
                      {solutionProblemPickerOpen ? 'Close problem list' : 'Select problems'}
                      <span>{form.solution_addressed_problems.length} selected</span>
                    </button>
                    {solutionProblemPickerOpen && (
                      <div className="company-problem-options">
                        {problemOptions.map((problem, index) => (
                          <label className="company-problem-option" key={`${index}-${problem}`}>
                            <input type="checkbox" checked={form.solution_addressed_problems.includes(problem)} onChange={(event) => toggleSolutionProblem(problem, event.target.checked)} />
                            <span>{index === 0 && problem === form.main_problem.trim() ? 'Main problem' : `Secondary problem ${form.secondary_problems.map((item) => item.trim()).filter(Boolean).indexOf(problem) + 1}`}</span>
                            <strong>{problem}</strong>
                          </label>
                        ))}
                      </div>
                    )}
                    <div className="solution-selected-problems">
                      {form.solution_addressed_problems.length ? form.solution_addressed_problems.map((problem) => (
                        <div className="solution-selected-problem" key={problem}>{problem}</div>
                      )) : <small className="company-helper-text">No problems selected yet.</small>}
                    </div>
                  </>
                ) : (
                  <div className="company-empty-problems">Add your main and secondary problems first. They will appear here.</div>
                )}
              </div>

              <div className="company-fields-grid solution-fields">


                <div className="company-field company-field-full">
                  <label htmlFor="impact_of_solution">Impact of solution <span className="required-star">*</span></label>
                  <textarea id="impact_of_solution" value={form.impact_of_solution} onChange={(event) => updateField('impact_of_solution', event.target.value)} placeholder="Describe the positive changes, benefits, outcomes or measurable impact your solution creates." rows={4} maxLength={5000} required />
                </div>

                <div className="company-field">
                  <label htmlFor="solution_type">Type of solution <span className="required-star">*</span></label>
                  <select id="solution_type" value={form.solution_type} onChange={(event) => { const nextType = event.target.value; updateField('solution_type', nextType); if (nextType === 'Product') setActiveProfileTab('innovation-showcase'); else if (nextType === 'Service' || nextType === 'Both') setActiveProfileTab('need-innovation'); }} required>
                    <option value="">Select solution type</option>
                    <option value="Service">Service</option>
                    <option value="Product">Product</option>
                    <option value="Both">Both (Service and Product)</option>
                  </select>
                </div>
              </div>
            </section>

            {(form.solution_type === 'Service' || form.solution_type === 'Both') && <section className="company-form-card solution-repeatable-card">
              <div className="company-secondary-heading"><div><label>Services <span className="required-star">*</span></label><small>Add each service separately, including its pricing.</small></div>{editing && <button className="company-add-button" type="button" onClick={addService} disabled={form.services.length >= 20}><Plus size={16} /> Add Another Service</button>}</div>
              <div className="solution-repeatable-list">{form.services.map((service, index) => <div className="solution-item-card" key={index}><div className="solution-item-heading"><strong>Service {index + 1}</strong>{editing && <button className="company-remove-button" type="button" onClick={() => removeService(index)}><Trash2 size={15} /> Remove</button>}</div><div className="company-fields-grid">
                <div className="company-field"><label>Service name <span className="required-star">*</span></label><input value={service.name} onChange={(event) => updateService(index, 'name', event.target.value)} placeholder="Enter service name" maxLength={255} required /></div>
                <div className="company-field"><label>Pricing type <span className="required-star">*</span></label><select value={service.pricing_type} onChange={(event) => updateService(index, 'pricing_type', event.target.value)} required><option value="">Select pricing</option><option>Free</option><option>Fixed Price</option><option>Hourly Rate</option><option>Subscription</option><option>Custom Pricing</option></select></div>
                <div className="company-field company-field-full"><label>Service description <span className="required-star">*</span></label><textarea value={service.description} onChange={(event) => updateService(index, 'description', event.target.value)} placeholder="Describe what this service provides." rows={3} maxLength={3000} required /></div>
                {['Fixed Price', 'Hourly Rate', 'Subscription'].includes(service.pricing_type) && <><div className="company-field"><label>Amount <span className="required-star">*</span></label><input type="number" min="0.01" step="0.01" value={service.price_amount} onChange={(event) => updateService(index, 'price_amount', event.target.value)} placeholder="Enter amount" required /></div><div className="company-field"><label>Currency <span className="required-star">*</span></label><input value={service.currency} onChange={(event) => updateService(index, 'currency', event.target.value)} maxLength={3} required /></div></>}
                {service.pricing_type === 'Custom Pricing' && <div className="company-field company-field-full"><label>Pricing details</label><textarea value={service.pricing_details} onChange={(event) => updateService(index, 'pricing_details', event.target.value)} placeholder="Explain how custom pricing is determined." rows={2} maxLength={1000} /></div>}
              </div></div>)}</div>
            </section>}



            </>}

            {activeProfileTab === 'innovation-showcase' && <>
                        {(form.solution_type === 'Product' || form.solution_type === 'Both') && <section className="company-form-card solution-repeatable-card">
              <div className="company-form-title"><span className="company-section-icon"><Sparkles size={18} /></span><div><h2>Technology &amp; Product Details</h2><p>Add each product separately, with its own technology and product information.</p></div></div><div className="company-secondary-heading"><div><label>Products <span className="required-star">*</span></label><small>Manage multiple products and their details.</small></div>{editing && <button className="company-add-button" type="button" onClick={addProduct} disabled={form.products.length >= 20}><Plus size={16} /> Add Another Product</button>}</div>
              <div className="solution-repeatable-list">{form.products.map((product, index) => <div className="solution-item-card" key={index}><div className="solution-item-heading"><strong>Product {index + 1}</strong>{editing && <button className="company-remove-button" type="button" onClick={() => removeProduct(index)}><Trash2 size={15} /> Remove</button>}</div><div className="company-fields-grid">
                <div className="company-field"><label>Product name <span className="required-star">*</span></label><input value={product.name} onChange={(event) => updateProduct(index, 'name', event.target.value)} placeholder="Enter product name" maxLength={255} required /></div>
                <div className="company-field"><label>Product / application domain <span className="required-star">*</span></label><input value={product.product_domain} onChange={(event) => updateProduct(index, 'product_domain', event.target.value)} placeholder="e.g. AI, Healthcare, Agriculture" maxLength={255} required /></div>
                <div className="company-field company-field-full"><label>Product description <span className="required-star">*</span></label><textarea value={product.description} onChange={(event) => updateProduct(index, 'description', event.target.value)} placeholder="Describe the product and what it does." rows={3} maxLength={3000} required /></div>
                <div className="company-field company-field-full"><label>Technology stack <span className="required-star">*</span></label><textarea value={product.technology_stack} onChange={(event) => updateProduct(index, 'technology_stack', event.target.value)} placeholder="List programming languages, frameworks, databases and tools." rows={3} maxLength={5000} required /></div>
                <div className="company-field company-field-full"><label>APIs / integrations <span className="required-star">*</span></label><textarea value={product.apis_integrations} onChange={(event) => updateProduct(index, 'apis_integrations', event.target.value)} placeholder="List APIs and external services used, or write Not applicable." rows={3} maxLength={5000} required /></div>
                <div className="company-field company-field-full"><label>Interface / product experience <span className="required-star">*</span></label><textarea value={product.interface_details} onChange={(event) => updateProduct(index, 'interface_details', event.target.value)} placeholder="Describe the user interface, workflow or prototype status." rows={4} maxLength={5000} required /></div>
              </div></div>)}</div>
            </section>}
            <section className="company-form-card">
              <div className="company-form-title">
                <span className="company-section-icon"><FileText size={18} /></span>
                <div>
                  <h2>References &amp; Customer Validation</h2>
                  <p>Supporting evidence, feedback and product links.</p>
                </div>
              </div>

              <div className="company-fields-grid">
                <div className="company-field company-field-full">
                  <label htmlFor="customer_feedback">Customer feedback </label>
                  <textarea id="customer_feedback" value={form.customer_feedback} onChange={(event) => updateField('customer_feedback', event.target.value)} placeholder="Add feedback, testimonials, survey findings or validation notes, if available." rows={4} maxLength={5000} />
                </div>

                <div className="company-field">
                  <label htmlFor="demo_video_link">Demo / presentation video link </label>
                  <input id="demo_video_link" type="url" value={form.demo_video_link} onChange={(event) => updateField('demo_video_link', event.target.value)} placeholder="https://youtube.com/..." />
                </div>

                <div className="company-field company-field-full">
                  <label htmlFor="supporting_links">Google links / supporting references </label>
                  <textarea id="supporting_links" value={form.supporting_links} onChange={(event) => updateField('supporting_links', event.target.value)} placeholder="Paste Google Drive, Google Docs, research or other supporting links. Add one link per line." rows={3} maxLength={5000} />
                </div>
              </div>
            </section>
            </>}
          </fieldset>

          <div className="company-form-actions">
            {!editing ? (
              <div className="company-profile-view-actions">
                <button className="button-primary company-edit-button" type="button" onClick={() => { setEditing(true); setError(''); setSuccess('') }}>
                  <Pencil size={16} /> Edit Profile
                </button>
                <button className="company-delete-startup-button" type="button" onClick={handleDeleteStartup} disabled={deleting}>
                  <Trash2 size={16} /> {deleting ? 'Deleting startup…' : 'Delete Profile'}
                </button>
              </div>
            ) : (
              <>
                {profileCompleted && (
                  <button className="company-cancel-button" type="button" onClick={handleCancelEdit} disabled={saving}>
                    <X size={16} /> Cancel
                  </button>
                )}
                <button className="button-primary company-save-button" type="submit" disabled={saving}>
                  <Save size={17} /> {saving ? 'Saving…' : activeProfileTab === 'company' ? 'Save Company Details' : activeProfileTab === 'need-innovation' ? 'Save Need & Innovation' : 'Save Innovation Showcase'}
                </button>
              </>
            )}
          </div>
        </form>
      )}
      </div>

      <div hidden={activeProfileTab !== 'founding-team'}>
        {foundingTeamTabOpened && <FoundingTeamTab token={token} viewRequest={foundingTeamViewRequested} onViewProfile={() => { setForm(savedForm); setViewingProfile(true); setError(''); setSuccess('') }} onDeleteProfile={handleDeleteStartup} onReturn={() => { setActiveProfileTab('company'); setEditing(true) }} />}
      </div>

      {(activeProfileTab === 'company' || activeProfileTab === 'need-innovation' || activeProfileTab === 'innovation-showcase') && error && !loadFailed && <div className="form-alert company-feedback" role="alert">{error}</div>}
      {(activeProfileTab === 'company' || activeProfileTab === 'product-innovation') && success && <div className="success-alert company-feedback" role="status"><CheckCircle2 size={17} /> {success}</div>}
    </main>
  )
}

function FeaturePage({ title, description, icon: Icon }) {
  return (
    <main className="dashboard-page feature-page">
      <div className="dashboard-heading feature-heading">
        <span className="eyebrow"><Icon size={15} /> FOUNDER WORKSPACE</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      <section className="dashboard-next feature-placeholder">
        <div>
          <span className="next-icon"><Icon size={21} /></span>
          <h2>This section is coming next</h2>
          <p>This section has its own place in your founder workspace. We’ll build its forms, data and features in the next development step.</p>
        </div>
        <span className="coming-soon">COMING SOON</span>
      </section>
    </main>
  )
}

function DashboardPage({ user, deadlineItems = [], deadlinesLoading = false, deadlinesError = false }) {
  return (
    <main className="dashboard-page dashboard-home">
      <div className="dashboard-titlebar">
        <div className="dashboard-heading">
          <span className="eyebrow"><LayoutDashboard size={15} /> FOUNDER WORKSPACE</span>
          <h1>Welcome, {user?.founder_name || 'Founder'}.</h1>
          <p>Manage your startup journey, discover support and track your next steps.</p>
        </div>
        <Link className="button-primary dashboard-action" to="/company-profile">
          <Building2 size={17} />
          Complete Company Profile
        </Link>
      </div>

      <nav className="dashboard-tabs" aria-label="Dashboard sections">
        <a className="active" href="#highlights"><Sparkles size={16} /> Founder Highlights</a>
        <a href="#upcoming-deadlines"><CalendarDays size={16} /> Upcoming Deadlines</a>
        <a href="#next-steps"><ArrowRight size={16} /> Next Steps</a>
        <a href="#account-details"><UserRound size={16} /> Account Details</a>
      </nav>


      <section className="dashboard-deadlines" id="upcoming-deadlines">
        <div className="section-heading-row">
          <div>
            <span className="section-eyebrow">DON'T MISS IMPORTANT DATES</span>
            <h2>Upcoming Deadlines</h2>
            <p>Closing dates from your saved applications and published startup opportunities.</p>
          </div>
          <Link to="/my-applications" className="highlight-link">My Applications <ArrowUpRight size={15} /></Link>
        </div>

        {deadlinesLoading ? (
          <div className="dashboard-deadline-empty">Checking your application deadlines…</div>
        ) : deadlinesError ? (
          <div className="dashboard-deadline-empty">Deadlines are temporarily unavailable. Please refresh your workspace.</div>
        ) : deadlineItems.length > 0 ? (
          <div className="dashboard-deadline-list">
            {deadlineItems.slice(0, 6).map((item) => (
              <Link
                className={`dashboard-deadline-item${item.isOverdue ? ' overdue' : ''}`}
                to={item.to}
                key={item.id}
              >
                <span className="dashboard-deadline-icon"><CalendarDays size={18} /></span>
                <span className="dashboard-deadline-copy">
                  <strong>{item.title}</strong>
                  <small>{item.subtitle}</small>
                </span>
                <span className="dashboard-deadline-date">
                  <strong>{formatDeadlineDate(item.deadline)}</strong>
                  <small>{getDeadlineMessage(item)}</small>
                </span>
                <ArrowUpRight className="dashboard-deadline-arrow" size={16} />
              </Link>
            ))}
          </div>
        ) : (
          <div className="dashboard-deadline-empty">
            <CalendarDays size={20} />
            <strong>No upcoming deadlines</strong>
            <span>Save an application or explore published programmes and opportunities to see their closing dates here.</span>
            <div>
              <Link to="/incubator-discovery">Explore incubators</Link>
              <Link to="/opportunity-discovery">Explore opportunities</Link>
            </div>
          </div>
        )}
      </section>

      <section className="dashboard-highlights" id="highlights">
        <div className="section-heading-row">
          <div>
            <span className="section-eyebrow">YOUR STARTUP AT A GLANCE</span>
            <h2>Founder Highlights</h2>
            <p>Your key startup activities in one place.</p>
          </div>
          <span className="section-side-note">Overview</span>
        </div>

        <div className="highlight-grid">
          <article className="highlight-card">
            <div className="highlight-card-top">
              <span className="highlight-icon teal"><Building2 size={19} /></span>
              <span className="highlight-tag">COMPANY</span>
            </div>
            <h3>Company Profile</h3>
            <strong className="highlight-value">{user?.startup_name || 'Your startup'}</strong>
            <p>Basic founder and startup information is registered.</p>
            <Link to="/company-profile" className="highlight-link">View company profile <ArrowUpRight size={15} /></Link>
          </article>

          <article className="highlight-card">
            <div className="highlight-card-top">
              <span className="highlight-icon blue"><FileText size={19} /></span>
              <span className="highlight-tag">PITCH</span>
            </div>
            <h3>Startup Pitch</h3>
            <strong className="highlight-value">Not created yet</strong>
            <p>Present your problem, solution and business model.</p>
            <Link to="/startup-pitch" className="highlight-link">Create startup pitch <ArrowUpRight size={15} /></Link>
          </article>

          <article className="highlight-card">
            <div className="highlight-card-top">
              <span className="highlight-icon violet"><ClipboardList size={19} /></span>
              <span className="highlight-tag">APPLICATIONS</span>
            </div>
            <h3>My Applications</h3>
            <strong className="highlight-value">No applications yet</strong>
            <p>Keep track of the incubator applications you submit.</p>
            <Link to="/my-applications" className="highlight-link">View applications <ArrowUpRight size={15} /></Link>
          </article>

          <article className="highlight-card">
            <div className="highlight-card-top">
              <span className="highlight-icon amber"><Compass size={19} /></span>
              <span className="highlight-tag">DISCOVERY</span>
            </div>
            <h3>Incubator Discovery</h3>
            <strong className="highlight-value">Find your match</strong>
            <p>Explore incubation and acceleration programmes for your startup.</p>
            <Link to="/incubator-discovery" className="highlight-link">Explore incubator programmes <ArrowUpRight size={15} /></Link>
          </article>
        </div>
      </section>

      <section className="dashboard-bottom-grid">
        <div className="next-steps-panel" id="next-steps">
          <div className="section-heading-row compact">
            <div>
              <span className="section-eyebrow">KEEP MOVING FORWARD</span>
              <h2>Your Next Steps</h2>
            </div>
            <Sparkles size={19} />
          </div>
          <Link to="/company-profile" className="next-step-item">
            <span className="step-number">01</span>
            <span className="step-copy"><strong>Complete your company profile</strong><small>Add your startup details and contact information.</small></span>
            <ArrowUpRight size={17} />
          </Link>
          <Link to="/startup-pitch" className="next-step-item">
            <span className="step-number">02</span>
            <span className="step-copy"><strong>Prepare your startup pitch</strong><small>Explain your idea, solution and target market.</small></span>
            <ArrowUpRight size={17} />
          </Link>
          <Link to="/opportunity-discovery" className="next-step-item">
            <span className="step-number">03</span>
            <span className="step-copy"><strong>Explore startup opportunities</strong><small>Find mentors, advisors, investors, grants, hackathons and collaborations.</small></span>
            <ArrowUpRight size={17} />
          </Link>
        </div>

        <aside className="account-summary-panel" id="account-details">
          <span className="section-eyebrow">FOUNDER ACCOUNT</span>
          <h2>Account Details</h2>
          <div className="account-summary-row">
            <span className="summary-avatar"><UserRound size={18} /></span>
            <span><small>Founder name</small><strong>{user?.founder_name || 'Founder'}</strong></span>
          </div>
          <div className="account-summary-row">
            <span className="summary-avatar"><Building2 size={18} /></span>
            <span><small>Startup name</small><strong>{user?.startup_name || 'Not provided'}</strong></span>
          </div>
          <div className="account-summary-row">
            <span className="summary-avatar"><Mail size={18} /></span>
            <span><small>Email address</small><strong>{user?.email || 'Not provided'}</strong></span>
          </div>
          <div className="account-active-note"><CheckCircle2 size={15} /> Your founder account is active</div>
        </aside>
      </section>
    </main>
  )
}

function ProtectedRoute({ token, user, loading, children, allowedRoles }) {
  if (!token) return <Navigate to="/login" replace />
  if (loading || !user) return <div className="loading-screen">Loading your workspace…</div>
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={user.role === 'startup' ? '/dashboard' : '/manage-opportunities'} replace />
  }
  return children
}

function AppContent() {
  const location = useLocation()
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY))
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(Boolean(sessionStorage.getItem(TOKEN_KEY)))
  const [deadlineData, setDeadlineData] = useState({ applications: [], opportunities: [] })
  const [deadlinesLoading, setDeadlinesLoading] = useState(false)
  const [deadlinesError, setDeadlinesError] = useState(false)

  useEffect(() => {
    if (!token || user?.role !== 'startup') {
      setDeadlineData({ applications: [], opportunities: [] })
      setDeadlinesLoading(false)
      setDeadlinesError(false)
      return undefined
    }

    let cancelled = false
    const headers = { Authorization: `Bearer ${token}` }
    setDeadlinesLoading(true)
    setDeadlinesError(false)

    async function loadDeadlineData() {
      const [applicationsResponse, opportunitiesResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/api/applications/`, { headers }),
        fetch(`${API_BASE_URL}/api/opportunities/`, { headers }),
      ])
      const [applicationsPayload, opportunitiesPayload] = await Promise.all([
        applicationsResponse.json().catch(() => []),
        opportunitiesResponse.json().catch(() => []),
      ])
      if (!applicationsResponse.ok) throw new Error(getErrorMessage(applicationsPayload))
      if (!opportunitiesResponse.ok) throw new Error(getErrorMessage(opportunitiesPayload))
      return { applications: applicationsPayload, opportunities: opportunitiesPayload }
    }

    loadDeadlineData()
      .then((data) => {
        if (!cancelled) setDeadlineData(data)
      })
      .catch(() => {
        if (!cancelled) {
          setDeadlineData({ applications: [], opportunities: [] })
          setDeadlinesError(true)
        }
      })
      .finally(() => {
        if (!cancelled) setDeadlinesLoading(false)
      })

    return () => { cancelled = true }
  }, [token, user?.role, location.pathname])

  const deadlineItems = useMemo(
    () => buildDeadlineItems(deadlineData.applications, deadlineData.opportunities),
    [deadlineData]
  )
  const deadlineAlerts = useMemo(
    () => deadlineItems.filter((item) => item.isOverdue || item.daysRemaining <= 7),
    [deadlineItems]
  )

  useEffect(() => {
    if (!token) {
      setUser(null)
      setAuthLoading(false)
      return
    }

    let cancelled = false
    setAuthLoading(true)
    fetch(`${API_BASE_URL}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (response) => {
        const payload = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(getErrorMessage(payload))
        return payload
      })
      .then((profile) => {
        if (!cancelled) setUser(profile)
      })
      .catch(() => {
        if (!cancelled) {
          sessionStorage.removeItem(TOKEN_KEY)
          setToken(null)
          setUser(null)
        }
      })
      .finally(() => {
        if (!cancelled) setAuthLoading(false)
      })

    return () => { cancelled = true }
  }, [token])

  function handleLogin(payload) {
    sessionStorage.setItem(TOKEN_KEY, payload.access_token)
    setUser(payload.user)
    setToken(payload.access_token)
  }

  function handleLogout() {
    sessionStorage.removeItem(TOKEN_KEY)
    setToken(null)
    setUser(null)
  }

  return (
    <div className="app-shell">
      {!location.pathname.startsWith('/view-dashboard') && <SiteHeader user={user} onLogout={handleLogout} deadlineAlerts={deadlineAlerts} />}
      <Routes>
        <Route path="/" element={<LandingPage />} />\n        <Route path="/view-dashboard/*" element={<ViewDashboard />} />
        <Route path="/register" element={token ? <Navigate to={user?.role === 'startup' ? '/dashboard' : '/manage-opportunities'} replace /> : <RegisterPage />} />
        <Route path="/login" element={token ? <Navigate to={user?.role === 'startup' ? '/dashboard' : '/manage-opportunities'} replace /> : <LoginPage onLogin={handleLogin} />} />
        <Route path="/dashboard" element={<ProtectedRoute token={token} user={user} loading={authLoading} allowedRoles={['startup']}><DashboardPage user={user} deadlineItems={deadlineItems} deadlinesLoading={deadlinesLoading} deadlinesError={deadlinesError} /></ProtectedRoute>} />
        <Route path="/company-profile" element={<ProtectedRoute token={token} user={user} loading={authLoading} allowedRoles={['startup']}><CompanyProfilePage user={user} token={token} /></ProtectedRoute>} />
        <Route path="/startup-pitch" element={<ProtectedRoute token={token} user={user} loading={authLoading} allowedRoles={['startup']}><StartupPitchPage token={token} /></ProtectedRoute>} />
        <Route path="/my-applications" element={<ProtectedRoute token={token} user={user} loading={authLoading} allowedRoles={['startup']}><MyApplicationsPage token={token} /></ProtectedRoute>} />
        <Route path="/my-applications/:applicationId" element={<ProtectedRoute token={token} user={user} loading={authLoading} allowedRoles={['startup']}><MyApplicationsPage token={token} /></ProtectedRoute>} />
        <Route path="/incubator-discovery" element={<ProtectedRoute token={token} user={user} loading={authLoading} allowedRoles={['startup']}><IncubatorDiscoveryPage token={token} /></ProtectedRoute>} />
        <Route path="/opportunity-discovery" element={<ProtectedRoute token={token} user={user} loading={authLoading} allowedRoles={['startup']}><OpportunityDiscoveryPage token={token} /></ProtectedRoute>} />
        <Route path="/manage-opportunities" element={<ProtectedRoute token={token} user={user} loading={authLoading} allowedRoles={['incubator', 'investor', 'government', 'admin']}><ManageOpportunitiesPage token={token} user={user} /></ProtectedRoute>} />
        <Route path="/job-openings" element={<ProtectedRoute token={token} user={user} loading={authLoading} allowedRoles={['startup']}><JobOpeningsPage token={token} /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {!location.pathname.startsWith('/view-dashboard') && <footer className="site-footer"><span>© {new Date().getFullYear()} Startup Mission Platform</span><span>Empowering founders to build what’s next.</span></footer>}
    </div>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  )
}

export default App
