import { useEffect, useState } from 'react'
import {
  Briefcase,
  CheckCircle2,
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
  }
}

function openingsFromApi(payload) {
  return payload.openings?.length
    ? payload.openings.map((opening) => ({
        ...opening,
        number_of_openings: String(opening.number_of_openings),
      }))
    : [emptyOpening()]
}

export default function JobOpeningsPage({ token }) {
  const [openings, setOpenings] = useState([emptyOpening()])
  const [savedOpenings, setSavedOpenings] = useState([emptyOpening()])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState(true)
  const [hasSavedOpenings, setHasSavedOpenings] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let cancelled = false
    async function loadOpenings() {
      setLoading(true)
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
        if (!cancelled) setError(loadError.message || 'Unable to load job openings.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    loadOpenings()
    return () => { cancelled = true }
  }, [token])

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
            {editing && openings.length < 100 && (
              <button className="company-add-button" type="button" onClick={addOpening}>
                <Plus size={16} /> Add Opening
              </button>
            )}
          </div>

          <fieldset className="job-openings-fieldset" disabled={!editing}>
            <div className="job-openings-list">
              {openings.map((opening, index) => (
                <article className="job-opening-card" key={'job-opening-' + index}>
                  <div className="job-opening-card-heading">
                    <div>
                      <span className="job-opening-kicker">POSITION DETAILS</span>
                      <h3>Job Opening {index + 1}</h3>
                    </div>
                    {editing && openings.length > 1 && (
                      <button className="company-remove-button" type="button" onClick={() => removeOpening(index)}>
                        <Trash2 size={15} /> Remove
                      </button>
                    )}
                  </div>

                  <div className="job-opening-fields">
                    <div className="job-opening-field">
                      <label htmlFor={'job-type-' + index}>Opening type <span className="required-star">*</span></label>
                      <select id={'job-type-' + index} value={opening.opening_type} onChange={(event) => updateOpening(index, 'opening_type', event.target.value)} required>
                        <option value="">Select opening type</option>
                        <option value="Intern">Intern</option>
                        <option value="Experienced">Experienced</option>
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
                      <label htmlFor={'job-details-' + index}>Role details <span className="required-star">*</span></label>
                      <textarea id={'job-details-' + index} value={opening.role_details} onChange={(event) => updateOpening(index, 'role_details', event.target.value)} rows={3} required />
                    </div>
                    <div className="job-opening-field job-opening-field-full">
                      <label htmlFor={'job-responsibilities-' + index}>Responsibilities <span className="required-star">*</span></label>
                      <textarea id={'job-responsibilities-' + index} value={opening.responsibilities} onChange={(event) => updateOpening(index, 'responsibilities', event.target.value)} rows={3} required />
                    </div>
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

      {error && <div className="form-alert company-feedback" role="alert">{error}</div>}
      {success && <div className="success-alert company-feedback" role="status"><CheckCircle2 size={17} /> {success}</div>}
    </main>
  )
}
