// The "How to score" panel on the judge landing page. Pure props so the admin preview can render it too.
export default function HowToScore({
  isAwardsOnly, isSalon, isLead, leadName, awardsEnabled, awardNames, scoreMin, scoreMax, allowHalfPoints,
  acceptanceThreshold, usesLevels, judgingRounds, numberOfJudges, anonymiseMembers, categoryCount,
  feedbackMode, judgeInstructions,
}: {
  isAwardsOnly: boolean; isSalon: boolean; isLead: boolean; leadName?: string | null
  awardsEnabled: boolean; awardNames: string[]; scoreMin: number; scoreMax: number
  allowHalfPoints: boolean | null | undefined; acceptanceThreshold: number | null | undefined
  usesLevels: boolean | null | undefined; judgingRounds: number | null | undefined
  numberOfJudges: number; anonymiseMembers: boolean; categoryCount: number
  feedbackMode: 'none' | 'optional' | 'required'; judgeInstructions?: string | null
}) {
  return (
<section style={{
              borderRadius: 16,
              border:       '1px solid rgba(0,151,167,0.30)',
              background:   'rgba(0,151,167,0.06)',
              padding:      28,
            }}>
              <h2 style={{
                fontFamily:    'var(--font-heading)',
                fontSize:      18,
                fontWeight:    600,
                letterSpacing: '-0.01em',
                color:         'var(--text-primary)',
                margin:        '0 0 16px',
              }}>
                How to score
              </h2>
              <ul style={{ margin: 0, padding: '0 0 0 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                {!isAwardsOnly && !isSalon && (
                  <li style={{ fontSize: 15, lineHeight: 1.6, color: 'var(--text-primary)', opacity: 0.85 }}>
                    Score each image on a scale of{' '}
                    <strong style={{ fontWeight: 600 }}>{scoreMin}–{scoreMax}</strong>
                    {allowHalfPoints ? ' (half points such as 7.5 are allowed).' : ' (whole numbers only).'}
                  </li>
                )}
                {isSalon && (
                  <li style={{ fontSize: 15, lineHeight: 1.6, color: 'var(--text-primary)', opacity: 0.85 }}>
                    Score each image on a scale of{' '}
                    <strong style={{ fontWeight: 600 }}>{scoreMin}–{scoreMax}</strong>.
                    {acceptanceThreshold != null
                      ? <> Images scoring <strong style={{ fontWeight: 600 }}>{acceptanceThreshold} or above</strong> are accepted into the show.</>
                      : ' Images above the club\'s acceptance score are accepted into the show.'}
                  </li>
                )}
                {!isLead && (
                  <li style={{ fontSize: 15, lineHeight: 1.6, color: 'var(--text-primary)', opacity: 0.85 }}>
                    <strong style={{ fontWeight: 600 }}>{leadName || 'The lead judge'}</strong> is the lead judge and gives the final awards. {isAwardsOnly ? 'There is nothing for you to score, so you can submit when ready.' : 'You score only.'}
                  </li>
                )}
                {isAwardsOnly && isLead && (
                  <li style={{ fontSize: 15, lineHeight: 1.6, color: 'var(--text-primary)', opacity: 0.85 }}>
                    There are no scores. Choose the images that deserve an award
                    {awardNames.length > 0 && <>: <strong style={{ fontWeight: 600 }}>{awardNames.join(', ')}</strong></>}.
                  </li>
                )}
                {!isAwardsOnly && awardsEnabled && isLead && awardNames.length > 0 && (
                  <li style={{ fontSize: 15, lineHeight: 1.6, color: 'var(--text-primary)', opacity: 0.85 }}>
                    After scoring, you also name the placings: <strong style={{ fontWeight: 600 }}>{awardNames.join(', ')}</strong>.
                  </li>
                )}
                {usesLevels && (
                  <li style={{ fontSize: 15, lineHeight: 1.6, color: 'var(--text-primary)', opacity: 0.85 }}>
                    Members compete within their skill level. Judge everything together, and name awards separately for each level.
                  </li>
                )}
                {judgingRounds === 2 && (
                  <li style={{ fontSize: 15, lineHeight: 1.6, color: 'var(--text-primary)', opacity: 0.85 }}>
                    There are <strong style={{ fontWeight: 600 }}>two rounds</strong>. Score everything first. The club then picks the finalists, and you score only those in round 2.
                  </li>
                )}
                {numberOfJudges > 1 && (
                  <li style={{ fontSize: 15, lineHeight: 1.6, color: 'var(--text-primary)', opacity: 0.85 }}>
                    {numberOfJudges} judges are scoring independently. Your scores are combined with theirs.
                  </li>
                )}
                {anonymiseMembers && (
                  <li style={{ fontSize: 15, lineHeight: 1.6, color: 'var(--text-primary)', opacity: 0.85 }}>
                    Photographer names are hidden so you judge the image alone.
                  </li>
                )}
                {categoryCount > 1 && (
                  <li style={{ fontSize: 15, lineHeight: 1.6, color: 'var(--text-primary)', opacity: 0.85 }}>
                    There {categoryCount === 2 ? 'are' : 'are'}{' '}
                    <strong style={{ fontWeight: 600 }}>{categoryCount} categories</strong> — judge each one separately at your own pace.
                  </li>
                )}
                <li style={{ fontSize: 15, lineHeight: 1.6, color: 'var(--text-primary)', opacity: 0.85 }}>
                  {feedbackMode === 'required'
                    ? <>Written feedback is <strong style={{ fontWeight: 600 }}>required</strong> for every image.</>
                    : feedbackMode === 'none'
                      ? 'Scores only — no written feedback is needed.'
                      : 'Written feedback is optional but encouraged.'}
                </li>
                <li style={{ fontSize: 15, lineHeight: 1.6, color: 'var(--text-primary)', opacity: 0.85 }}>
                  Your progress saves automatically — you can return at any time before the deadline.
                </li>
              </ul>

              {judgeInstructions && (
                <div style={{ marginTop: 20, paddingTop: 20, borderTop: '1px solid rgba(0,151,167,0.20)' }}>
                  <p style={{
                    fontSize:      11,
                    fontWeight:    500,
                    textTransform: 'uppercase',
                    letterSpacing: '0.14em',
                    color:         'var(--text-secondary)',
                    margin:        '0 0 8px',
                  }}>
                    A note from the club
                  </p>
                  <p style={{ fontSize: 15, lineHeight: 1.65, color: 'var(--text-primary)', margin: 0, opacity: 0.85, whiteSpace: 'pre-wrap' }}>
                    {judgeInstructions}
                  </p>
                </div>
              )}
            </section>
  )
}
