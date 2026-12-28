'use client'

import { ClubLogo } from './ClubLogo'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { logout } from '@/app/(auth)/actions'
import { useTheme } from './ThemeProvider'
import { TOGGLEABLE_PAGES, type PageToggles } from '@/lib/page-toggles-shared'


function getInitials(name: string) {
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  return name.slice(0, 2).toUpperCase()
}

export default function MemberNav({
  clubSlug = '',
  clubName = 'Focal Point',
  displayName,
  email,
  role,
  avatarUrl: _avatarUrl,
  customPages: _customPages,
  customTabs: _customTabs,
  pendingCount: _pendingCount,
  pageToggles,
  navPageOrder,
  navTabOrder,
  logoUrl,
}: {
  clubSlug?:          string
  clubName?:          string
  displayName:        string
  email:              string
  role:               string | null
  avatarUrl?:         string | null
  customPages?:       unknown[]
  customTabs?:        unknown[]
  pendingCount?:      number
  pageToggles?:       PageToggles
  navPageOrder?:      Record<string, string[]>
  navTabOrder?:       string[]
  logoUrl?:           string
}) {
  const base = `/${clubSlug}`

  const on: PageToggles = pageToggles
    ?? Object.fromEntries(TOGGLEABLE_PAGES.map(k => [k, true])) as PageToggles

  // sortId → page switch (core pages have no switch and are always shown)
  const SORT_ID_TOGGLE: Record<string, keyof PageToggles> = {
    'builtin:comp-results':     'comp_results',
    'builtin:comp-standings':   'comp_standings',
    'builtin:about':            'about',
    'builtin:member-directory': 'member_directory',
    'builtin:resources':        'resources',
    'builtin:club-galleries':   'galleries',
    'builtin:join':             'join',
  }
  const isOn = (id: string) => !SORT_ID_TOGGLE[id] || on[SORT_ID_TOGGLE[id]]

  // Canonical sortId → nav link mapping
  const BUILTIN_LINKS: Record<string, { href: string; label: string }> = {
    'builtin:my-images':        { href: `${base}/library`,                    label: 'My library' },
    'builtin:my-galleries':     { href: `${base}/library/galleries`,          label: 'My galleries' },
    'builtin:comp-current':     { href: `${base}/competitions`,               label: 'Current' },
    'builtin:comp-results':     { href: `${base}/competitions/results`,       label: 'Results' },
    'builtin:comp-standings':   { href: `${base}/our-club/members/standings`, label: 'Standings' },
    'builtin:about':            { href: `${base}/our-club/about`,             label: 'About our club' },
    'builtin:member-directory': { href: `${base}/our-club/members`,          label: 'Member directory' },
    'builtin:resources':        { href: `${base}/resources`,                 label: 'Resources' },
    'builtin:club-galleries':   { href: `${base}/our-club/galleries`,        label: 'Club galleries' },
    'builtin:join':             { href: `${base}/our-club/join`,             label: 'Join / Renew' },
  }

  // Apply nav_page_order for a group, falling back to default order
  function orderedLinks(
    group: string,
    defaults: { href: string; label: string }[],
  ): { href: string; label: string }[] {
    const order = navPageOrder?.[group]
    if (!order?.length) return defaults
    return order
      .filter(id => id.startsWith('builtin:') && BUILTIN_LINKS[id])
      .filter(isOn)
      .map(id => BUILTIN_LINKS[id])
  }

  const myImagesLinks = orderedLinks('images', [
    BUILTIN_LINKS['builtin:my-images'],
    BUILTIN_LINKS['builtin:my-galleries'],
  ])

  const competitionsLinks = orderedLinks('competitions', [
    BUILTIN_LINKS['builtin:comp-current'],
    ...(on.comp_results   ? [BUILTIN_LINKS['builtin:comp-results']]   : []),
    ...(on.comp_standings ? [BUILTIN_LINKS['builtin:comp-standings']] : []),
  ])

  const ourClubLinks = orderedLinks('our-club', [
    ...(on.about            ? [BUILTIN_LINKS['builtin:about']]            : []),
    ...(on.member_directory ? [BUILTIN_LINKS['builtin:member-directory']] : []),
    ...(on.resources        ? [BUILTIN_LINKS['builtin:resources']]        : []),
    ...(on.galleries        ? [BUILTIN_LINKS['builtin:club-galleries']]   : []),
    ...(on.join             ? [BUILTIN_LINKS['builtin:join']]             : []),
  ])

  const pathname = usePathname()
  const { theme, toggle } = useTheme()
  const [userOpen,     setUserOpen]     = useState(false)
  const [myImgOpen,    setMyImgOpen]    = useState(false)
  const [compOpen,     setCompOpen]     = useState(false)
  const [ourClubOpen,  setOurClubOpen]  = useState(false)
  const userRef    = useRef<HTMLDivElement>(null)
  const myImgRef   = useRef<HTMLDivElement>(null)
  const compRef    = useRef<HTMLDivElement>(null)
  const ourClubRef = useRef<HTMLDivElement>(null)


  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (userRef.current    && !userRef.current.contains(e.target as Node))    setUserOpen(false)
      if (myImgRef.current   && !myImgRef.current.contains(e.target as Node))   setMyImgOpen(false)
      if (compRef.current    && !compRef.current.contains(e.target as Node))    setCompOpen(false)
      if (ourClubRef.current && !ourClubRef.current.contains(e.target as Node)) setOurClubOpen(false)
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') { setUserOpen(false); setMyImgOpen(false); setCompOpen(false); setOurClubOpen(false) }
    }
    document.addEventListener('mousedown', handleClick)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleClick)
      document.removeEventListener('keydown', handleKey)
    }
  }, [])

  const initials = getInitials(displayName)
  const isMyImagesActive = pathname.startsWith(`/${clubSlug}/library`)
  // Standings lives under our-club/ but belongs to the Competitions tab
  const isStandings      = pathname.startsWith(`/${clubSlug}/our-club/members/standings`)
  const isCompActive     = pathname.startsWith(`/${clubSlug}/competitions`) || isStandings
  const isOurClubActive  = pathname.startsWith(`/${clubSlug}/our-club`) && !isStandings

  // Build tab definitions in admin-specified order (fallback: default order)
  const DEFAULT_TAB_ORDER = ['home', 'calendar', 'images', 'competitions', 'our-club']
  const orderedTabIds = navTabOrder?.length
    ? navTabOrder.filter(id => DEFAULT_TAB_ORDER.includes(id))
    : DEFAULT_TAB_ORDER

  const chevron = (open: boolean) => (
    <svg className={`h-3 w-3 transition-transform ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
    </svg>
  )

  const dropdownMenu = (links: { href: string; label: string }[], onClose: () => void) => (
    <div className="absolute left-0 top-full z-50 mt-2 w-52 overflow-hidden rounded-xl border border-border-default bg-surface-2 shadow-lg">
      {links.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          onClick={onClose}
          className={`flex items-center px-4 py-2.5 text-sm transition-colors hover:bg-surface-1 ${
            pathname === href || pathname.startsWith(href + '/')
              ? 'font-medium text-content-primary'
              : 'text-content-secondary'
          }`}
        >
          {label}
        </Link>
      ))}
    </div>
  )

  return (
    <header className="border-b border-border-default bg-surface-2">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">

        {/* Left: brand + nav links */}
        <nav className="flex items-center gap-6">
          {/* Logo / club name */}
          <div className="mr-2 flex items-center gap-2 flex-shrink-0">
            {logoUrl && <ClubLogo url={logoUrl} name={clubName} height={32} maxWidth={120} />}
            <span
              className="font-[family-name:var(--font-lora)]"
              style={{ fontSize: 17, fontWeight: 700, color: 'var(--action-primary)', letterSpacing: '-0.01em', lineHeight: 1 }}
            >
              {clubName}
            </span>
          </div>

          {/* Nav tabs in admin-specified order */}
          {orderedTabIds.map(tabId => {
            if (tabId === 'home') return (
              <Link key="home" href={base}
                className={`text-sm transition-colors ${pathname === base ? 'font-medium text-content-primary' : 'text-content-secondary hover:text-content-primary'}`}
              >Home</Link>
            )
            if (tabId === 'calendar') return !on.calendar ? null : (
              <Link key="calendar" href={`${base}/calendar`}
                className={`text-sm transition-colors ${pathname === `${base}/calendar` ? 'font-medium text-content-primary' : 'text-content-secondary hover:text-content-primary'}`}
              >Calendar</Link>
            )
            if (tabId === 'images') return (
              <div key="images" className="relative" ref={myImgRef}>
                <button onClick={() => setMyImgOpen(o => !o)} aria-expanded={myImgOpen}
                  className={`flex items-center gap-1 text-sm transition-colors ${isMyImagesActive ? 'font-medium text-content-primary' : 'text-content-secondary hover:text-content-primary'}`}
                >
                  My Images {chevron(myImgOpen)}
                </button>
                {myImgOpen && dropdownMenu(myImagesLinks, () => setMyImgOpen(false))}
              </div>
            )
            if (tabId === 'competitions') return !on.competitions ? null : (
              <div key="competitions" className="relative" ref={compRef}>
                <button onClick={() => setCompOpen(o => !o)} aria-expanded={compOpen}
                  className={`flex items-center gap-1 text-sm transition-colors ${isCompActive ? 'font-medium text-content-primary' : 'text-content-secondary hover:text-content-primary'}`}
                >
                  Competitions {chevron(compOpen)}
                </button>
                {compOpen && dropdownMenu(competitionsLinks, () => setCompOpen(false))}
              </div>
            )
            if (tabId === 'our-club') return ourClubLinks.length === 0 ? null : (
              <div key="our-club" className="relative" ref={ourClubRef}>
                <button onClick={() => setOurClubOpen(o => !o)} aria-expanded={ourClubOpen}
                  className={`flex items-center gap-1 text-sm transition-colors ${isOurClubActive ? 'font-medium text-content-primary' : 'text-content-secondary hover:text-content-primary'}`}
                >
                  Our Club {chevron(ourClubOpen)}
                </button>
                {ourClubOpen && dropdownMenu(ourClubLinks, () => setOurClubOpen(false))}
              </div>
            )
            return null
          })}
        </nav>

        {/* Right: avatar + dropdown */}
        <div className="relative" ref={userRef}>
          <button
            onClick={() => setUserOpen(o => !o)}
            className="flex items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-surface-1 transition-colors"
            aria-expanded={userOpen}
            aria-haspopup="true"
          >
            {/* Initials circle */}
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-action-primary text-xs font-bold text-white">
              {initials}
            </span>
            {/* Chevron */}
            <svg
              className={`h-3.5 w-3.5 text-content-tertiary transition-transform ${userOpen ? 'rotate-180' : ''}`}
              fill="none" stroke="currentColor" viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {userOpen && (
            <div className="absolute right-0 top-full z-50 mt-1.5 w-60 overflow-hidden rounded-xl border border-border-default bg-surface-2 shadow-lg">

              {/* User identity */}
              <div className="border-b border-border-subtle px-4 py-3">
                <p className="font-semibold text-content-primary">{displayName}</p>
                <p className="mt-0.5 text-sm text-content-secondary">{email}</p>
              </div>

              {/* Menu items */}
              <div className="py-1">
                <Link
                  href={`${base}/profile`}
                  onClick={() => setUserOpen(false)}
                  className="flex items-center px-4 py-2 text-sm text-content-primary hover:bg-surface-1 transition-colors"
                >
                  Profile
                </Link>

                {role === 'admin' && (
                  <Link
                    href={`${base}/admin`}
                    onClick={() => setUserOpen(false)}
                    className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-action-primary hover:bg-surface-1 transition-colors"
                  >
                    <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    Admin
                  </Link>
                )}

                {/* Theme toggle */}
                <button
                  onClick={toggle}
                  className="flex w-full items-center justify-between px-4 py-2 text-sm text-content-primary hover:bg-surface-1 transition-colors"
                >
                  <span className="flex items-center gap-2">
                    {theme === 'dark' ? (
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                      </svg>
                    ) : (
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                      </svg>
                    )}
                    {theme === 'dark' ? 'Dark mode' : 'Light mode'}
                  </span>
                  {/* Toggle pill */}
                  <span className={`flex h-5 w-9 items-center rounded-full px-0.5 transition-colors ${theme === 'dark' ? 'bg-surface-1' : 'bg-surface-1'}`}>
                    <span className={`h-4 w-4 rounded-full bg-surface-2 shadow transition-transform ${theme === 'dark' ? 'translate-x-4' : 'translate-x-0'}`} />
                  </span>
                </button>

                <div className="my-1 border-t border-border-subtle" />

                <form action={logout}>
                  <button
                    type="submit"
                    className="flex w-full items-center px-4 py-2 text-sm text-content-secondary hover:bg-surface-1 transition-colors"
                  >
                    Log out
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>

      </div>
    </header>
  )
}
