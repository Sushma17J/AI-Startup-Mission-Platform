import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Building2,
  CheckCircle2,
  FileLock2,
  FileText,
  Eye,
  Lightbulb,
  Plus,
  Save,
  Trash2,
  TrendingUp,
  Users,
  Wallet,
  PanelsTopLeft,
  Video,
  Image,
  X,
} from 'lucide-react'
import './StartupPitchPage.css'
import { validateUploadFile } from './fileValidation.js'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/$/, '')

const PITCH_TABS = [
  { id: 'overview', label: 'Overview & Market', icon: Building2 },
  { id: 'mentors', label: 'Mentors & Stage', icon: Users },
  { id: 'innovation', label: 'Innovation & Competition', icon: Lightbulb },
  { id: 'finance', label: 'Achievements & Finance', icon: TrendingUp },
  { id: 'investor-materials', label: 'Investor Materials', icon: Video, required: true },
  { id: 'business-canvas', label: 'Business Model Canvas', icon: PanelsTopLeft, required: true },
  { id: 'fundraising', label: 'Fundraising', icon: Wallet, required: true },
  { id: 'documents', label: 'Documents', icon: FileLock2, required: true },
]

const PITCH_SECTION_FIELDS = {
  overview: ['startup_brief', 'tam_market_size', 'tam_brief', 'sam_market_size', 'sam_brief', 'som_market_size', 'som_brief', 'market_segment', 'ideal_customer_profile', 'customer_details', 'scaling_strategy'],
  mentors: ['mentors_not_applicable', 'mentors', 'current_stage', 'gtm_strategy'],
  innovation: ['solution_description', 'novelty', 'innovation_details', 'usp', 'key_benefits', 'no_direct_competitors', 'competitors'],
  finance: ['no_achievements_yet', 'achievements', 'revenue_not_applicable', 'revenues', 'investors_not_applicable', 'investors', 'current_investor_equity_ratio', 'current_investor_fund_ask', 'current_investor_valuation', 'current_investor_equity_ready_to_dilute', 'revenue_growth_not_applicable', 'revenue_growth'],
  'investor-materials': ['company_pitch_video_url', 'elevator_pitch_video_url', 'quick_pitch_video_url', 'team_profile_video_url', 'product_name', 'product_description', 'product_demo_url', 'product_demo_video_url'],
  fundraising: ['fundraising_video_url', 'funding_not_applicable', 'funding_stage', 'funding_amount', 'company_valuation', 'equity_offered_percent', 'funding_timeline', 'investment_types', 'investor_types', 'fund_utilisation'],
  'business-canvas': ['business_model_canvas'],
  documents: ['documents_not_applicable'],
}

const DOCUMENT_TYPES = [
  { id: 'incubation_certificate', label: 'Incubation Certificate', hint: 'Certificate issued by an incubator.' },
  { id: 'dpiit_certificate', label: 'DPIIT Certificate', hint: 'Startup India recognition certificate.' },
  { id: 'startup_karnataka_certificate', label: 'Startup Karnataka Certificate', hint: 'Karnataka startup registration or recognition.' },
  { id: 'pan', label: 'Company PAN', hint: 'Company PAN document.' },
  { id: 'gst', label: 'GST Certificate', hint: 'GST registration certificate.' },
  { id: 'udyam', label: 'Udyam Registration', hint: 'Udyam / MSME registration certificate.' },
  { id: 'company_logo', label: 'Company Logo (PNG)', hint: 'PNG image only.' },
  { id: 'aoa_moa', label: 'AOA and MOA', hint: 'Articles and Memorandum of Association.' },
  { id: 'cancelled_cheque', label: 'Cancelled Cheque', hint: 'Company bank account proof.' },
  { id: 'founder_identity', label: 'Founder PAN / Aadhaar', hint: 'Founder identity documents.' },
]

const INVESTOR_MATERIAL_TYPES = [
  { id: 'pitch_deck', label: 'Investor Pitch Deck', hint: 'Upload a PDF version of your pitch deck.', accept: '.pdf' },
  { id: 'company_one_pager', label: 'Company One-Pager', hint: 'A concise single-page company introduction in PDF.', accept: '.pdf' },
  { id: 'team_profile_photo', label: 'Team Profile Photo', hint: 'Upload one or more team or leadership photos.', accept: '.png,.jpg,.jpeg', multiple: true },
]

const BUSINESS_CANVAS_BLOCKS = [
  { id: 'key_partners', title: 'Key Partners', hint: 'Who are your key suppliers, partners and strategic collaborators?' },
  { id: 'key_activities', title: 'Key Activities', hint: 'What important activities make your business model work?' },
  { id: 'key_resources', title: 'Key Resources', hint: 'What people, technology, assets and resources do you need?' },
  { id: 'value_propositions', title: 'Value Propositions', hint: 'What value do you deliver and what customer problem do you solve?' },
  { id: 'customer_relationships', title: 'Customer Relationships', hint: 'How do you attract, support and retain customers?' },
  { id: 'channels', title: 'Channels', hint: 'How do customers discover, buy and receive your product or service?' },
  { id: 'customer_segments', title: 'Customer Segments', hint: 'Who are your most important customer groups?' },
  { id: 'cost_structure', title: 'Cost Structure', hint: 'What are the major costs of operating your business?' },
  { id: 'revenue_streams', title: 'Revenue Streams', hint: 'How does your startup earn money from each customer segment?' },
]

const EMPTY_CANVAS_TEXT = Object.fromEntries(BUSINESS_CANVAS_BLOCKS.map((block) => [block.id, '']))

const EMPTY_PITCH = {
  startup_brief: '',
  tam_market_size: '',
  tam_brief: '',
  sam_market_size: '',
  sam_brief: '',
  som_market_size: '',
  som_brief: '',
  market_segment: '',
  ideal_customer_profile: '',
  customer_details: '',
  scaling_strategy: '',
  mentors_not_applicable: false,
  mentors: [{ name: '', designation: '', association: '', mentor_type: '', engagement_type: '', mentorship_mode: '' }],
  current_stage: '',
  gtm_strategy: '',
  solution_description: '',
  novelty: '',
  innovation_details: '',
  usp: '',
  key_benefits: '',
  no_direct_competitors: false,
  competitors: [{ name: '', competitor_type: '', difference: '' }],
  no_achievements_yet: false,
  achievements: [{ category: 'Incubation', name: '', details: '', year: '' }],
  revenue_not_applicable: false,
  revenues: [{ financial_year: '', amount: '', description: '' }],
  investors_not_applicable: false,
  investors: [{ name: '', investor_type: '', invested_amount: '', investment_month: '', investment_year: '' }],
  current_investor_equity_ratio: '',
  current_investor_fund_ask: '',
  current_investor_valuation: '',
  current_investor_equity_ready_to_dilute: '',
  revenue_growth_not_applicable: false,
  revenue_growth: [{ growth_model: '', revenue_before: '', revenue_after: '', comparison_period: '', growth_percentage: '', funding_received: '', explanation: '' }],
  company_pitch_video_url: '',
  elevator_pitch_video_url: '',
  quick_pitch_video_url: '',
  team_profile_video_url: '',
  product_name: '',
  product_description: '',
  product_demo_url: '',
  product_demo_video_url: '',
  fundraising_video_url: '',
  funding_not_applicable: false,
  funding_stage: '',
  funding_amount: '',
  company_valuation: '',
  equity_offered_percent: '',
  funding_timeline: '',
  investment_types: [],
  investor_types: [],
  fund_utilisation: [],
  business_model_canvas: { ...EMPTY_CANVAS_TEXT },
  documents_not_applicable: [],
  documents: [],
}

function getErrorMessage(payload) {
  if (Array.isArray(payload?.detail)) {
    return payload.detail.map((item) => item.msg || 'Invalid input').join(', ')
  }
  return payload?.detail || payload?.message || 'Something went wrong. Please try again.'
}

function pitchFromApi(payload) {
  return {
    ...EMPTY_PITCH,
    ...payload,
    mentors: payload.mentors?.length ? payload.mentors : EMPTY_PITCH.mentors,
    competitors: payload.competitors?.length ? payload.competitors : EMPTY_PITCH.competitors,
    achievements: payload.achievements?.length ? payload.achievements.map((item) => ({ ...item, year: String(item.year) })) : EMPTY_PITCH.achievements,
    revenues: payload.revenues?.length ? payload.revenues.map((item) => ({ ...item, amount: String(item.amount) })) : EMPTY_PITCH.revenues,
    investors: payload.investors?.length ? payload.investors.map((item) => ({ ...item, invested_amount: String(item.invested_amount), investment_month: String(item.investment_month ?? ''), investment_year: String(item.investment_year) })) : EMPTY_PITCH.investors,
    revenue_growth: payload.revenue_growth?.length ? payload.revenue_growth.map((item) => ({ ...item, revenue_before: String(item.revenue_before ?? ''), revenue_after: String(item.revenue_after ?? ''), funding_received: String(item.funding_received ?? ''), growth_percentage: String(item.growth_percentage ?? '') })) : EMPTY_PITCH.revenue_growth,
    revenue_growth_not_applicable: payload.revenue_growth_not_applicable ?? false,
    current_investor_equity_ratio: payload.current_investor_equity_ratio ?? '',
    current_investor_fund_ask: payload.current_investor_fund_ask ?? '',
    current_investor_valuation: payload.current_investor_valuation ?? '',
    current_investor_equity_ready_to_dilute: payload.current_investor_equity_ready_to_dilute ?? '',
    funding_amount: payload.funding_amount ?? '',
    company_valuation: payload.company_valuation ?? '',
    equity_offered_percent: payload.equity_offered_percent ?? '',
    fund_utilisation: (payload.fund_utilisation || []).map((item) => ({ ...item, percentage: String(item.percentage) })),
    investment_types: payload.investment_types || [],
    investor_types: payload.investor_types || [],
    funding_not_applicable: payload.funding_not_applicable ?? false,
    business_model_canvas: Object.fromEntries(BUSINESS_CANVAS_BLOCKS.map((block) => [
      block.id,
      Array.isArray(payload.business_model_canvas?.[block.id])
        ? payload.business_model_canvas[block.id].join('\n')
        : '',
    ])),
    documents_not_applicable: payload.documents_not_applicable || [],
    documents: payload.documents || [],
  }
}

