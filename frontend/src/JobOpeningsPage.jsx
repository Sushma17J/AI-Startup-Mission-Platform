import { useEffect, useState } from 'react'
import {
  Briefcase,
  CheckCircle2,
  Eye,
  ArrowLeft,
  Pencil,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react'
import './JobOpeningsPage.css'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/$/, '')

function getErrorMessage(payload) {
  if (Array.isArray(payload?.detail)) {
    return payload.detail.map((item) => item.msg || 'Invalid input').join(', ')
  }
  return payload?.detail || payload?.message || 'Something went wrong. Please try again.'
}

function emptyOpening() {
  return {
    opening_type: '',
    role_title: '',
    number_of_openings: '',
    qualification: '',
    experience_required: '',
    role_details: '',
    responsibilities: '',
    experience_level: '',
    employment_type: '',
    required_skills: '',
    salary_min: '',
    salary_max: '',
    salary_period: 'Monthly',
    work_mode: '',
    location: '',
    application_deadline: '',
    status: 'Open',
    status_history: [],
  }
}

function openingsFromApi(payload) {
  return payload.openings?.length
    ? payload.openings.map((opening) => ({
        ...emptyOpening(),
        ...opening,
        number_of_openings: String(opening.number_of_openings),
        salary_min: opening.salary_min ?? '',
        salary_max: opening.salary_max ?? '',
        application_deadline: opening.application_deadline || '',
        status: opening.status || 'Open',
        status_history: opening.status_history || [],
      }))
    : []
}

