'use client'

import { useState, useTransition } from 'react'
import { Alert, Button, Divider, FormControlLabel, MenuItem, OutlinedInput, Radio, RadioGroup, Select, Switch, Typography } from '@mui/material'
import { Band, DateInput, FormDialog, Row, TimeInput } from '@/components/admin/forms'
import type { updateResultsEvent } from '../actions'

export type ResultsData = {
  resultsAt:                  string | null
  resultsEventType:           string | null
  revealMode:                 string | null
  locationMode:               string | null
  locationVenue:              string | null
  publishTiming:              string | null
  publishSpecificAt:          string | null
  publishVisibility:          string | null
  publicVisibilityDelay:      number | null
}

const toDate = (iso: string | null) => (iso ? iso.slice(0, 10) : '')
const toTime = (iso: string | null) => {
  const t = iso ? iso.slice(11, 16) : ''
  return t && t !== '00:00' ? t : ''
}
function dayAfter(d: string): string | undefined {
  if (!d) return undefined
  const x = new Date(`${d}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + 1)
  return x.toISOString().slice(0, 10)
}

const EVENT_TYPES = ['Club night', 'Online presentation', 'Workshop', 'Awards night']
const OTHER = '__other__'

const white = { bgcolor: '#fff', fontSize: 15, fontFamily: 'inherit', minWidth: 260 }

export function ResultsEventDialog({
  results, existingVenues, minDate, onSave, onClose,
}: {
  results: ResultsData
  existingVenues: string[]
  minDate: string
  onSave: (data: Parameters<typeof updateResultsEvent>[1]) => Promise<{ error?: string }>
  onClose: () => void
}) {
  const [meeting, setMeeting] = useState((results.revealMode ?? 'meeting') === 'meeting')
  const [eventDate, setEventDate] = useState(toDate(results.resultsAt))
  const [eventTime, setEventTime] = useState(toTime(results.resultsAt))
  const initialType = results.resultsEventType ?? ''
  const [eventType, setEventType] = useState(initialType)
  const [otherType, setOtherType] = useState(!!initialType && !EVENT_TYPES.includes(initialType))
  const [locMode, setLocMode] = useState<'in-person' | 'online' | 'not-confirmed'>(
    (results.locationMode as 'in-person' | 'online' | 'not-confirmed') ?? 'not-confirmed')
  const [locVenue, setLocVenue] = useState(results.locationVenue ?? '')
  const [customVenue, setCustomVenue] = useState(!!results.locationVenue && !existingVenues.includes(results.locationVenue))
  const [publishTiming, setPublishTiming] = useState<'event-start' | 'specific-time' | 'manual'>(
    (results.publishTiming as 'event-start' | 'specific-time' | 'manual') ?? 'manual')
  const [specDate, setSpecDate] = useState(toDate(results.publishSpecificAt))
  const [specTime, setSpecTime] = useState(toTime(results.publishSpecificAt) || '20:00')
  const [visibility, setVisibility] = useState<'members-only' | 'members-first' | 'public-same-time'>(
    (results.publishVisibility as 'members-only' | 'members-first' | 'public-same-time') ?? 'members-only')
  const [visDelay, setVisDelay] = useState(results.publicVisibilityDelay ?? 24)
  const [error, setError] = useState('')
  const [pending, start] = useTransition()

  const min = dayAfter(minDate)

  function save() {
    const chosen = [eventDate, meeting && publishTiming === 'specific-time' ? specDate : '']
    if (minDate && chosen.some(d => d && d <= minDate)) { setError(`Choose a date after judging closes on ${minDate}.`); return }
    if (!eventDate) { setError('Choose the date results go out.'); return }
    setError('')
    start(async () => {
      const res = await onSave({
        revealMode:            meeting ? 'meeting' : 'auto-publish',
        eventDate:             meeting ? eventDate : null,
        eventTime:             meeting ? (eventTime || null) : null,
        resultsEventType:      meeting ? (eventType.trim() || null) : null,
        locationMode:          locMode,
        locationVenue:         locVenue.trim() || null,
        publishTiming,
        publishSpecificDate:   publishTiming === 'specific-time' ? (specDate || null) : null,
        publishSpecificTime:   publishTiming === 'specific-time' ? (specTime || null) : null,
        publishAutoDate:       meeting ? null : eventDate,
        publishAutoTime:       meeting ? null : (eventTime || null),
        publicVisibility:      visibility,
        publicVisibilityDelay: visDelay,
      })
      if (res?.error) setError(res.error)
    })
  }

  return (
    <FormDialog open onClose={onClose} title="Results announcement" subtitle="When and how members find out how they did."
      actions={<>
        <Button variant="outlined" color="secondary" onClick={onClose}>Cancel</Button>
        <Button variant="contained" disabled={pending} onClick={save}>{pending ? 'Saving…' : 'Save'}</Button>
      </>}>
      <Band label="Results" subLine="How and when they go out">
        <Row label="Announce at a meeting or event"
          desc={meeting ? 'On: results are revealed at a set time and place, then published.' : 'Off: there is no reveal event, results publish on their own.'}>
          <Switch checked={meeting} onChange={e => setMeeting(e.target.checked)} />
        </Row>
        <Row label={meeting ? 'Results presented on' : 'Results published on'}
          desc={minDate ? `Must be after judging closes on ${minDate}.` : 'Pick the date results go out.'}>
          <DateInput value={eventDate} onChange={setEventDate} min={min} />
          <TimeInput value={eventTime} onChange={setEventTime} />
        </Row>
        {meeting && (
          <Row label="Event type" desc="Shown to members on the club calendar.">
            <Select size="small" displayEmpty value={otherType ? OTHER : eventType} sx={white}
              onChange={e => {
                const v = e.target.value as string
                if (v === OTHER) { setOtherType(true); setEventType('') }
                else { setOtherType(false); setEventType(v) }
              }}
              renderValue={v => v
                ? <Typography sx={{ fontSize: 15 }}>{v === OTHER ? 'Other' : v}</Typography>
                : <Typography sx={{ fontSize: 15, color: 'text.secondary' }}>Select an event type…</Typography>}>
              {EVENT_TYPES.map(t => <MenuItem key={t} value={t} sx={{ fontSize: 15 }}>{t}</MenuItem>)}
              <MenuItem value={OTHER} sx={{ fontSize: 15 }}>Other…</MenuItem>
            </Select>
            {otherType && (
              <OutlinedInput size="small" fullWidth autoFocus placeholder="Describe the event"
                value={eventType} onChange={e => setEventType(e.target.value)} sx={white} />
            )}
          </Row>
        )}
        {meeting && (
          <Row label="Event location" desc="Where the results are announced.">
            <RadioGroup value={locMode} onChange={e => setLocMode(e.target.value as typeof locMode)}>
              {([['in-person', 'In person'], ['online', 'Online'], ['not-confirmed', 'Not yet confirmed']] as const).map(([v, l]) => (
                <FormControlLabel key={v} value={v} control={<Radio size="small" />} label={<Typography sx={{ fontSize: 15 }}>{l}</Typography>} />
              ))}
            </RadioGroup>
            {locMode === 'in-person' && (customVenue || existingVenues.length === 0 ? (
              <OutlinedInput size="small" fullWidth value={locVenue} onChange={e => setLocVenue(e.target.value)}
                placeholder="Venue name or address…" sx={white} />
            ) : (
              <Select size="small" displayEmpty value={locVenue} sx={white}
                onChange={e => { if (e.target.value === '__custom__') { setCustomVenue(true); setLocVenue('') } else setLocVenue(e.target.value as string) }}
                renderValue={v => v ? <Typography sx={{ fontSize: 15 }}>{v}</Typography> : <Typography sx={{ fontSize: 15, color: 'text.secondary' }}>Select a venue…</Typography>}>
                {existingVenues.map(l => <MenuItem key={l} value={l} sx={{ fontSize: 15 }}>{l}</MenuItem>)}
                <Divider />
                <MenuItem value="__custom__" sx={{ fontSize: 15, color: 'primary.main' }}>+ Enter a different address…</MenuItem>
              </Select>
            ))}
            {locMode === 'online' && (
              <OutlinedInput size="small" fullWidth value={locVenue} onChange={e => setLocVenue(e.target.value)}
                placeholder="Meeting link or platform…" sx={white} />
            )}
          </Row>
        )}
        {meeting && (
          <Row label="Scores are published" desc="When scores appear on the website and in member profiles.">
            <Select size="small" value={publishTiming} onChange={e => setPublishTiming(e.target.value as typeof publishTiming)} sx={white}>
              <MenuItem value="event-start" sx={{ fontSize: 15 }}>At event end time</MenuItem>
              <MenuItem value="specific-time" sx={{ fontSize: 15 }}>At a specific time</MenuItem>
              <MenuItem value="manual" sx={{ fontSize: 15 }}>Manually by admin</MenuItem>
            </Select>
            {publishTiming === 'specific-time' && (<>
              <DateInput value={specDate} onChange={setSpecDate} min={min} />
              <TimeInput value={specTime} onChange={setSpecTime} />
            </>)}
          </Row>
        )}
        <Row label="Who can see results" desc="On the club website.">
          <Select size="small" value={visibility} onChange={e => setVisibility(e.target.value as typeof visibility)} sx={white}>
            <MenuItem value="members-only" sx={{ fontSize: 15 }}>Members only</MenuItem>
            <MenuItem value="members-first" sx={{ fontSize: 15 }}>Members first, then public</MenuItem>
            <MenuItem value="public-same-time" sx={{ fontSize: 15 }}>Members and public together</MenuItem>
          </Select>
          {visibility === 'members-first' && (
            <Select size="small" value={visDelay} onChange={e => setVisDelay(Number(e.target.value))} sx={white}>
              {[1, 2, 4, 8, 12, 24, 48, 72].map(h => <MenuItem key={h} value={h} sx={{ fontSize: 15 }}>Public after {h === 1 ? '1 hour' : `${h} hours`}</MenuItem>)}
            </Select>
          )}
        </Row>
      </Band>
      {error && <Alert severity="error" sx={{ mx: 4, mb: 3, fontSize: 14 }}>{error}</Alert>}
    </FormDialog>
  )
}
