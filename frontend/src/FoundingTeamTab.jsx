import { useEffect, useState } from 'react'
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  ClipboardList,
  Eye,
  Globe,
  Pencil,
  Plus,
  Save,
  Trash2,
  UserRound,
  X,
} from 'lucide-react'
import './FoundingTeamTab.css'
import { validateUploadFile } from './fileValidation.js'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/$/, '')

function getErrorMessage(payload) {
  if (Array.isArray(payload?.detail)) {
    return payload.detail.map((item) => item.msg || 'Invalid input').join(', ')
  }
  return payload?.detail || payload?.message || 'Something went wrong. Please try again.'
}

function createEmptyTeamMember() {
  return {
    name: '',
    one_liner: '',
    gender: '',
    state: '',
    district: '',
    category: '',
    shareholding_percentage: '',
    years_of_experience: '0',
    email: '',
    phone: '',
    linkedin_url: '',
    website_url: '',
    education: '',
    certifications: '',
    experience: '',
    company_work: '',
    key_roles: '',
    photo_url: '',
  }
}

function createEmptyFoundingTeamForm() {
  return {
    founder_details: createEmptyTeamMember(),
    co_founders: [createEmptyTeamMember()],
    intern_total_count: '',
    team_members: [],
    experience_cards: [{
      experience_type: '',
      role_title: '',
      details: '',
      key_roles: '',
    }],
  }
}

function foundingTeamFormFromApi(payload) {
  const empty = createEmptyFoundingTeamForm()
  return {
    founder_details: {
      ...empty.founder_details,
      ...(payload.founder_details || {}),
      years_of_experience: String(payload.founder_details?.years_of_experience ?? 0),
      shareholding_percentage: payload.founder_details?.shareholding_percentage ?? '',
    },
    co_founders: payload.co_founders?.length
      ? payload.co_founders.map((member) => ({
          ...empty.founder_details,
          ...member,
          years_of_experience: String(member.years_of_experience ?? 0),
          shareholding_percentage: member.shareholding_percentage ?? '',
        }))
      : empty.co_founders,
    intern_total_count: payload.intern_total_count ?? '',
    team_members: (payload.team_members || []).map((member) => ({
      ...empty.founder_details,
      ...member,
      years_of_experience: String(member.years_of_experience ?? 0),
      shareholding_percentage: member.shareholding_percentage ?? '',
    })),
    experience_cards: [],
  }
}

