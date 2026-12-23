'use client'

import { useEffect, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { Box, Popper, Tabs, Tab, Typography } from '@mui/material'

export default function CompetitionsTabNav({ clubSlug }: { clubSlug: string }) {
  const pathname = usePathname()
  const router   = useRouter()

  const tabs = [
    { label: 'Competitions',           href: `/${clubSlug}/admin/competitions`,                        exact: true,  primary: true  },
    { label: 'Templates',              href: `/${clubSlug}/admin/competitions/templates`,                              primary: false },
    { label: 'Defaults',               href: `/${clubSlug}/admin/competitions/competition-defaults`,                   primary: false },
    { label: 'Recognition & Standings',href: `/${clubSlug}/admin/competitions/recognition`,                            primary: false },
  ]

  const value = tabs.findIndex(t =>
    t.exact ? pathname === t.href : pathname.startsWith(t.href)
  )

  // First-visit hint: points at Defaults until the admin clicks any tab here.
  // Remembered per club in this browser. To test, add ?tabhint=1 to the URL (it clears the memory and shows the hint again).
  const seenKey = `fp-competition-tabs-seen:${clubSlug}`
  const [showHint, setShowHint]     = useState(false)
  const [anchor, setAnchor]         = useState<HTMLElement | null>(null)

  useEffect(() => {
    try {
      if (new URLSearchParams(window.location.search).get('tabhint') === '1') localStorage.removeItem(seenKey)
      // eslint-disable-next-line react-hooks/set-state-in-effect -- read browser storage after mount
      setShowHint(!localStorage.getItem(seenKey))
    } catch { /* storage blocked: show nothing */ }
  }, [seenKey, pathname])

  function dismissHint() {
    try { localStorage.setItem(seenKey, '1') } catch { /* ignore */ }
    setShowHint(false)
  }

  return (
    <>
      <Tabs
        value={value === -1 ? 0 : value}
        onChange={(_, i) => { dismissHint(); router.push(tabs[i].href) }}
        sx={{ mb: 4, borderBottom: '1px solid', borderColor: 'divider' }}
      >
        {tabs.map((t, i) => (
          <Tab
            key={t.href}
            ref={i === 2 ? setAnchor : undefined}
            label={t.label}
            onClick={dismissHint}
            sx={{ textTransform: 'none' }}
          />
        ))}
      </Tabs>

      <Popper open={showHint && !!anchor} anchorEl={anchor} placement="bottom" sx={{ zIndex: 1200 }}
        modifiers={[{ name: 'offset', options: { offset: [0, 10] } }]}>
        <Box role="status" sx={{
          position: 'relative', maxWidth: 300, px: 2, py: 1.5, borderRadius: '8px',
          bgcolor: '#1A6FC4', color: '#fff', boxShadow: '0 4px 14px rgba(26,111,196,0.35)',
          '&::before': {
            content: '""', position: 'absolute', top: -6, left: '50%', width: 12, height: 12,
            bgcolor: '#1A6FC4', transform: 'translateX(-50%) rotate(45deg)',
          },
        }}>
          <Typography sx={{ fontSize: 14, fontWeight: 700, color: '#fff', mb: 0.25 }}>Start here</Typography>
          <Typography sx={{ fontSize: 14, color: '#fff', lineHeight: 1.45 }}>
            Set your competition defaults before creating any competitions. New competitions will use them.
          </Typography>
        </Box>
      </Popper>
    </>
  )
}
