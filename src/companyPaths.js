import { collection, doc } from 'firebase/firestore'
import { db } from './firebase'

export function normalizeCompanyId(companyId, userId = 'demo-admin') {
  return companyId || `org_${userId}`
}

export function companyDoc(companyId) {
  return doc(db, 'companies', normalizeCompanyId(companyId))
}

export function companyCollection(companyId, collectionName) {
  return collection(db, 'companies', normalizeCompanyId(companyId), collectionName)
}

export function companySubDoc(companyId, collectionName, docId) {
  return doc(db, 'companies', normalizeCompanyId(companyId), collectionName, docId)
}

export const companyLoadsCol = (companyId) => companyCollection(companyId, 'loads')
export const companyDocsCol = (companyId) => companyCollection(companyId, 'documents')
export const companyCheckCallsCol = (companyId) => companyCollection(companyId, 'checkCalls')
export const companyCarriersCol = (companyId) => companyCollection(companyId, 'carriers')
export const companyContactsCol = (companyId) => companyCollection(companyId, 'preferredContacts')

export const companyAutomationCol = (companyId) => companyCollection(companyId, 'automationRules')
