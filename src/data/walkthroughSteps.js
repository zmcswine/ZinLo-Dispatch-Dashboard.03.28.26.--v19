export const onboardingSteps = [
  {
    id: 'welcome',
    title: 'Welcome to Zinfinite',
    body: 'Use this platform to manage dispatch, drivers, finance, documents, and automation in one place.',
    target: 'body',
  },
  {
    id: 'dashboard',
    title: 'Dashboard',
    body: 'Review live KPIs, active loads, revenue, and company performance from your command center.',
    target: '[data-tour="dashboard"]',
  },
  {
    id: 'dispatch',
    title: 'Dispatch Board',
    body: 'Create loads, assign drivers, update statuses, and keep everyone aligned in real time.',
    target: '[data-tour="dispatch"]',
  },
  {
    id: 'driver',
    title: 'Driver Mobile',
    body: 'Drivers can review assigned loads and post status updates from the mobile workflow page.',
    target: '[data-tour="driver-mobile"]',
  },
  {
    id: 'automation',
    title: 'Automation Center',
    body: 'Use automation rules to reduce repetitive dispatch tasks and standardize workflows.',
    target: '[data-tour="automation"]',
  },
]
