import { useState } from 'react';
import { Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import {
  ArrowRight, ArrowUpRight, CheckCircle2, ChevronDown, Eye, EyeOff,
  Fingerprint, Globe2, Lightbulb, LockKeyhole, Mail, Menu, ShieldCheck,
  Sparkles, Users, X, Building2
} from 'lucide-react';

function Brand({ light = false }) {
  return (
    <Link className={`brand ${light ? 'brand-light' : ''}`} to="/" aria-label="Startup Mission home">
      <span className="brand-mark"><Sparkles size={21} strokeWidth={2.2} /></span>
      <span className="brand-copy">
        <strong>STARTUP<span>MISSION</span></strong>
        <small>STATE STARTUP ECOSYSTEM</small>
      </span>
    </Link>
  );
}

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <header className="site-header">
      <div className="nav-shell">
        <Brand />
        <button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation">
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
        <nav className={`nav-links ${menuOpen ? 'nav-open' : ''}`}>
          <a href="#about" onClick={() => setMenuOpen(false)}>About platform</a>
          <a href="#support" onClick={() => setMenuOpen(false)}>Startup support</a>
          <a href="#ecosystem" onClick={() => setMenuOpen(false)}>Ecosystem</a>
          <Link className="nav-login" to="/login" onClick={() => setMenuOpen(false)}>Sign in</Link>
          <Link className="nav-cta" to="/register" onClick={() => setMenuOpen(false)}>Register startup <ArrowUpRight size={16} /></Link>
        </nav>
      </div>
    </header>
  );
}

function AuthLayout({ children, mode }) {
  return (
    <div className="auth-page">
      <Navbar />
      <main className="auth-main">
        <section className="auth-story">
          <div className="story-content">
            <span className="eyebrow light-eyebrow"><span /> THE STARTUP JOURNEY STARTS HERE</span>
            <h1>Big ideas deserve<br /><em>the right ecosystem.</em></h1>
            <p>One connected platform to discover incubation, access funding, meet mentors and move your startup forward.</p>
            <div className="story-points">
              <div><span className="point-icon"><Building2 size={19} /></span><span><b>Find your incubator</b><small>Discover programs that match your vision.</small></span></div>
              <div><span className="point-icon"><Users size={19} /></span><span><b>Meet the right people</b><small>Connect with mentors and investors.</small></span></div>
              <div><span className="point-icon"><Lightbulb size={19} /></span><span><b>Build with confidence</b><small>Access guidance and growth opportunities.</small></span></div>
            </div>
            <div className="story-foot"><ShieldCheck size={17} /> A unified platform for the state startup ecosystem</div>
          </div>
          <div className="story-decoration decoration-one" />
          <div className="story-decoration decoration-two" />
          <div className="story-grid" />
        </section>
        <section className="auth-panel">
          <div className="auth-card">
            {children}
            <p className="auth-help">Need assistance? <a href="mailto:support@startupmission.in">Contact platform support</a></p>
          </div>
        </section>
      </main>
      <footer className="site-footer">
        <span>© {new Date().getFullYear()} Startup Mission Platform</span>
        <span>Empowering ideas. Enabling growth.</span>
        <div><a href="#privacy">Privacy</a><a href="#terms">Terms</a></div>
      </footer>
    </div>
  );
}

function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [notice, setNotice] = useState('');
  const navigate = useNavigate();

  function submit(e) {
    e.preventDefault();
    setNotice('This is the login interface preview. Authentication will be connected when we add the backend.');
  }

  return (
    <AuthLayout mode="login">
      <div className="form-kicker"><Fingerprint size={16} /> STARTUP / FOUNDER PORTAL</div>
      <h2>Welcome back</h2>
      <p className="form-intro">Sign in to continue building your startup journey.</p>
      <div className="form-switch"><span>New to the platform?</span><Link to="/register">Create an account <ArrowRight size={15} /></Link></div>
      <form onSubmit={submit} className="auth-form">
        <label htmlFor="email">Email address</label>
        <div className="input-wrap"><Mail size={18} /><input id="email" type="email" placeholder="you@company.com" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" /></div>
        <div className="label-row"><label htmlFor="password">Password</label><button type="button" className="text-button" onClick={() => setNotice('Password recovery will be enabled after backend integration.')}>Forgot password?</button></div>
        <div className="input-wrap"><LockKeyhole size={18} /><input id="password" type={showPassword ? 'text' : 'password'} placeholder="Enter your password" value={password} onChange={e => setPassword(e.target.value)} required autoComplete="current-password" /><button type="button" className="eye-button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
        <button className="submit-button" type="submit">Sign in to your account <ArrowRight size={17} /></button>
      </form>
      {notice && <div className="notice" role="status">{notice}</div>}
      <div className="secure-note"><ShieldCheck size={16} /> Your startup information stays protected.</div>
    </AuthLayout>
  );
}

function Register() {
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({ startup: '', name: '', email: '', password: '', agree: false });
  const [notice, setNotice] = useState('');
  const update = e => setForm({ ...form, [e.target.name]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  function submit(e) {
    e.preventDefault();
    setNotice('Registration form preview saved locally for this session. Account creation will be connected when we add the backend.');
  }

  return (
    <AuthLayout mode="register">
      <div className="form-kicker"><Sparkles size={16} /> JOIN THE STARTUP ECOSYSTEM</div>
      <h2>Create your startup account</h2>
      <p className="form-intro">Set up your founder access. You can complete your company profile after signing in.</p>
      <div className="form-switch"><span>Already registered?</span><Link to="/login">Sign in <ArrowRight size={15} /></Link></div>
      <form onSubmit={submit} className="auth-form register-form">
        <label htmlFor="startup">Startup / company name</label>
        <div className="input-wrap"><Building2 size={18} /><input id="startup" name="startup" placeholder="Enter your startup name" value={form.startup} onChange={update} required /></div>
        <label htmlFor="name">Founder / authorised person's name</label>
        <div className="input-wrap"><Users size={18} /><input id="name" name="name" placeholder="Enter your full name" value={form.name} onChange={update} required autoComplete="name" /></div>
        <label htmlFor="reg-email">Work email address</label>
        <div className="input-wrap"><Mail size={18} /><input id="reg-email" name="email" type="email" placeholder="you@company.com" value={form.email} onChange={update} required autoComplete="email" /></div>
        <label htmlFor="reg-password">Create password</label>
        <div className="input-wrap"><LockKeyhole size={18} /><input id="reg-password" name="password" type={showPassword ? 'text' : 'password'} placeholder="Create a strong password" value={form.password} onChange={update} minLength={8} required autoComplete="new-password" /><button type="button" className="eye-button" onClick={() => setShowPassword(!showPassword)} aria-label="Toggle password visibility">{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
        <label className="check-row"><input type="checkbox" name="agree" checked={form.agree} onChange={update} required /><span>I agree to the <a href="#terms">Terms of Use</a> and <a href="#privacy">Privacy Policy</a>.</span></label>
        <button className="submit-button" type="submit">Create startup account <ArrowRight size={17} /></button>
      </form>
      {notice && <div className="notice" role="status">{notice}</div>}
      <div className="secure-note"><ShieldCheck size={16} /> Your details are used to create your founder profile.</div>
    </AuthLayout>
  );
}

function Home() {
  return <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}