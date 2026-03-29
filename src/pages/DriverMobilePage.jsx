import { useEffect, useMemo, useState } from 'react'
import Layout from '../components/Layout'
import { useAuth } from '../AuthContext'
import { subscribeToLoads } from '../liveData'

function normalize(value = '') {
  return String(value || '').trim().toLowerCase()
}

const actions = [
  { label: 'Check In', value: 'Checked In' },
  { label: 'At Pickup', value: 'At Pickup' },
  { label: 'Loaded', value: 'In Transit' },
  { label: 'Delivered', value: 'Delivered' },
]

export default function DriverMobilePage() {
  const { profile, user } = useAuth()
  const [loads, setLoads] = useState([])
  useEffect(() => { const unsub = subscribeToLoads((items) => setLoads(items), () => {}); return () => unsub() }, [])

  const assigned = useMemo(() => {
    const keys = [normalize(profile?.name), normalize(profile?.email), normalize(user?.email)].filter(Boolean)
    const matches = loads.filter((item) => keys.includes(normalize(item.driver)))
    return (matches.length ? matches : loads).slice(0, 3)
  }, [loads, profile, user])

  return <Layout>
    <div className="page-header"><div><h1>Driver Mobile App</h1><p className="muted">Mobile-first workflow for drivers to view load details, update trip status, upload proof, and contact dispatch.</p></div></div>
    <div className="card-grid top-space-sm">
      <div className="card"><h3>Assigned Loads</h3><p className="metric-number">{assigned.length}</p><p className="muted">Live from the dispatch board</p></div>
      <div className="card"><h3>Driver</h3><p>{profile?.name || profile?.email || 'Driver User'}</p><p className="muted">Truck {profile?.truckNumber || 'T001'} · {profile?.trailerType || '40FT Flatbed'}</p></div>
      <div className="card"><h3>Key Benefit</h3><p className="muted">Fewer calls, faster updates, and a clear next action from a phone-friendly screen.</p></div>
    </div>
    <div className="card-grid two-col top-space">
      <div className="card">
        <h3>Mobile Workflow Included</h3>
        <ul className="feature-list top-space-sm">
          <li>Assigned load cards</li><li>One-tap trip status updates</li><li>POD upload flow placeholder</li><li>Dispatch contact shortcuts</li><li>ETA and stop instructions</li><li>Future push notification hooks</li>
        </ul>
      </div>
      <div className="card">
        <h3>Why Drivers Use It</h3>
        <ul className="feature-list top-space-sm">
          <li>Reduces confusion at pickup and delivery</li><li>Keeps directions and notes in one place</li><li>Makes status reporting quick from the road</li><li>Improves on-time performance</li>
        </ul>
      </div>
    </div>
    <div className="card-grid top-space">
      {assigned.map((item) => <div className="card" key={item.firestoreId || item.id}>
        <div className="section-title-row"><div><h3>Load {item.id}</h3><p className="muted no-margin">{item.pickup} → {item.delivery}</p></div><span className={`status ${String(item.status || '').toLowerCase().replace(/\s+/g, '-')}`}>{item.status}</span></div>
        <div className="mini-grid top-space-sm">
          <div><span className="label">Pickup</span><strong>{item.pickupDate || 'Today'}</strong></div>
          <div><span className="label">Delivery</span><strong>{item.deliveryDate || 'Tomorrow'}</strong></div>
          <div><span className="label">Dispatcher</span><strong>Dispatch Desk</strong></div>
          <div><span className="label">Contact</span><strong>(404) 330-9055</strong></div>
        </div>
        <div className="top-space-sm feature-chips">{actions.map((a) => <span className="chip" key={a.label}>{a.label}</span>)}</div>
      </div>)}
    </div>
  </Layout>
}
