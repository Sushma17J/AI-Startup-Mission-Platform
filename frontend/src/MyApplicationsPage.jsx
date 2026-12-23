import { useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Briefcase,
  Building2,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  ClipboardList,
  Compass,
  Download,
  ExternalLink,
  FileText,
  Filter,
  Mail,
  MapPin,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  Save,
  Send,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import './MyApplicationsPage.css'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/$/, '')

const STATUS_OPTIONS = [
  'Saved',
  'Draft',
  'Submitted',
  'Under Review',
  'Shortlisted',
  'Interview Scheduled',
  'Accepted',
  'Rejected',
  'Waitlisted',
  'Withdrawn',
]

const ACTIVE_STATUSES = ['Submitted', 'Under Review', 'Shortlisted', 'Interview Scheduled', 'Waitlisted']
const TERMINAL_STATUSES = ['Accepted', 'Rejected', 'Withdrawn']

const EMPTY_APPLICATION_FORM = {
  incubator_name: '',
  programme_name: '',
  programme_type: 'Incubation',
  location: '',
  programme_url: '',
  application_deadline: '',
  founder_notes: '',
  next_action: '',
  reminder_at: '',
  documents_selected: [],
  source: 'manual',
}

function getErrorMessage(payload) {
  if (Array.isArray(payload?.detail)) {
    return payload.detail.map((item) => item.msg || 'Invalid input').join(', ')
  }
  return payload?.detail || payload?.message || 'Something went wrong. Please try again.'
}

async function apiRequest(token, path, options = {}) {
  const response = await fetch(API_BASE_URL + path, {
    ...options,
    headers: {
      ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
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
  if (!value) return 'Not set'
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return value
  return parsed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

function formatDateTime(value) {
  if (!value) return 'Not scheduled'
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return value
  return parsed.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })
}

function toDateTimeInput(value) {
  if (!value) return ''
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return ''
  const local = new Date(parsed.getTime() - parsed.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 16)
}

function toIsoOrNull(value) {
  if (!value) return null
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString()
}

function statusClass(status) {
  return String(status || 'Saved').toLowerCase().replaceAll(' ', '-')
}

function getLatestStatusEvent(application) {
  const events = [...(application?.status_history || [])]
  events.sort((a, b) => new Date(b.changed_at || 0).getTime() - new Date(a.changed_at || 0).getTime())
  return events[0] || null
}

function CompanyLogo({ token, application, size = 'normal' }) {
  const [imageUrl, setImageUrl] = useState('')
  const documentId = application?.company_logo_document_id

  useEffect(() => {
    let objectUrl = ''
    let cancelled = false
    if (!token || !application?.id || !documentId) {
      setImageUrl('')
      return undefined
    }
    fetch(API_BASE_URL + '/api/applications/' + application.id + '/company-logo', {
      headers: { Authorization: 'Bearer ' + token },
    })
      .then((response) => {
        if (!response.ok) throw new Error('Logo unavailable')
        return response.blob()
      })
      .then((blob) => {
        if (cancelled) return
        objectUrl = URL.createObjectURL(blob)
        setImageUrl(objectUrl)
      })
      .catch(() => {
        if (!cancelled) setImageUrl('')
      })
    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [token, application?.id, documentId])

  const initials = (application?.profile_snapshot?.company_details?.startup_name || application?.startup_name || application?.incubator_name || 'S')
    .split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase()

  return (
    <span className={'application-company-logo ' + (size === 'large' ? 'large' : '')}>
      {imageUrl ? <img src={imageUrl} alt="Company logo" /> : <span>{initials || 'S'}</span>}
    </span>
  )
}

function StatusBadge({ status }) {
  return <span className={'application-status status-' + statusClass(status)}>{status || 'Saved'}</span>
}

const APPLICATION_PROGRESS_STEPS = [
  { label: 'Draft', statuses: ['Saved', 'Draft'] },
  { label: 'Submitted', statuses: ['Submitted'] },
  { label: 'Under Review', statuses: ['Under Review', 'Waitlisted'] },
  { label: 'Shortlisted', statuses: ['Shortlisted', 'Interview Scheduled'] },
  { label: 'Decision', statuses: ['Accepted', 'Rejected'] },
]

function StatusProgress({ application }) {
  const status = application.status || 'Saved'
  const statusToStep = {
    Saved: 0,
    Draft: 0,
    Submitted: 1,
    'Under Review': 2,
    Waitlisted: 2,
    Shortlisted: 3,
    'Interview Scheduled': 3,
    Accepted: 4,
    Rejected: 4,
  }
  const withdrawn = status === 'Withdrawn'
  const currentStep = statusToStep[status] ?? -1
  const history = application.status_history || []
  const statusNote = {
    Saved: 'This programme is saved. Start preparing an application when you are ready.',
    Draft: 'Complete your application details and record the submission when ready.',
    Submitted: 'Your submission has been recorded in Startup Mission Platform.',
    'Under Review': 'The programme team is reviewing your application.',
    Shortlisted: 'Your application has been shortlisted.',
    'Interview Scheduled': 'An interview has been scheduled for this application.',
    Waitlisted: 'Your application is currently waitlisted.',
    Accepted: 'Your application has been accepted.',
    Rejected: 'The programme has recorded a rejection decision.',
    Withdrawn: 'You withdrew this application. The action is retained in its history.',
  }[status]

  return (
    <section className="application-status-journey">
      <div className="application-status-journey-heading">
        <div>
          <span className="application-eyebrow">APPLICATION PROGRESS</span>
          <h2>Tracking journey</h2>
          <p>{statusNote}</p>
        </div>
        <StatusBadge status={status} />
      </div>
      <div className="application-progress-steps">
        {APPLICATION_PROGRESS_STEPS.map((step, index) => {
          const event = [...history].reverse().find((item) => step.statuses.includes(item.status))
          const completed = !withdrawn && index < currentStep
          const current = !withdrawn && index === currentStep
          const stepLabel = index === 0
            ? (status === 'Saved' ? 'Saved' : 'Draft')
            : index === 2 && status === 'Waitlisted'
              ? 'Waitlisted'
              : index === 3 && status === 'Interview Scheduled'
                ? 'Interview'
                : index === 4 && ['Accepted', 'Rejected'].includes(status)
                  ? status
                  : step.label
          return (
            <div
              className={'application-progress-step' + (completed ? ' completed' : '') + (current ? ' current' : '')}
              key={step.label}
            >
              <span className="application-progress-marker">
                {completed ? <CheckCircle2 size={15} /> : index + 1}
              </span>
              <span className="application-progress-copy">
                <strong>{stepLabel}</strong>
                <small>{withdrawn ? 'Not applicable' : event ? formatDateTime(event.changed_at) : current ? 'Current stage' : completed ? 'Completed' : 'Awaiting update'}</small>
              </span>
            </div>
          )
        })}
      </div>
      {status === 'Withdrawn' && (
        <div className="application-progress-withdrawn"><AlertCircle size={15} /> This application is withdrawn.</div>
      )}
    </section>
  )
}

function EmptyState({ icon: Icon = ClipboardList, title, description, action, onAction }) {
  return (
    <div className="application-empty-state">
      <span className="application-empty-icon"><Icon size={23} /></span>
      <h3>{title}</h3>
      <p>{description}</p>
      {action && <button type="button" className="application-button primary" onClick={onAction}>{action}</button>}
    </div>
  )
}

function ApplicationForm({ initialValues, materials, loading, onSave, onCancel, isEditing }) {
  const [form, setForm] = useState(initialValues)
  const [savingAs, setSavingAs] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    setForm(initialValues)
  }, [initialValues])

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
    setError('')
  }

  async function submitAs(status) {
    if (!form.incubator_name.trim() || !form.programme_name.trim()) {
      setError('Enter the incubator name and programme name.')
      return
    }
    setSavingAs(status)
    setError('')
    try {
      await onSave({
        ...form,
        status,
        application_deadline: form.application_deadline || null,
        reminder_at: toIsoOrNull(form.reminder_at),
        programme_url: form.programme_url.trim() || null,
      })
    } catch (saveError) {
      setError(saveError.message || 'Unable to save this application.')
    } finally {
      setSavingAs('')
    }
  }

  return (
    <section className="application-panel application-editor">
      <div className="application-panel-heading">
        <div>
          <span className="application-eyebrow">{isEditing ? 'UPDATE RECORD' : 'NEW RECORD'}</span>
          <h2>{isEditing ? 'Edit programme details' : 'Add a programme'}</h2>
          <p>Save an opportunity first. You can complete and record its submission later.</p>
        </div>
        <button className="application-icon-button" type="button" onClick={onCancel} aria-label="Close form"><X size={18} /></button>
      </div>

      <div className="application-form-grid">
        <label className="application-field">
          <span>Incubator / organisation <b>*</b></span>
          <input value={form.incubator_name} onChange={(event) => update('incubator_name', event.target.value)} placeholder="Enter incubator name" required />
        </label>
        <label className="application-field">
          <span>Programme name <b>*</b></span>
          <input value={form.programme_name} onChange={(event) => update('programme_name', event.target.value)} placeholder="Enter programme name" required />
        </label>
        <label className="application-field">
          <span>Programme type</span>
          <select value={form.programme_type} onChange={(event) => update('programme_type', event.target.value)}>
            <option>Incubation</option>
            <option>Acceleration</option>
            <option>Grant / Funding</option>
            <option>Mentorship</option>
            <option>Startup Challenge</option>
            <option>Other</option>
          </select>
        </label>
        <label className="application-field">
          <span>Location</span>
          <input value={form.location} onChange={(event) => update('location', event.target.value)} placeholder="City, state or online" />
        </label>
        <label className="application-field application-field-wide">
          <span>Official programme website</span>
          <input type="url" value={form.programme_url} onChange={(event) => update('programme_url', event.target.value)} placeholder="https://..." />
        </label>
        <label className="application-field">
          <span>Application deadline</span>
          <input type="date" value={form.application_deadline} onChange={(event) => update('application_deadline', event.target.value)} />
        </label>
        <label className="application-field">
          <span>Set a reminder</span>
          <input type="datetime-local" value={form.reminder_at} onChange={(event) => update('reminder_at', event.target.value)} />
        </label>
        <label className="application-field application-field-wide">
          <span>Next action</span>
          <input value={form.next_action} onChange={(event) => update('next_action', event.target.value)} placeholder="e.g. Review eligibility and prepare the pitch deck" />
        </label>
        <label className="application-field application-field-wide">
          <span>Notes</span>
          <textarea rows={3} value={form.founder_notes} onChange={(event) => update('founder_notes', event.target.value)} placeholder="Eligibility, contact person, preparation notes…" />
        </label>
      </div>

      {materials?.documents?.length > 0 && (
        <div className="application-material-note">
          <ShieldCheck size={17} />
          Your Company Logo will be attached automatically from Company Profile / Startup Pitch. Other documents can be selected when you record the submission.
        </div>
      )}
      {error && <div className="application-error" role="alert"><AlertCircle size={16} /> {error}</div>}
      <div className="application-form-actions">
        <button type="button" className="application-button secondary" onClick={onCancel}>Cancel</button>
        {!isEditing && (
          <button type="button" className="application-button secondary" disabled={Boolean(savingAs) || loading} onClick={() => submitAs('Saved')}>
            <Bookmark size={15} /> {savingAs === 'Saved' ? 'Saving…' : 'Save programme'}
          </button>
        )}
        <button type="button" className="application-button primary" disabled={Boolean(savingAs) || loading} onClick={() => submitAs(isEditing ? (form.status || 'Draft') : 'Draft')}>
          <Save size={15} /> {savingAs ? 'Saving…' : isEditing ? 'Save changes' : 'Create application draft'}
        </button>
      </div>
    </section>
  )
}

