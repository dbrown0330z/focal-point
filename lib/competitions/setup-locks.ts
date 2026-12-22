/**
 * Which competition settings can change, and when.
 *  - always:  editable until the competition is finished
 *  - entries: locked once members have entered (admin can override), hard-locked once judging starts
 *  - judging: locked once judging starts (no override, changing it mid-judging could corrupt scores)
 * "Raise only" fields can still be increased after entries start.
 */
export type SetupField =
  | 'submission_limit' | 'max_entries_per_category'
  | 'image_reuse_rule' | 'require_capture_date' | 'capture_date_window_months' | 'max_long_edge' | 'withdrawal_frees_slot'
  | 'allow_notes_to_judge' | 'judge_instructions'
  | 'score_min' | 'score_max' | 'allow_half_points' | 'number_of_judges' | 'blind_judging'

export type LockLevel = 'always' | 'entries' | 'judging'

export const FIELD_LEVEL: Record<SetupField, LockLevel> = {
  submission_limit:           'entries',
  max_entries_per_category:   'entries',
  image_reuse_rule:           'entries',
  require_capture_date:       'entries',
  capture_date_window_months: 'entries',
  max_long_edge:              'entries',
  withdrawal_frees_slot:      'entries',
  allow_notes_to_judge:       'always',
  judge_instructions:         'always',
  score_min:                  'judging',
  score_max:                  'judging',
  allow_half_points:          'judging',
  number_of_judges:           'judging',
  blind_judging:              'judging',
}

export const RAISE_ONLY: SetupField[] = ['submission_limit', 'max_entries_per_category']

const JUDGING_STARTED = ['judging', 'judging_on_hold', 'results_pending', 'closed', 'results_published', 'cancelled']

export type LockState = 'open' | 'override' | 'locked'

export function lockState(field: SetupField, status: string, entryCount: number): { state: LockState; reason: string } {
  const level = FIELD_LEVEL[field]
  const judgingStarted = JUDGING_STARTED.includes(status)
  if (level === 'always') return judgingStarted && status !== 'judging' && status !== 'judging_on_hold'
    ? { state: 'locked', reason: 'This competition is finished.' } : { state: 'open', reason: '' }
  if (judgingStarted) return { state: 'locked', reason: 'Locked: judging has started.' }
  if (level === 'entries' && entryCount > 0) {
    return { state: 'override', reason: `${entryCount} ${entryCount === 1 ? 'entry has' : 'entries have'} been submitted, so changing this may affect members.` }
  }
  return { state: 'open', reason: '' }
}
