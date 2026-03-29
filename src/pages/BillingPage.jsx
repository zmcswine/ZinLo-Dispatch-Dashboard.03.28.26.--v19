import { useState } from 'react'
import { serverTimestamp, setDoc } from 'firebase/firestore'
import Layout from '../components/Layout'
import { useAuth } from '../AuthContext'
import { companyDoc } from '../companyPaths'
import { firebaseEnabled } from '../firebase'

const plans = [
  { id: 'starter', price: '$49/mo', seats: '3 seats', blurb: 'Small carrier starter workspace', features: ['Dispatch board', 'Driver view', 'Basic reports'] },
  { id: 'pro', price: '$149/mo', seats: '10 seats', blurb: 'Best for growing dispatch teams', features: ['Everything in Starter', 'Finance dashboard', 'Documents and check calls', 'Priority support'] },
  { id: 'enterprise', price: '$299/mo', seats: 'Unlimited seats', blurb: 'Advanced automation-ready account', features: ['Everything in Pro', 'Custom workflows', 'Automation prep', 'Dedicated onboarding'] },
]

export default function BillingPage() {
  const { company, user } = useAuth()
  const [savingPlan, setSavingPlan] = useState('')
  const [message, setMessage] = useState('')

  async function choosePlan(planId) {
    setMessage('')
    setSavingPlan(planId)
    try {
      if (firebaseEnabled && company?.id) {
        await setDoc(companyDoc(company.id), {
          plan: planId,
          subscriptionStatus: 'active',
          updatedAt: serverTimestamp(),
          updatedBy: user?.uid || null,
        }, { merge: true })
      }
      setMessage(`Plan updated to ${planId.toUpperCase()}.`)
    } catch (error) {
      console.error(error)
      setMessage('Could not update the plan right now.')
    } finally {
      setSavingPlan('')
    }
  }

  return (
    <Layout>
      <div className="page-header">
        <div>
          <h1>Billing & Plans</h1>
          <p className="muted">Phase 2 SaaS billing workspace with plan management, tenant settings, and subscription-ready packaging.</p>
        </div>
      </div>

      <div className="card info-card top-space-sm">
        <strong>{firebaseEnabled ? 'Live tenant billing mode' : 'Demo billing mode'}</strong>
        <p className="muted no-margin">
          Current plan: <strong>{(company?.plan || 'starter').toUpperCase()}</strong> · Subscription status: <strong>{company?.subscriptionStatus || 'trialing'}</strong>
        </p>
      </div>

      {message && <div className="card top-space-sm"><p className="no-margin">{message}</p></div>}

      <div className="card-grid top-space">
        {plans.map((plan) => (
          <div className={`card plan-card ${company?.plan === plan.id ? 'plan-card-active' : ''}`} key={plan.id}>
            <span className="label">{plan.id}</span>
            <h3>{plan.price}</h3>
            <p className="muted">{plan.blurb}</p>
            <div className="mini-grid top-space-sm">
              <div><span className="label">Seats</span><strong>{plan.seats}</strong></div>
              <div><span className="label">Support</span><strong>{plan.id === 'enterprise' ? 'Dedicated' : 'Standard'}</strong></div>
            </div>
            <ul className="feature-list top-space-sm">
              {plan.features.map((feature) => <li key={feature}>{feature}</li>)}
            </ul>
            <button className="primary-btn top-space-sm" disabled={savingPlan === plan.id} onClick={() => choosePlan(plan.id)}>
              {savingPlan === plan.id ? 'Updating…' : company?.plan === plan.id ? 'Current Plan' : 'Choose Plan'}
            </button>
          </div>
        ))}
      </div>

      <div className="card-grid two-col top-space">
        <div className="card">
          <h3>SaaS Revenue Hooks Included</h3>
          <ul className="feature-list top-space-sm">
            <li>Multi-tenant workspace foundation</li>
            <li>Admin-only plan management page</li>
            <li>Plan and subscription status stored per company</li>
            <li>Ready for Stripe checkout wiring in a later step</li>
          </ul>
        </div>
        <div className="card">
          <h3>Recommended Next Connectors</h3>
          <ul className="feature-list top-space-sm">
            <li>Stripe checkout + customer portal</li>
            <li>Usage metering for seats and active loads</li>
            <li>Automated trial expiration workflows</li>
            <li>Invoice emails and dunning automation</li>
          </ul>
        </div>
      </div>
    </Layout>
  )
}
