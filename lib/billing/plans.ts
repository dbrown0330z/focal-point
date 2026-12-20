/** Plans a club can pick. Prices mirror app/(marketing)/pricing/page.tsx. `id` matches clubs.plan. */
export const PLANS = [
  { id: 'starter',   name: 'Starter',   price: 149, members: 'Up to 30'  },
  { id: 'club',      name: 'Club',      price: 279, members: 'Up to 75'  },
  { id: 'pro',       name: 'Pro',       price: 449, members: 'Up to 150' },
  { id: 'unlimited', name: 'Unlimited', price: 699, members: 'Up to 300' },
] as const

export type PlanId = typeof PLANS[number]['id']
