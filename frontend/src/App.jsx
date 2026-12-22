import { useEffect, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  Building2,
  CalendarDays,
  ClipboardList,
  Compass,
  FileText,
  CheckCircle2,
  ChevronRight,
  Search,
  Save,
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

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/$/, '')
const TOKEN_KEY = 'startup_mission_access_token'

function getErrorMessage(payload) {
  if (Array.isArray(payload?.detail)) {
    return payload.detail.map((item) => item.msg || 'Invalid input').join(', ')
  }
  return payload?.detail || payload?.message || 'Something went wrong. Please try again.'
}

function SiteHeader({ user, onLogout }) {
  const navigate = useNavigate()
  const [searchValue, setSearchValue] = useState('')

  const matchingModules = dashboardModules.filter((module) =>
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

  const initials = user?.founder_name
    ? user.founder_name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()
    : 'FO'

  return (
    <header className="site-header">
      <div className="header-main">
        <div className="header-brand-area">
          <Link className="brand" to={user ? "/dashboard" : "/"} aria-label="AI Startup Mission Platform home">
            <span className="brand-mark"><Rocket size={19} /></span>
            <span className="brand-copy">
              <strong>Startup Mission</strong>
              <small>IDEAS INTO IMPACT</small>
            </span>
          </Link>

          {user && (
            <div className="header-breadcrumb">
              <span>Founder</span>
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

            <div className="header-user">
              <span className="header-avatar">{initials}</span>
              <span className="header-user-copy">
                <strong>{user.founder_name}</strong>
                <small>Startup Founder</small>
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

      {user && <DashboardNavigation />}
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
  const [form, setForm] = useState({ founder_name: '', startup_name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (!form.founder_name.trim() || !form.startup_name.trim() || !form.email.trim() || !form.password) {
      setError('Please complete every required field.')
      return
    }
    if (form.founder_name.trim().length < 2 || form.startup_name.trim().length < 2) {
      setError('Founder name and startup name must each contain at least 2 characters.')
      return
    }

    setLoading(true)
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          founder_name: form.founder_name.trim(),
          startup_name: form.startup_name.trim(),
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
        <RequiredNote />
        <label htmlFor="founder_name">Founder name <span className="required-star">*</span></label>
        <div className="input-wrap"><UserRound className="field-icon" size={17} /><input id="founder_name" name="founder_name" value={form.founder_name} onChange={updateField} placeholder="Enter your full name" autoComplete="name" minLength={2} maxLength={255} required aria-required="true" /></div>

        <label htmlFor="startup_name">Startup name <span className="required-star">*</span></label>
        <div className="input-wrap"><Building2 className="field-icon" size={17} /><input id="startup_name" name="startup_name" value={form.startup_name} onChange={updateField} placeholder="Enter your startup name" minLength={2} maxLength={255} required aria-required="true" /></div>

        <label htmlFor="register_email">Email address <span className="required-star">*</span></label>
        <div className="input-wrap"><Mail className="field-icon" size={17} /><input id="register_email" name="email" type="email" value={form.email} onChange={updateField} placeholder="you@example.com" autoComplete="email" required aria-required="true" /></div>

        <label htmlFor="register_password">Password <span className="required-star">*</span></label>
        <PasswordField value={form.password} onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))} autoComplete="new-password" minLength={8} />
        <small className="field-hint">Use at least 8 characters.</small>

        {error && <div className="form-alert" role="alert">{error}</div>}
        <button className="button-primary auth-submit" type="submit" disabled={loading}>
          {loading ? 'Creating account…' : 'Create founder account'} {!loading && <ArrowRight size={18} />}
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
      navigate('/dashboard', { replace: true })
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
        <RequiredNote />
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
  { to: "/incubator-discovery", label: "Incubator Discovery", icon: Compass },
  { to: "/job-openings", label: "Job Openings", icon: Briefcase },
]

function DashboardNavigation() {
  return (
    <nav className="workspace-nav" aria-label="Founder workspace navigation">
      {dashboardModules.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === "/dashboard"}
          className={({ isActive }) => `workspace-nav-link${isActive ? " active" : ""}`}
        >
          <Icon size={17} />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}

function CompanyProfilePage({ user, token }) {
  const [form, setForm] = useState({
    startup_name: user?.startup_name || '',
    year_of_registration: '',
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let cancelled = false

    async function loadCompanyProfile() {
      setLoading(true)
      setError('')
      try {
        const response = await fetch(`${API_BASE_URL}/api/company-profile/`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        const payload = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(getErrorMessage(payload))

        if (!cancelled) {
          setForm({
            startup_name: payload.startup_name || '',
            year_of_registration: payload.year_of_registration ?? '',
          })
        }
      } catch (requestError) {
        if (!cancelled) {
          setError(requestError.message || 'Unable to load your company profile.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadCompanyProfile()
    return () => { cancelled = true }
  }, [token])

  async function handleSave(event) {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (!form.startup_name.trim()) {
      setError('Please enter your startup name.')
      return
    }

    setSaving(true)
    try {
      const response = await fetch(`${API_BASE_URL}/api/company-profile/`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          startup_name: form.startup_name.trim(),
          year_of_registration: form.year_of_registration === ''
            ? null
            : Number(form.year_of_registration),
        }),
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(getErrorMessage(payload))

      setForm({
        startup_name: payload.startup_name,
        year_of_registration: payload.year_of_registration ?? '',
      })
      setSuccess('Company identity saved successfully.')
    } catch (requestError) {
      setError(requestError.message || 'Unable to save your company identity.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="dashboard-page company-profile-page">
      <div className="company-page-heading">
        <span className="eyebrow"><Building2 size={15} /> COMPANY PROFILE</span>
        <h1>Company Profile</h1>
        <p>Add your startup’s official identity details. You can update them whenever needed.</p>
      </div>

      <section className="company-form-card">
        <div className="company-form-title">
          <span className="company-section-number">01</span>
          <div>
            <h2>Company Identity</h2>
            <p>Basic information that identifies your startup.</p>
          </div>
        </div>

        {loading ? (
          <div className="company-loading">Loading your company information…</div>
        ) : (
          <form className="company-identity-form" onSubmit={handleSave}>
            <div className="company-field">
              <label htmlFor="company_startup_name">Startup name <span className="required-star">*</span></label>
              <input
                id="company_startup_name"
                type="text"
                value={form.startup_name}
                onChange={(event) => setForm((current) => ({ ...current, startup_name: event.target.value }))}
                placeholder="Enter your startup name"
                minLength={2}
                maxLength={255}
                required
                aria-required="true"
              />
              <small>Use the name your startup is known by.</small>
            </div>

            <div className="company-field">
              <label htmlFor="company_registration_year">Year of registration</label>
              <div className="company-year-input">
                <CalendarDays size={17} />
                <input
                  id="company_registration_year"
                  type="number"
                  inputMode="numeric"
                  min="1800"
                  max={new Date().getFullYear()}
                  value={form.year_of_registration}
                  onChange={(event) => setForm((current) => ({ ...current, year_of_registration: event.target.value }))}
                  placeholder="e.g. 2024"
                />
              </div>
              <small>Leave this blank if your startup is not registered yet.</small>
            </div>

            <div className="company-form-footer">
              <span className="company-required-note"><span className="required-star">*</span> Required field</span>
              <button className="button-primary company-save-button" type="submit" disabled={saving}>
                <Save size={17} />
                {saving ? 'Saving…' : 'Save Company Identity'}
              </button>
            </div>
          </form>
        )}

        {error && <div className="form-alert company-feedback" role="alert">{error}</div>}
        {success && <div className="success-alert company-feedback" role="status"><CheckCircle2 size={17} /> {success}</div>}
      </section>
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

function DashboardPage({ user }) {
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
        <a href="#next-steps"><ArrowRight size={16} /> Next Steps</a>
        <a href="#account-details"><UserRound size={16} /> Account Details</a>
      </nav>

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
            <p>Explore incubators and startup support opportunities.</p>
            <Link to="/incubator-discovery" className="highlight-link">Explore incubators <ArrowUpRight size={15} /></Link>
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
          <Link to="/incubator-discovery" className="next-step-item">
            <span className="step-number">03</span>
            <span className="step-copy"><strong>Discover incubators</strong><small>Find the right ecosystem to support your growth.</small></span>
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

function ProtectedRoute({ token, user, loading, children }) {
  if (!token) return <Navigate to="/login" replace />
  if (loading || !user) return <div className="loading-screen">Loading your workspace…</div>
  return children
}

function AppContent() {
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY))
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(Boolean(sessionStorage.getItem(TOKEN_KEY)))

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
      <SiteHeader user={user} onLogout={handleLogout} />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/register" element={token ? <Navigate to="/dashboard" replace /> : <RegisterPage />} />
        <Route path="/login" element={token ? <Navigate to="/dashboard" replace /> : <LoginPage onLogin={handleLogin} />} />
        <Route path="/dashboard" element={<ProtectedRoute token={token} user={user} loading={authLoading}><DashboardPage user={user} /></ProtectedRoute>} />
        <Route path="/company-profile" element={<ProtectedRoute token={token} user={user} loading={authLoading}><CompanyProfilePage user={user} token={token} /></ProtectedRoute>} />
        <Route path="/startup-pitch" element={<ProtectedRoute token={token} user={user} loading={authLoading}><FeaturePage title="Startup Pitch" description="Prepare your short introduction and detailed startup pitch." icon={FileText} /></ProtectedRoute>} />
        <Route path="/my-applications" element={<ProtectedRoute token={token} user={user} loading={authLoading}><FeaturePage title="My Applications" description="Track your incubator applications and their latest status." icon={ClipboardList} /></ProtectedRoute>} />
        <Route path="/incubator-discovery" element={<ProtectedRoute token={token} user={user} loading={authLoading}><FeaturePage title="Incubator Discovery" description="Explore incubators and find support for your startup." icon={Compass} /></ProtectedRoute>} />
        <Route path="/job-openings" element={<ProtectedRoute token={token} user={user} loading={authLoading}><FeaturePage title="Job Openings" description="Discover roles and opportunities relevant to your startup journey." icon={Briefcase} /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <footer className="site-footer"><span>© {new Date().getFullYear()} Startup Mission Platform</span><span>Empowering founders to build what’s next.</span></footer>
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
