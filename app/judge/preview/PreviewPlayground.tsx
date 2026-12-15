'use client'

import { useMemo, useState } from 'react'
import JudgingClient from '../[token]/judge/[categoryId]/JudgingClient'
import HowToScore from '../[token]/landing/HowToScore'
import PreviewAwardsOnly from './PreviewAwardsOnly'
import PreviewResults from './PreviewResults'
import { AWARD_SETS, dropAcceptedForSalon } from '@/lib/award-sets'
import type { AwardTier } from '@/types/competition'
import type { SubmissionForJudge } from '../[token]/judge/[categoryId]/page'

type Kind = 'scored' | 'salon' | 'awards'
type Tab  = 'landing' | 'scoring' | 'awards' | 'results'

const label: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, color: 'var(--text-secondary)' }
const field: React.CSSProperties = {
  fontSize: 13, padding: '6px 8px', borderRadius: 6, border: '1px solid var(--border-default)',
  background: 'var(--surface-2)', color: 'var(--text-primary)', fontFamily: 'inherit',
}

function Check({ text, value, onChange }: { text: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text-primary)' }}>
      <input type="checkbox" checked={value} onChange={e => onChange(e.target.checked)} /> {text}
    </label>
  )
}

// Admin preview: tick the settings a competition could have and see the judge screens for them.
// Sample data only. Nothing is saved.
export default function PreviewPlayground({ sample }: { sample: SubmissionForJudge[] }) {
  const [kind, setKind]           = useState<Kind>('scored')
  const [tab, setTab]             = useState<Tab>('landing')
  const [scoreMax, setScoreMax]   = useState(10)
  const [half, setHalf]           = useState(false)
  const [threshold, setThreshold] = useState(3)
  const [feedback, setFeedback]   = useState<'none' | 'optional' | 'required'>('optional')
  const [anon, setAnon]           = useState(true)
  const [levels, setLevels]       = useState(false)
  const [twoRounds, setTwoRounds] = useState(false)
  const [judges, setJudges]       = useState(1)
  const [isLead, setIsLead]       = useState(true)
  const [giveAwards, setGiveAwards] = useState(true)
  const [setId, setSetId]         = useState('top3-hm')
  const [hmCount, setHmCount]     = useState(3)
  const [note, setNote]           = useState(false)
  const [view, setView]           = useState<'grid' | 'single'>('grid')

  const effScoreMax = kind === 'salon' ? 5 : scoreMax
  
  const tiers: AwardTier[] = useMemo(() => {
    const set = AWARD_SETS.find(x => x.id === setId) ?? AWARD_SETS[0]
    return dropAcceptedForSalon(set.items.map((i, n) => ({
      id: `${set.id}-${n}`, label: i.name,
      fixedCount: /honou?rable mention/i.test(i.name) ? hmCount : 1,
    })), kind === 'salon' ? 'salon' : null)
  }, [setId, hmCount, kind])
  const awardsOn = kind === 'awards' || (giveAwards && tiers.length > 0)
  const awardNames = tiers.map(t => `${t.label}${(t.fixedCount ?? 1) > 1 ? ` × ${t.fixedCount}` : ''}`)

  const effIsLead = judges === 1 ? true : isLead
  const tabs: [Tab, string][] = [['landing', 'Landing page'], ['scoring', kind === 'awards' ? 'Scoring (not used)' : 'Scoring screen'], ['awards', 'Awards screen'], ['results', 'Results page']]

  return (
    <div>
      <div style={{ padding: '14px 16px', display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'flex-end',
        borderBottom: '1px solid var(--border-default)', background: 'var(--surface-1)' }}>
        <label style={label}>Type
          <select style={field} value={kind} onChange={e => setKind(e.target.value as Kind)}>
            <option value="scored">Judged (scored)</option>
            <option value="salon">Judged (accept / decline)</option>
            <option value="awards">Judged (awards only)</option>
          </select>
        </label>
        {kind === 'scored' && <label style={label}>Score scale
          <select style={field} value={scoreMax} onChange={e => setScoreMax(Number(e.target.value))}>
            <option value={5}>1 to 5</option><option value={10}>1 to 10</option>
          </select>
        </label>}
        {kind === 'salon' && <label style={label}>Accept at
          <select style={field} value={threshold} onChange={e => setThreshold(Number(e.target.value))}>
            {[2, 3, 4].map(n => <option key={n} value={n}>{n} or above</option>)}
          </select>
        </label>}
        {kind !== 'awards' && <label style={label}>Written feedback
          <select style={field} value={feedback} onChange={e => setFeedback(e.target.value as typeof feedback)}>
            <option value="none">None</option><option value="optional">Optional</option><option value="required">Required</option>
          </select>
        </label>}
        <label style={label}>Judges
          <select style={field} value={judges} onChange={e => setJudges(Number(e.target.value))}>
            {[1, 2, 3].map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        <label style={label}>Award set
          <select style={field} value={kind !== 'awards' && !giveAwards ? 'none' : setId}
            onChange={e => {
              if (e.target.value === 'none') { setGiveAwards(false); return }
              setGiveAwards(true); setSetId(e.target.value)
            }}>
            {kind !== 'awards' && <option value="none">None (no awards)</option>}
            {AWARD_SETS.filter(x => x.id !== 'peoples').map(x => <option key={x.id} value={x.id}>{x.label}</option>)}
          </select>
        </label>
        <label style={label}>Honorable mentions
          <select style={field} value={hmCount} onChange={e => setHmCount(Number(e.target.value))}>
            {[1, 2, 3, 5].map(n => <option key={n} value={n}>× {n}</option>)}
          </select>
        </label>
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
          {kind === 'scored' && <Check text="Half points" value={half} onChange={setHalf} />}
          {kind === 'scored' && <Check text="Two rounds" value={twoRounds} onChange={setTwoRounds} />}
          {kind !== 'awards' && <Check text="Give awards" value={giveAwards} onChange={setGiveAwards} />}
          <Check text="Skill levels" value={levels} onChange={setLevels} />
          <Check text="Hide photographer names" value={anon} onChange={setAnon} />
          <Check text="Club note" value={note} onChange={setNote} />
          {judges > 1 && <Check text="Viewing as lead judge" value={isLead} onChange={setIsLead} />}
        </div>
      </div>

      <div style={{ padding: '10px 16px', display: 'flex', gap: 6, alignItems: 'center' }}>
        {tabs.map(([id, text]) => (
          <button key={id} onClick={() => setTab(id)} style={{
            padding: '5px 12px', borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
            border: '1px solid var(--border-default)',
            background: tab === id ? 'var(--toggle-selected)' : 'transparent',
            color: tab === id ? '#fff' : 'var(--text-primary)',
          }}>{text}</button>
        ))}
        {tab === 'scoring' && kind !== 'awards' && (['grid', 'single'] as const).map(v => (
          <button key={v} onClick={() => setView(v)} style={{
            marginLeft: v === 'grid' ? 16 : 0, padding: '5px 12px', borderRadius: 6, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit',
            border: '1px solid var(--border-default)',
            background: view === v ? 'var(--surface-2)' : 'transparent', color: 'var(--text-primary)',
          }}>{v === 'grid' ? 'Grid view' : 'Single image view'}</button>
        ))}
      </div>

      {tab === 'landing' && (
        <div style={{ maxWidth: 760, margin: '0 auto', padding: '8px 24px 80px' }}>
          <HowToScore
            isAwardsOnly={kind === 'awards'} isSalon={kind === 'salon'} isLead={effIsLead} leadName="Alex Judge"
            awardsEnabled={awardsOn} awardNames={awardNames} scoreMin={1} scoreMax={effScoreMax}
            allowHalfPoints={half && kind === 'scored'} acceptanceThreshold={kind === 'salon' ? threshold : null}
            usesLevels={levels} judgingRounds={twoRounds && kind === 'scored' ? 2 : 1}
            numberOfJudges={judges} anonymiseMembers={anon} categoryCount={2}
            feedbackMode={kind === 'awards' ? 'none' : feedback}
            judgeInstructions={note ? 'Please favour technical quality over subject matter this month.' : null}
          />
        </div>
      )}

      {tab === 'scoring' && (kind === 'awards'
        ? <p style={{ padding: 24, fontSize: 14, color: 'var(--text-secondary)' }}>Awards-only competitions have no scoring screen. Open the Awards screen tab.</p>
        : <JudgingClient
            key={`${kind}-${view}-${effScoreMax}-${half}-${threshold}-${feedback}-${anon}-${levels}`}
            preview token="preview" categoryId="preview-cat" categoryName="Sample category"
            competitionTitle="Preview competition" submissions={levels ? sample.map((x, i) => ({ ...x, memberLevel: ['Novice', 'Intermediate', 'Advanced'][i % 3] })) : sample}
            prevCategoryId={null} nextCategoryId={null}
            allCategories={[{ id: 'preview-cat', name: 'Sample category' }]}
            scoreMin={1} scoreMax={effScoreMax} allowHalfPoints={half && kind === 'scored'}
            feedbackMode={feedback} showMemberName={!anon} showExif={false} isSubmitted={false}
            preset={kind === 'salon' ? 'salon' : 'simple-scored'}
            acceptanceThreshold={kind === 'salon' ? threshold : null}
            initialView={view}
          />)}

      {tab === 'results' && (
        <PreviewResults
          key={`${kind}-${effScoreMax}-${judges}-${levels}-${anon}-${awardsOn}-${setId}-${hmCount}`}
          sample={sample} scoreMax={effScoreMax} judges={judges} levels={levels} anon={anon}
          awardTypes={awardsOn ? tiers : []} salonThreshold={kind === 'salon' ? threshold : null} scored={kind !== 'awards'}
        />
      )}

      {tab === 'awards' && (awardsOn
        ? (effIsLead
          ? <PreviewAwardsOnly key={setId + hmCount} submissions={sample} awardTypes={tiers} />
          : <p style={{ padding: 24, fontSize: 14, color: 'var(--text-secondary)' }}>
              Alex Judge is the lead judge and gives the final awards. Other judges do not see an awards screen.
            </p>)
        : <p style={{ padding: 24, fontSize: 14, color: 'var(--text-secondary)' }}>Awards are switched off for this setup.</p>)}
    </div>
  )
}
