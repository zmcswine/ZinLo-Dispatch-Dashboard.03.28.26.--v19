import { useState } from 'react'
import { serverTimestamp, setDoc } from 'firebase/firestore'
import Layout from '../components/Layout'
import { useAuth } from '../AuthContext'
import { companyDoc } from '../companyPaths'
import { firebaseEnabled } from '../firebase'

export default function CompanyPage() {
  const { company, user } = useAuth()
  const [form, setForm] = useState({
    name: company?.name || '',
    billingEmail: company?.billingEmail || '',
    mcNumber: company?.mcNumber || '',
    dotNumber: company?.dotNumber || '',
    supportPhone: company?.supportPhone || '',
  })
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }))

  async function handleSave(e) {
    e.preventDefault()
    setSaving(true)
    setMessage('')
    try {
      if (firebaseEnabled && company?.id) {
        await setDoc(companyDoc(company.id), {
          ...form,
          updatedAt: serverTimestamp(),
          updatedBy: user?.uid || null,
        }, { merge: true })
      }
      setMessage('Company profile saved.')
    } catch (error) {
      console.error(error)
      setMessage('Could not save company profile.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Layout>
      <div className="page-header">
        <div>
          <h1>Company Settings</h1>
          <p className="muted">Manage your client-facing workspace identity, billing contact, and carrier profile settings.</p>
        </div>
      </div>

      <div className="card-grid two-col top-space">
        <div className="card">
          <h3>Workspace Profile</h3>
          <form className="form-grid top-space-sm" onSubmit={handleSave}>
            <label><span>Company Name</span><input value={form.name} onChange={(e) => setField('name', e.target.value)} /></label>
            <label><span>Billing Email</span><input value={form.billingEmail} onChange={(e) => setField('billingEmail', e.target.value)} /></label>
            <label><span>MC Number</span><input value={form.mcNumber} onChange={(e) => setField('mcNumber', e.target.value)} /></label>
            <label><span>DOT Number</span><input value={form.dotNumber} onChange={(e) => setField('dotNumber', e.target.value)} /></label>
            <label><span>Support Phone</span><input value={form.supportPhone} onChange={(e) => setField('supportPhone', e.target.value)} /></label>
            <button className="primary-btn" disabled={saving}>{saving ? 'Saving…' : 'Save Company Settings'}</button>
            {message && <p className="muted no-margin">{message}</p>}
          </form>
        </div>

        <div className="card">
          <h3>Workspace Snapshot</h3>
          <div className="mini-grid top-space-sm">
            <div><span className="label">Company ID</span><strong>{company?.id || 'demo'}</strong></div>
            <div><span className="label">Plan</span><strong>{(company?.plan || 'starter').toUpperCase()}</strong></div>
            <div><span className="label">Status</span><strong>{company?.subscriptionStatus || 'trialing'}</strong></div>
            <div><span className="label">Seats</span><strong>{company?.seatsIncluded || 3}</strong></div>
          </div>
          <div className="top-space">
            <span className="label">Phase 2 Value</span>
            <p className="muted no-margin">This page makes each customer account feel like its own branded SaaS workspace instead of a single shared dispatch board.</p>
          </div>
        </div>
      </div>
    </Layout>
  )
}