function FoundingTeamPhoto({ photoUrl, token, title, previewUrl }) {
  const [imageUrl, setImageUrl] = useState('')
  const filename = String(photoUrl || '').split('/').pop()

  useEffect(() => {
    let cancelled = false
    let objectUrl = ''
    setImageUrl('')

    if (!token || !/^[a-f0-9]{32}\.(jpg|png|webp)$/.test(filename)) {
      return () => { cancelled = true }
    }

    fetch(API_BASE_URL + '/api/founding-team/photo/' + filename, {
      headers: { Authorization: 'Bearer ' + token },
    })
      .then((response) => {
        if (!response.ok) throw new Error('Team photo is not available.')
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
  }, [filename, token])

  const displayedImage = previewUrl || imageUrl

  return displayedImage
    ? <img className="founding-member-photo" src={displayedImage} alt={title + ' profile'} />
    : <div className="founding-photo-placeholder"><UserRound size={34} /></div>
}

export default function FoundingTeamTab({ token, viewRequest = 0, onReturn, onDeleteProfile }) {
  const [form, setForm] = useState(() => createEmptyFoundingTeamForm())
  const [savedForm, setSavedForm] = useState(() => createEmptyFoundingTeamForm())
  const [loading, setLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [reloadCount, setReloadCount] = useState(0)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState(true)
  const [profileCompleted, setProfileCompleted] = useState(false)
  const [photoUploads, setPhotoUploads] = useState({})
  const [photoPreviews, setPhotoPreviews] = useState({})
  const [photoDeletes, setPhotoDeletes] = useState({})

  useEffect(() => {
    if (viewRequest > 0) setEditing(false)
  }, [viewRequest])
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let cancelled = false

    async function loadFoundingTeam() {
      setLoading(true)
      setLoadFailed(false)
      setError('')
      try {
        const response = await fetch(API_BASE_URL + '/api/founding-team/', {
          headers: { Authorization: 'Bearer ' + token },
        })
        const payload = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(getErrorMessage(payload))

        const loadedForm = foundingTeamFormFromApi(payload)
        if (!cancelled) {
          setForm(loadedForm)
          setSavedForm(loadedForm)
          setProfileCompleted(Boolean(payload.profile_completed))
          // Respect the dashboard's requested view mode after the profile loads.
          setEditing(viewRequest <= 0)
        }
      } catch (requestError) {
        if (!cancelled) {
          setError(requestError.message || 'Unable to load the founding team.')
          setLoadFailed(true)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadFoundingTeam()
    return () => { cancelled = true }
  }, [token, reloadCount, viewRequest])

  function updateMember(memberKey, field, value) {
    setForm((current) => {
      if (memberKey === 'founder') {
        return {
          ...current,
          founder_details: { ...current.founder_details, [field]: value },
        }
      }

      if (memberKey.startsWith('team-member-')) {
        const index = Number(memberKey.replace('team-member-', ''))
        return {
          ...current,
          team_members: current.team_members.map((member, memberIndex) =>
            memberIndex === index ? { ...member, [field]: value } : member
          ),
        }
      }

      const index = Number(memberKey.replace('cofounder-', ''))
      return {
        ...current,
        co_founders: current.co_founders.map((member, memberIndex) =>
          memberIndex === index ? { ...member, [field]: value } : member
        ),
      }
    })
    setSuccess('')
  }

  async function uploadMemberPhoto(memberKey, file) {
    if (!file) return
    const validationMessage = await validateUploadFile(file, {
      maxBytes: 5 * 1024 * 1024,
      allowedTypes: ['image/jpeg', 'image/png', 'image/webp'],
    })
    if (validationMessage) {
      setError(validationMessage)
      return
    }

    setError('')
    setPhotoPreviews((current) => {
      if (current[memberKey]) URL.revokeObjectURL(current[memberKey])
      return { ...current, [memberKey]: URL.createObjectURL(file) }
    })
    setPhotoUploads((current) => ({ ...current, [memberKey]: true }))
    try {
      const uploadData = new FormData()
      uploadData.append('file', file)
      const response = await fetch(API_BASE_URL + '/api/founding-team/photo', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token },
        body: uploadData,
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(getErrorMessage(payload))
      updateMember(memberKey, 'photo_url', payload.photo_url)
    } catch (uploadError) {
      setPhotoPreviews((current) => {
        if (current[memberKey]) URL.revokeObjectURL(current[memberKey])
        const next = { ...current }
        delete next[memberKey]
        return next
      })
      setError(uploadError.message || 'Unable to upload the photo.')
    } finally {
      setPhotoUploads((current) => ({ ...current, [memberKey]: false }))
    }
  }

  async function deleteMemberPhoto(memberKey) {
    const member = memberKey === 'founder'
      ? form.founder_details
      : memberKey.startsWith('team-member-')
        ? form.team_members[Number(memberKey.replace('team-member-', ''))]
        : form.co_founders[Number(memberKey.replace('cofounder-', ''))]
    const photoUrl = member?.photo_url || ''
    const filename = photoUrl.split('/').pop()

    if (!photoUrl) return
    setError('')
    setPhotoDeletes((current) => ({ ...current, [memberKey]: true }))
    try {
      if (/^[a-f0-9]{32}\.(jpg|png|webp)$/.test(filename)) {
        const response = await fetch(API_BASE_URL + '/api/founding-team/photo/' + filename, {
          method: 'DELETE',
          headers: { Authorization: 'Bearer ' + token },
        })
        const payload = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(getErrorMessage(payload))
      }
      updateMember(memberKey, 'photo_url', '')
      setPhotoPreviews((current) => {
        if (current[memberKey]) URL.revokeObjectURL(current[memberKey])
        const next = { ...current }
        delete next[memberKey]
        return next
      })
      setSuccess('Profile photo removed. Upload another photo or save your changes.')
    } catch (deleteError) {
      setError(deleteError.message || 'Unable to delete the photo.')
    } finally {
      setPhotoDeletes((current) => ({ ...current, [memberKey]: false }))
    }
  }

  function addCoFounder() {
    setForm((current) => current.co_founders.length >= 20 ? current : ({
      ...current,
      co_founders: [...current.co_founders, createEmptyTeamMember()],
    }))
  }

  function removeCoFounder(index) {
    setForm((current) => ({
      ...current,
      co_founders: current.co_founders.filter((_, memberIndex) => memberIndex !== index),
    }))
  }

  function addTeamMember() {
    setForm((current) => current.team_members.length >= 500 ? current : ({
      ...current,
      team_members: [...current.team_members, createEmptyTeamMember()],
    }))
  }

  function removeTeamMember(index) {
    setForm((current) => ({
      ...current,
      team_members: current.team_members.filter((_, memberIndex) => memberIndex !== index),
    }))
  }

  function updateListItem(listName, index, field, value) {
    setForm((current) => ({
      ...current,
      [listName]: current[listName].map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item
      ),
    }))
    setSuccess('')
  }

  function addExperienceCard() {
    setForm((current) => current.experience_cards.length >= 30 ? current : ({
      ...current,
      experience_cards: [...current.experience_cards, {
        experience_type: '',
        role_title: '',
        details: '',
        key_roles: '',
      }],
    }))
  }

  function removeExperienceCard(index) {
    setForm((current) => ({
      ...current,
      experience_cards: current.experience_cards.filter((_, itemIndex) => itemIndex !== index),
    }))
  }

  function memberIsComplete(member) {
    return [
      'name', 'gender', 'state', 'district', 'years_of_experience', 'email', 'phone', 'linkedin_url', 'website_url',
      'education', 'certifications', 'experience', 'company_work',
      'key_roles', 'photo_url',
    ].every((field) => String(member[field] || '').trim())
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

    if (!memberIsComplete(form.founder_details)) {
      setError('Complete every founder field and upload the founder photo.')
      return
    }
    if (!form.co_founders.length || form.co_founders.some((member) => !memberIsComplete(member))) {
      setError('Complete every co-founder field and upload a photo for each co-founder.')
      return
    }
    if (form.intern_total_count === '' || Number(form.intern_total_count) < 0) {
      setError('Enter a valid total number of interns. Enter 0 if there are no interns.')
      return
    }
    if (form.team_members.some((member) => !memberIsComplete(member))) {
      setError('Complete every field and upload a profile photo for each additional team member.')
      return
    }
    setSaving(true)
    try {
      const prepareMember = (member) => ({
        ...member,
        years_of_experience: Number(member.years_of_experience),
        shareholding_percentage: member.shareholding_percentage === '' || member.shareholding_percentage === null
          ? null
          : Number(member.shareholding_percentage),
      })
      const requestBody = {
        founder_details: prepareMember(form.founder_details),
        co_founders: form.co_founders.map(prepareMember),
        intern_total_count: Number(form.intern_total_count),
        team_members: form.team_members.map(prepareMember),
        experience_cards: [],
      }

      const response = await fetch(API_BASE_URL + '/api/founding-team/', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + token,
        },
        body: JSON.stringify(requestBody),
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(getErrorMessage(payload))

      const updatedForm = foundingTeamFormFromApi(payload)
      setForm(updatedForm)
      setSavedForm(updatedForm)
      setProfileCompleted(Boolean(payload.profile_completed))
      setEditing(true)
      setSuccess('Founding team details saved successfully.')
    } catch (saveError) {
      setError(saveError.message || 'Unable to save the founding team.')
    } finally {
      setSaving(false)
    }
  }

  function renderMemberCard(member, memberKey, title, onRemove, canRemove) {
    const photoId = memberKey + '-photo'

    return (
      <section className="founding-member-card" key={memberKey}>
        <div className="founding-member-heading">
          <div>
            <span className="founding-card-kicker">TEAM MEMBER</span>
            <h3>{title}</h3>
          </div>
          {canRemove && editing && (
            <button className="company-remove-button" type="button" onClick={onRemove}>
              <Trash2 size={15} /> Remove
            </button>
          )}
        </div>

        <div className="founding-member-layout">
          <div className="founding-photo-panel">
            <FoundingTeamPhoto photoUrl={member.photo_url} token={token} title={title} previewUrl={photoPreviews[memberKey]} />
            {memberKey === 'founder' && !editing && (
              <p className="founder-one-liner-display">{member.one_liner || 'No founder introduction added.'}</p>
            )}
            <label className="founding-upload-label" htmlFor={photoId}>
              {editing ? 'Upload profile photo' : 'Profile photo'} {editing && <span className="required-star">*</span>}
            </label>
            <input
              className="founding-photo-input"
              id={photoId}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              required={!member.photo_url}
              disabled={!editing || Boolean(photoUploads[memberKey])}
              onChange={(event) => uploadMemberPhoto(memberKey, event.target.files?.[0])}
            />
            <small>JPG, PNG or WEBP · Up to 5 MB</small>
            {photoUploads[memberKey] && <span className="founding-upload-status">Uploading photo…</span>}
            {member.photo_url && !photoUploads[memberKey] && <span className="founding-upload-status complete">Photo uploaded</span>}
            {editing && member.photo_url && (
              <button
                className="company-remove-button founding-photo-delete"
                type="button"
                onClick={() => deleteMemberPhoto(memberKey)}
                disabled={Boolean(photoDeletes[memberKey]) || Boolean(photoUploads[memberKey])}
              >
                <Trash2 size={14} /> {photoDeletes[memberKey] ? 'Deleting…' : 'Delete photo'}
              </button>
            )}
          </div>

          <div className="founding-member-fields">
            <div className="team-fields-grid">
              <div className="team-field">
                <label htmlFor={memberKey + '-name'}>Full name <span className="required-star">*</span></label>
                <input id={memberKey + '-name'} value={member.name} onChange={(event) => updateMember(memberKey, 'name', event.target.value)} minLength={2} maxLength={255} required />
              </div>
              <div className="team-field">
                <label htmlFor={memberKey + '-gender'}>Gender <span className="required-star">*</span></label>
                <select id={memberKey + '-gender'} value={member.gender || ''} onChange={(event) => updateMember(memberKey, 'gender', event.target.value)} required>
                  <option value="">Select gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other / Prefer not to say">Other / Prefer not to say</option>
                </select>
              </div>
              <div className="team-field">
                <label htmlFor={memberKey + '-years-experience'}>Years of experience <span className="required-star">*</span></label>
                <input
                  id={memberKey + '-years-experience'}
                  type="number"
                  min="0"
                  max="80"
                  step="1"
                  value={member.years_of_experience ?? '0'}
                  onChange={(event) => updateMember(memberKey, 'years_of_experience', event.target.value)}
                  required
                />
              </div>
              <div className="team-field">
                <label htmlFor={memberKey + '-email'}>Email <span className="required-star">*</span></label>
                <input id={memberKey + '-email'} type="email" value={member.email} onChange={(event) => updateMember(memberKey, 'email', event.target.value)} required />
              </div>
              <div className="team-field">
                <label htmlFor={memberKey + '-phone'}>Phone <span className="required-star">*</span></label>
                <input id={memberKey + '-phone'} type="tel" value={member.phone} onChange={(event) => updateMember(memberKey, 'phone', event.target.value)} minLength={7} maxLength={30} required />
              </div>
              <div className="team-field">
                <label htmlFor={memberKey + '-state'}>State <span className="required-star">*</span></label>
                <input id={memberKey + '-state'} type="text" value={member.state || ''} onChange={(event) => updateMember(memberKey, 'state', event.target.value)} placeholder="Enter state" maxLength={120} required />
              </div>
              <div className="team-field">
                <label htmlFor={memberKey + '-district'}>District <span className="required-star">*</span></label>
                <input id={memberKey + '-district'} type="text" value={member.district || ''} onChange={(event) => updateMember(memberKey, 'district', event.target.value)} placeholder="Enter district" maxLength={120} required />
              </div>
              <div className="team-field">
                <label htmlFor={memberKey + '-category'}>Category <span className="optional-field-label">(Optional)</span></label>
                <input id={memberKey + '-category'} type="text" value={member.category || ''} onChange={(event) => updateMember(memberKey, 'category', event.target.value)} placeholder="e.g. Founder, Director" maxLength={120} />
              </div>
              <div className="team-field">
                <label htmlFor={memberKey + '-shareholding'}>Shareholding in company (%) <span className="optional-field-label">(Optional)</span></label>
                <input id={memberKey + '-shareholding'} type="number" min="0" max="100" step="0.01" value={member.shareholding_percentage ?? ''} onChange={(event) => updateMember(memberKey, 'shareholding_percentage', event.target.value)} placeholder="e.g. 25" />
                <small>Enter a percentage from 0 to 100.</small>
              </div>
              <div className="team-field">
                <label htmlFor={memberKey + '-linkedin'}>LinkedIn profile <span className="required-star">*</span></label>
                <input id={memberKey + '-linkedin'} type="url" value={member.linkedin_url} onChange={(event) => updateMember(memberKey, 'linkedin_url', event.target.value)} placeholder="https://linkedin.com/in/..." required />
              </div>
              {memberKey === 'founder' && editing && (
                <div className="team-field team-field-full founder-one-liner-field">
                  <label htmlFor="founder-one-liner">Founder One-liner</label>
                  <input
                    id="founder-one-liner"
                    type="text"
                    value={member.one_liner || ''}
                    onChange={(event) => updateMember(memberKey, 'one_liner', event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault()
                        event.currentTarget.form?.requestSubmit()
                      }
                    }}
                    placeholder="Write a short introduction and press Enter to save."
                    maxLength={180}
                  />
                </div>
              )}
              <div className="team-field team-field-full">
                <label htmlFor={memberKey + '-website'}>Website / portfolio <span className="required-star">*</span></label>
                <input id={memberKey + '-website'} type="url" value={member.website_url} onChange={(event) => updateMember(memberKey, 'website_url', event.target.value)} placeholder="https://..." required />
              </div>
              <div className="team-field team-field-full">
                <label htmlFor={memberKey + '-education'}>Education <span className="required-star">*</span></label>
                <textarea id={memberKey + '-education'} value={member.education} onChange={(event) => updateMember(memberKey, 'education', event.target.value)} rows={2} required />
              </div>
              <div className="team-field team-field-full">
                <label htmlFor={memberKey + '-certifications'}>Additional certifications <span className="required-star">*</span></label>
                <textarea id={memberKey + '-certifications'} value={member.certifications} onChange={(event) => updateMember(memberKey, 'certifications', event.target.value)} rows={2} required />
              </div>
              <div className="team-field team-field-full">
                <label htmlFor={memberKey + '-experience'}>Professional experience <span className="required-star">*</span></label>
                <textarea id={memberKey + '-experience'} value={member.experience} onChange={(event) => updateMember(memberKey, 'experience', event.target.value)} rows={3} required />
              </div>
              <div className="team-field team-field-full">
                <label htmlFor={memberKey + '-company-work'}>Company work / contributions <span className="required-star">*</span></label>
                <textarea id={memberKey + '-company-work'} value={member.company_work} onChange={(event) => updateMember(memberKey, 'company_work', event.target.value)} rows={3} required />
              </div>
              <div className="team-field team-field-full">
                <label htmlFor={memberKey + '-roles'}>Key roles and responsibilities <span className="required-star">*</span></label>
                <textarea id={memberKey + '-roles'} value={member.key_roles} onChange={(event) => updateMember(memberKey, 'key_roles', event.target.value)} rows={3} required />
              </div>
            </div>
          </div>
        </div>
      </section>
    )
  }

  return (
    <div className="founding-team-tab">
      <div className="founding-team-intro">
        <div>
          <span className="eyebrow"><UserRound size={15} /> COMPANY DETAILS / FOUNDING TEAM</span>
          <h2>Founding Team</h2>
          <p>Add founder and co-founder profiles, team experience and current openings.</p>
        </div>
        <div className="founding-team-intro-actions">
          <span className={profileCompleted ? 'company-completion complete' : 'company-completion'}>
            <CheckCircle2 size={15} /> {profileCompleted ? 'Team details completed' : 'Team details required'}
          </span>
          {editing && !loading && !loadFailed && (
            <button className="company-cancel-button" type="button" onClick={() => { setEditing(false); setError(''); setSuccess('') }}>
              <Eye size={16} /> View Founding Team
            </button>
          )}
        </div>
      </div>
      {loading ? (
        <section className="company-form-card"><div className="company-loading">Loading founding team…</div></section>
      ) : loadFailed ? (
        <section className="company-form-card founding-load-error" role="alert">
          <AlertCircle size={22} />
          <h3>Could not load founding team details</h3>
          <p>{error || 'Check your connection and try again.'}</p>
          <button type="button" className="company-add-button" onClick={() => setReloadCount((count) => count + 1)}>Try again</button>
        </section>
      ) : (
        <form className="founding-team-form" onSubmit={handleSave}>
          <fieldset className="founding-team-fieldset" disabled={!editing}>
            <section className="company-form-card">
              <div className="company-form-title">
                <span className="company-section-icon"><UserRound size={18} /></span>
                <div>
                  <h2>Founder Details</h2>
                  <p>Introduce the founder and their background, experience and responsibilities.</p>
                </div>
              </div>
              {renderMemberCard(form.founder_details, 'founder', 'Founder', null, false)}
            </section>

            <section className="company-form-card">
              <div className="founding-section-heading">
                <div className="company-form-title">
                  <span className="company-section-icon"><Building2 size={18} /></span>
                  <div>
                    <h2>Co-founder Details</h2>
                    <p>Add each co-founder with their individual details and photo.</p>
                  </div>
                </div>
                {editing && form.co_founders.length < 20 && (
                  <button className="company-add-button" type="button" onClick={addCoFounder}><Plus size={16} /> Add Co-founder</button>
                )}
              </div>
              <div className="founding-repeat-list">
                {form.co_founders.map((member, index) => renderMemberCard(
                  member, 'cofounder-' + index, 'Co-founder ' + (index + 1),
                  () => removeCoFounder(index), form.co_founders.length > 1
                ))}
              </div>
            </section>

            <section className="company-form-card">
              <div className="company-form-title">
                <span className="company-section-icon"><ClipboardList size={18} /></span>
                <div>
                  <h2>Team Overview</h2>
                  <p>Provide the intern count and manage additional team members.</p>
                </div>
              </div>
              <div className="team-fields-grid team-overview-grid">
                <div className="team-field">
                  <label htmlFor="team-intern-total">Total number of interns <span className="required-star">*</span></label>
                  <input id="team-intern-total" type="number" min="0" max="100000" value={form.intern_total_count} onChange={(event) => setForm((current) => ({ ...current, intern_total_count: event.target.value }))} required />
                  <small>Enter 0 if the company currently has no interns.</small>
                </div>
              </div>

                <div className="founding-section-heading founding-team-roster-heading">
                <div>
                  <h3>Additional Team Members</h3>
                  <p>Add each employee or team member with their individual profile, education and professional experience. Founder and co-founders are counted above automatically.</p>
                </div>
                {editing && form.team_members.length < 500 && (
                  <button className="company-add-button" type="button" onClick={addTeamMember}><Plus size={16} /> Add Team Member</button>
                )}
              </div>
              <div className="founding-repeat-list">
                {form.team_members.map((member, index) => renderMemberCard(
                  member,
                  'team-member-' + index,
                  'Team Member ' + (index + 1),
                  () => removeTeamMember(index),
                  true
                ))}
              </div>
            </section>

            
          </fieldset>

          <div className="company-form-actions">
            {!editing ? (
              <div className="founding-team-view-footer">
                <div className="company-profile-view-actions">
                  <button className="button-primary company-edit-button" type="button" onClick={() => setEditing(true)}>
                    <Pencil size={16} /> Edit Founding Team
                  </button>
                  <button className="company-delete-startup-button" type="button" onClick={onDeleteProfile}>
                    <Trash2 size={16} /> Delete Profile
                  </button>
                </div>
                <button className="company-cancel-button" type="button" onClick={onReturn}>Return</button>
              </div>
            ) : (
              <>
                <button className="company-cancel-button" type="button" onClick={() => { setEditing(false); setError(''); setSuccess('') }} disabled={saving}>
                  <Eye size={16} /> View Founding Team
                </button>
                {profileCompleted && (
                  <button className="company-cancel-button" type="button" onClick={handleCancelEdit} disabled={saving}>
                    <X size={16} /> Cancel
                  </button>
                )}
                <button className="button-primary company-save-button" type="submit" disabled={saving || Object.values(photoUploads).some(Boolean) || Object.values(photoDeletes).some(Boolean)}>
                  <Save size={17} /> {saving ? 'Saving founding team…' : 'Save Founding Team'}
                </button>
              </>
            )}
          </div>
        </form>
      )}

      {error && !loadFailed && !/please sign in again/i.test(error) && (
        <div className="form-alert company-feedback" role="alert">{error}</div>
      )}
      {success && <div className="success-alert company-feedback" role="status"><CheckCircle2 size={17} /> {success}</div>}
    </div>
  )
}
