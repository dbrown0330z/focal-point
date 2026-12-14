// Quick-pick award sets, modelled on common camera-club practice.
// Picking a set only fills in names/colors; admins can edit the list afterwards.

export interface AwardSetItem { name: string; color: string }
export interface AwardSet {
  id:    string
  label: string
  items: AwardSetItem[]
}

const GOLD = '#F5C518', SILVER = '#94A3B8', BRONZE = '#D97706', BLUE = '#0EA5E9', GREEN = '#4A7A52', PURPLE = '#6C47D4', GRAY = '#A0A0A0'

const placements = (n: number): AwardSetItem[] =>
  Array.from({ length: n }, (_, i) => {
    const ord = ['1st', '2nd', '3rd'][i] ?? `${i + 1}th`
    return { name: `${ord} Place`, color: [GOLD, SILVER, BRONZE][i] ?? GRAY }
  })

export const AWARD_SETS: AwardSet[] = [
  { id: 'top3-hm',   label: '1st–3rd + Honorable Mention', items: [...placements(3), { name: 'Honorable Mention', color: BLUE }] },
  { id: 'top3-hm-a', label: '1st–3rd + HM + Accepted',     items: [...placements(3), { name: 'Honorable Mention', color: BLUE }, { name: 'Accepted', color: GREEN }] },
  { id: 'top4-hm',   label: '1st–4th + Honorable Mentions', items: [...placements(4), { name: 'Honorable Mention', color: BLUE }] },
  { id: 'top10-hm',  label: '1st–10th + Honorable Mentions', items: [...placements(10), { name: 'Honorable Mention', color: BLUE }] },
  { id: 'medals',    label: 'Gold / Silver / Bronze medals', items: [{ name: 'Gold Medal', color: GOLD }, { name: 'Silver Medal', color: SILVER }, { name: 'Bronze Medal', color: BRONZE }] },
  { id: 'bis',       label: 'Best in Show',                 items: [{ name: 'Best in Show', color: GOLD }] },
  { id: 'accept',    label: 'Acceptance only',              items: [{ name: 'Accepted', color: GREEN }] },
  { id: 'peoples',   label: "People's Choice",              items: [{ name: "People's Choice", color: PURPLE }] },
]
