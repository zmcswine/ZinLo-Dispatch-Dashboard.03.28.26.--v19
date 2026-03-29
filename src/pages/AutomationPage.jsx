import { useEffect, useState } from 'react'
import { addDoc, getDocs, orderBy, query, serverTimestamp } from 'firebase/firestore'
import Layout from '../components/Layout'
import { firebaseEnabled } from '../firebase'
import { useAuth } from '../AuthContext'
import { companyAutomationCol } from '../companyPaths'

const demoRules = [
  { id: 'r1', name: 'Auto assign closest available driver', trigger: 'New load created', action: 'Suggest best driver by equipment and availability', status: 'Active' },
  { id: 'r2', name: 'Late ETA alert', trigger: 'ETA slips 30+ minutes', action: 'Notify dispatcher and customer', status: 'Active' },
  { id: 'r3', name: 'Delivered to invoice', trigger: 'Load marked delivered', action: 'Create invoice-ready record', status: 'Draft' },
]

export default function AutomationPage() {
  const { company, user } = useAuth()
  const [rules, setRules] = useState(demoRules)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  async function loadRules() {
    if (!firebaseEnabled || !company?.id) return
    try {
      const snap = await getDocs(query(companyAutomationCol(company.id), orderBy('name')))
      const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
      if (rows.length) setRules(rows)
    } catch (e) { console.error(e) }
  }
  useEffect(() => { loadRules() }, [company?.id])

  async function seedRules() {
    setSaving(true); setMessage('')
    try {
      if (firebaseEnabled && company?.id) {
        for (const rule of demoRules) {
          await addDoc(companyAutomationCol(company.id), { ...rule, createdAt: serverTimestamp(), updatedAt: serverTimestamp(), updatedBy: user?.uid || null })
        }
      }
      setRules(demoRules)
      setMessage('Automation starter rules loaded.')
    } catch (e) { console.error(e); setMessage('Could not save rules right now.') }
    finally { setSaving(false) }
  }

  return <Layout>
    <div className="page-header"><div><h1>Dispatch Automation</h1><p className="muted">Phase 3 automation center for smart assignment, customer alerts, and invoice-ready workflow triggers.</p></div><button className="primary-btn compact" onClick={seedRules} disabled={saving}>{saving ? 'Loading…' : 'Load Starter Rules'}</button></div>
    {message && <div className="card top-space-sm"><p className="no-margin">{message}</p></div>}
    <div className="card-grid top-space">
      <div className="card"><h3>Automation Value</h3><p className="muted">Reduces manual work, speeds up dispatch decisions, and standardizes follow-up tasks across every load.</p></div>
      <div className="card"><h3>Included Use Cases</h3><ul className="feature-list top-space-sm"><li>Auto assign recommendations</li><li>Check call reminders</li><li>Delay alerts to ops</li><li>Delivered-to-invoice workflow</li></ul></div>
      <div className="card"><h3>Future Expansion</h3><ul className="feature-list top-space-sm"><li>GPS geofence triggers</li><li>SMS and email automation</li><li>Permit compliance triggers</li><li>Maintenance scheduling</li></ul></div>
    </div>
    <div className="table-card top-space">
      <h3>Automation Rules</h3>
      <div className="table-wrap"><table><thead><tr><th>Rule</th><th>Trigger</th><th>Action</th><th>Status</th></tr></thead><tbody>{rules.map((r) => <tr key={r.id}><td>{r.name}</td><td>{r.trigger}</td><td>{r.action}</td><td><span className={`status ${String(r.status || '').toLowerCase()}`}>{r.status}</span></td></tr>)}</tbody></table></div>
    </div>
  </Layout>
}