function SubmissionConfirmation({ application, materials, onClose, onSubmit }) {
  const defaultDocs = materials.documents
    .filter((item) => ['pitch_deck', 'company_one_pager', 'aoa_moa', 'incubation_certificate', 'dpiit_certificate'].includes(item.document_type))
    .map((item) => item.document_id)
  const [selectedDocuments, setSelectedDocuments] = useState(defaultDocs)
  const [consent, setConsent] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const hasPitchMaterial = materials.documents.some((item) => ['pitch_deck', 'company_one_pager'].includes(item.document_type))

  function toggleDocument(id, checked) {
    setSelectedDocuments((current) => checked ? [...current, id] : current.filter((item) => item !== id))
  }

  async function submit() {
    if (!consent) {
      setError('Please confirm that you authorise sharing the selected profile information.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      await onSubmit({ consent_to_share: true, documents_selected: selectedDocuments })
    } catch (submitError) {
      setError(submitError.message || 'Unable to record this submission.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="application-modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="application-modal" role="dialog" aria-modal="true" aria-labelledby="submission-title">
        <button className="application-modal-close" type="button" onClick={onClose} aria-label="Close"><X size={18} /></button>
        <span className="application-eyebrow">SUBMISSION CHECK</span>
        <h2 id="submission-title">Review what will be shared</h2>
        <p className="application-modal-intro">Your Company Identity, Founding Team and saved Startup Pitch information will be included in a private application snapshot for <strong>{application.programme_name}</strong> at <strong>{application.incubator_name}</strong>.</p>
        <div className="application-logo-share-note">
          <Building2 size={17} />
          <span>Your company logo from your existing profile is included automatically.</span>
        </div>
        {!hasPitchMaterial && (
          <div className="application-document-warning" role="status">
            <AlertCircle size={16} />
            <span>No pitch deck or company one-pager is uploaded. Check whether this programme asks for one before recording the submission.</span>
          </div>
        )}
        <div className="application-document-picker">
          <strong>Select supporting documents</strong>
          {materials.documents.length ? materials.documents.filter((item) => item.document_type !== 'company_logo').map((document) => (
            <label key={document.document_id}>
              <input type="checkbox" checked={selectedDocuments.includes(document.document_id)} onChange={(event) => toggleDocument(document.document_id, event.target.checked)} />
              <span><FileText size={15} /> {document.display_name} <small>{document.original_filename}</small></span>
            </label>
          )) : <p>No uploaded supporting documents are available. Your profile information and logo will still be included.</p>}
        </div>
        <label className="application-consent">
          <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
          <span>I confirm that I have reviewed the information and authorise its sharing with this programme.</span>
        </label>
        {error && <div className="application-error" role="alert"><AlertCircle size={16} /> {error}</div>}
        <div className="application-form-actions">
          <button type="button" className="application-button secondary" onClick={onClose}>Cancel</button>
          <button type="button" className="application-button primary" disabled={submitting} onClick={submit}>
            <Send size={15} /> {submitting ? 'Recording…' : 'Confirm & record submission'}
          </button>
        </div>
        <small className="application-disclaimer">This records the application in Startup Mission Platform. It does not submit a form to an external incubator website. Use the official website link on the application to complete any external submission.</small>
      </section>
    </div>
  )
}

function getApplicationDeadlineDays(value) {
  if (!value) return null
  const [year, month, day] = String(value).slice(0, 10).split('-').map(Number)
  if (!year || !month || !day) return null
  const deadline = new Date(year, month - 1, day)
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((deadline - today) / 86400000)
}

function ApplicationCard({ application, token, onOpen }) {
  const latestStatusEvent = getLatestStatusEvent(application)
  const reminder = application.reminder_at ? new Date(application.reminder_at) : null
  const overdue = reminder && reminder < new Date()
  const deadlineDays = getApplicationDeadlineDays(application.application_deadline)
  const savedOrDraft = ['Saved', 'Draft'].includes(application.status)
  const deadlineOverdue = savedOrDraft && deadlineDays !== null && deadlineDays < 0
  const deadlineSoon = savedOrDraft && deadlineDays !== null && deadlineDays >= 0 && deadlineDays <= 7
  const deadlineMessage = deadlineOverdue
    ? 'Deadline passed'
    : deadlineDays === 0
      ? 'Closes today'
      : deadlineDays === 1
        ? 'Closes tomorrow'
        : deadlineDays !== null && deadlineDays <= 7
          ? `${deadlineDays} days remaining`
          : ''

  return (
    <article className="application-card">
      <div className="application-card-main">
        <CompanyLogo token={token} application={application} />
        <div className="application-card-title">
          <div className="application-card-title-line">
            <h3>{application.programme_name}</h3>
            <StatusBadge status={application.status} />
          </div>
          <p>{application.incubator_name}</p>
          <div className="application-card-meta">
            {application.location && <span><MapPin size={13} /> {application.location}</span>}
            <span><FileText size={13} /> {application.application_number}</span>
          </div>
        </div>
      </div>
      <div className="application-card-dates">
        {application.application_deadline && (
          <span className={deadlineOverdue ? 'deadline-overdue' : deadlineSoon ? 'deadline-soon' : ''}>
            <CalendarDays size={14} /> Deadline: {formatDate(application.application_deadline)}
            {deadlineMessage && ` · ${deadlineMessage}`}
          </span>
        )}
        {application.applied_at && <span><CheckCircle2 size={14} /> Applied: {formatDate(application.applied_at)}</span>}
        {!application.application_deadline && !application.applied_at && <span><CalendarDays size={14} /> No deadline listed</span>}
        {application.reminder_at && <span className={overdue ? 'reminder-overdue' : ''}><CalendarClock size={14} /> Reminder: {formatDateTime(application.reminder_at)}</span>}
      </div>
      <div className="application-card-footer">
        <div className="application-card-date-summary">
          <span>{application.applied_at ? 'Submitted ' + formatDate(application.applied_at) : 'Created ' + formatDate(application.created_at)}</span>
          <span>Last status update: {formatDateTime(latestStatusEvent?.changed_at || application.updated_at)}</span>
        </div>
        <button type="button" className="application-text-action" onClick={() => onOpen(application.id)}>View details <ChevronRight size={15} /></button>
      </div>
    </article>
  )
}

const APPLICATION_DOCUMENT_CHECKLIST = [
  { type: 'pitch_deck', label: 'Investor Pitch Deck' },
  { type: 'company_one_pager', label: 'Company One-Pager' },
  { type: 'dpiit_certificate', label: 'DPIIT Certificate' },
  { type: 'aoa_moa', label: 'AOA and MOA' },
]

function ApplicationDocumentReadiness({ application, materials }) {
  const uploadedDocuments = materials?.documents || []
  const submittedDocuments = application.profile_snapshot?.documents || []
  const submittedIds = new Set(submittedDocuments.map((document) => document.document_id))
  const pitchMaterialAvailable = [...uploadedDocuments, ...submittedDocuments].some((document) =>
    ['pitch_deck', 'company_one_pager'].includes(document.document_type)
  )
  const missingDocuments = APPLICATION_DOCUMENT_CHECKLIST.filter((item) =>
    ![...uploadedDocuments, ...submittedDocuments].some((document) => document.document_type === item.type)
  )

  return (
    <section className="application-panel application-document-readiness">
      <div className="application-panel-heading">
        <div>
          <span className="application-eyebrow">DOCUMENT READINESS</span>
          <h2>Supporting document check</h2>
          <p>Check which common supporting files are available for this application.</p>
        </div>
        <FileText size={19} />
      </div>
      <div className="application-document-checklist">
        {APPLICATION_DOCUMENT_CHECKLIST.map((item) => {
          const submittedDocument = submittedDocuments.find((entry) => entry.document_type === item.type)
          const document = submittedDocument || uploadedDocuments.find((entry) => entry.document_type === item.type)
          const included = Boolean(submittedDocument) || Boolean(document && submittedIds.has(document.document_id))
          const state = !document ? 'missing' : included ? 'included' : 'uploaded'
          const stateLabel = !document ? 'Not uploaded' : included ? 'Included in submission' : 'Uploaded'
          return (
            <div className="application-document-check-row" key={item.type}>
              <span className="application-document-check-icon">
                {state === 'missing' ? <AlertCircle size={15} /> : <CheckCircle2 size={15} />}
              </span>
              <strong>{item.label}</strong>
              <span className={'application-document-state ' + state}>{stateLabel}</span>
            </div>
          )
        })}
      </div>
      {!pitchMaterialAvailable ? (
        <div className="application-document-warning" role="status">
          <AlertCircle size={16} />
          <span>No pitch deck or company one-pager is uploaded. Some programmes request one of these documents; check the programme's own eligibility and document requirements.</span>
        </div>
      ) : missingDocuments.length > 0 ? (
        <p className="application-document-note">
          Not uploaded: {missingDocuments.map((item) => item.label).join(', ')}. These files may not be required by every programme.
        </p>
      ) : (
        <p className="application-document-note">All common supporting documents in this checklist are uploaded. Confirm the programme's own document requirements before applying.</p>
      )}
      <Link to="/startup-pitch" className="application-text-action application-document-link">
        Manage documents in Startup Pitch <ArrowRight size={14} />
      </Link>
    </section>
  )
}

function calendarDateKey(value) {
  if (!value) return ''
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value
  const parsed = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(parsed.getTime())) return ''
  const year = parsed.getFullYear()
  const month = String(parsed.getMonth() + 1).padStart(2, '0')
  const day = String(parsed.getDate()).padStart(2, '0')
  return year + '-' + month + '-' + day
}

function calendarTimeValue(value) {
  if (!value) return ''
  if (typeof value === 'string' && /^\d{2}:\d{2}/.test(value)) return value.slice(0, 5)
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return ''
  return String(parsed.getHours()).padStart(2, '0') + ':' + String(parsed.getMinutes()).padStart(2, '0')
}

function CalendarView({ applications, savedEvents, loading, onSaveEvent, onDeleteEvent, onOpenApplication }) {
  const [monthDate, setMonthDate] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const [selectedDate, setSelectedDate] = useState(() => calendarDateKey(new Date()))
  const [selectedEventId, setSelectedEventId] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [form, setForm] = useState({
    title: '',
    event_type: 'Reminder',
    event_date: calendarDateKey(new Date()),
    event_time: '',
    application_id: '',
    description: '',
  })

  const todayKey = calendarDateKey(new Date())
  const allEvents = useMemo(() => {
    const manual = (savedEvents || []).map((event) => ({
      ...event,
      calendarId: 'manual-' + event.id,
      dateKey: calendarDateKey(event.event_date),
      timeValue: calendarTimeValue(event.event_time),
      isAutomatic: false,
    }))
    const automatic = (applications || []).filter((item) => item.status !== 'Withdrawn').flatMap((item) => {
      const events = []
      if (item.application_deadline) {
        events.push({
          calendarId: 'deadline-' + item.id,
          title: 'Deadline · ' + item.programme_name,
          event_type: 'Deadline',
          dateKey: calendarDateKey(item.application_deadline),
          timeValue: '',
          application_id: item.id,
          applicationName: item.programme_name,
          isAutomatic: true,
        })
      }
      if (item.reminder_at) {
        events.push({
          calendarId: 'reminder-' + item.id,
          title: 'Reminder · ' + item.programme_name,
          event_type: 'Reminder',
          dateKey: calendarDateKey(item.reminder_at),
          timeValue: calendarTimeValue(item.reminder_at),
          application_id: item.id,
          applicationName: item.programme_name,
          isAutomatic: true,
        })
      }
      if (item.interview_at) {
        events.push({
          calendarId: 'interview-' + item.id,
          title: 'Interview · ' + item.programme_name,
          event_type: 'Interview',
          dateKey: calendarDateKey(item.interview_at),
          timeValue: calendarTimeValue(item.interview_at),
          application_id: item.id,
          applicationName: item.programme_name,
          isAutomatic: true,
        })
      }
      return events.filter((event) => event.dateKey)
    })
    return [...manual, ...automatic].sort((a, b) => {
      const byDate = a.dateKey.localeCompare(b.dateKey)
      return byDate || (a.timeValue || '00:00').localeCompare(b.timeValue || '00:00')
    })
  }, [applications, savedEvents])

  const firstWeekday = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1).getDay()
  const calendarDays = Array.from({ length: 42 }, (_, index) =>
    new Date(monthDate.getFullYear(), monthDate.getMonth(), 1 - firstWeekday + index)
  )
  const monthTitle = monthDate.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
  const dayEvents = allEvents.filter((event) => event.dateKey === selectedDate)
  const selectedEvent = allEvents.find((event) => event.calendarId === selectedEventId)

  function moveMonth(amount) {
    setMonthDate((current) => new Date(current.getFullYear(), current.getMonth() + amount, 1))
  }

  function startNewEvent() {
    setForm({
      title: '',
      event_type: 'Reminder',
      event_date: selectedDate || todayKey,
      event_time: '',
      application_id: '',
      description: '',
    })
    setFormError('')
    setShowForm(true)
  }

  async function submitEvent(event) {
    event.preventDefault()
    if (!form.title.trim() || !form.event_date) {
      setFormError('Enter an event title and date.')
      return
    }
    setSaving(true)
    setFormError('')
    try {
      await onSaveEvent({
        ...form,
        title: form.title.trim(),
        event_time: form.event_time || null,
        application_id: form.application_id || null,
        description: form.description.trim() || null,
      })
      setSelectedDate(form.event_date)
      setSelectedEventId('')
      setShowForm(false)
    } catch (error) {
      setFormError(error.message || 'Unable to save this event.')
    } finally {
      setSaving(false)
    }
  }

  async function deleteSelectedEvent() {
    if (!selectedEvent || selectedEvent.isAutomatic) return
    if (!window.confirm('Delete this calendar event?')) return
    try {
      await onDeleteEvent(selectedEvent.id)
      setSelectedEventId('')
    } catch (error) {
      setFormError(error.message || 'Unable to delete this event.')
    }
  }

  return (
    <div className="application-calendar">
      <div className="application-calendar-heading">
        <div>
          <span className="application-eyebrow"><CalendarDays size={14} /> YOUR SCHEDULE</span>
          <h2>Calendar</h2>
          <p>Plan your startup tasks and keep application dates in one place.</p>
        </div>
        <button type="button" className="application-button primary" onClick={startNewEvent}><Plus size={15} /> Add Event</button>
      </div>

      {showForm && (
        <form className="application-calendar-form" onSubmit={submitEvent}>
          <div className="application-panel-heading">
            <div><span className="application-eyebrow">NEW CALENDAR ENTRY</span><h3>Add Event</h3></div>
            <button type="button" className="application-icon-button" onClick={() => setShowForm(false)} aria-label="Close event form"><X size={17} /></button>
          </div>
          <div className="application-form-grid">
            <label className="application-field">
              <span>Event title <b>*</b></span>
              <input required maxLength={255} value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} placeholder="e.g. Prepare pitch deck" />
            </label>
            <label className="application-field">
              <span>Event type</span>
              <select value={form.event_type} onChange={(event) => setForm((current) => ({ ...current, event_type: event.target.value }))}>
                {['Deadline', 'Interview', 'Meeting', 'Task', 'Reminder', 'Other'].map((type) => <option key={type}>{type}</option>)}
              </select>
            </label>
            <label className="application-field">
              <span>Date <b>*</b></span>
              <input required type="date" value={form.event_date} onChange={(event) => setForm((current) => ({ ...current, event_date: event.target.value }))} />
            </label>
            <label className="application-field">
              <span>Time (optional)</span>
              <input type="time" value={form.event_time} onChange={(event) => setForm((current) => ({ ...current, event_time: event.target.value }))} />
            </label>
            <label className="application-field application-field-wide">
              <span>Related programme (optional)</span>
              <select value={form.application_id} onChange={(event) => setForm((current) => ({ ...current, application_id: event.target.value }))}>
                <option value="">No linked application</option>
                {applications.map((application) => <option key={application.id} value={application.id}>{application.programme_name} — {application.incubator_name}</option>)}
              </select>
            </label>
            <label className="application-field application-field-wide">
              <span>Description</span>
              <textarea rows={3} maxLength={5000} value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} placeholder="Add details or preparation notes…" />
            </label>
          </div>
          {formError && <div className="application-error" role="alert"><AlertCircle size={15} /> {formError}</div>}
          <div className="application-form-actions">
            <button type="button" className="application-button secondary" onClick={() => setShowForm(false)}>Cancel</button>
            <button type="submit" className="application-button primary" disabled={saving}><CheckCircle2 size={14} /> {saving ? 'Saving…' : 'Save Event'}</button>
          </div>
        </form>
      )}

      <div className="application-calendar-toolbar">
        <div><h3>{monthTitle}</h3><span>{allEvents.length} events and application dates</span></div>
        <div className="application-calendar-nav">
          <button type="button" className="application-icon-button" onClick={() => moveMonth(-1)} aria-label="Previous month"><ArrowLeft size={16} /></button>
          <button type="button" className="application-button secondary" onClick={() => { const now = new Date(); setMonthDate(new Date(now.getFullYear(), now.getMonth(), 1)); setSelectedDate(todayKey) }}>Today</button>
          <button type="button" className="application-icon-button" onClick={() => moveMonth(1)} aria-label="Next month"><ArrowRight size={16} /></button>
        </div>
      </div>

      <div className="application-calendar-weekdays">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => <span key={day}>{day}</span>)}
      </div>
      <div className="application-calendar-grid">
        {calendarDays.map((day) => {
          const dateKey = calendarDateKey(day)
          const events = allEvents.filter((event) => event.dateKey === dateKey)
          const outsideMonth = day.getMonth() !== monthDate.getMonth()
          return (
            <button
              type="button"
              key={dateKey}
              className={'application-calendar-day' + (outsideMonth ? ' outside' : '') + (dateKey === todayKey ? ' today' : '') + (dateKey === selectedDate ? ' selected' : '')}
              onClick={() => { setSelectedDate(dateKey); setSelectedEventId(''); if (outsideMonth) setMonthDate(new Date(day.getFullYear(), day.getMonth(), 1)) }}
            >
              <span className="application-calendar-day-number">{day.getDate()}</span>
              <span className="application-calendar-day-events">
                {events.slice(0, 2).map((item) => <span key={item.calendarId} className={'calendar-event-chip type-' + item.event_type.toLowerCase().replaceAll(' ', '-')} title={item.title}>{item.title}</span>)}
                {events.length > 2 && <small>+{events.length - 2} more</small>}
              </span>
            </button>
          )
        })}
      </div>

      <section className="application-calendar-agenda">
        <div className="application-panel-heading">
          <div><span className="application-eyebrow">DAY AGENDA</span><h3>{formatDate(selectedDate)}</h3></div>
          <span className="application-count">{dayEvents.length} items</span>
        </div>
        {loading ? <div className="application-loading">Loading calendar…</div> : dayEvents.length ? (
          <div className="application-calendar-event-list">
            {dayEvents.map((item) => (
              <button type="button" key={item.calendarId} className={'application-calendar-event-row' + (selectedEventId === item.calendarId ? ' active' : '')} onClick={() => setSelectedEventId(item.calendarId)}>
                <span className={'application-calendar-event-marker type-' + item.event_type.toLowerCase().replaceAll(' ', '-')}></span>
                <span className="application-calendar-event-copy"><strong>{item.title}</strong><small>{item.event_type}{item.timeValue ? ' · ' + formatCalendarTime(item.timeValue) : ' · All day'}{item.isAutomatic ? ' · From application' : ''}</small></span>
                <ArrowRight size={15} />
              </button>
            ))}
          </div>
        ) : <p className="application-muted">No events on this day. Select another date or add a new event.</p>}
      </section>

      {selectedEvent && (
        <section className="application-calendar-selected-event">
          <div className="application-panel-heading">
            <div><span className="application-eyebrow">EVENT DETAILS</span><h3>{selectedEvent.title}</h3></div>
            <span className={'application-event-type type-' + selectedEvent.event_type.toLowerCase().replaceAll(' ', '-')}>{selectedEvent.event_type}</span>
          </div>
          <p><CalendarDays size={14} /> {formatDate(selectedEvent.dateKey)}{selectedEvent.timeValue ? ' · ' + formatCalendarTime(selectedEvent.timeValue) : ' · All day'}</p>
          {selectedEvent.description && <p className="application-calendar-description">{selectedEvent.description}</p>}
          {selectedEvent.isAutomatic && <small>This date is taken from the linked application. Update it in the application details to change the calendar entry.</small>}
          <div className="application-form-actions">
            {selectedEvent.application_id && <button type="button" className="application-button secondary" onClick={() => onOpenApplication(selectedEvent.application_id)}>Open application <ArrowRight size={14} /></button>}
            {!selectedEvent.isAutomatic && <button type="button" className="application-button danger-outline" onClick={deleteSelectedEvent}><Trash2 size={14} /> Delete event</button>}
          </div>
        </section>
      )}
    </div>
  )
}