export default function StartupPitchPage({ token }) {
  const [form, setForm] = useState(() => ({ ...EMPTY_PITCH }))
  const [savedForm, setSavedForm] = useState(() => ({ ...EMPTY_PITCH }))
  const [activeTab, setActiveTab] = useState('overview')
  const [loading, setLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [reloadCount, setReloadCount] = useState(0)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState(true)
  const [isUpdating, setIsUpdating] = useState(false)
  const [pitchCompleted, setPitchCompleted] = useState(false)
  const [uploading, setUploading] = useState({})
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [showcase, setShowcase] = useState([])
  const [pitchUnavailable, setPitchUnavailable] = useState(false)

  useEffect(() => {
    let cancelled = false
    async function loadPitch() {
      setLoading(true)
      setLoadFailed(false)
      setError('')
      try {
        const response = await fetch(API_BASE_URL + '/api/startup-pitch/', {
          headers: { Authorization: 'Bearer ' + token },
        })
        const payload = await response.json().catch(() => ({}))
        if (response.status === 404) {
          if (!cancelled) {
            setPitchUnavailable(true)
            setEditing(false)
            setActiveTab('investor-materials')
          }
        } else {
          if (!response.ok) throw new Error(getErrorMessage(payload))
          const loaded = pitchFromApi(payload)
          if (!cancelled) {
            setPitchUnavailable(false)
            setForm(loaded)
            setSavedForm(loaded)
            setPitchCompleted(Boolean(payload.pitch_completed))
            setEditing(true)
          }
        }
        try {
          const showcaseResponse = await fetch(API_BASE_URL + '/api/startup-pitch/showcase', {
            headers: { Authorization: 'Bearer ' + token },
          })
          if (showcaseResponse.ok) {
            const showcaseData = await showcaseResponse.json()
            if (!cancelled) setShowcase(showcaseData)
          }
        } catch {
          // Showcase browsing is supplementary; the founder's own pitch remains usable.
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError.message || 'Unable to load your Startup Pitch.')
          setLoadFailed(true)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    loadPitch()
    return () => { cancelled = true }
  }, [token, reloadCount])

  const uploadedDocumentTypes = useMemo(
    () => new Set(form.documents.map((document) => document.document_type)),
    [form.documents]
  )

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
    setSuccess('')
  }

  function updateCanvasBlock(blockId, value) {
    setForm((current) => ({
      ...current,
      business_model_canvas: {
        ...current.business_model_canvas,
        [blockId]: value,
      },
    }))
    setSuccess('')
  }

  function toggleInvestmentType(investmentType, checked) {
    setForm((current) => ({
      ...current,
      investment_types: checked
        ? [...current.investment_types, investmentType]
        : current.investment_types.filter((item) => item !== investmentType),
    }))
    setSuccess('')
  }

  function toggleInvestorType(investorType, checked) {
    setForm((current) => ({
      ...current,
      investor_types: checked
        ? [...current.investor_types, investorType]
        : current.investor_types.filter((item) => item !== investorType),
    }))
    setSuccess('')
  }

  function updateRow(listName, index, field, value) {
    setForm((current) => ({
      ...current,
      [listName]: current[listName].map((row, rowIndex) =>
        rowIndex === index ? { ...row, [field]: value } : row
      ),
    }))
    setSuccess('')
  }

  function addRow(listName, emptyRow, maximum = 30) {
    setForm((current) => current[listName].length >= maximum
      ? current
      : { ...current, [listName]: [...current[listName], { ...emptyRow }] })
  }

  function removeRow(listName, index, emptyRow) {
    setForm((current) => {
      const rows = current[listName].filter((_, rowIndex) => rowIndex !== index)
      return { ...current, [listName]: rows.length ? rows : [{ ...emptyRow }] }
    })
  }

  function toggleNotApplicable(flagName, listName, checked, emptyRow) {
    setForm((current) => ({
      ...current,
      [flagName]: checked,
      [listName]: checked ? [] : (current[listName].length ? current[listName] : [{ ...emptyRow }]),
    }))
    setSuccess('')
  }

  async function uploadDocument(documentType, fileInput) {
    if (!fileInput) return
    const files = typeof fileInput.length === 'number' && !('size' in fileInput)
      ? Array.from(fileInput)
      : [fileInput]
    if (!files.length) return

    setError('')
    setUploading((current) => ({ ...current, [documentType]: true }))
    try {
      const uploaded = []
      for (const file of files) {
        let allowedTypes = ['application/pdf', 'image/jpeg', 'image/png']
        if (documentType === 'company_logo') allowedTypes = ['image/png']
        if (documentType === 'pitch_deck' || documentType === 'company_one_pager') allowedTypes = ['application/pdf']
        if (documentType === 'team_profile_photo') allowedTypes = ['image/jpeg', 'image/png']
        const validationMessage = await validateUploadFile(file, {
          maxBytes: 15 * 1024 * 1024,
          allowedTypes,
        })
        if (validationMessage) throw new Error(validationMessage)

        const body = new FormData()
        body.append('document_type', documentType)
        body.append('file', file)
        const response = await fetch(API_BASE_URL + '/api/startup-pitch/documents', {
          method: 'POST',
          headers: { Authorization: 'Bearer ' + token },
          body,
        })
        const payload = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(getErrorMessage(payload))
        uploaded.push(payload)
      }

      const isMultiple = documentType === 'team_profile_photo'
      setForm((current) => ({
        ...current,
        documents: [
          ...current.documents.filter((item) => isMultiple ? item.document_type !== documentType || !uploaded.some((newItem) => newItem.document_id === item.document_id) : item.document_type !== documentType),
          ...uploaded,
        ],
        documents_not_applicable: current.documents_not_applicable.filter((item) => item !== documentType),
      }))
      const accessMessage = INVESTOR_MATERIAL_TYPES.some((item) => item.id === documentType)
        ? 'shared with signed-in platform users.'
        : 'uploaded successfully.'
      setSuccess(uploaded.length + ' ' + uploaded[0].display_name + (uploaded.length > 1 ? ' files ' : ' ') + accessMessage)
    } catch (uploadError) {
      setError(uploadError.message || 'Unable to upload the document.')
    } finally {
      setUploading((current) => ({ ...current, [documentType]: false }))
    }
  }

  function toggleDocumentNotApplicable(documentType, checked) {
    setForm((current) => ({
      ...current,
      documents_not_applicable: checked
        ? [...current.documents_not_applicable.filter((item) => item !== documentType), documentType]
        : current.documents_not_applicable.filter((item) => item !== documentType),
    }))
    setSuccess('')
  }

  function validateActiveSection() {
    const requiredTextBySection = {
      overview: ['startup_brief', 'tam_market_size', 'tam_brief', 'sam_market_size', 'sam_brief', 'som_market_size', 'som_brief', 'market_segment', 'ideal_customer_profile', 'customer_details', 'scaling_strategy'],
      mentors: ['current_stage', 'gtm_strategy'],
      innovation: ['solution_description', 'novelty', 'innovation_details', 'usp', 'key_benefits'],
    }
    const requiredText = requiredTextBySection[activeTab] || []
    if (requiredText.some((field) => !String(form[field] || '').trim())) {
      return 'Complete all compulsory fields in this section before saving.'
    }
    if (activeTab === 'mentors' && !form.mentors_not_applicable && (!form.mentors.length || form.mentors.some((item) => !item.name.trim() || !item.designation.trim() || !item.association.trim() || !item.mentor_type || !item.engagement_type || !item.mentorship_mode))) {
      return 'Add mentor details or select Not applicable yet.'
    }
    if (activeTab === 'innovation' && !form.no_direct_competitors && (!form.competitors.length || form.competitors.some((item) => !item.name.trim() || !item.competitor_type || !item.difference.trim()))) {
      return 'Add competitor details or select No direct competitors.'
    }
    if (activeTab === 'finance') {
      if (!form.no_achievements_yet && (!form.achievements.length || form.achievements.some((item) => !item.name.trim() || !item.details.trim() || !item.year))) return 'Add achievement details or select No achievements yet.'
      if (!form.revenue_not_applicable && (!form.revenues.length || form.revenues.some((item) => !item.financial_year.trim() || item.amount === '' || !item.description.trim()))) return 'Add year-wise revenue or select Not applicable yet.'
      if (!form.investors_not_applicable && (!form.investors.length || form.investors.some((item) => !item.name.trim() || !item.investor_type || item.invested_amount === '' || !item.investment_month || !item.investment_year || Number(item.investment_year) > new Date().getFullYear() || (Number(item.investment_year) === new Date().getFullYear() && Number(item.investment_month) > new Date().getMonth() + 1)))) return 'Complete each current investor\'s name, type, amount, month and year. Future investment dates are not allowed.'
      if (!form.revenue_growth_not_applicable && (!form.revenue_growth.length || form.revenue_growth.some((item) => !item.growth_model || item.revenue_before === '' || Number(item.revenue_before) < 0 || item.revenue_after === '' || Number(item.revenue_after) < 0 || !item.comparison_period.trim() || item.growth_percentage === '' || Number(item.growth_percentage) < -100 || !item.explanation.trim() || (item.growth_model === 'With External Funding' && (item.funding_received === '' || Number(item.funding_received) <= 0))))) return 'Complete each Revenue Growth record or select Revenue growth details not available yet.'
    }
    if (activeTab === 'investor-materials' && !uploadedDocumentTypes.has('pitch_deck') && !uploadedDocumentTypes.has('company_one_pager')) {
      return 'Upload an Investor Pitch Deck or a Company One-Pager in this section.'
    }
    if (activeTab === 'fundraising' && !form.funding_not_applicable) {
      if (!form.funding_stage || !form.funding_amount || Number(form.funding_amount) <= 0 || !form.company_valuation || Number(form.company_valuation) <= 0 || form.equity_offered_percent === '' || Number(form.equity_offered_percent) < 0 || Number(form.equity_offered_percent) > 100 || !form.funding_timeline || !form.investment_types.length || !form.investor_types.length || !form.fund_utilisation.length || form.fund_utilisation.some((item) => !item.category.trim() || !item.details.trim() || !item.percentage || Number(item.percentage) <= 0)) {
        return 'Complete the funding ask and every fund utilisation entry, or select Not raising funds currently.'
      }
      const totalUtilisation = form.fund_utilisation.reduce((total, item) => total + Number(item.percentage || 0), 0)
      if (Math.abs(totalUtilisation - 100) > 0.001) return 'Fund utilisation percentages must add up to exactly 100%.'
    }
    if (activeTab === 'business-canvas' && BUSINESS_CANVAS_BLOCKS.some((block) => !String(form.business_model_canvas?.[block.id] || '').split(/\r?\n/).some((entry) => entry.trim()))) {
      return 'Complete all nine Business Model Canvas blocks.'
    }
    if (activeTab === 'documents') {
      const missingDocuments = DOCUMENT_TYPES.filter((item) => !uploadedDocumentTypes.has(item.id) && !form.documents_not_applicable.includes(item.id))
      if (missingDocuments.length) return 'For each document, upload the file or mark it Not applicable: ' + missingDocuments.map((item) => item.label).join(', ')
    }
    return ''
  }

  async function handleSave(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    const validationMessage = validateActiveSection()
    if (validationMessage) {
      setError(validationMessage)
      return
    }

    setSaving(true)
    try {
      const sectionFields = PITCH_SECTION_FIELDS[activeTab] || []
      const payload = Object.fromEntries(sectionFields.map((field) => [field, form[field]]))
      if (activeTab === 'finance') {
        payload.current_investor_equity_ratio = form.current_investor_equity_ratio === '' ? null : Number(form.current_investor_equity_ratio)
        payload.current_investor_valuation = form.current_investor_valuation === '' ? null : Number(form.current_investor_valuation)
        payload.current_investor_equity_ready_to_dilute = form.current_investor_equity_ready_to_dilute === '' ? null : Number(form.current_investor_equity_ready_to_dilute)
        payload.revenue_growth = form.revenue_growth_not_applicable ? [] : form.revenue_growth.map((item) => ({ ...item, revenue_before: Number(item.revenue_before), revenue_after: Number(item.revenue_after), growth_percentage: Number(item.growth_percentage), funding_received: item.growth_model === 'With External Funding' ? Number(item.funding_received) : null }))
      }
      if (activeTab === 'fundraising') {
        payload.funding_amount = form.funding_not_applicable ? null : Number(form.funding_amount)
        payload.company_valuation = form.funding_not_applicable ? null : Number(form.company_valuation)
        payload.equity_offered_percent = form.funding_not_applicable ? null : Number(form.equity_offered_percent)
        payload.investment_types = form.funding_not_applicable ? [] : form.investment_types
        payload.investor_types = form.funding_not_applicable ? [] : form.investor_types
        payload.fund_utilisation = form.funding_not_applicable ? [] : form.fund_utilisation.map((item) => ({ ...item, percentage: Number(item.percentage) }))
      }
      if (activeTab === 'business-canvas') {
        payload.business_model_canvas = Object.fromEntries(BUSINESS_CANVAS_BLOCKS.map((block) => [
          block.id,
          String(form.business_model_canvas[block.id] || '').split(/\r?\n/).map((entry) => entry.trim()).filter(Boolean),
        ]))
      }
      const response = await fetch(API_BASE_URL + '/api/startup-pitch/section/' + activeTab, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify(payload),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(getErrorMessage(result))
      const updated = pitchFromApi(result)
      const savedSectionValues = Object.fromEntries(sectionFields.map((field) => [field, updated[field]]))
      setForm((current) => ({ ...current, ...savedSectionValues, documents: updated.documents, documents_not_applicable: updated.documents_not_applicable }))
      setSavedForm((current) => ({ ...current, ...savedSectionValues, documents: updated.documents, documents_not_applicable: updated.documents_not_applicable }))
      setPitchCompleted(Boolean(result.pitch_completed))
      setEditing(true)
      setSuccess((activeTabInfo?.label || 'Section') + ' saved successfully.')
    } catch (saveError) {
      setError(saveError.message || 'Unable to save this Startup Pitch section.')
    } finally {
      setSaving(false)
    }
  }

  function handleCancel() {
    setForm(savedForm)
    setEditing(false)
    setError('')
    setSuccess('')
  }

  async function openDocument(documentId, originalFilename) {
    setError('')
    try {
      const response = await fetch(API_BASE_URL + '/api/startup-pitch/documents/' + documentId, {
        headers: { Authorization: 'Bearer ' + token },
      })
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}))
        throw new Error(getErrorMessage(payload))
      }
      const fileBlob = await response.blob()
      const objectUrl = window.URL.createObjectURL(fileBlob)
      const link = document.createElement('a')
      link.href = objectUrl
      link.download = originalFilename || 'startup-document'
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => window.URL.revokeObjectURL(objectUrl), 1000)
    } catch (downloadError) {
      setError(downloadError.message || 'Unable to download the document.')
    }
  }

  const visiblePitchTabs = pitchUnavailable
    ? PITCH_TABS.filter((tab) => tab.id === 'investor-materials')
    : PITCH_TABS
  const activeIndex = visiblePitchTabs.findIndex((tab) => tab.id === activeTab)
  const activeTabInfo = visiblePitchTabs[activeIndex]
  const ActiveIcon = activeTabInfo.icon
  const fieldDisabled = !editing
  const displayPitchValue = (value) => {
    if (Array.isArray(value)) return value.length ? value.filter(Boolean).join(', ') : 'Not provided'
    return value === null || value === undefined || String(value).trim() === '' ? 'Not provided' : String(value)
  }
  const overviewFields = [
    ['Brief about the startup', form.startup_brief],
    ['TAM - Total Addressable Market', form.tam_market_size], ['TAM details', form.tam_brief],
    ['SAM - Serviceable Available Market', form.sam_market_size], ['SAM details', form.sam_brief],
    ['SOM - Serviceable Obtainable Market', form.som_market_size], ['SOM details', form.som_brief],
    ['Market segment', form.market_segment], ['Ideal customer profile', form.ideal_customer_profile],
    ['Customer details', form.customer_details], ['Scaling strategy', form.scaling_strategy],
  ]

  return (
    <main className="dashboard-page startup-pitch-page">
      <div className="startup-pitch-heading">
        <div>
          <span className="eyebrow"><FileText size={15} /> FOUNDER WORKSPACE / STARTUP PITCH</span>
          <h1>Startup Pitch</h1>
          <p>Present your market, innovation, traction and supporting documents to the startup ecosystem.</p>
        </div>
        <div className="startup-pitch-heading-actions">
          <span className={pitchCompleted ? 'company-completion complete' : 'company-completion'}>
            <CheckCircle2 size={15} /> {pitchUnavailable ? 'Shared materials' : pitchCompleted ? 'Pitch completed' : 'Pitch required'}
          </span>
          {!pitchUnavailable && editing && (
            <button
              type="button"
              className="company-cancel-button"
              onClick={() => {
                setEditing(false)
                setIsUpdating(false)
                setError('')
                setSuccess('')
              }}
            >
              <Eye size={16} /> View {activeTabInfo.label}
            </button>
          )}
        </div>
      </div>

      <nav className="startup-pitch-tabs" aria-label="Startup Pitch sections">
        {visiblePitchTabs.map((tab) => {
          const Icon = tab.icon
          return (
            <button key={tab.id} type="button" className={activeTab === tab.id ? 'active' : ''} onClick={() => setActiveTab(tab.id)}>
              <Icon size={16} />
              <span>{tab.label}</span>
            </button>
          )
        })}
      </nav>

      {loading ? (
        <section className="company-form-card"><div className="company-loading">Loading your Startup Pitch…</div></section>
      ) : loadFailed ? (
        <section className="company-form-card startup-pitch-load-error" role="alert">
          <h3>Could not load Startup Pitch</h3>
          <p>{error || 'Check your connection and try again. Your saved data has not been changed.'}</p>
          <button type="button" className="button-primary company-save-button" onClick={() => setReloadCount((count) => count + 1)}>Try again</button>
        </section>
      ) : !editing && !pitchUnavailable ? (
        <main className="dashboard-page company-profile-page company-saved-view startup-pitch-saved-view">
          <div className="company-saved-heading">
            <span className="eyebrow">SAVED INFORMATION</span>
            <h1>{activeTabInfo.label}</h1>
            <p>Saved information for this Startup Pitch section.</p>
          </div>
          {activeTab === 'overview' && (
            <section className="company-form-card">
              <h2>Startup overview and market details</h2>
              <div className="company-saved-grid">
                {overviewFields.map(([label, value]) => (
                  <div className="company-saved-item" key={label}><span>{label}</span><p>{displayPitchValue(value)}</p></div>
                ))}
              </div>
            </section>
          )}

          {activeTab === 'mentors' && (
            <>
              <section className="company-form-card">
                <h2>Mentor details</h2>
                {form.mentors_not_applicable ? <p>Mentorship is marked as not applicable yet.</p> : form.mentors?.some((item) => item.name || item.designation || item.association) ? (
                  form.mentors.filter((item) => item.name || item.designation || item.association).map((item, index) => (
                    <div className="company-saved-subcard" key={index}>
                      <h3>Mentor {index + 1}: {displayPitchValue(item.name)}</h3>
                      <div className="company-saved-grid">
                        {[['Designation', item.designation], ['Association', item.association], ['Mentor type', item.mentor_type], ['Engagement type', item.engagement_type], ['Mentorship mode', item.mentorship_mode]].map(([label, value]) => <div className="company-saved-item" key={label}><span>{label}</span><p>{displayPitchValue(value)}</p></div>)}
                      </div>
                    </div>
                  ))
                ) : <p>Not provided</p>}
              </section>
              <section className="company-form-card">
                <h2>Startup stage and go-to-market strategy</h2>
                <div className="company-saved-grid">
                  <div className="company-saved-item"><span>Current startup stage</span><p>{displayPitchValue(form.current_stage)}</p></div>
                  <div className="company-saved-item"><span>Go-to-market strategy</span><p>{displayPitchValue(form.gtm_strategy)}</p></div>
                </div>
              </section>
            </>
          )}

          {activeTab === 'innovation' && (
            <>
              <section className="company-form-card">
                <h2>Solution and innovation</h2>
                <div className="company-saved-grid">
                  {[['Solution description', form.solution_description], ['Novelty', form.novelty], ['Innovation details', form.innovation_details], ['Unique selling proposition (USP)', form.usp], ['Key benefits', form.key_benefits]].map(([label, value]) => <div className="company-saved-item" key={label}><span>{label}</span><p>{displayPitchValue(value)}</p></div>)}
                </div>
              </section>
              <section className="company-form-card">
                <h2>Competition</h2>
                {form.no_direct_competitors ? <p>No direct competitors has been selected.</p> : form.competitors?.some((item) => item.name || item.difference) ? form.competitors.filter((item) => item.name || item.difference).map((item, index) => (
                  <div className="company-saved-subcard" key={index}>
                    <h3>Competitor {index + 1}: {displayPitchValue(item.name)}</h3>
                    <div className="company-saved-grid"><div className="company-saved-item"><span>Competitor type</span><p>{displayPitchValue(item.competitor_type)}</p></div><div className="company-saved-item"><span>How the solution is different</span><p>{displayPitchValue(item.difference)}</p></div></div>
                  </div>
                )) : <p>Not provided</p>}
              </section>
            </>
          )}

          {activeTab === 'finance' && (
            <>
              <section className="company-form-card">
                <h2>Achievements</h2>
                {form.no_achievements_yet ? <p>No achievements yet.</p> : form.achievements?.some((item) => item.name || item.details) ? form.achievements.filter((item) => item.name || item.details).map((item, index) => (
                  <div className="company-saved-subcard" key={index}><h3>Achievement {index + 1}: {displayPitchValue(item.name)}</h3><div className="company-saved-grid">
                    {[['Category', item.category], ['Year', item.year], ['Details', item.details]].map(([label, value]) => <div className="company-saved-item" key={label}><span>{label}</span><p>{displayPitchValue(value)}</p></div>)}
                  </div></div>
                )) : <p>Not provided</p>}
              </section>
              <section className="company-form-card">
                <h2>Revenue details</h2>
                {form.revenue_not_applicable ? <p>Revenue details are marked as not applicable.</p> : form.revenues?.some((item) => item.financial_year || item.amount || item.description) ? form.revenues.filter((item) => item.financial_year || item.amount || item.description).map((item, index) => (
                  <div className="company-saved-subcard" key={index}><h3>Revenue {index + 1}</h3><div className="company-saved-grid">
                    {[['Financial year', item.financial_year], ['Revenue amount', item.amount], ['Description', item.description]].map(([label, value]) => <div className="company-saved-item" key={label}><span>{label}</span><p>{displayPitchValue(value)}</p></div>)}
                  </div></div>
                )) : <p>Not provided</p>}
              </section>
              <section className="company-form-card">
                <h2>Investor details</h2>
                {form.investors_not_applicable ? <p>Investor details are marked as not applicable.</p> : form.investors?.some((item) => item.name || item.invested_amount || item.investment_year) ? form.investors.filter((item) => item.name || item.invested_amount || item.investment_year).map((item, index) => (
                  <div className="company-saved-subcard" key={index}><h3>Investor {index + 1}: {displayPitchValue(item.name)}</h3><div className="company-saved-grid">
                    {[['Type of investor', item.investor_type], ['Invested amount', item.invested_amount], ['Investment month', item.investment_month ? new Date(2000, Number(item.investment_month) - 1).toLocaleString('en', { month: 'long' }) : ''], ['Investment year', item.investment_year]].map(([label, value]) => <div className="company-saved-item" key={label}><span>{label}</span><p>{displayPitchValue(value)}</p></div>)}
                  </div></div>
                )) : <p>Not provided</p>}
                <div className="company-saved-grid">
                  {[['Current investor equity ratio', form.current_investor_equity_ratio], ['Current investor fund ask', form.current_investor_fund_ask], ['Current investor valuation', form.current_investor_valuation], ['Equity ready to dilute (%)', form.current_investor_equity_ready_to_dilute]].map(([label, value]) => <div className="company-saved-item" key={label}><span>{label}</span><p>{displayPitchValue(value)}</p></div>)}
                </div>
              </section>
              <section className="company-form-card">
                <h2>Revenue Growth</h2>
                {form.revenue_growth_not_applicable ? <p>Revenue growth details are not available yet.</p> : form.revenue_growth?.filter((item) => item.growth_model || item.revenue_before !== '' || item.revenue_after !== '').length ? form.revenue_growth.filter((item) => item.growth_model || item.revenue_before !== '' || item.revenue_after !== '').map((item, index) => (
                  <div className="company-saved-subcard" key={index}><h3>{displayPitchValue(item.growth_model)} – Growth record {index + 1}</h3><div className="company-saved-grid">
                    {[['Growth model', item.growth_model], ['Revenue before / starting revenue (INR)', item.revenue_before], ['Revenue after / current revenue (INR)', item.revenue_after], ['Comparison period', item.comparison_period], ['Revenue growth (%)', item.growth_percentage], ['Funding received (INR)', item.growth_model === 'With External Funding' ? item.funding_received : 'Not applicable'], ['How growth was achieved', item.explanation]].map(([label, value]) => <div className="company-saved-item" key={label}><span>{label}</span><p>{displayPitchValue(value)}</p></div>)}
                  </div></div>
                )) : <p>Not provided</p>}
              </section>
            </>
          )}

          {activeTab === 'investor-materials' && (
            <>
              <section className="company-form-card">
                <h2>Pitch and team videos</h2>
                <div className="company-saved-grid">
                  {[['Company pitch video', form.company_pitch_video_url], ['Elevator pitch video', form.elevator_pitch_video_url], ['Quick pitch video', form.quick_pitch_video_url], ['Team profile video', form.team_profile_video_url]].map(([label, value]) => <div className="company-saved-item" key={label}><span>{label}</span>{value ? <a href={value} target="_blank" rel="noreferrer">Open video</a> : <p>Not provided</p>}</div>)}
                </div>
              </section>
              <section className="company-form-card">
                <h2>Product details and demonstration</h2>
                <div className="company-saved-grid">
                  {[['Product name', form.product_name], ['Product description', form.product_description], ['Product demo link', form.product_demo_url], ['Product demo video', form.product_demo_video_url]].map(([label, value]) => <div className="company-saved-item" key={label}><span>{label}</span>{String(value || '').startsWith('http') ? <a href={value} target="_blank" rel="noreferrer">Open link</a> : <p>{displayPitchValue(value)}</p>}</div>)}
                </div>
              </section>
              <section className="company-form-card">
                <h2>Uploaded investor materials</h2>
                {form.documents.filter((item) => INVESTOR_MATERIAL_TYPES.some((type) => type.id === item.document_type)).length ? form.documents.filter((item) => INVESTOR_MATERIAL_TYPES.some((type) => type.id === item.document_type)).map((item) => (
                  <article className="pitch-document-row" key={item.document_id}><div className="pitch-document-copy"><strong>{item.display_name || item.original_filename}</strong><small>{item.original_filename}</small></div><button type="button" className="company-cancel-button" onClick={() => openDocument(item.document_id, item.original_filename)}>Download / View</button></article>
                )) : <p>Not provided</p>}
              </section>
            </>
          )}

          {activeTab === 'fundraising' && (
            <>
              <section className="company-form-card">
                <h2>Funding ask and investment details</h2>
                {form.funding_not_applicable ? <p>Not raising funds at present.</p> : <div className="company-saved-grid">
                  {[['Funding stage', form.funding_stage], ['Funding amount (INR)', form.funding_amount], ['Company valuation (INR)', form.company_valuation], ['Equity offered (%)', form.equity_offered_percent], ['Funding timeline', form.funding_timeline], ['Investment types', form.investment_types], ['Target investor types', form.investor_types]].map(([label, value]) => <div className="company-saved-item" key={label}><span>{label}</span><p>{displayPitchValue(value)}</p></div>)}
                </div>}
                <div className="company-saved-item"><span>Fundraising video</span>{form.fundraising_video_url ? <a href={form.fundraising_video_url} target="_blank" rel="noreferrer">Open video</a> : <p>Not provided</p>}</div>
              </section>
              {!form.funding_not_applicable && <section className="company-form-card">
                <h2>Fund utilisation</h2>
                {form.fund_utilisation?.length ? form.fund_utilisation.map((item, index) => <div className="company-saved-subcard" key={index}><h3>Allocation {index + 1}: {displayPitchValue(item.category)}</h3><div className="company-saved-grid">
                  {[['Allocation (%)', item.percentage], ['How funds will be used', item.details]].map(([label, value]) => <div className="company-saved-item" key={label}><span>{label}</span><p>{displayPitchValue(value)}</p></div>)}
                </div></div>) : <p>Not provided</p>}
              </section>}
            </>
          )}

          {activeTab === 'business-canvas' && (
            <section className="company-form-card">
              <h2>Business Model Canvas</h2>
              <div className="company-saved-grid">
                {BUSINESS_CANVAS_BLOCKS.map((block) => <div className="company-saved-item" key={block.id}><span>{block.title}</span><p>{displayPitchValue(form.business_model_canvas?.[block.id])}</p></div>)}
              </div>
            </section>
          )}

          {activeTab === 'documents' && (
            <section className="company-form-card">
              <h2>Documents and verification</h2>
              <div className="company-saved-grid">
                {DOCUMENT_TYPES.map((document) => {
                  const uploaded = form.documents.find((item) => item.document_type === document.id)
                  const notApplicable = form.documents_not_applicable.includes(document.id)
                  return <div className="company-saved-item" key={document.id}><span>{document.label}</span>
                    {uploaded ? <><p>{uploaded.original_filename || uploaded.display_name || 'Uploaded'}</p><button type="button" className="company-cancel-button" onClick={() => openDocument(uploaded.document_id, uploaded.original_filename)}>Download / View</button></> : <p>{notApplicable ? 'Not applicable' : 'Not uploaded'}</p>}
                  </div>
                })}
              </div>
            </section>
          )}

          <div className="company-saved-view-footer">
            <div className="company-profile-view-actions">
              <button className="button-primary company-edit-button" type="button" onClick={() => { setEditing(true); setIsUpdating(true); setError(''); setSuccess('') }}>Edit {activeTabInfo.label}</button>
            </div>
            <button className="company-cancel-button company-saved-return-button" type="button" onClick={() => { setEditing(true); setIsUpdating(false); setError(''); setSuccess('') }}>Return</button>
          </div>
        </main>
      ) : (
        <form className="startup-pitch-form" onSubmit={handleSave}>
          <fieldset className="startup-pitch-fieldset" disabled={fieldDisabled}>
            {activeTab === 'overview' && (
              <>
                <section className="company-form-card">
                  <div className="company-form-title">
                    <span className="company-section-icon"><Building2 size={18} /></span>
                    <div><h2>Startup Brief</h2><p>Introduce your startup, the opportunity and the value you create.</p></div>
                  </div>
                  <div className="pitch-fields-grid">
                    <div className="pitch-field pitch-field-full">
                      <label htmlFor="pitch-startup-brief">Brief about the startup <span className="required-star">*</span></label>
                      <textarea id="pitch-startup-brief" value={form.startup_brief} onChange={(event) => updateField('startup_brief', event.target.value)} rows={4} minLength={20} maxLength={5000} placeholder="Summarise your startup, target users, problem and solution." required />
                    </div>
                  </div>
                </section>

                <section className="company-form-card">
                  <div className="company-form-title">
                    <span className="company-section-icon"><TrendingUp size={18} /></span>
                    <div><h2>Market Size</h2><p>Estimate the market opportunity using TAM, SAM and SOM.</p></div>
                  </div>
                  <div className="pitch-market-grid">
                    {[
                      { key: 'tam', title: 'TAM', sub: 'Total Addressable Market', hint: 'Total market demand if your solution served the entire market.' },
                      { key: 'sam', title: 'SAM', sub: 'Serviceable Available Market', hint: 'The portion of the market your business model can target.' },
                      { key: 'som', title: 'SOM', sub: 'Serviceable Obtainable Market', hint: 'The realistic share you can capture in the near term.' },
                    ].map((item) => (
                      <article className="pitch-market-card" key={item.key}>
                        <div className="pitch-market-title"><strong>{item.title}</strong><span>{item.sub}</span></div>
                        <label htmlFor={'pitch-' + item.key + '-size'}>Estimated size <span className="required-star">*</span></label>
                        <input id={'pitch-' + item.key + '-size'} value={form[item.key + '_market_size']} onChange={(event) => updateField(item.key + '_market_size', event.target.value)} placeholder="e.g. ₹500 crore" required />
                        <label htmlFor={'pitch-' + item.key + '-brief'}>Brief explanation <span className="required-star">*</span></label>
                        <textarea id={'pitch-' + item.key + '-brief'} value={form[item.key + '_brief']} onChange={(event) => updateField(item.key + '_brief', event.target.value)} rows={3} required placeholder={item.hint} />
                      </article>
                    ))}
                  </div>
                </section>

                <section className="company-form-card">
                  <div className="company-form-title">
                    <span className="company-section-icon"><Users size={18} /></span>
                    <div><h2>Market Segment & Ideal Customer Profile</h2><p>Describe the customers and market segment your startup serves.</p></div>
                  </div>
                  <div className="pitch-fields-grid">
                    <div className="pitch-field pitch-field-full">
                      <label htmlFor="pitch-market-segment">Market segment <span className="required-star">*</span></label>
                      <textarea id="pitch-market-segment" value={form.market_segment} onChange={(event) => updateField('market_segment', event.target.value)} rows={3} required />
                    </div>
                    <div className="pitch-field pitch-field-full">
                      <label htmlFor="pitch-icp">Ideal customer profile (ICP) <span className="required-star">*</span></label>
                      <textarea id="pitch-icp" value={form.ideal_customer_profile} onChange={(event) => updateField('ideal_customer_profile', event.target.value)} rows={3} required placeholder="Describe the customer type most likely to benefit from your solution." />
                    </div>
                    <div className="pitch-field pitch-field-full">
                      <label htmlFor="pitch-customer-details">Customer / customer details <span className="required-star">*</span></label>
                      <textarea id="pitch-customer-details" value={form.customer_details} onChange={(event) => updateField('customer_details', event.target.value)} rows={3} required />
                    </div>
                    <div className="pitch-field pitch-field-full">
                      <label htmlFor="pitch-scaling">Scaling strategy <span className="required-star">*</span></label>
                      <textarea id="pitch-scaling" value={form.scaling_strategy} onChange={(event) => updateField('scaling_strategy', event.target.value)} rows={3} required placeholder="How will you expand your market reach, operations and customer base?" />
                    </div>
                  </div>
                </section>
              </>
            )}

            {activeTab === 'mentors' && (
              <>
                <section className="company-form-card">
                  <div className="pitch-section-heading">
                    <div className="company-form-title">
                      <span className="company-section-icon"><Users size={18} /></span>
                      <div><h2>Mentors & Advisors</h2><p>Add mentors, advisors and their associations.</p></div>
                    </div>
                    {!form.mentors_not_applicable && editing && (
                      <button className="company-add-button" type="button" onClick={() => addRow('mentors', { name: '', designation: '', association: '', mentor_type: '', engagement_type: '', mentorship_mode: '' })}><Plus size={16} /> Add Mentor</button>
                    )}
                  </div>
                  <label className="pitch-na-toggle">
                    <input type="checkbox" checked={form.mentors_not_applicable} onChange={(event) => toggleNotApplicable('mentors_not_applicable', 'mentors', event.target.checked, { name: '', designation: '', association: '', mentor_type: '', engagement_type: '', mentorship_mode: '' })} />
                    <span>Not applicable yet — we do not have mentors or advisors.</span>
                  </label>
                  {!form.mentors_not_applicable && (
                    <div className="pitch-repeat-list">
                      {form.mentors.map((item, index) => (
                        <article className="pitch-repeat-card" key={'mentor-' + index}>
                          <div className="pitch-repeat-title"><strong>Mentor / Advisor {index + 1}</strong>{editing && form.mentors.length > 1 && <button className="company-remove-button" type="button" onClick={() => removeRow('mentors', index, { name: '', designation: '', association: '', mentor_type: '', engagement_type: '', mentorship_mode: '' })}><Trash2 size={15} /> Remove</button>}</div>
                          <div className="pitch-fields-grid">
                            <div className="pitch-field"><label>Name <span className="required-star">*</span></label><input value={item.name} onChange={(event) => updateRow('mentors', index, 'name', event.target.value)} required /></div>
                            <div className="pitch-field"><label>Designation <span className="required-star">*</span></label><input value={item.designation} onChange={(event) => updateRow('mentors', index, 'designation', event.target.value)} required /></div>
                            <div className="pitch-field"><label>Association / Organisation <span className="required-star">*</span></label><input value={item.association} onChange={(event) => updateRow('mentors', index, 'association', event.target.value)} required /></div>
                            <div className="pitch-field"><label>Mentor Type <span className="required-star">*</span></label><select value={item.mentor_type || ''} onChange={(event) => updateRow('mentors', index, 'mentor_type', event.target.value)} required><option value="">Select mentor type</option><option value="Product">Product</option><option value="Service">Service</option><option value="Both">Both</option></select></div>
                            <div className="pitch-field"><label>Mentor Engagement Type <span className="required-star">*</span></label><select value={item.engagement_type || ''} onChange={(event) => updateRow('mentors', index, 'engagement_type', event.target.value)} required><option value="">Select engagement type</option><option value="Direct">Direct</option><option value="Indirect">Indirect</option></select></div>
                            <div className="pitch-field"><label>Mentorship Mode <span className="required-star">*</span></label><select value={item.mentorship_mode || ''} onChange={(event) => updateRow('mentors', index, 'mentorship_mode', event.target.value)} required><option value="">Select mentorship mode</option><option value="Virtual">Virtual</option><option value="In-person">In-person</option></select></div>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </section>

                <section className="company-form-card">
                  <div className="company-form-title">
                    <span className="company-section-icon"><TrendingUp size={18} /></span>
                    <div><h2>Current Startup Stage</h2><p>Select your current stage and describe your go-to-market plan.</p></div>
                  </div>
                  <div className="pitch-fields-grid">
                    <div className="pitch-field">
                      <label htmlFor="pitch-current-stage">Current stage <span className="required-star">*</span></label>
                      <select id="pitch-current-stage" value={form.current_stage} onChange={(event) => updateField('current_stage', event.target.value)} required>
                        <option value="">Select current stage</option>
                        <option value="Idea">Idea</option>
                        <option value="Proof of Concept (PoC)">Proof of Concept (PoC)</option>
                        <option value="MVP">MVP</option>
                        <option value="Revenue Generating">Revenue Generating</option>
                        <option value="Product Launched">Product Launched</option>
                      </select>
                    </div>
                    <div className="pitch-field pitch-field-full">
                      <label htmlFor="pitch-gtm">Go-to-market (GTM) strategy <span className="required-star">*</span></label>
                      <textarea id="pitch-gtm" value={form.gtm_strategy} onChange={(event) => updateField('gtm_strategy', event.target.value)} rows={5} required placeholder="Explain how you will reach customers, launch the product, price it and grow adoption." />
                    </div>
                  </div>
                </section>
              </>
            )}

            {activeTab === 'innovation' && (
              <>
                <section className="company-form-card">
                  <div className="company-form-title">
                    <span className="company-section-icon"><Lightbulb size={18} /></span>
                    <div><h2>Novelty & Innovation</h2><p>Explain what is new about your approach and how it works.</p></div>
                  </div>
                  <div className="pitch-fields-grid">
                    <div className="pitch-field pitch-field-full"><label>Solution overview <span className="required-star">*</span></label><textarea value={form.solution_description} onChange={(event) => updateField('solution_description', event.target.value)} rows={4} required /></div>
                    <div className="pitch-field pitch-field-full"><label>Novelty <span className="required-star">*</span></label><textarea value={form.novelty} onChange={(event) => updateField('novelty', event.target.value)} rows={3} required placeholder="What makes this idea or solution new?" /></div>
                    <div className="pitch-field pitch-field-full"><label>Innovation details <span className="required-star">*</span></label><textarea value={form.innovation_details} onChange={(event) => updateField('innovation_details', event.target.value)} rows={3} required /></div>
                    <div className="pitch-field pitch-field-full"><label>Unique Selling Proposition (USP) <span className="required-star">*</span></label><textarea value={form.usp} onChange={(event) => updateField('usp', event.target.value)} rows={3} required /></div>
                    <div className="pitch-field pitch-field-full"><label>Key benefits / customer value <span className="required-star">*</span></label><textarea value={form.key_benefits} onChange={(event) => updateField('key_benefits', event.target.value)} rows={3} required /></div>
                  </div>
                </section>

                <section className="company-form-card">
                  <div className="pitch-section-heading">
                    <div className="company-form-title">
                      <span className="company-section-icon"><Building2 size={18} /></span>
                      <div><h2>Competitor Analysis</h2><p>Show how your solution is different from existing alternatives.</p></div>
                    </div>
                    {!form.no_direct_competitors && editing && (
                      <button className="company-add-button" type="button" onClick={() => addRow('competitors', { name: '', competitor_type: '', difference: '' })}><Plus size={16} /> Add Competitor</button>
                    )}
                  </div>
                  <label className="pitch-na-toggle">
                    <input type="checkbox" checked={form.no_direct_competitors} onChange={(event) => toggleNotApplicable('no_direct_competitors', 'competitors', event.target.checked, { name: '', competitor_type: '', difference: '' })} />
                    <span>There are no direct competitors for this solution.</span>
                  </label>
                  {!form.no_direct_competitors && (
                    <div className="pitch-repeat-list">
                      {form.competitors.map((item, index) => (
                        <article className="pitch-repeat-card" key={'competitor-' + index}>
                          <div className="pitch-repeat-title"><strong>Competitor {index + 1}</strong>{editing && form.competitors.length > 1 && <button className="company-remove-button" type="button" onClick={() => removeRow('competitors', index, { name: '', competitor_type: '', difference: '' })}><Trash2 size={15} /> Remove</button>}</div>
                          <div className="pitch-fields-grid">
                            <div className="pitch-field"><label>Competitor name <span className="required-star">*</span></label><input value={item.name} onChange={(event) => updateRow('competitors', index, 'name', event.target.value)} required /></div>
                            <div className="pitch-field"><label>Competitor type <span className="required-star">*</span></label><select value={item.competitor_type || ''} onChange={(event) => updateRow('competitors', index, 'competitor_type', event.target.value)} required><option value="">Select competitor type</option><option value="Direct">Direct Competitor</option><option value="Indirect">Indirect Competitor</option></select></div>
                            <div className="pitch-field pitch-field-full"><label>How is your solution different? <span className="required-star">*</span></label><textarea value={item.difference} onChange={(event) => updateRow('competitors', index, 'difference', event.target.value)} rows={3} required /></div>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </section>
              </>
            )}

            {activeTab === 'finance' && (
              <>
                <section className="company-form-card">
                  <div className="pitch-section-heading">
                    <div className="company-form-title">
                      <span className="company-section-icon"><Award size={18} /></span>
                      <div><h2>Incubation, Awards & Recognition</h2><p>Add incubation programmes, awards and recognition received by your startup.</p></div>
                    </div>
                    {!form.no_achievements_yet && editing && <button className="company-add-button" type="button" onClick={() => addRow('achievements', { category: 'Incubation', name: '', details: '', year: '' })}><Plus size={16} /> Add Record</button>}
                  </div>
                  <label className="pitch-na-toggle">
                    <input type="checkbox" checked={form.no_achievements_yet} onChange={(event) => toggleNotApplicable('no_achievements_yet', 'achievements', event.target.checked, { category: 'Incubation', name: '', details: '', year: '' })} />
                    <span>No incubation, awards or recognition yet.</span>
                  </label>
                  {!form.no_achievements_yet && (
                    <div className="pitch-repeat-list">
                      {form.achievements.map((item, index) => (
                        <article className="pitch-repeat-card" key={'achievement-' + index}>
                          <div className="pitch-repeat-title"><strong>Achievement {index + 1}</strong>{editing && form.achievements.length > 1 && <button className="company-remove-button" type="button" onClick={() => removeRow('achievements', index, { category: 'Incubation', name: '', details: '', year: '' })}><Trash2 size={15} /> Remove</button>}</div>
                          <div className="pitch-fields-grid">
                            <div className="pitch-field"><label>Category <span className="required-star">*</span></label><select value={item.category} onChange={(event) => updateRow('achievements', index, 'category', event.target.value)} required><option value="Incubation">Incubation</option><option value="Award">Award</option><option value="Recognition">Recognition</option><option value="Other">Other</option></select></div>
                            <div className="pitch-field"><label>Name <span className="required-star">*</span></label><input value={item.name} onChange={(event) => updateRow('achievements', index, 'name', event.target.value)} required /></div>
                            <div className="pitch-field"><label>Year <span className="required-star">*</span></label><input type="number" min="1950" max={new Date().getFullYear()} value={item.year} onChange={(event) => updateRow('achievements', index, 'year', event.target.value)} required /></div>
                            <div className="pitch-field pitch-field-full"><label>Details <span className="required-star">*</span></label><textarea value={item.details} onChange={(event) => updateRow('achievements', index, 'details', event.target.value)} rows={3} required /></div>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </section>

                <section className="company-form-card">
                  <div className="pitch-section-heading">
                    <div className="company-form-title"><span className="company-section-icon"><TrendingUp size={18} /></span><div><h2>Year-wise Revenue</h2><p>Enter revenue by financial year. The chart updates from these entries.</p></div></div>
                    {!form.revenue_not_applicable && editing && <button className="company-add-button" type="button" onClick={() => addRow('revenues', { financial_year: '', amount: '', description: '' })}><Plus size={16} /> Add Revenue</button>}
                  </div>
                  <label className="pitch-na-toggle"><input type="checkbox" checked={form.revenue_not_applicable} onChange={(event) => toggleNotApplicable('revenue_not_applicable', 'revenues', event.target.checked, { financial_year: '', amount: '', description: '' })} /><span>Not applicable yet — no revenue generated.</span></label>
                  {!form.revenue_not_applicable && (
                    <div className="pitch-repeat-list">
                      {form.revenues.map((item, index) => (
                        <article className="pitch-repeat-card" key={'revenue-' + index}>
                          <div className="pitch-repeat-title"><strong>Revenue record {index + 1}</strong>{editing && form.revenues.length > 1 && <button className="company-remove-button" type="button" onClick={() => removeRow('revenues', index, { financial_year: '', amount: '', description: '' })}><Trash2 size={15} /> Remove</button>}</div>
                          <div className="pitch-fields-grid">
                            <div className="pitch-field"><label>Financial year <span className="required-star">*</span></label><input value={item.financial_year} onChange={(event) => updateRow('revenues', index, 'financial_year', event.target.value)} placeholder="2025–26" required /></div>
                            <div className="pitch-field"><label>Revenue (INR) <span className="required-star">*</span></label><input type="number" min="0" step="0.01" value={item.amount} onChange={(event) => updateRow('revenues', index, 'amount', event.target.value)} required /></div>
                            <div className="pitch-field pitch-field-full"><label>Brief details <span className="required-star">*</span></label><input value={item.description} onChange={(event) => updateRow('revenues', index, 'description', event.target.value)} required /></div>
                          </div>
                        </article>
                      ))}
                      <div className="pitch-revenue-chart">
                        <div className="pitch-revenue-chart-heading"><strong>Revenue overview</strong><small>Based on entered yearly revenue · INR</small></div>
                        {form.revenues.every((item) => item.amount === '') ? <p>Enter revenue figures to preview the chart.</p> : (
                          <div className="pitch-revenue-bars">
                            {form.revenues.filter((item) => item.financial_year && Number(item.amount) >= 0 && item.amount !== '').map((item, index) => {
                              const max = Math.max(...form.revenues.map((row) => Number(row.amount) || 0), 1)
                              return <div className="pitch-revenue-bar-item" key={'bar-' + index}><strong>{Number(item.amount).toLocaleString('en-IN')}</strong><span className="pitch-revenue-bar-track"><i style={{ height: Math.max(5, Number(item.amount) / max * 100) + '%' }} /></span><small>{item.financial_year}</small></div>
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </section>

                <section className="company-form-card">
                  <div className="pitch-section-heading">
                    <div className="company-form-title"><span className="company-section-icon"><Users size={18} /></span><div><h2>Current Investors</h2><p>List investors and their invested amounts.</p></div></div>
                    {!form.investors_not_applicable && editing && <button className="company-add-button" type="button" onClick={() => addRow('investors', { name: '', investor_type: '', invested_amount: '', investment_month: '', investment_year: '' })}><Plus size={16} /> Add Investor</button>}
                  </div>
                  <label className="pitch-na-toggle"><input type="checkbox" checked={form.investors_not_applicable} onChange={(event) => toggleNotApplicable('investors_not_applicable', 'investors', event.target.checked, { name: '', investor_type: '', invested_amount: '', investment_month: '', investment_year: '' })} /><span>Not applicable yet — no current investors.</span></label>
                  {!form.investors_not_applicable && (
                    <div className="pitch-repeat-list">
                      {form.investors.map((item, index) => (
                        <article className="pitch-repeat-card" key={'investor-' + index}>
                          <div className="pitch-repeat-title"><strong>Investor {index + 1}</strong>{editing && form.investors.length > 1 && <button className="company-remove-button" type="button" onClick={() => removeRow('investors', index, { name: '', investor_type: '', invested_amount: '', investment_month: '', investment_year: '' })}><Trash2 size={15} /> Remove</button>}</div>
                          <div className="pitch-fields-grid">
                            <div className="pitch-field"><label>Investor name <span className="required-star">*</span></label><input value={item.name} onChange={(event) => updateRow('investors', index, 'name', event.target.value)} required /></div>
                            <div className="pitch-field"><label>Type of investor <span className="required-star">*</span></label><select value={item.investor_type || ''} onChange={(event) => updateRow('investors', index, 'investor_type', event.target.value)} required><option value="">Select investor type</option>{['Angel Investor', 'Venture Capital', 'Corporate / Strategic', 'Impact Investor', 'Family Office', 'Government Scheme', 'Incubator / Accelerator', 'Bank / NBFC', 'Other'].map((type) => <option key={type} value={type}>{type}</option>)}</select></div>
                            <div className="pitch-field"><label>Invested amount (INR) <span className="required-star">*</span></label><input type="number" min="0.01" step="0.01" value={item.invested_amount} onChange={(event) => updateRow('investors', index, 'invested_amount', event.target.value)} required /></div>
                            <div className="pitch-field"><label>Investment month <span className="required-star">*</span></label><select value={item.investment_month || ''} onChange={(event) => updateRow('investors', index, 'investment_month', event.target.value)} required><option value="">Select month</option>{['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map((month, monthIndex) => <option key={monthIndex + 1} value={monthIndex + 1} disabled={Number(item.investment_year) === new Date().getFullYear() && monthIndex + 1 > new Date().getMonth() + 1}>{month}</option>)}</select></div>
                            <div className="pitch-field"><label>Investment year <span className="required-star">*</span></label><input type="number" min="1950" max={new Date().getFullYear()} value={item.investment_year} onChange={(event) => { const year = event.target.value; const currentYear = new Date().getFullYear(); if (year !== '' && Number(year) > currentYear) return; updateRow('investors', index, 'investment_year', year); if (Number(year) === currentYear && Number(item.investment_month) > new Date().getMonth() + 1) updateRow('investors', index, 'investment_month', '') }} onKeyDown={(event) => { if (['e', 'E', '+', '-'].includes(event.key)) event.preventDefault() }} required /></div>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                  <div className="pitch-fields-grid" style={{ marginTop: '18px' }}>
                    <div className="pitch-field">
                      <label>Equity Ratio (%)</label>
                      <input type="number" min="0" max="100" step="0.01" value={form.current_investor_equity_ratio} onChange={(event) => updateField('current_investor_equity_ratio', event.target.value)} />
                    </div>
                    <div className="pitch-field">
                      <label>Valuation (INR)</label>
                      <input type="number" min="0" step="0.01" value={form.current_investor_valuation} onChange={(event) => updateField('current_investor_valuation', event.target.value)} />
                    </div>
                    <div className="pitch-field">
                      <label>Equity Ready to Dilute (%)</label>
                      <input type="number" min="0" max="100" step="0.01" value={form.current_investor_equity_ready_to_dilute} onChange={(event) => updateField('current_investor_equity_ready_to_dilute', event.target.value)} />
                    </div>
                    <div className="pitch-field pitch-field-full">
                      <label>Fund Ask</label>
                      <textarea rows={3} value={form.current_investor_fund_ask} onChange={(event) => updateField('current_investor_fund_ask', event.target.value)} />
                    </div>
                  </div>
                </section>
                <section className="company-form-card">
                  <div className="pitch-section-heading">
                    <div className="company-form-title"><span className="company-section-icon"><TrendingUp size={18} /></span><div><h2>Revenue Growth</h2><p>Show how your startup's revenue has grown organically or with external funding. Add one or both growth scenarios.</p></div></div>
                    {!form.revenue_growth_not_applicable && editing && <button className="company-add-button" type="button" onClick={() => addRow('revenue_growth', { growth_model: '', revenue_before: '', revenue_after: '', comparison_period: '', growth_percentage: '', funding_received: '', explanation: '' })}><Plus size={16} /> Add Growth Record</button>}
                  </div>
                  <label className="pitch-na-toggle"><input type="checkbox" checked={form.revenue_growth_not_applicable} onChange={(event) => toggleNotApplicable('revenue_growth_not_applicable', 'revenue_growth', event.target.checked, { growth_model: '', revenue_before: '', revenue_after: '', comparison_period: '', growth_percentage: '', funding_received: '', explanation: '' })} /><span>Revenue growth details are not available yet.</span></label>
                  {!form.revenue_growth_not_applicable && <div className="pitch-repeat-list">
                    {form.revenue_growth.map((item, index) => <article className="pitch-repeat-card" key={'growth-' + index}>
                      <div className="pitch-repeat-title"><strong>Revenue growth record {index + 1}</strong>{editing && form.revenue_growth.length > 1 && <button className="company-remove-button" type="button" onClick={() => removeRow('revenue_growth', index, { growth_model: '', revenue_before: '', revenue_after: '', comparison_period: '', growth_percentage: '', funding_received: '', explanation: '' })}><Trash2 size={15} /> Remove</button>}</div>
                      <div className="pitch-fields-grid">
                        <div className="pitch-field"><label>Growth model <span className="required-star">*</span></label><select value={item.growth_model} onChange={(event) => updateRow('revenue_growth', index, 'growth_model', event.target.value)} required><option value="">Select growth model</option><option value="Without External Funding">Without External Funding (Organic Growth)</option><option value="With External Funding">With External Funding</option></select></div>
                        <div className="pitch-field"><label>{item.growth_model === 'With External Funding' ? 'Revenue before funding (INR)' : 'Starting revenue (INR)'} <span className="required-star">*</span></label><input type="number" min="0" step="0.01" value={item.revenue_before} onChange={(event) => updateRow('revenue_growth', index, 'revenue_before', event.target.value)} required /></div>
                        <div className="pitch-field"><label>{item.growth_model === 'With External Funding' ? 'Revenue after funding (INR)' : 'Current revenue (INR)'} <span className="required-star">*</span></label><input type="number" min="0" step="0.01" value={item.revenue_after} onChange={(event) => updateRow('revenue_growth', index, 'revenue_after', event.target.value)} required /></div>
                        <div className="pitch-field"><label>Comparison period <span className="required-star">*</span></label><input value={item.comparison_period} onChange={(event) => updateRow('revenue_growth', index, 'comparison_period', event.target.value)} placeholder="e.g. Apr 2025 – Mar 2026" required /></div>
                        <div className="pitch-field"><label>Revenue growth (%) <span className="required-star">*</span></label><input type="number" min="-100" step="0.01" value={item.growth_percentage} onChange={(event) => updateRow('revenue_growth', index, 'growth_percentage', event.target.value)} placeholder="Enter calculated growth percentage" required /></div>
                        {item.growth_model === 'With External Funding' && <div className="pitch-field"><label>Funding received (INR) <span className="required-star">*</span></label><input type="number" min="0.01" step="0.01" value={item.funding_received} onChange={(event) => updateRow('revenue_growth', index, 'funding_received', event.target.value)} required /></div>}
                        <div className="pitch-field pitch-field-full"><label>How was this growth achieved? <span className="required-star">*</span></label><textarea rows={3} value={item.explanation} onChange={(event) => updateRow('revenue_growth', index, 'explanation', event.target.value)} placeholder="Explain the factors behind revenue growth, such as customer acquisition, new markets, product improvements or use of funding." required /></div>
                      </div>
                    </article>)}
                  </div>}
                </section>
              </>
            )}

            {activeTab === 'investor-materials' && (
              <>
                <section className="company-form-card">
                  <div className="company-form-title">
                    <span className="company-section-icon"><Video size={18} /></span>
                    <div>
                      <h2>Investor Presentation Materials</h2>
                      <p>Share your pitch deck, company overview, team profile and short presentations with signed-in platform users.</p>
                    </div>
                  </div>
                  <div className="pitch-required-guidance">
                    <strong>Required:</strong> Upload at least one of your Investor Pitch Deck or Company One-Pager.
                    Team photos, pitch videos and product demo links are optional.
                  </div>
                  <div className="pitch-material-sharing-note">
                    <Users size={17} />
                    <span>Presentation materials are available to signed-in platform users.</span>
                  </div>
                  <div className="pitch-document-list">
                    {INVESTOR_MATERIAL_TYPES.map((material) => {
                      const existingFiles = form.documents.filter((item) => item.document_type === material.id)
                      const busy = Boolean(uploading[material.id])
                      const requiredMaterial = ['pitch_deck', 'company_one_pager'].includes(material.id)
                      return (
                        <article className="pitch-document-row" key={material.id}>
                          <div className="pitch-document-copy">
                            <strong>{material.label}{requiredMaterial && <span className="required-star"> *</span>}{!requiredMaterial && <span className="pitch-optional-label">Optional</span>}</strong>
                            <small>{material.hint}</small>
                            {existingFiles.map((file) => (
                              <span className="pitch-document-uploaded" key={file.document_id}>
                                <CheckCircle2 size={13} /> {file.original_filename || 'Uploaded'}
                                <button type="button" className="pitch-inline-link" onClick={() => openDocument(file.document_id, file.original_filename)}>View / Download</button>
                              </span>
                            ))}
                          </div>
                          <div className="pitch-document-actions">
                            <label className="pitch-upload-button">
                              {busy ? 'Uploading…' : existingFiles.length ? (material.multiple ? 'Add photos' : 'Replace file') : 'Upload'}
                              <input
                                type="file"
                                accept={material.accept}
                                multiple={Boolean(material.multiple)}
                                disabled={!editing || busy}
                                onChange={(event) => uploadDocument(material.id, material.multiple ? event.target.files : event.target.files?.[0])}
                              />
                            </label>
                          </div>
                        </article>
                      )
                    })}
                  </div>
                </section>

                <section className="company-form-card">
                  <div className="company-form-title">
                    <span className="company-section-icon"><Video size={18} /></span>
                    <div><h2>Company Pitch Videos</h2><p>Add video links hosted on YouTube, Vimeo or another accessible platform.</p></div>
                  </div>
                  <div className="pitch-fields-grid">
                    <div className="pitch-field pitch-field-full">
                      <label htmlFor="company-pitch-video">Company Pitch Video</label>
                      <input id="company-pitch-video" type="url" value={form.company_pitch_video_url} onChange={(event) => updateField('company_pitch_video_url', event.target.value)} placeholder="https://..." />
                      <small>Suggested duration: 8–10 minutes.</small>
                    </div>
                    <div className="pitch-field">
                      <label htmlFor="elevator-pitch-video">Elevator Pitch Video</label>
                      <input id="elevator-pitch-video" type="url" value={form.elevator_pitch_video_url} onChange={(event) => updateField('elevator_pitch_video_url', event.target.value)} placeholder="https://..." />
                      <small>Suggested duration: 2–5 minutes.</small>
                    </div>
                    <div className="pitch-field">
                      <label htmlFor="quick-pitch-video">30-Second Quick Pitch</label>
                      <input id="quick-pitch-video" type="url" value={form.quick_pitch_video_url} onChange={(event) => updateField('quick_pitch_video_url', event.target.value)} placeholder="https://..." />
                      <small>Suggested duration: approximately 30 seconds.</small>
                    </div>
                    <div className="pitch-field pitch-field-full">
                      <label htmlFor="team-profile-video">Team Profile Video</label>
                      <input id="team-profile-video" type="url" value={form.team_profile_video_url} onChange={(event) => updateField('team_profile_video_url', event.target.value)} placeholder="https://..." />
                    </div>
                  </div>
                </section>

                <section className="company-form-card">
                  <div className="company-form-title">
                    <span className="company-section-icon"><Image size={18} /></span>
                    <div><h2>Product Demonstration</h2><p>Show investors what your product does and how they can experience it.</p></div>
                  </div>
                  <div className="pitch-fields-grid">
                    <div className="pitch-field">
                      <label htmlFor="pitch-product-name">Product name</label>
                      <input id="pitch-product-name" value={form.product_name} onChange={(event) => updateField('product_name', event.target.value)} />
                    </div>
                    <div className="pitch-field">
                      <label htmlFor="pitch-product-demo-url">Product / live demo link</label>
                      <input id="pitch-product-demo-url" type="url" value={form.product_demo_url} onChange={(event) => updateField('product_demo_url', event.target.value)} placeholder="https://..." />
                    </div>
                    <div className="pitch-field pitch-field-full">
                      <label htmlFor="pitch-product-description">Product description</label>
                      <textarea id="pitch-product-description" value={form.product_description} onChange={(event) => updateField('product_description', event.target.value)} rows={3} placeholder="Explain what the product does and how it is used." />
                    </div>
                    <div className="pitch-field pitch-field-full">
                      <label htmlFor="pitch-product-demo-video">Product demonstration video</label>
                      <input id="pitch-product-demo-video" type="url" value={form.product_demo_video_url} onChange={(event) => updateField('product_demo_video_url', event.target.value)} placeholder="https://..." />
                    </div>
                  </div>
                </section>

                <section className="company-form-card">
                  <div className="company-form-title">
                    <span className="company-section-icon"><Users size={18} /></span>
                    <div><h2>Published Investor Materials</h2><p>Browse presentation materials shared by startups on this platform.</p></div>
                  </div>
                  {showcase.length ? (
                    <div className="pitch-showcase-list">
                      {showcase.map((startup) => (
                        <article className="pitch-showcase-card" key={startup.startup_profile_id}>
                          <strong>{startup.startup_name}</strong>
                          {startup.links?.product_name && <span>{startup.links.product_name}</span>}
                          {startup.links?.product_description && <p>{startup.links.product_description}</p>}
                          <div className="pitch-showcase-links">
                            {Object.entries(startup.links || {}).filter(([key]) => key.toLowerCase().includes('url')).map(([key, url]) => (
                              <a href={url} target="_blank" rel="noreferrer" key={key}>{key.replaceAll('_', ' ')}</a>
                            ))}
                            {(startup.documents || []).map((documentItem) => (
                              <button type="button" key={documentItem.document_id} onClick={() => openDocument(documentItem.document_id, documentItem.original_filename)}>
                                {documentItem.display_name} · Download
                              </button>
                            ))}
                          </div>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <p className="pitch-empty-showcase">No investor presentation materials have been shared yet.</p>
                  )}
                </section>
              </>
            )}

            {activeTab === 'fundraising' && (
              <>
                <section className="company-form-card">
                  <div className="company-form-title">
                    <span className="company-section-icon"><Wallet size={18} /></span>
                    <div><h2>Funding Ask & Investment Details <span className="pitch-required-inline">Required</span></h2><p>Complete the funding details or select that your startup is not raising funds at present.</p></div>
                  </div>
                  <div className="pitch-field pitch-field-full pitch-funding-video">
                    <label htmlFor="fundraising-video-url">Funding Ask & Equity Video</label>
                    <input id="fundraising-video-url" type="url" value={form.fundraising_video_url} onChange={(event) => updateField('fundraising_video_url', event.target.value)} placeholder="https://..." />
                    <small>Optional video explaining the funding request, valuation and proposed equity.</small>
                  </div>
                  <label className="pitch-na-toggle">
                    <input
                      type="checkbox"
                      checked={form.funding_not_applicable}
                      onChange={(event) => setForm((current) => ({
                        ...current,
                        funding_not_applicable: event.target.checked,
                        ...(event.target.checked ? {
                          funding_stage: '',
                          funding_amount: '',
                          company_valuation: '',
                          equity_offered_percent: '',
                          funding_timeline: '',
                          investment_types: [],
                          investor_types: [],
                          fund_utilisation: [],
                        } : {
                          fund_utilisation: current.fund_utilisation.length ? current.fund_utilisation : [{ category: '', percentage: '', details: '' }],
                        }),
                      }))}
                    />
                    <span>We are not raising funds at present.</span>
                  </label>

                  {!form.funding_not_applicable && (
                    <>
                      <div className="pitch-fields-grid">
                        <div className="pitch-field">
                          <label htmlFor="funding-stage">Funding stage <span className="required-star">*</span></label>
                          <select id="funding-stage" value={form.funding_stage} onChange={(event) => updateField('funding_stage', event.target.value)} required>
                            <option value="">Select funding stage</option>
                            <option value="Pre-Seed">Pre-Seed</option>
                            <option value="Seed">Seed</option>
                            <option value="Series A">Series A</option>
                            <option value="Series B or later">Series B or later</option>
                            <option value="Bridge">Bridge</option>
                            <option value="Grant / Scheme">Grant / Scheme</option>
                            <option value="Other">Other</option>
                          </select>
                        </div>
                        <div className="pitch-field">
                          <label htmlFor="funding-amount">Funding ask (INR) <span className="required-star">*</span></label>
                          <input id="funding-amount" type="number" min="1" step="1000" value={form.funding_amount} onChange={(event) => updateField('funding_amount', event.target.value)} required />
                        </div>
                        <div className="pitch-field">
                          <label htmlFor="company-valuation">Company valuation (INR) <span className="required-star">*</span></label>
                          <input id="company-valuation" type="number" min="1" step="1000" value={form.company_valuation} onChange={(event) => updateField('company_valuation', event.target.value)} required />
                        </div>
                        <div className="pitch-field">
                          <label htmlFor="equity-offered">Proposed equity offered (%) <span className="required-star">*</span></label>
                          <input id="equity-offered" type="number" min="0" max="100" step="0.01" value={form.equity_offered_percent} onChange={(event) => updateField('equity_offered_percent', event.target.value)} required />
                        </div>
                        <div className="pitch-field">
                          <label htmlFor="funding-timeline">Expected funding timeline <span className="required-star">*</span></label>
                          <input id="funding-timeline" value={form.funding_timeline} onChange={(event) => updateField('funding_timeline', event.target.value)} placeholder="e.g. Within 6 months" required />
                        </div>
                      </div>

                      <div className="pitch-investment-types">
                        <strong>Investment type(s) <span className="required-star">*</span></strong>
                        <div className="pitch-investment-options">
                          {['Equity', 'Debt', 'Convertible', 'Grant', 'Other'].map((type) => (
                            <label key={type}>
                              <input type="checkbox" checked={form.investment_types.includes(type)} onChange={(event) => toggleInvestmentType(type, event.target.checked)} />
                              <span>{type}</span>
                            </label>
                          ))}
                        </div>
                      </div>

                      <div className="pitch-investment-types">
                        <strong>Target investor type(s) <span className="required-star">*</span></strong>
                        <div className="pitch-investment-options">
                          {[
                            'Angel Investor',
                            'Venture Capital',
                            'Corporate / Strategic',
                            'Impact Investor',
                            'Family Office',
                            'Government Scheme',
                            'Incubator / Accelerator',
                            'Bank / NBFC',
                          ].map((type) => (
                            <label key={type}>
                              <input type="checkbox" checked={form.investor_types.includes(type)} onChange={(event) => toggleInvestorType(type, event.target.checked)} />
                              <span>{type}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </section>

                {!form.funding_not_applicable && (
                  <section className="company-form-card">
                    <div className="pitch-section-heading">
                      <div className="company-form-title">
                        <span className="company-section-icon"><TrendingUp size={18} /></span>
                        <div><h2>Fund Utilisation</h2><p>Allocate the requested funds across your planned business activities. Percentages must total 100%.</p></div>
                      </div>
                      <button className="company-add-button" type="button" onClick={() => addRow('fund_utilisation', { category: '', percentage: '', details: '' })}><Plus size={16} /> Add Allocation</button>
                    </div>
                    <div className="pitch-repeat-list">
                      {form.fund_utilisation.map((item, index) => (
                        <article className="pitch-repeat-card" key={'fund-use-' + index}>
                          <div className="pitch-repeat-title">
                            <strong>Allocation {index + 1}</strong>
                            {form.fund_utilisation.length > 1 && <button className="company-remove-button" type="button" onClick={() => removeRow('fund_utilisation', index, { category: '', percentage: '', details: '' })}><Trash2 size={15} /> Remove</button>}
                          </div>
                          <div className="pitch-fields-grid">
                            <div className="pitch-field">
                              <label>Expense category <span className="required-star">*</span></label>
                              <input value={item.category} onChange={(event) => updateRow('fund_utilisation', index, 'category', event.target.value)} placeholder="e.g. Product development" required />
                            </div>
                            <div className="pitch-field">
                              <label>Allocation (%) <span className="required-star">*</span></label>
                              <input type="number" min="0.01" max="100" step="0.01" value={item.percentage} onChange={(event) => updateRow('fund_utilisation', index, 'percentage', event.target.value)} required />
                              <small>Estimated amount: ₹{(Number(form.funding_amount || 0) * Number(item.percentage || 0) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}</small>
                            </div>
                            <div className="pitch-field pitch-field-full">
                              <label>How will this allocation be used? <span className="required-star">*</span></label>
                              <textarea value={item.details} onChange={(event) => updateRow('fund_utilisation', index, 'details', event.target.value)} rows={2} required />
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                    <div className="pitch-fund-total">
                      <span>Total allocated</span>
                      <strong>{form.fund_utilisation.reduce((total, item) => total + Number(item.percentage || 0), 0).toFixed(2)}%</strong>
                    </div>
                    <div className="pitch-fund-allocation-bar" aria-label="Fund utilisation allocation">
                      {form.fund_utilisation.map((item, index) => (
                        <span
                          key={'fund-bar-' + index}
                          style={{ width: Number(item.percentage || 0) + '%' }}
                          title={(item.category || 'Allocation') + ': ' + Number(item.percentage || 0) + '%'}
                        />
                      ))}
                    </div>
                    <div className="pitch-fund-allocation-legend">
                      {form.fund_utilisation.map((item, index) => (
                        <span key={'fund-legend-' + index}>
                          <i className={'fund-legend-dot fund-legend-' + (index % 6)} />
                          {item.category || 'Allocation'} · {Number(item.percentage || 0)}%
                        </span>
                      ))}
                    </div>
                  </section>
                )}
              </>
            )}

            {activeTab === 'business-canvas' && (
              <section className="company-form-card" id="startup-business-canvas-print">
                <div className="pitch-section-heading">
                  <div className="company-form-title">
                    <span className="company-section-icon"><PanelsTopLeft size={18} /></span>
                    <div><h2>Business Model Canvas <span className="pitch-required-inline">Required</span></h2><p>All nine building blocks are compulsory. Enter one item per line; add more lines for additional points.</p></div>
                  </div>
                  <button type="button" className="pitch-canvas-print-button" onClick={() => window.print()}>Print / Save as PDF</button>
                </div>
                <div className="pitch-business-canvas-grid">
                  {BUSINESS_CANVAS_BLOCKS.map((block, index) => (
                    <article className="pitch-canvas-block" key={block.id}>
                      <div className="pitch-canvas-block-heading">
                        <span>{String(index + 1).padStart(2, '0')}</span>
                        <strong>{block.title}</strong>
                      </div>
                      <p>{block.hint}</p>
                      <textarea
                        value={form.business_model_canvas[block.id] || ''}
                        onChange={(event) => updateCanvasBlock(block.id, event.target.value)}
                        rows={5}
                        placeholder="Enter one point per line…"
                        required
                      />
                    </article>
                  ))}
                </div>
                <p className="pitch-canvas-footnote">Your completed canvas is saved with your Startup Pitch and can be printed or saved as a PDF from your browser.</p>
              </section>
            )}

            {activeTab === 'documents' && (
              <section className="company-form-card">
                <div className="company-form-title">
                  <span className="company-section-icon"><FileLock2 size={18} /></span>
                  <div><h2>Documents & Verification <span className="pitch-required-inline">Required</span></h2><p>For every document below, upload the file or explicitly mark it Not applicable.</p></div>
                </div>
                <div className="pitch-document-list">
                  {DOCUMENT_TYPES.map((document) => {
                    const existing = form.documents.find((item) => item.document_type === document.id)
                    const notApplicable = form.documents_not_applicable.includes(document.id)
                    const busy = Boolean(uploading[document.id])
                    return (
                      <article className="pitch-document-row" key={document.id}>
                        <div className="pitch-document-copy">
                          <strong>{document.label} <span className="required-star">*</span></strong>
                          <small>{document.hint}</small>
                          {existing && <span className="pitch-document-uploaded"><CheckCircle2 size={13} /> {existing.original_filename || 'Uploaded'}</span>}
                        </div>
                        <div className="pitch-document-actions">
                          {existing && (
                            <span
                              role="button"
                              tabIndex={0}
                              className="pitch-document-view"
                              onClick={() => openDocument(existing.document_id, existing.original_filename)}
                              onKeyDown={(event) => {
                                if (event.key === 'Enter' || event.key === ' ') {
                                  event.preventDefault()
                                  openDocument(existing.document_id, existing.original_filename)
                                }
                              }}
                            >View file</span>
                          )}
                          <label className="pitch-upload-button">
                            {busy ? 'Uploading…' : existing ? 'Replace file' : 'Upload file'}
                            <input type="file" accept={document.id === 'company_logo' ? 'image/png' : '.pdf,.png,.jpg,.jpeg'} disabled={!editing || busy} onChange={(event) => uploadDocument(document.id, event.target.files?.[0])} />
                          </label>
                          <label className="pitch-na-checkbox"><input type="checkbox" checked={notApplicable} disabled={!editing || Boolean(existing)} onChange={(event) => toggleDocumentNotApplicable(document.id, event.target.checked)} /> Not applicable</label>
                        </div>
                        {notApplicable && <span className="pitch-document-na-note">Marked as not applicable for this startup.</span>}
                      </article>
                    )
                  })}
                </div>
              </section>
            )}
          </fieldset>

          <div className="startup-pitch-bottom-nav">
            <button type="button" className="company-cancel-button" disabled={activeIndex === 0} onClick={() => setActiveTab(visiblePitchTabs[Math.max(0, activeIndex - 1)].id)}>
              <ArrowLeft size={16} /> Previous
            </button>
            <span>Section {activeIndex + 1} of {visiblePitchTabs.length}</span>
            <div className="startup-pitch-save-actions">
              {pitchCompleted && editing && <button type="button" className="company-cancel-button" onClick={handleCancel} disabled={saving}><X size={16} /> Cancel</button>}
              {editing ? (
                <button className="button-primary company-save-button" type="submit" disabled={saving || Object.values(uploading).some(Boolean)}><Save size={17} /> {saving ? (isUpdating ? 'Updating section…' : 'Saving section…') : (isUpdating ? 'Update Section' : 'Save Section')}</button>
              ) : null}
              {activeIndex < visiblePitchTabs.length - 1 && <button type="button" className="button-primary pitch-next-button" onClick={() => setActiveTab(visiblePitchTabs[activeIndex + 1].id)}>Next <ArrowRight size={16} /></button>}
            </div>
          </div>
        </form>
      )}

      {error && !loadFailed && <div className="form-alert company-feedback" role="alert">{error}</div>}
      {success && <div className="success-alert company-feedback" role="status"><CheckCircle2 size={17} /> {success}</div>}
    </main>
  )
}
