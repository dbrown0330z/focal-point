'use client'

import { useEffect, useState } from 'react'
import { Box, FormControlLabel, Radio, RadioGroup, TextField, Typography } from '@mui/material'
import { WELCOME_TEMPLATES, resolveTemplate } from '@/lib/homepage/welcome-templates'
import type { WelcomeContent } from '@/lib/homepage/types'

interface Props {
  clubName: string
  value:    WelcomeContent
  onChange: (v: WelcomeContent) => void
}

/** Admin-only picker (admin is light-only), so it uses MUI and the admin theme, not the member CSS variables. */
export function WelcomeTemplatePicker({ clubName, value, onChange }: Props) {
  const [templateId, setTemplateId] = useState(value.templateId ?? WELCOME_TEMPLATES[0].id)
  const [vars, setVars]             = useState<Record<string, string>>(value.templateVars ?? {})

  const template = WELCOME_TEMPLATES.find(t => t.id === templateId) ?? WELCOME_TEMPLATES[0]

  // When the template changes, reset vars so old keys don't bleed through
  function pickTemplate(id: string) {
    setTemplateId(id)
    setVars({})
  }

  // Propagate resolved content upward whenever inputs change
  useEffect(() => {
    const resolved = resolveTemplate(template, clubName, vars)
    onChange({ ...value, heading: resolved.heading, body: resolved.body, templateId, templateVars: vars })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templateId, vars, clubName])

  const preview = resolveTemplate(template, clubName, vars)

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Box>
        <Typography sx={{ fontSize: 15, fontWeight: 600, color: 'text.primary', mb: 1 }}>Choose a style</Typography>
        <RadioGroup value={templateId} onChange={e => pickTemplate(e.target.value)} sx={{ gap: 1 }}>
          {WELCOME_TEMPLATES.map(t => (
            <FormControlLabel
              key={t.id} value={t.id}
              control={<Radio size="small" />}
              label={<Typography sx={{ fontSize: 15, color: 'text.primary', fontWeight: templateId === t.id ? 600 : 400 }}>{t.label}</Typography>}
              sx={{
                m: 0, px: 1.5, py: 0.75, borderRadius: '8px', bgcolor: templateId === t.id ? 'rgba(26,111,196,0.06)' : '#fff',
                border: '1.5px solid', borderColor: templateId === t.id ? 'primary.main' : 'divider',
              }}
            />
          ))}
        </RadioGroup>
      </Box>

      {template.vars.length > 0 && (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
            Fill in your club details. The preview updates as you type.
          </Typography>
          {template.vars.map(v => (
            <TextField
              key={v.key} size="small" fullWidth label={v.label} placeholder={v.placeholder}
              value={vars[v.key] ?? ''} onChange={e => setVars(prev => ({ ...prev, [v.key]: e.target.value }))}
              sx={{ '& .MuiOutlinedInput-root': { bgcolor: '#fff', fontSize: 15 } }}
              slotProps={{ inputLabel: { shrink: true } }}
            />
          ))}
        </Box>
      )}

      <Box sx={{ p: 2.5, borderRadius: '8px', bgcolor: '#F7F8FA', border: '1px solid', borderColor: 'divider' }}>
        <Typography sx={{ fontSize: 14, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'text.secondary', mb: 1 }}>Preview</Typography>
        <Typography sx={{ fontSize: 18, fontWeight: 700, color: 'text.primary', lineHeight: 1.35, mb: 1 }}>{preview.heading}</Typography>
        {preview.body.split('\n\n').map((para, i) => (
          <Typography key={i} sx={{ fontSize: 15, color: 'text.primary', lineHeight: 1.65, mt: i === 0 ? 0 : 1.5 }}>{para}</Typography>
        ))}
      </Box>

      <Typography sx={{ fontSize: 14, color: 'text.secondary' }}>
        You can edit the headline and body text at any time by choosing &ldquo;Write my own&rdquo;.
      </Typography>
    </Box>
  )
}