function formatCalendarTime(value) {
  if (!value) return ''
  const [hours, minutes] = value.split(':').map(Number)
  const date = new Date()
  date.setHours(hours || 0, minutes || 0, 0, 0)
  return date.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
}

function ApplicationDetail({ application, token, materials, onBack, onChanged, onEdit, onDelete, onSubmit }) {
  const [communication, setCommunication] = useState('')
  const [communicationType, setCommunicationType] = useState('Note')
  const [nextAction, setNextAction] = useState(application.next_action || '')
  const [reminderAt, setReminderAt] = useState(toDateTimeInput(application.reminder_at))
  const [founderNotes, setFounderNotes] = useState(application.founder_notes || '')
  const [feedbackMessage, setFeedbackMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [showSubmit, setShowSubmit] = useState(false)
  const canEdit = ['Saved', 'Draft'].includes(application.status)
  const canWithdraw = ACTIVE_STATUSES.includes(application.status)
  const snapshot = application.profile_snapshot || {}
  const company = snapshot.company_details || {}
  const pitch = snapshot.startup_pitch || {}

  useEffect(() => {
    setNextAction(application.next_action || '')
    setReminderAt(toDateTimeInput(application.reminder_at))
    setFounderNotes(application.founder_notes || '')
  }, [application.id, application.next_action, application.reminder_at, application.founder_notes])

  async function saveFollowUp() {
    setBusy(true)
    setFeedbackMessage('')
    try {
      const updated = await apiRequest(token, '/api/applications/' + application.id + '/follow-up', {
        method: 'PATCH',
        body: JSON.stringify({
          next_action: nextAction,
          reminder_at: toIsoOrNull(reminderAt),
          founder_notes: founderNotes,
        }),
      })
      onChanged(updated)
      setFeedbackMessage('Follow-up details saved.')
    } catch (error) {
      setFeedbackMessage(error.message)
    } finally {
      setBusy(false)
    }
  }

  async function addCommunication(event) {
    event.preventDefault()
    if (!communication.trim()) return
    setBusy(true)
    try {
      const updated = await apiRequest(token, '/api/applications/' + application.id + '/communications', {
        method: 'POST',
        body: JSON.stringify({ message: communication, communication_type: communicationType }),
      })
      onChanged(updated)
      setCommunication('')
      setFeedbackMessage('Communication note added.')
    } catch (error) {
      setFeedbackMessage(error.message)
    } finally {
      setBusy(false)
    }
  }

  async function startApplication() {
    setBusy(true)
    setFeedbackMessage('')
    try {
      const updated = await apiRequest(token, '/api/applications/' + application.id + '/start-application', { method: 'POST' })
      onChanged(updated)
      setFeedbackMessage('Application draft started. Review the details and record the submission when ready.')
    } catch (error) {
      setFeedbackMessage(error.message)
    } finally {
      setBusy(false)
    }
  }

  async function withdraw() {
    if (!window.confirm('Withdraw this application? This action will be recorded in its history.')) return
    setBusy(true)
    try {
      const updated = await apiRequest(token, '/api/applications/' + application.id + '/withdraw', { method: 'POST' })
      onChanged(updated)
      setFeedbackMessage('Application withdrawn.')
    } catch (error) {
      setFeedbackMessage(error.message)
    } finally {
      setBusy(false)
    }
  }

  async function removeDraft() {
    if (!window.confirm('Delete this saved programme or draft?')) return
    setBusy(true)
    try {
      await apiRequest(token, '/api/applications/' + application.id, { method: 'DELETE' })
      onDelete(application.id)
    } catch (error) {
      setFeedbackMessage(error.message)
    } finally {
      setBusy(false)
    }
  }

  const timeline = [...(application.status_history || [])].reverse()
  const latestStatusEvent = getLatestStatusEvent(application)
  const selectedDocuments = snapshot.documents || []

  return (
    <main className="applications-page">
      <button type="button" className="application-back-link" onClick={onBack}><ArrowLeft size={16} /> Back to My Applications</button>

      <section className="application-detail-hero">
        <div className="application-detail-brand">
          <CompanyLogo token={token} application={application} size="large" />
          <div>
            <span className="application-eyebrow">{application.application_number}</span>
            <h1>{application.programme_name}</h1>
            <p>{application.incubator_name}{application.location ? ' · ' + application.location : ''}</p>
          </div>
        </div>
        <StatusBadge status={application.status} />
      </section>

      <StatusProgress application={application} />

      <div className="application-detail-actions">
        {application.programme_url && <a className="application-button secondary" href={application.programme_url} target="_blank" rel="noreferrer"><ExternalLink size={15} /> Official programme website</a>}
        {application.status === 'Saved' && <button className="application-button primary" type="button" onClick={startApplication} disabled={busy}><ArrowRight size={15} /> Start application</button>}
        {canEdit && <button className="application-button secondary" type="button" onClick={onEdit}><Pencil size={15} /> Edit details</button>}
        {canEdit && application.status === 'Draft' && <button className="application-button primary" type="button" onClick={() => setShowSubmit(true)}><Send size={15} /> Record submission</button>}
        {canEdit && application.status === 'Saved' && <button className="application-button secondary" type="button" onClick={() => setShowSubmit(true)}><Send size={15} /> Record submission</button>}
        {canEdit && <button className="application-button danger-outline" type="button" onClick={removeDraft}><Trash2 size={15} /> Delete</button>}
        {canWithdraw && <button className="application-button danger-outline" type="button" onClick={withdraw}>Withdraw application</button>}
        {application.status === 'Submitted' || ACTIVE_STATUSES.includes(application.status) || TERMINAL_STATUSES.includes(application.status)
          ? <button className="application-button secondary" type="button" onClick={() => window.print()}><Download size={15} /> Print summary / PDF</button>
          : null}
      </div>

      {feedbackMessage && <div className="application-feedback" role="status">{feedbackMessage}</div>}

      <div className="application-detail-grid">
        <section className="application-panel application-detail-main">
          <div className="application-panel-heading">
            <div><span className="application-eyebrow">APPLICATION OVERVIEW</span><h2>Programme information</h2></div>
          </div>
          <dl className="application-detail-list">
            <div><dt>Programme type</dt><dd>{application.programme_type}</dd></div>
            <div><dt>Application deadline</dt><dd>{formatDate(application.application_deadline)}</dd></div>
            <div><dt>Created on</dt><dd>{formatDate(application.created_at)}</dd></div>
            <div><dt>Submitted on</dt><dd>{formatDate(application.applied_at)}</dd></div>
            <div><dt>Last status update</dt><dd>{latestStatusEvent ? formatDateTime(latestStatusEvent.changed_at) + (latestStatusEvent.actor ? ' · ' + latestStatusEvent.actor : '') : 'No status update recorded'}</dd></div>
            <div><dt>Next action</dt><dd>{application.next_action || 'No next action added'}</dd></div>
            <div><dt>Reminder</dt><dd>{formatDateTime(application.reminder_at)}</dd></div>
            {application.interview_at && <div><dt>Interview</dt><dd>{formatDateTime(application.interview_at)}{application.interview_mode ? ' · ' + application.interview_mode : ''}</dd></div>}
            {application.interview_notes && <div><dt>Interview notes</dt><dd>{application.interview_notes}</dd></div>}
          </dl>
          {application.feedback && <div className="application-feedback-box"><strong>Programme feedback</strong><p>{application.feedback}</p></div>}
        </section>

        <ApplicationDocumentReadiness application={application} materials={materials} />

        <section className="application-panel">
          <div className="application-panel-heading">
            <div><span className="application-eyebrow">FOLLOW-UP PLANNER</span><h2>Next steps & reminders</h2></div>
            <CalendarClock size={19} />
          </div>
          <div className="application-followup-form">
            <label className="application-field"><span>Next action</span><input value={nextAction} onChange={(event) => setNextAction(event.target.value)} placeholder="Prepare for interview…" /></label>
            <label className="application-field"><span>Reminder date & time</span><input type="datetime-local" value={reminderAt} onChange={(event) => setReminderAt(event.target.value)} /></label>
            <label className="application-field"><span>Private founder notes</span><textarea rows={3} value={founderNotes} onChange={(event) => setFounderNotes(event.target.value)} placeholder="Your own notes for this application…" /></label>
            <button className="application-button primary" type="button" disabled={busy} onClick={saveFollowUp}><Save size={15} /> Save follow-up</button>
          </div>
        </section>

        <section className="application-panel">
          <div className="application-panel-heading">
            <div><span className="application-eyebrow">STATUS HISTORY</span><h2>Application timeline</h2></div>
            <Clock3 size={19} />
          </div>
          <div className="application-timeline">
            {timeline.length ? timeline.map((item, index) => (
              <div className="application-timeline-item" key={item.changed_at || index}>
                <span className="application-timeline-dot" />
                <div><strong>{item.status}</strong><small>{formatDateTime(item.changed_at)} · {item.actor || 'Platform'}</small>{item.note && <p>{item.note}</p>}</div>
              </div>
            )) : <p className="application-muted">No status history yet.</p>}
          </div>
        </section>

        <section className="application-panel">
          <div className="application-panel-heading">
            <div><span className="application-eyebrow">COMMUNICATION LOG</span><h2>Messages & notes</h2></div>
            <MessageSquare size={19} />
          </div>
          <form className="application-communication-form" onSubmit={addCommunication}>
            <select value={communicationType} onChange={(event) => setCommunicationType(event.target.value)} aria-label="Communication type">
              <option>Note</option><option>Email</option><option>Call</option><option>Meeting</option><option>Interview</option>
            </select>
            <textarea rows={2} value={communication} onChange={(event) => setCommunication(event.target.value)} placeholder="Record a call, email, meeting or follow-up…" />
            <button className="application-button secondary" type="submit" disabled={busy || !communication.trim()}><Plus size={14} /> Add to history</button>
          </form>
          <div className="application-communication-list">
            {(application.communications || []).slice().reverse().map((entry, index) => (
              <article key={entry.created_at || index}>
                <span>{entry.type || 'Note'}</span><small>{formatDateTime(entry.created_at)} · {entry.actor || 'Founder'}</small>
                <p>{entry.message}</p>
              </article>
            ))}
            {!application.communications?.length && <p className="application-muted">No communication recorded yet.</p>}
          </div>
        </section>

        <section className="application-panel application-shared-profile">
          <div className="application-panel-heading">
            <div><span className="application-eyebrow">SUBMITTED PROFILE</span><h2>Startup information shared</h2></div>
            <ShieldCheck size={19} />
          </div>
          {application.profile_snapshot ? (
            <>
              <div className="application-shared-company">
                <CompanyLogo token={token} application={application} />
                <div><strong>{company.startup_name || 'Startup'}</strong><small>{company.industry_sector || 'Industry not specified'}</small></div>
              </div>
              <dl className="application-detail-list compact">
                <div><dt>Founder</dt><dd>{company.founder_name || '—'}</dd></div>
                <div><dt>Registration year</dt><dd>{company.year_of_registration || '—'}</dd></div>
                <div><dt>Business model</dt><dd>{company.business_model || '—'}</dd></div>
                <div><dt>Startup stage</dt><dd>{pitch.current_stage || '—'}</dd></div>
                <div><dt>Included documents</dt><dd>{selectedDocuments.length}</dd></div>
              </dl>
              {selectedDocuments.length > 0 && (
                <div className="application-shared-docs">
                  {selectedDocuments.map((document) => (
                    <button type="button" key={document.document_id} onClick={async () => {
                      try {
                        const response = await fetch(API_BASE_URL + '/api/startup-pitch/documents/' + document.document_id, {
                          headers: { Authorization: 'Bearer ' + token },
                        })
                        if (!response.ok) throw new Error('This document is not available.')
                        const blob = await response.blob()
                        const url = URL.createObjectURL(blob)
                        const anchor = window.document.createElement('a')
                        anchor.href = url
                        anchor.download = document.original_filename || document.display_name || 'application-document'
                        anchor.click()
                        URL.revokeObjectURL(url)
                      } catch (error) {
                        setFeedbackMessage(error.message)
                      }
                    }}><FileText size={13} /> {document.display_name} <Download size={12} /></button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <p className="application-muted">The startup profile snapshot is created after you record the submission.</p>
          )}
        </section>
      </div>

      {showSubmit && <SubmissionConfirmation application={application} materials={materials} onClose={() => setShowSubmit(false)} onSubmit={async (payload) => { await onSubmit(application.id, payload); setShowSubmit(false) }} />}
    </main>
  )
}

export default function MyApplicationsPage({ token }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { applicationId } = useParams()
  const [applications, setApplications] = useState([])
  const [calendarEvents, setCalendarEvents] = useState([])
  const [materials, setMaterials] = useState({ startup_name: '', company_logo_document_id: null, documents: [] })
  const [loading, setLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [reloadCount, setReloadCount] = useState(0)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState('Overview')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All statuses')
  const [showForm, setShowForm] = useState(false)
  const [editingApplication, setEditingApplication] = useState(null)
  const [saving, setSaving] = useState(false)
  const [success, setSuccess] = useState('')

  async function loadData() {
    setLoading(true)
    setLoadFailed(false)
    setError('')
    try {
      const [applicationData, materialData, eventData] = await Promise.all([
        apiRequest(token, '/api/applications/'),
        apiRequest(token, '/api/applications/profile-materials'),
        apiRequest(token, '/api/calendar-events/'),
      ])
      setApplications(applicationData)
      setMaterials(materialData)
      setCalendarEvents(eventData)
    } catch (loadError) {
      setError(loadError.message || 'Unable to load your applications.')
      setLoadFailed(true)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [token, reloadCount])

  useEffect(() => {
    const opportunity = location.state?.opportunity
    if (location.state?.openApplicationForm && opportunity) {
      createNew(opportunity)
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [location.key])

  const selectedApplication = applications.find((item) => item.id === applicationId) || null

  useEffect(() => {
    if (applicationId && !applications.some((item) => item.id === applicationId)) {
      apiRequest(token, '/api/applications/' + applicationId)
        .then((record) => setApplications((current) => [record, ...current]))
        .catch((loadError) => setError(loadError.message))
    }
  }, [applicationId, applications, token])

  function openDetail(id) {
    setShowForm(false)
    navigate('/my-applications/' + id)
  }

  function returnToList(tab = 'All Applications') {
    setActiveTab(tab)
    navigate('/my-applications')
  }

  function createNew(opportunity = null) {
    setEditingApplication(null)
    setShowForm(true)
    if (opportunity) {
      setEditingApplication({
        incubator_name: opportunity.incubator_name || '',
        programme_name: opportunity.programme_name || '',
        programme_type: opportunity.programme_type || 'Incubation',
        location: opportunity.location || '',
        programme_url: opportunity.programme_url || '',
        application_deadline: opportunity.application_deadline || '',
        founder_notes: '',
        next_action: 'Review eligibility and complete the application',
        reminder_at: '',
        source: 'discovery',
      })
    } else {
      setEditingApplication(null)
    }
  }

  async function saveApplication(payload) {
    setSaving(true)
    setSuccess('')
    try {
      let record
      if (editingApplication?.id) {
        record = await apiRequest(token, '/api/applications/' + editingApplication.id, {
          method: 'PUT',
          body: JSON.stringify(payload),
        })
      } else {
        record = await apiRequest(token, '/api/applications/', {
          method: 'POST',
          body: JSON.stringify(payload),
        })
      }
      setApplications((current) => {
        const others = current.filter((item) => item.id !== record.id)
        return [record, ...others]
      })
      setShowForm(false)
      setEditingApplication(null)
      setSuccess(payload.status === 'Saved' ? 'Programme saved.' : 'Application draft saved.')
      navigate('/my-applications/' + record.id)
    } finally {
      setSaving(false)
    }
  }

  function editApplication(record) {
    setEditingApplication({
      ...record,
      id: record.id,
      incubator_name: record.incubator_name || '',
      programme_name: record.programme_name || '',
      programme_type: record.programme_type || 'Incubation',
      location: record.location || '',
      programme_url: record.programme_url || '',
      application_deadline: record.application_deadline || '',
      founder_notes: record.founder_notes || '',
      next_action: record.next_action || '',
      reminder_at: toDateTimeInput(record.reminder_at),
      source: record.source || 'manual',
    })
    setShowForm(true)
  }

  async function recordSubmission(id, payload) {
    const updated = await apiRequest(token, '/api/applications/' + id + '/submit', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
    setApplications((current) => current.map((item) => item.id === id ? updated : item))
    setSuccess('Submission recorded. The selected startup information is saved in your application record.')
  }

  async function saveCalendarEvent(payload) {
    const created = await apiRequest(token, '/api/calendar-events/', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
    setCalendarEvents((current) => [...current, created])
    setSuccess('Calendar event added.')
  }

  async function deleteCalendarEvent(eventId) {
    await apiRequest(token, '/api/calendar-events/' + eventId, { method: 'DELETE' })
    setCalendarEvents((current) => current.filter((item) => item.id !== eventId))
    setSuccess('Calendar event deleted.')
  }


  function updateApplication(record) {
    setApplications((current) => current.map((item) => item.id === record.id ? record : item))
  }

  function removeApplication(id) {
    setApplications((current) => current.filter((item) => item.id !== id))
    navigate('/my-applications')
    setSuccess('Saved programme or draft deleted.')
  }

  const statusCounts = useMemo(() => ({
    total: applications.filter((item) => !['Saved', 'Draft'].includes(item.status)).length,
    review: applications.filter((item) => item.status === 'Under Review').length,
    shortlisted: applications.filter((item) => item.status === 'Shortlisted').length,
    accepted: applications.filter((item) => item.status === 'Accepted').length,
    saved: applications.filter((item) => item.status === 'Saved').length,
    drafts: applications.filter((item) => item.status === 'Draft').length,
  }), [applications])

  const reminders = useMemo(() => applications
    .filter((item) => item.status !== 'Withdrawn' && (item.reminder_at || item.interview_at || item.application_deadline))
    .map((item) => ({
      ...item,
      reminderDate: item.reminder_at
        ? new Date(item.reminder_at)
        : item.interview_at
          ? new Date(item.interview_at)
          : new Date(item.application_deadline + 'T23:59:59'),
      reminderType: item.reminder_at ? 'Reminder' : item.interview_at ? 'Interview' : 'Deadline',
    }))
    .filter((item) => item.reminderDate instanceof Date && !Number.isNaN(item.reminderDate.getTime()))
    .sort((a, b) => a.reminderDate - b.reminderDate)
    .slice(0, 5), [applications])

  const filteredApplications = applications.filter((item) => {
    const searchMatch = !search.trim() || [item.incubator_name, item.programme_name, item.application_number, item.location]
      .filter(Boolean).some((value) => value.toLowerCase().includes(search.trim().toLowerCase()))
    const tabMatch = activeTab === 'All Applications'
      ? !['Saved', 'Draft'].includes(item.status)
      : activeTab === 'Drafts'
        ? item.status === 'Draft'
        : activeTab === 'Saved Programmes'
          ? item.status === 'Saved'
          : activeTab === 'Application History'
            ? TERMINAL_STATUSES.includes(item.status)
            : true
    const statusMatch = statusFilter === 'All statuses' || item.status === statusFilter
    return searchMatch && tabMatch && statusMatch
  })

  const formInitialValues = editingApplication || EMPTY_APPLICATION_FORM

  if (applicationId && selectedApplication) {
    return showForm ? (
      <main className="applications-page">
        <ApplicationForm
          initialValues={formInitialValues}
          materials={materials}
          loading={saving}
          isEditing={Boolean(editingApplication?.id)}
          onCancel={() => { setShowForm(false); setEditingApplication(null) }}
          onSave={saveApplication}
        />
      </main>
    ) : (
      <ApplicationDetail
        application={selectedApplication}
        token={token}
        materials={materials}
        onBack={() => returnToList()}
        onChanged={updateApplication}
        onEdit={() => editApplication(selectedApplication)}
        onDelete={removeApplication}
        onSubmit={recordSubmission}
      />
    )
  }

  return (
    <main className="applications-page">
      <div className="applications-heading-row">
        <div>
          <span className="application-eyebrow"><ClipboardList size={14} /> FOUNDER WORKSPACE</span>
          <h1>My Applications</h1>
          <p>Manage opportunities, record submissions and follow every application decision.</p>
        </div>
        <button className="application-button primary" type="button" onClick={() => createNew()}><Plus size={16} /> New application</button>
      </div>

      {error && !loadFailed && <div className="application-error" role="alert"><AlertCircle size={16} /> {error}</div>}
      {success && <div className="application-success" role="status"><CheckCircle2 size={16} /> {success}</div>}

      {showForm && (
        <ApplicationForm
          initialValues={formInitialValues}
          materials={materials}
          loading={saving}
          isEditing={Boolean(editingApplication?.id)}
          onCancel={() => { setShowForm(false); setEditingApplication(null) }}
          onSave={saveApplication}
        />
      )}

      <section className="application-stats-grid">
        <article><span className="application-stat-icon"><FileText size={17} /></span><strong>{statusCounts.total}</strong><small>Submitted applications</small></article>
        <article><span className="application-stat-icon blue"><Clock3 size={17} /></span><strong>{statusCounts.review}</strong><small>Under review</small></article>
        <article><span className="application-stat-icon violet"><CheckCircle2 size={17} /></span><strong>{statusCounts.shortlisted}</strong><small>Shortlisted</small></article>
        <article><span className="application-stat-icon gold"><ShieldCheck size={17} /></span><strong>{statusCounts.accepted}</strong><small>Accepted</small></article>
      </section>

      <div className="applications-content-grid">
        <section className="application-panel application-list-panel">
          <div className="application-panel-heading applications-list-heading">
            <div><span className="application-eyebrow">YOUR PROGRAMMES</span><h2>Application tracker</h2><p>Saved programmes and submitted applications in one place.</p></div>
            <span className="application-count">{applications.length} records</span>
          </div>

          <nav className="applications-tabs" aria-label="Application views">
            {['Overview', 'All Applications', 'Drafts', 'Saved Programmes', 'Application History', 'Calendar'].map((tab) => (
              <button key={tab} type="button" className={activeTab === tab ? 'active' : ''} onClick={() => setActiveTab(tab)}>
                {tab}
                {tab === 'Saved Programmes' && statusCounts.saved > 0 && <span>{statusCounts.saved}</span>}
                {tab === 'Drafts' && statusCounts.drafts > 0 && <span>{statusCounts.drafts}</span>}
              </button>
            ))}
          </nav>

          {activeTab === 'Overview' && (
            <div className="applications-overview">
              <div className="application-overview-message">
                <div><strong>Keep your startup opportunities organised.</strong><p>Save a programme from Incubator Discovery, prepare its application and record the outcome here.</p></div>
                <Link to="/incubator-discovery" className="application-text-action">Explore programmes <ArrowRight size={14} /></Link>
              </div>
              <div className="application-overview-shortcuts">
                <button type="button" onClick={() => setActiveTab('Saved Programmes')}><Bookmark size={16} /><span>Saved programmes</span><strong>{statusCounts.saved}</strong></button>
                <button type="button" onClick={() => setActiveTab('Drafts')}><Pencil size={16} /><span>Drafts to complete</span><strong>{statusCounts.drafts}</strong></button>
              </div>
              <h3 className="application-subheading">Recent applications</h3>
              {loading ? <div className="application-loading">Loading your applications…</div> : loadFailed ? (
                <div className="application-empty-state" role="alert">
                  <span className="application-empty-icon"><AlertCircle size={23} /></span>
                  <h3>Could not load your applications</h3>
                  <p>{error || 'Check your connection and try again.'}</p>
                  <button type="button" className="application-button secondary" onClick={() => setReloadCount((count) => count + 1)}>Try again</button>
                </div>
              ) : applications.length ? applications.slice(0, 4).map((application) => (
                <ApplicationCard key={application.id} application={application} token={token} onOpen={openDetail} />
              )) : <EmptyState icon={ClipboardList} title="No applications yet" description="Save an incubator programme or create your first application to get started." />}
            </div>
          )}

          {activeTab === 'Calendar' && (
            loadFailed ? (
              <div className="application-empty-state" role="alert">
                <span className="application-empty-icon"><AlertCircle size={23} /></span>
                <h3>Could not load application calendar</h3>
                <p>{error || 'Check your connection and try again.'}</p>
                <button type="button" className="application-button secondary" onClick={() => setReloadCount((count) => count + 1)}>Try again</button>
              </div>
            ) : (
              <CalendarView
                applications={applications}
                savedEvents={calendarEvents}
                loading={loading}
                onSaveEvent={saveCalendarEvent}
                onDeleteEvent={deleteCalendarEvent}
                onOpenApplication={openDetail}
              />
            )
          )}

          {activeTab !== 'Overview' && activeTab !== 'Calendar' && (
            <>
              <div className="application-filter-row">
                <label className="application-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search incubator, programme or ID" /></label>
                <label className="application-status-filter"><Filter size={14} /><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>All statuses</option>{STATUS_OPTIONS.map((status) => <option key={status}>{status}</option>)}</select></label>
              </div>
              {loading ? <div className="application-loading">Loading your applications…</div> : loadFailed ? (
                <div className="application-empty-state" role="alert">
                  <span className="application-empty-icon"><AlertCircle size={23} /></span>
                  <h3>Could not load applications</h3>
                  <p>{error || 'Check your connection and try again.'}</p>
                  <button type="button" className="application-button secondary" onClick={() => setReloadCount((count) => count + 1)}>Try again</button>
                </div>
              ) : filteredApplications.length ? filteredApplications.map((application) => (
                <ApplicationCard key={application.id} application={application} token={token} onOpen={openDetail} />
              )) : <EmptyState icon={activeTab === 'Saved Programmes' ? Bookmark : activeTab === 'Drafts' ? Pencil : ClipboardList} title="Nothing to show here yet" description="Try another filter, save a programme from Incubator Discovery or create an application." action="Explore Incubator Discovery" onAction={() => navigate('/incubator-discovery')} />}
            </>
          )}
        </section>

        <aside className="application-panel application-reminders-panel">
          <div className="application-panel-heading">
            <div><span className="application-eyebrow">STAY ON TRACK</span><h2>Deadlines & reminders</h2></div>
            <CalendarClock size={19} />
          </div>
          {reminders.length ? reminders.map((item) => {
            const isOverdue = item.reminderDate < new Date()
            return (
              <button key={item.id} className="application-reminder-item" type="button" onClick={() => openDetail(item.id)}>
                <span className={isOverdue ? 'application-reminder-icon overdue' : 'application-reminder-icon'}><CalendarDays size={16} /></span>
                <span><strong>{item.programme_name}</strong><small>{item.reminderType} · {formatDateTime(item.reminderDate)}</small></span>
                <ChevronRight size={15} />
              </button>
            )
          }) : <p className="application-muted">Add a deadline or reminder to an application and it will appear here.</p>}
          <Link to="/incubator-discovery" className="application-discovery-link"><Compass size={15} /> Go to Incubator Discovery <ArrowRight size={14} /></Link>
        </aside>
      </div>
    </main>
  )
}