export default function JobOpeningsPage({ token }) {
  const [openings, setOpenings] = useState([])
  const [savedOpenings, setSavedOpenings] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [reloadCount, setReloadCount] = useState(0)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState(true)
  const [hasSavedOpenings, setHasSavedOpenings] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [activeFilter, setActiveFilter] = useState('Open')
  const [viewingSaved, setViewingSaved] = useState(false)

  useEffect(() => {
    let cancelled = false
    async function loadOpenings() {
      setLoading(true)
      setLoadFailed(false)
      setError('')
      try {
        const response = await fetch(API_BASE_URL + '/api/job-openings/', {
          headers: { Authorization: 'Bearer ' + token },
        })
        const payload = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(getErrorMessage(payload))
        const loaded = openingsFromApi(payload)
        if (!cancelled) {
          setOpenings(loaded)
          setSavedOpenings(loaded)
          setHasSavedOpenings(Boolean(payload.profile_completed))
          setEditing(!payload.profile_completed)
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError.message || 'Unable to load job openings.')
          setLoadFailed(true)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    loadOpenings()
    return () => { cancelled = true }
  }, [token, reloadCount])

  function updateOpening(index, field, value) {
    setOpenings((current) => current.map((opening, openingIndex) =>
      openingIndex === index ? { ...opening, [field]: value } : opening
    ))
    setSuccess('')
  }

  function addOpening() {
    setOpenings((current) => current.length >= 100 ? current : [...current, emptyOpening()])
    setSuccess('')
  }

  function removeOpening(index) {
    setOpenings((current) => current.filter((_, openingIndex) => openingIndex !== index))
    setSuccess('')
  }

  function changeStatus(index, status) {
    setOpenings((current) => current.map((opening, openingIndex) => {
      if (openingIndex !== index || opening.status === status) return opening
      return {
        ...opening,
        status,
        status_history: [
          ...(opening.status_history || []),
          { status, changed_at: new Date().toISOString() },
        ],
      }
    }))
    setActiveFilter(status === 'Open' ? 'Open' : 'History')
    setSuccess('')
  }

  function validateOpenings() {
    if (!openings.length) return 'Add at least one job opening before saving.'
    const incompleteIndex = openings.findIndex((opening) =>
      !opening.opening_type
      || !opening.role_title.trim()
      || !opening.number_of_openings
      || Number(opening.number_of_openings) < 1
      || !opening.qualification.trim()
      || !opening.experience_required.trim()
      || !opening.role_details.trim()
      || !opening.responsibilities.trim()
      || !opening.experience_level
      || !opening.employment_type
      || !opening.required_skills.trim()
      || opening.salary_min === '' || opening.salary_max === ''
      || Number(opening.salary_min) < 0 || Number(opening.salary_max) < Number(opening.salary_min)
      || !opening.salary_period || !opening.work_mode
      || !opening.location.trim() || !opening.application_deadline
    )
    return incompleteIndex >= 0
      ? 'Complete all compulsory fields in Job Opening ' + (incompleteIndex + 1) + '.'
      : ''
  }

  async function handleSave(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    const validationMessage = validateOpenings()
    if (validationMessage) {
      setError(validationMessage)
      return
    }

    setSaving(true)
    try {
      const payload = {
        openings: openings.map((opening) => ({
          ...opening,
          number_of_openings: Number(opening.number_of_openings),
          salary_min: Number(opening.salary_min),
          salary_max: Number(opening.salary_max),
        })),
      }
      const response = await fetch(API_BASE_URL + '/api/job-openings/', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + token,
        },
        body: JSON.stringify(payload),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(getErrorMessage(result))
      const updated = openingsFromApi(result)
      setOpenings(updated)
      setSavedOpenings(updated)
      setHasSavedOpenings(Boolean(result.profile_completed))
      setEditing(false)
      setSuccess('Job openings saved successfully.')
    } catch (saveError) {
      setError(saveError.message || 'Unable to save job openings.')
    } finally {
      setSaving(false)
    }
  }

  function handleCancel() {
    setOpenings(savedOpenings)
    setEditing(false)
    setError('')
    setSuccess('')
  }

  const namedOpenings = openings.filter((opening) => opening.role_title.trim())
  const openCount = namedOpenings.filter((opening) => (opening.status || 'Open') === 'Open').length
  const filledCount = namedOpenings.filter((opening) => opening.status === 'Filled').length
  const closedCount = namedOpenings.filter((opening) => opening.status === 'Closed').length

  const displayedOpenings = openings
    .map((opening, index) => ({ opening, index }))
    .filter(({ opening }) => activeFilter === 'All' || (activeFilter === 'History' ? (opening.status || 'Open') !== 'Open' : (opening.status || 'Open') === activeFilter))

  const savedNamedOpenings = savedOpenings.filter((opening) => opening.role_title?.trim())
  const formatSalary = (amount) => amount === '' || amount == null
    ? 'Not provided'
    : '₹' + Number(amount).toLocaleString('en-IN')
  const formatDeadline = (date) => {
    if (!date) return 'Not provided'
    return new Date(date + 'T00:00:00').toLocaleDateString('en-IN', {
      day: '2-digit', month: 'long', year: 'numeric',
    })
  }

  return (
    <main className="dashboard-page job-openings-page">
      <div className="job-openings-heading">
        <div>
          <span className="eyebrow"><Briefcase size={15} /> FOUNDER WORKSPACE / OPPORTUNITIES</span>
          <h1>Job Openings</h1>
          <p>Publish opportunities for interns and experienced professionals in your startup.</p>
        </div>
        <span className={hasSavedOpenings ? 'company-completion complete' : 'company-completion'}>
          <CheckCircle2 size={15} /> {hasSavedOpenings ? openings.length + ' opening(s) saved' : 'No openings saved yet'}
        </span>
      </div>

      {loading ? (
        <section className="company-form-card"><div className="company-loading">Loading job openings…</div></section>
      ) : loadFailed ? (
        <section className="company-form-card job-openings-load-error" role="alert">
          <h2>Could not load job openings</h2>
          <p>{error || 'Check your connection and try again. Your saved openings have not been changed.'}</p>
          <button type="button" className="company-add-button" onClick={() => setReloadCount((count) => count + 1)}>Try again</button>
        </section>
      ) : viewingSaved ? (
        <section className="job-saved-view">
          <div className="job-saved-view-heading">
            <div>
              <span className="job-opening-kicker">FOUNDER WORKSPACE / SAVED INFORMATION</span>
              <h2>Saved Job Openings</h2>
              <p>Read-only view of all job openings saved for your startup.</p>
            </div>
            <button className="company-cancel-button" type="button" onClick={() => setViewingSaved(false)}>
              <ArrowLeft size={16} /> Back to Job Openings
            </button>
          </div>
          {savedNamedOpenings.length === 0 ? (
            <div className="job-opening-empty">No saved job openings are available yet.</div>
          ) : (
            <div className="job-saved-opening-list">
              {savedNamedOpenings.map((opening, index) => (
                <article className="job-saved-opening-card" key={'saved-opening-' + index}>
                  <div className="job-saved-opening-title">
                    <div>
                      <span className="job-opening-kicker">POSITION DETAILS · OPENING {index + 1}</span>
                      <h3>{opening.role_title}</h3>
                      <p>{opening.location || 'Location not provided'} · {opening.work_mode || 'Work mode not provided'}</p>
                    </div>
                    <span className={'job-opening-status status-' + (opening.status || 'Open').toLowerCase()}>{opening.status || 'Open'}</span>
                  </div>
                  <div className="job-saved-information-grid">
                    <div><span>Opening type</span><strong>{opening.opening_type || 'Not provided'}</strong></div>
                    <div><span>Experience level</span><strong>{opening.experience_level || 'Not provided'}</strong></div>
                    <div><span>Employment type</span><strong>{opening.employment_type || 'Not provided'}</strong></div>
                    <div><span>Number of openings</span><strong>{opening.number_of_openings || 'Not provided'}</strong></div>
                    <div><span>Required qualification</span><strong>{opening.qualification || 'Not provided'}</strong></div>
                    <div><span>Experience required</span><strong>{opening.experience_required || 'Not provided'}</strong></div>
                    <div><span>Required skills</span><strong>{opening.required_skills || 'Not provided'}</strong></div>
                    <div><span>Minimum salary</span><strong>{formatSalary(opening.salary_min)} / {opening.salary_period || 'period not set'}</strong></div>
                    <div><span>Maximum salary</span><strong>{formatSalary(opening.salary_max)} / {opening.salary_period || 'period not set'}</strong></div>
                    <div><span>Work mode</span><strong>{opening.work_mode || 'Not provided'}</strong></div>
                    <div><span>Location</span><strong>{opening.location || 'Not provided'}</strong></div>
                    <div><span>Application deadline</span><strong>{formatDeadline(opening.application_deadline)}</strong></div>
                  </div>
                  <div className="job-saved-long-field"><span>Role details</span><p>{opening.role_details || 'Not provided'}</p></div>
                  <div className="job-saved-long-field"><span>Responsibilities</span><p>{opening.responsibilities || 'Not provided'}</p></div>
                  {!!opening.status_history?.length && (
                    <div className="job-saved-long-field">
                      <span>Status history</span>
                      <div className="job-history-list">
                        {opening.status_history.map((entry, historyIndex) => (
                          <span key={'saved-history-' + index + '-' + historyIndex}>
                            {entry.status} · {entry.changed_at ? new Date(entry.changed_at).toLocaleString('en-IN') : ''}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
          <div className="company-form-actions">
            <button className="button-primary company-edit-button" type="button" onClick={() => { setViewingSaved(false); setEditing(true) }}>
              <Pencil size={16} /> Edit Job Openings
            </button>
          </div>
        </section>
      ) : (
        <form className="job-openings-form" onSubmit={handleSave}>
          <div className="job-openings-section-heading">
            <div className="company-form-title">
              <span className="company-section-icon"><Briefcase size={18} /></span>
              <div>
                <h2>Team Openings</h2>
                <p>Add roles your startup is currently looking to fill. You can create multiple openings.</p>
              </div>
            </div>
            <div className="job-opening-heading-actions">
              {hasSavedOpenings && (
                <button className="company-cancel-button" type="button" onClick={() => setViewingSaved(true)}>
                  <Eye size={16} /> View Saved Information
                </button>
              )}
              {editing && openings.length < 100 && (
                <button className="company-add-button" type="button" onClick={addOpening}>
                  <Plus size={16} /> Add Opening
                </button>
              )}
            </div>
          </div>

          {namedOpenings.length > 0 && (
            <div className="job-opening-count-summary" aria-live="polite">
              <span><strong>{openCount}</strong> Open</span>
              <span><strong>{filledCount}</strong> Filled</span>
              <span><strong>{closedCount}</strong> Closed</span>
            </div>
          )}

          <div className="job-opening-filter-row" role="tablist" aria-label="Filter job openings">
            {['Open', 'History', 'All'].map((filter) => (
              <button key={filter} type="button" className={activeFilter === filter ? 'active' : ''} onClick={() => setActiveFilter(filter)}>
                {filter === 'History' ? 'Past openings' : filter === 'All' ? 'All openings' : 'Open roles'}
              </button>
            ))}
          </div>

          <fieldset className="job-openings-fieldset" disabled={!editing}>
            <div className="job-openings-list">
              {displayedOpenings.length === 0 ? (
                <div className="job-opening-empty">No openings in this view yet.</div>
              ) : displayedOpenings.map(({ opening, index }) => (
                <article className="job-opening-card" key={'job-opening-' + index}>
                  <div className="job-opening-card-heading">
                    <div>
                      <span className="job-opening-kicker">POSITION DETAILS</span>
                      <h3>{opening.role_title || 'New job opening'}</h3>
                      <span className={'job-opening-status status-' + (opening.status || 'Open').toLowerCase()}>{opening.status || 'Open'}</span>
                    </div>
                    {editing && (
                      <button className="company-remove-button" type="button" onClick={() => removeOpening(index)}>
                        <Trash2 size={15} /> Delete
                      </button>
                    )}
                  </div>

                  <div className="job-opening-fields">
                    <div className="job-opening-field">
                      <label htmlFor={'job-type-' + index}>Opening type <span className="required-star">*</span></label>
                      <select id={'job-type-' + index} value={opening.opening_type} onChange={(event) => updateOpening(index, 'opening_type', event.target.value)} required>
                        <option value="">Select opening type</option><option value="Intern">Intern</option><option value="Experienced">Experienced</option>
                      </select>
                    </div>
                    <div className="job-opening-field">
                      <label htmlFor={'job-level-' + index}>Experience level <span className="required-star">*</span></label>
                      <select id={'job-level-' + index} value={opening.experience_level || ''} onChange={(event) => updateOpening(index, 'experience_level', event.target.value)} required>
                        <option value="">Select level</option><option value="Junior">Junior</option><option value="Intermediate">Intermediate</option><option value="Expert">Expert</option>
                      </select>
                    </div>
                    <div className="job-opening-field">
                      <label htmlFor={'job-employment-' + index}>Employment type <span className="required-star">*</span></label>
                      <select id={'job-employment-' + index} value={opening.employment_type || ''} onChange={(event) => updateOpening(index, 'employment_type', event.target.value)} required>
                        <option value="">Select employment type</option><option value="Full-time">Full-time</option><option value="Part-time">Part-time</option><option value="Internship">Internship</option><option value="Contract">Contract</option>
                      </select>
                    </div>
                    <div className="job-opening-field">
                      <label htmlFor={'job-title-' + index}>Role title <span className="required-star">*</span></label>
                      <input id={'job-title-' + index} value={opening.role_title} onChange={(event) => updateOpening(index, 'role_title', event.target.value)} required />
                    </div>
                    <div className="job-opening-field">
                      <label htmlFor={'job-count-' + index}>Number of openings <span className="required-star">*</span></label>
                      <input id={'job-count-' + index} type="number" min="1" max="10000" value={opening.number_of_openings} onChange={(event) => updateOpening(index, 'number_of_openings', event.target.value)} required />
                    </div>
                    <div className="job-opening-field">
                      <label htmlFor={'job-qualification-' + index}>Required qualification <span className="required-star">*</span></label>
                      <input id={'job-qualification-' + index} value={opening.qualification} onChange={(event) => updateOpening(index, 'qualification', event.target.value)} required />
                    </div>
                    <div className="job-opening-field">
                      <label htmlFor={'job-experience-' + index}>Experience required <span className="required-star">*</span></label>
                      <input id={'job-experience-' + index} value={opening.experience_required} onChange={(event) => updateOpening(index, 'experience_required', event.target.value)} placeholder="e.g. Fresher / 0–2 years" required />
                    </div>
                    <div className="job-opening-field job-opening-field-full">
                      <label htmlFor={'job-skills-' + index}>Required skills <span className="required-star">*</span></label>
                      <textarea id={'job-skills-' + index} value={opening.required_skills || ''} onChange={(event) => updateOpening(index, 'required_skills', event.target.value)} rows={2} placeholder="Enter skills separated by commas" required />
                    </div>
                    <div className="job-opening-field">
                      <label htmlFor={'job-salary-min-' + index}>Minimum salary (INR) <span className="required-star">*</span></label>
                      <input id={'job-salary-min-' + index} type="number" min="0" step="1000" value={opening.salary_min} onChange={(event) => updateOpening(index, 'salary_min', event.target.value)} required />
                    </div>
                    <div className="job-opening-field">
                      <label htmlFor={'job-salary-max-' + index}>Maximum salary (INR) <span className="required-star">*</span></label>
                      <input id={'job-salary-max-' + index} type="number" min="0" step="1000" value={opening.salary_max} onChange={(event) => updateOpening(index, 'salary_max', event.target.value)} required />
                    </div>
                    <div className="job-opening-field">
                      <label htmlFor={'job-salary-period-' + index}>Salary period <span className="required-star">*</span></label>
                      <select id={'job-salary-period-' + index} value={opening.salary_period || 'Monthly'} onChange={(event) => updateOpening(index, 'salary_period', event.target.value)} required><option value="Monthly">Monthly</option><option value="Annually">Annually</option></select>
                    </div>
                    <div className="job-opening-field">
                      <label htmlFor={'job-mode-' + index}>Work mode <span className="required-star">*</span></label>
                      <select id={'job-mode-' + index} value={opening.work_mode || ''} onChange={(event) => updateOpening(index, 'work_mode', event.target.value)} required><option value="">Select work mode</option><option value="On-site">On-site</option><option value="Hybrid">Hybrid</option><option value="Remote">Remote</option></select>
                    </div>
                    <div className="job-opening-field">
                      <label htmlFor={'job-location-' + index}>Location <span className="required-star">*</span></label>
                      <input id={'job-location-' + index} value={opening.location || ''} onChange={(event) => updateOpening(index, 'location', event.target.value)} required />
                    </div>
                    <div className="job-opening-field">
                      <label htmlFor={'job-deadline-' + index}>Application deadline <span className="required-star">*</span></label>
                      <input id={'job-deadline-' + index} type="date" value={opening.application_deadline || ''} onChange={(event) => updateOpening(index, 'application_deadline', event.target.value)} required />
                    </div>
                    <div className="job-opening-field">
                      <label htmlFor={'job-status-' + index}>Opening status</label>
                      <select id={'job-status-' + index} value={opening.status || 'Open'} onChange={(event) => changeStatus(index, event.target.value)}>
                        <option value="Open">Open</option><option value="Filled">Filled</option><option value="Closed">Closed</option>
                      </select>
                    </div>
                    <div className="job-opening-field job-opening-field-full">
                      <label htmlFor={'job-details-' + index}>Role details <span className="required-star">*</span></label>
                      <textarea id={'job-details-' + index} value={opening.role_details} onChange={(event) => updateOpening(index, 'role_details', event.target.value)} rows={3} required />
                    </div>
                    <div className="job-opening-field job-opening-field-full">
                      <label htmlFor={'job-responsibilities-' + index}>Responsibilities <span className="required-star">*</span></label>
                      <textarea id={'job-responsibilities-' + index} value={opening.responsibilities} onChange={(event) => updateOpening(index, 'responsibilities', event.target.value)} rows={3} required />
                    </div>
                    {!!opening.status_history?.length && (
                      <div className="job-opening-field job-opening-field-full">
                        <strong className="job-history-title">Status history</strong>
                        <div className="job-history-list">
                          {opening.status_history.map((entry, historyIndex) => (
                            <span key={'history-' + historyIndex}>{entry.status} · {new Date(entry.changed_at).toLocaleString()}</span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </fieldset>

          <div className="company-form-actions">
            {!editing ? (
              <button className="button-primary company-edit-button" type="button" onClick={() => setEditing(true)}>
                <Pencil size={16} /> Edit Job Openings
              </button>
            ) : (
              <>
                {hasSavedOpenings && (
                  <button className="company-cancel-button" type="button" onClick={handleCancel} disabled={saving}>
                    <X size={16} /> Cancel
                  </button>
                )}
                <button className="button-primary company-save-button" type="submit" disabled={saving}>
                  <Save size={17} /> {saving ? 'Saving openings…' : 'Save Job Openings'}
                </button>
              </>
            )}
          </div>
        </form>
      )}

      {error && !loadFailed && <div className="form-alert company-feedback" role="alert">{error}</div>}
      {success && <div className="success-alert company-feedback" role="status"><CheckCircle2 size={17} /> {success}</div>}
    </main>
  )
}
