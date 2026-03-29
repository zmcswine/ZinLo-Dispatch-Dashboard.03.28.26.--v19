import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { onAuthStateChanged, signOut } from 'firebase/auth'
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import { auth, db, firebaseEnabled } from './firebase'
import { companyDoc, normalizeCompanyId } from './companyPaths'

const AuthContext = createContext(null)

const demoUser = { uid: 'demo-admin', email: 'demo@zinfinite.local' }
const demoCompany = {
  id: 'org_demo-admin',
  name: 'Zinfinite Logistics Demo',
  plan: 'pro',
  subscriptionStatus: 'trialing',
  seatsIncluded: 10,
}
const demoProfile = {
  name: 'Demo Admin',
  email: 'demo@zinfinite.local',
  role: 'admin',
  companyId: demoCompany.id,
}

function deriveDisplayName(user) {
  if (user?.displayName?.trim()) return user.displayName.trim()
  if (user?.email) return user.email.split('@')[0]
  return 'New User'
}

function defaultCompanyName(user) {
  const name = deriveDisplayName(user)
  return `${name} Logistics`
}

async function ensureCompanyProfile(firebaseUser) {
  const userRef = doc(db, 'users', firebaseUser.uid)
  const userSnap = await getDoc(userRef)
  const existing = userSnap.exists() ? userSnap.data() : {}
  const companyId = normalizeCompanyId(existing.companyId, firebaseUser.uid)

  const companyRef = companyDoc(companyId)
  const companySnap = await getDoc(companyRef)
  const companyPayload = {
    name: existing.companyName || companySnap.data()?.name || defaultCompanyName(firebaseUser),
    ownerUid: existing.ownerUid || firebaseUser.uid,
    plan: companySnap.data()?.plan || existing.plan || 'starter',
    subscriptionStatus: companySnap.data()?.subscriptionStatus || 'trialing',
    seatsIncluded: companySnap.data()?.seatsIncluded || 3,
    billingEmail: firebaseUser.email || existing.email || '',
    updatedAt: serverTimestamp(),
  }

  if (!companySnap.exists()) {
    await setDoc(companyRef, {
      ...companyPayload,
      createdAt: serverTimestamp(),
    }, { merge: true })
  } else {
    await setDoc(companyRef, companyPayload, { merge: true })
  }

  const profilePayload = {
    name: existing.name || deriveDisplayName(firebaseUser),
    email: firebaseUser.email || existing.email || '',
    role: existing.role || 'driver',
    companyId,
    companyName: companyPayload.name,
    truckNumber: existing.truckNumber || '',
    trailerType: existing.trailerType || '',
    driverStatus: existing.driverStatus || 'Available',
    createdAt: existing.createdAt || serverTimestamp(),
    updatedAt: serverTimestamp(),
    updatedBy: firebaseUser.uid,
  }

  await setDoc(userRef, profilePayload, { merge: true })
  return { profile: profilePayload, company: { id: companyId, ...companyPayload } }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [company, setCompany] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!firebaseEnabled) {
      setUser(demoUser)
      setProfile(demoProfile)
      setCompany(demoCompany)
      setLoading(false)
      return
    }

    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        setUser(firebaseUser)

        if (firebaseUser) {
          const ensured = await ensureCompanyProfile(firebaseUser)
          setProfile(ensured.profile)
          setCompany(ensured.company)
        } else {
          setProfile(null)
          setCompany(null)
        }
      } catch (error) {
        console.error(error)
        setProfile(null)
        setCompany(null)
      } finally {
        setLoading(false)
      }
    })

    return () => unsub()
  }, [])

  const logout = () => {
    if (!firebaseEnabled) {
      setUser(demoUser)
      setProfile(demoProfile)
      setCompany(demoCompany)
      return Promise.resolve()
    }
    return signOut(auth)
  }

  const value = useMemo(() => ({ user, profile, company, loading, logout, firebaseEnabled }), [user, profile, company, loading])

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
