import { useEffect, useMemo, useState } from 'react'
import { collection, deleteDoc, doc, getDocs, query, serverTimestamp, setDoc, updateDoc, where } from 'firebase/firestore'
import Layout from '../components/Layout'
import { db, firebaseEnabled } from '../firebase'
import { useAuth } from '../AuthContext'

const ROLE_OPTIONS = ['admin', 'dispatcher', 'driver']
const ACCESS_BY_ROLE = {
  admin: 'Full access',
  dispatcher: 'Dispatch + driver view',
  driver: 'Driver view only',
}

const defaultForm = {
  uid: '',
  name: '',
  email: '',
  role: 'dispatcher',
  truckNumber: '',
  trailerType: '',
  driverStatus: '',
}

export default function AdminPage() {
  const { user, company } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [creating, setCreating] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [form, setForm] = useState(defaultForm)

  async function loadUsers() {
    if (!firebaseEnabled || !company?.id) {
      setUsers([
        { id: 'demo-admin', name: 'Demo Admin', email: 'demo@zinfinite.local', role: 'admin', companyId: 'org_demo-admin' },
        { id: 'demo-dispatch', name: 'Demo Dispatcher', email: 'dispatch@zinfinite.local', role: 'dispatcher', companyId: 'org_demo-admin' },
        { id: 'demo-driver', name: 'Demo Driver', email: 'driver@zinfinite.local', role: 'driver', companyId: 'org_demo-admin', truckNumber: 'T001', trailerType: '40FT Flatbed', driverStatus: 'Available' },
      ])
      setLoading(false)
      return
    }
    try {
      setLoading(true)
      setError('')
      const q = query(collection(db, 'users'), where('companyId', '==', company.id))
      const snap = await getDocs(q)
      const rows = snap.docs.map((item) => ({ id: item.id, ...item.data() })).sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')))
      setUsers(rows)
    } catch (err) {
      console.error(err)
      setError('Could not load company users from Firestore.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadUsers()
  }, [company?.id])

  function setField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  async function handleRoleChange(targetUserId, nextRole) {
    try {
      setSavingId(targetUserId)
      setError('')
      setMessage('')

      if (!firebaseEnabled) {
        setUsers((prev) => prev.map((item) => item.id === targetUserId ? { ...item, role: nextRole } : item))
        setMessage(`Updated demo user role to ${nextRole}.`)
        return
      }

      const ref = doc(db, 'users', targetUserId)
      await updateDoc(ref, {
        role: nextRole,
        updatedAt: serverTimestamp(),
        updatedBy: user?.uid || null,
      })

      setUsers((prev) => prev.map((item) => item.id === targetUserId ? { ...item, role: nextRole } : item))
      setMessage(`Updated user role to ${nextRole}.`)
    } catch (err) {
      console.error(err)
      setError('Role update failed. Confirm this signed-in user is an admin and your Firestore rules allow admin writes.')
    } finally {
      setSavingId(null)
    }
  }

  async function handleCreateProfile(e) {
    e.preventDefault()
    setError('')
    setMessage('')

    if (!form.uid.trim() || !form.name.trim() || !form.email.trim()) {
      setError('Please add UID, name, and email.')
      return
    }

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      role: form.role,
      companyId: company?.id || 'org_demo-admin',
      companyName: company?.name || 'Zinfinite Logistics Demo',
      truckNumber: form.truckNumber.trim(),
      trailerType: form.trailerType.trim(),
      driverStatus: form.driverStatus.trim(),
      createdAt: firebaseEnabled ? serverTimestamp() : new Date().toISOString(),
      updatedAt: firebaseEnabled ? serverTimestamp() : new Date().toISOString(),
      updatedBy: user?.uid || 'demo-admin',
    }

    try {
      setCreating(true)

      if (!firebaseEnabled) {
        const demoRow = { id: form.uid.trim(), ...payload }
        setUsers((prev) => [demoRow, ...prev])
        setMessage('Created demo user profile.')
      } else {
        await setDoc(doc(db, 'users', form.uid.trim()), payload, { merge: true })
        setUsers((prev) => [{ id: form.uid.trim(), ...payload }, ...prev.filter((item) => item.id !== form.uid.trim())])
        setMessage('User profile saved to Firestore.')
      }

      setForm(defaultForm)
    } catch (err) {
      console.error(err)
      setError('Could not save the user profile. Confirm Firestore rules allow admin writes.')
    } finally {
      setCreating(false)
    }
  }

  async function handleDeleteProfile(targetUserId) {
    try {
      setDeletingId(targetUserId)
      setError('')
      setMessage('')

      if (!firebaseEnabled) {
        setUsers((prev) => prev.filter((item) => item.id !== targetUserId))
        setMessage('Deleted demo user profile.')
        return
      }

      await deleteDoc(doc(db, 'users', targetUserId))
      setUsers((prev) => prev.filter((item) => item.id !== targetUserId))
      setMessage('Deleted Firestore user profile.')
    } catch (err) {
      console.error(err)
      setError('Could not delete the user profile. Confirm Firestore rules allow admin deletes.')
    } finally {
      setDeletingId(null)
    }
  }

  const counts = useMemo(() => ({
    admin: users.filter((u) => u.role === 'admin').length,
    dispatcher: users.filter((u) => u.role === 'dispatcher').length,
    driver: users.filter((u) => u.role === 'driver').length,
  }), [users])

  return (
    <Layout>
      <div className="page-header">
        <div>
          <h1>Admin Panel</h1>
          <p className="muted">Manage user profiles, roles, and company workspace access directly inside the app.</p>
        </div>
        <button className="ghost-btn compact" onClick={loadUsers}>Refresh Users</button>
      </div>

      <div className="card info-card top-space-sm">
        <strong>{firebaseEnabled ? 'Live Firestore mode' : 'Demo mode'}</strong>
        <p className="muted no-margin">
          Workspace: <strong>{company?.name || 'Demo Workspace'}</strong>. This page manages users assigned to the current company tenant.
        </p>
      </div>

      <div className="card-grid top-space">
        <div className="card">
          <h3>Admins</h3>
          <p className="metric-number">{counts.admin}</p>
          <p className="muted">Full platform access</p>
        </div>
        <div className="card">
          <h3>Dispatchers</h3>
          <p className="metric-number">{counts.dispatcher}</p>
          <p className="muted">Dispatch board, finance, documents, and drivers</p>
        </div>
        <div className="card">
          <h3>Drivers</h3>
          <p className="metric-number">{counts.driver}</p>
          <p className="muted">Driver view and assigned workflow</p>
        </div>
      </div>

      <div className="card-grid two-col top-space">
        <div className="card">
          <h3>Create or Update User Profile</h3>
          <form className="form-grid top-space-sm" onSubmit={handleCreateProfile}>
            <label><span>User UID</span><input value={form.uid} onChange={(e) => setField('uid', e.target.value)} placeholder="Paste Firebase Auth UID here" /></label>
            <label><span>Name</span><input value={form.name} onChange={(e) => setField('name', e.target.value)} /></label>
            <label><span>Email</span><input value={form.email} onChange={(e) => setField('email', e.target.value)} /></label>
            <label>
              <span>Role</span>
              <select value={form.role} onChange={(e) => setField('role', e.target.value)}>
                {ROLE_OPTIONS.map((role) => <option key={role} value={role}>{role}</option>)}
              </select>
            </label>
            <label><span>Truck Number</span><input value={form.truckNumber} onChange={(e) => setField('truckNumber', e.target.value)} placeholder="Driver-only field" /></label>
            <label><span>Trailer Type</span><input value={form.trailerType} onChange={(e) => setField('trailerType', e.target.value)} placeholder="Driver-only field" /></label>
            <label><span>Driver Status</span><input value={form.driverStatus} onChange={(e) => setField('driverStatus', e.target.value)} placeholder="Available / Running / Off Duty" /></label>

            {error && <div className="error">{error}</div>}
            {message && <div className="muted">{message}</div>}
            <button type="submit" className="primary-btn" disabled={creating}>{creating ? 'Saving...' : 'Save User Profile'}</button>
          </form>
        </div>

        <div className="card">
          <h3>Role Access Map</h3>
          <div className="contacts-list top-space-sm">
            {ROLE_OPTIONS.map((role) => (
              <div key={role} className="contact-card">
                <div className="contact-card-top">
                  <div>
                    <h3>{role}</h3>
                    <p className="muted">{ACCESS_BY_ROLE[role]}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="top-space">
            <span className="label">Important</span>
            <p className="muted">
              To sign a person in, the user must also exist in Firebase Authentication. This admin page manages the matching Firestore profile document used for roles and workspace membership.
            </p>
          </div>
        </div>
      </div>

      <div className="table-card top-space">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>UID</th>
              <th>Role</th>
              <th>Truck</th>
              <th>Trailer</th>
              <th>Status</th>
              <th>Access</th>
              <th>Delete</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="9">Loading users...</td></tr>
            ) : users.length ? users.map((item) => (
              <tr key={item.id}>
                <td>{item.name || '—'}</td>
                <td>{item.email || '—'}</td>
                <td>{item.id}</td>
                <td>
                  <select value={item.role || 'driver'} onChange={(e) => handleRoleChange(item.id, e.target.value)} disabled={savingId === item.id}>
                    {ROLE_OPTIONS.map((role) => <option key={role} value={role}>{role}</option>)}
                  </select>
                </td>
                <td>{item.truckNumber || '—'}</td>
                <td>{item.trailerType || '—'}</td>
                <td>{item.driverStatus || '—'}</td>
                <td>{ACCESS_BY_ROLE[item.role] || 'Custom'}</td>
                <td>
                  <button className="ghost-btn compact" onClick={() => handleDeleteProfile(item.id)} disabled={deletingId === item.id}>
                    {deletingId === item.id ? 'Deleting...' : 'Delete'}
                  </button>
                </td>
              </tr>
            )) : (
              <tr><td colSpan="9">No users found for this workspace.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </Layout>
  )
}
