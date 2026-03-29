import { getDocs, onSnapshot, orderBy, query } from 'firebase/firestore'
import { firebaseEnabled } from './firebase'
import { baseLoads } from './data/dispatchData'
import { companyLoadsCol } from './companyPaths'

const LOCAL_LOADS_KEY = 'zinfiniteDispatchLoads'

export function loadLocalLoads() {
  try {
    const raw = localStorage.getItem(LOCAL_LOADS_KEY)
    return raw ? JSON.parse(raw) : baseLoads
  } catch {
    return baseLoads
  }
}

export function subscribeToLoads(companyId, onData, onError) {
  if (!firebaseEnabled || !companyId) {
    onData(loadLocalLoads())
    return () => {}
  }

  const loadsQuery = query(companyLoadsCol(companyId), orderBy('createdAt', 'desc'))
  return onSnapshot(
    loadsQuery,
    (snap) => {
      const rows = snap.docs.map((docSnap) => ({ firestoreId: docSnap.id, ...docSnap.data() }))
      onData(rows.length ? rows : baseLoads)
    },
    (error) => {
      console.error(error)
      if (onError) onError(error)
    },
  )
}

export async function fetchLiveLoads(companyId) {
  if (!firebaseEnabled || !companyId) {
    return loadLocalLoads()
  }

  const loadsQuery = query(companyLoadsCol(companyId), orderBy('createdAt', 'desc'))
  const snap = await getDocs(loadsQuery)
  const rows = snap.docs.map((docSnap) => ({ firestoreId: docSnap.id, ...docSnap.data() }))
  return rows.length ? rows : baseLoads
}
