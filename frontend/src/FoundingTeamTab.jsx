import { useEffect, useState } from 'react'
import {
  AlertCircle,
  Briefcase,
  Building2,
  CheckCircle2,
  ClipboardList,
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
    },
    co_founders: payload.co_founders?.length
      ? payload.co_founders.map((member) => ({
          ...empty.founder_details,
          ...member,
          years_of_experience: String(member.years_of_experience ?? 0),
        }))
      : empty.co_founders,
    intern_total_count: payload.intern_total_count ?? '',
    team_members: payload.team_members || [],
    experience_cards: payload.experience_cards?.length
      ? payload.experience_cards.map((card) => ({ ...card }))
      : empty.experience_cards,
  }
}

function FoundingTeamPhoto({ photoUrl, token, title }) {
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

  return imageUrl
    ? <img className="founding-member-photo" src={imageUrl} alt={title + ' profile'} />
    : <div className="founding-photo-placeholder"><UserRound size={34} /></div>
}

export default function FoundingTeamTab({ token }) {
  const [form, setForm] = useState(() => createEmptyFoundingTeamForm())
  const [savedForm, setSavedForm] = useState(() => createEmptyFoundingTeamForm())
  const [loading, setLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [reloadCount, setReloadCount] = useState(0)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState(true)
  const [profileCompleted, setProfileCompleted] = useState(false)
  const [photoUploads, setPhotoUploads] = useState({})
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
          setEditing(!payload.profile_completed)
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
  }, [token, reloadCount])

  function updateMember(memberKey, field, value) {
    setForm((current) => {
      if (memberKey === 'founder') {
        return {
          ...current,
          founder_details: { ...current.founder_details, [field]: value },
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
      setError(uploadError.message || 'Unable to upload the photo.')
    } finally {
      setPhotoUploads((current) => ({ ...current, [memberKey]: false }))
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
      team_members: [...current.team_members, { name: '', gender: '' }],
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
      'name', 'gender', 'years_of_experience', 'email', 'phone', 'linkedin_url', 'website_url',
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
    if (form.team_members.some((member) => !member.name.trim() || !member.gender)) {
      setError('Complete the name and gender for every additional team member.')
      return
    }
    if (!form.experience_cards.length || form.experience_cards.some((card) =>
      !card.experience_type || !card.role_title.trim() || !card.details.trim() || !card.key_roles.trim()
    )) {
      setError('Complete every experience card. Add at least one experience card.')
      return
    }
    setSaving(true)
    try {
      const requestBody = {
        founder_details: form.founder_details,
        co_founders: form.co_founders,
        intern_total_count: Number(form.intern_total_count),
        team_members: form.team_members,
        experience_cards: form.experience_cards.map((card) => ({
          experience_type: card.experience_type,
          role_title: card.role_title,
          details: card.details,
          key_roles: card.key_roles,
        })),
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
      setEditing(false)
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
            <FoundingTeamPhoto photoUrl={member.photo_url} token={token} title={title} />
            {memberKey === 'founder' && (
              <div className="team-field founder-one-liner-field">
                <label htmlFor="founder-one-liner">Founder One-liner</label>
{editing ? (
                  <>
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
                      aria-describedby="founder-one-liner-help"
                    />
                    <small id="founder-one-liner-help">Press Enter to save the founding team and display this introduction. Maximum 180 characters.</small>
                  </>
                ) : (
                  <p className="founder-one-liner-display">{member.one_liner || 'No founder introduction added.'}</p>
                )}
              </div>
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
                <label htmlFor={memberKey + '-linkedin'}>LinkedIn profile <span className="required-star">*</span></label>
                <input id={memberKey + '-linkedin'} type="url" value={member.linkedin_url} onChange={(event) => updateMember(memberKey, 'linkedin_url', event.target.value)} placeholder="https://linkedin.com/in/..." required />
              </div>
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
        <span className={profileCompleted ? 'company-completion complete' : 'company-completion'}>
          <CheckCircle2 size={15} /> {profileCompleted ? 'Team details completed' : 'Team details required'}
        </span>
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
                  <p>Add each employee or team member by name and select their gender. Founder and co-founders are counted above automatically.</p>
                </div>
                {editing && form.team_members.length < 500 && (
                  <button className="company-add-button" type="button" onClick={addTeamMember}><Plus size={16} /> Add Team Member</button>
                )}
              </div>
              <div className="founding-roster-list">
                {form.team_members.length ? form.team_members.map((member, index) => (
                  <div className="founding-roster-row" key={'team-member-' + index}>
                    <span className="founding-roster-index">{index + 1}</span>
                    <div className="team-field">
                      <label htmlFor={'roster-name-' + index}>Team member name <span className="required-star">*</span></label>
                      <input id={'roster-name-' + index} value={member.name} onChange={(event) => updateListItem('team_members', index, 'name', event.target.value)} minLength={2} maxLength={255} required />
                    </div>
                    <div className="team-field">
                      <label htmlFor={'roster-gender-' + index}>Gender <span className="required-star">*</span></label>
                      <select id={'roster-gender-' + index} value={member.gender} onChange={(event) => updateListItem('team_members', index, 'gender', event.target.value)} required>
                        <option value="">Select gender</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other / Prefer not to say">Other / Prefer not to say</option>
                      </select>
                    </div>
                    {editing && (
                      <button className="company-remove-button founding-roster-remove" type="button" onClick={() => removeTeamMember(index)} aria-label={'Remove team member ' + (index + 1)}><Trash2 size={15} /></button>
                    )}
                  </div>
                )) : null}
              </div>
            </section>

            <section className="company-form-card">
              <div className="founding-section-heading">
                <div className="company-form-title">
                  <span className="company-section-icon"><Briefcase size={18} /></span>
                  <div>
                    <h2>Experience Cards</h2>
                    <p>Add experience categories and role details. Include intern and recent graduate roles.</p>
                  </div>
                </div>
                {editing && form.experience_cards.length < 30 && (
                  <button className="company-add-button" type="button" onClick={addExperienceCard}><Plus size={16} /> Add Experience</button>
                )}
              </div>
              <div className="founding-repeat-list">
                {form.experience_cards.map((card, index) => (
                  <article className="founding-entry-card" key={'experience-' + index}>
                    <div className="founding-entry-heading">
                      <strong>Experience {index + 1}</strong>
                      {editing && form.experience_cards.length > 1 && (
                        <button className="company-remove-button" type="button" onClick={() => removeExperienceCard(index)}><Trash2 size={15} /> Remove</button>
                      )}
                    </div>
                    <div className="team-fields-grid">
                      <div className="team-field">
                        <label htmlFor={'experience-type-' + index}>Experience type <span className="required-star">*</span></label>
                        <select id={'experience-type-' + index} value={card.experience_type} onChange={(event) => updateListItem('experience_cards', index, 'experience_type', event.target.value)} required>
                          <option value="">Select experience type</option>
                          <option value="Intern">Intern</option>
                          <option value="Recent Graduate">Recent Graduate</option>
                          <option value="Experienced">Experienced</option>
                        </select>
                      </div>
                      <div className="team-field">
                        <label htmlFor={'experience-role-' + index}>Role / designation <span className="required-star">*</span></label>
                        <input id={'experience-role-' + index} value={card.role_title} onChange={(event) => updateListItem('experience_cards', index, 'role_title', event.target.value)} required />
                      </div>
                      <div className="team-field team-field-full">
                        <label htmlFor={'experience-details-' + index}>Experience details <span className="required-star">*</span></label>
                        <textarea id={'experience-details-' + index} value={card.details} onChange={(event) => updateListItem('experience_cards', index, 'details', event.target.value)} rows={3} required />
                      </div>
                      <div className="team-field team-field-full">
                        <label htmlFor={'experience-roles-' + index}>Key roles <span className="required-star">*</span></label>
                        <textarea id={'experience-roles-' + index} value={card.key_roles} onChange={(event) => updateListItem('experience_cards', index, 'key_roles', event.target.value)} rows={2} required />
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            
          </fieldset>

          <div className="company-form-actions">
            {!editing ? (
              <button className="button-primary company-edit-button" type="button" onClick={() => setEditing(true)}>
                <Pencil size={16} /> Edit Founding Team
              </button>
            ) : (
              <>
                {profileCompleted && (
                  <button className="company-cancel-button" type="button" onClick={handleCancelEdit} disabled={saving}>
                    <X size={16} /> Cancel
                  </button>
                )}
                <button className="button-primary company-save-button" type="submit" disabled={saving || Object.values(photoUploads).some(Boolean)}>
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
