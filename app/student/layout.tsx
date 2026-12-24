'use client'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import { useAuth, useUser } from '@/hooks/useUser'
import { canAccessInstructorPortal } from '@/lib/auth/roles'
import { NotificationBell } from '@/components/notifications/notification-bell'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import {
  BookOpen,
  CreditCard,
  LogOut,
  LayoutDashboard,
  GraduationCap,
  Mic,
  BarChart3,
  ChevronRight,
<<<<<<< HEAD
=======
  Compass,
>>>>>>> 18dac10acb9c080abb3a97bedf8904e43cb6c81e
  Activity,
  FileText,
  Menu,
  PanelLeft,
  User,
  Library,
  ClipboardList,
  FolderKanban,
  X,
  Search,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const NAV_ITEMS = [
  { href: '/student/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
<<<<<<< HEAD
  { href: '/student/my-courses', icon: Library, label: 'My Courses' },
  { href: '/student/assignments', icon: ClipboardList, label: 'Assignments' },
  { href: '/student/projects', icon: FolderKanban, label: 'Projects' },
  { href: '/student/courses', icon: GraduationCap, label: 'Courses' },
=======
  { href: '/student/career-paths', icon: Compass, label: 'Career Paths' },
  { href: '/student/plan', icon: CreditCard, label: 'My Plan' },
  { href: '/student/my-courses', icon: Library, label: 'My Courses' },
  { href: '/student/assignments', icon: ClipboardList, label: 'Assignments' },
  { href: '/student/projects', icon: FolderKanban, label: 'Projects' },
>>>>>>> 18dac10acb9c080abb3a97bedf8904e43cb6c81e
  { href: '/student/skills', icon: BookOpen, label: 'Skills' },
  { href: '/student/activity', icon: Activity, label: 'Activity' },
  { href: '/student/result', icon: BarChart3, label: 'Result' },
  { href: '/student/interview', icon: Mic, label: 'Interview' },
  { href: '/student/resume', icon: FileText, label: 'Resume' },
  { href: '/student/profile', icon: User, label: 'Profile' },
]

export default function StudentLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const pathname = usePathname()

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [query, setQuery] = useState('')

  const userMenuRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  const { user, isLoaded } = useUser()
  const { signOut } = useAuth()

  useEffect(() => {
    if (!isLoaded) return
    if (!user) {
      router.replace('/login')
      return
    }
    if (canAccessInstructorPortal(user.role, user.companies)) {
      router.replace('/instructor/dashboard')
    }
  }, [user, isLoaded, router])

  useEffect(() => {
    setMobileMenuOpen(false)
    setUserMenuOpen(false)
    setQuery('')
  }, [pathname])

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  const handleLogout = async () => {
    await signOut()
    router.replace('/login')
  }

  const sectionLabel = useMemo(() => {
    const match = NAV_ITEMS.filter(
      (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
    ).sort((a, b) => b.href.length - a.href.length)[0]
    return match?.label ?? 'Dashboard'
  }, [pathname])

  const trimmedQuery = query.trim().toLowerCase()
  const searchMatches = trimmedQuery
    ? NAV_ITEMS.filter((item) =>
        item.label.toLowerCase().includes(trimmedQuery)
      )
    : []

  if (!isLoaded || !user) return null

  const showLabel = sidebarOpen || mobileMenuOpen

  return (
    <div className="min-h-screen bg-white font-sans text-slate-900">
      {/* MOBILE BACKDROP */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/30 md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      <div className="flex">
        {/* SIDEBAR */}
        <aside
          className={cn(
            'fixed inset-y-0 left-0 z-40 flex w-[268px] flex-col border-r border-slate-200/70 bg-white transition-all duration-200 ease-in-out',
            mobileMenuOpen ? 'translate-x-0' : '-translate-x-full',
            'md:sticky md:top-0 md:h-screen md:translate-x-0',
            sidebarOpen ? 'md:w-[264px]' : 'md:w-[84px]'
          )}
        >
          <div className="flex h-16 shrink-0 items-center justify-between gap-2 px-4">
            <Link
              href="/student/dashboard"
              className="flex items-center overflow-hidden transition hover:opacity-80"
              aria-label="ReadNRevise dashboard"
            >
              {showLabel ? (
                <Image
                  src="/assets/Readnrevise_logo.png"
                  alt="ReadNRevise Logo"
                  width={140}
                  height={35}
                  priority
                  className="h-7 w-auto"
                />
              ) : (
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-sm font-bold text-white">
                  R
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-50 hover:text-slate-700 md:hidden"
            >
              <X size={18} />
            </button>
          </div>

          <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-4">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`)

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={item.label}
                  className={cn(
                    'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] transition-colors',
                    active
                      ? 'bg-slate-100 font-semibold text-slate-900'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
                    showLabel ? 'justify-start' : 'justify-center'
                  )}
                >
                  <Icon size={19} strokeWidth={1.8} className="shrink-0" />
                  {showLabel && <span className="truncate">{item.label}</span>}
                </Link>
              )
            })}
          </nav>

          {/* USER CARD */}
          <div className="relative border-t border-slate-100 p-3" ref={userMenuRef}>
            {userMenuOpen && (
              <div className="absolute bottom-full left-3 right-3 mb-1 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
                <Link
                  href="/student/profile"
                  onClick={() => setUserMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 text-sm text-slate-700 transition hover:bg-slate-50"
                >
                  <User size={15} /> My profile
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2 px-3 py-2 text-sm text-red-600 transition hover:bg-red-50"
                >
                  <LogOut size={15} /> Sign out
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setUserMenuOpen((prev) => !prev)}
              aria-label="Account menu"
              className={cn(
                'flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-slate-50',
                showLabel ? 'justify-start' : 'justify-center'
              )}
            >
              {user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user?.name || 'Student avatar'}
                  referrerPolicy="no-referrer"
                  className="h-9 w-9 shrink-0 rounded-lg border border-slate-200 object-cover"
                />
              ) : (
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
                  {user?.email?.charAt(0).toUpperCase()}
                </span>
              )}

              {showLabel && (
                <>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold text-slate-800">
                      {user?.name || 'Student'}
                    </span>
                    <span className="block truncate text-[11px] text-slate-400">
                      {user?.email}
                    </span>
                  </span>
                  <ChevronRight size={15} className="shrink-0 text-slate-400" />
                </>
              )}
            </button>
          </div>
        </aside>

        {/* MAIN */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 border-b border-slate-100 bg-white/85 backdrop-blur">
            <div className="flex h-16 items-center justify-between gap-3 px-4 md:px-8">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Open navigation menu"
                  className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900 md:hidden"
                >
                  <Menu size={20} />
                </button>

                <button
                  type="button"
                  onClick={() => setSidebarOpen((prev) => !prev)}
                  aria-label="Toggle sidebar"
                  className="hidden rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-50 hover:text-slate-700 md:block"
                >
                  <PanelLeft size={19} strokeWidth={1.8} />
                </button>

                <nav
                  aria-label="Breadcrumb"
                  className="flex min-w-0 items-center gap-1.5 text-sm"
                >
                  <Link
                    href="/"
                    className="text-slate-500 transition hover:text-slate-900"
                  >
                    Home
                  </Link>
                  <ChevronRight size={14} className="text-slate-300" />
                  <span className="truncate font-medium text-slate-900">
                    {sectionLabel}
                  </span>
                </nav>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative hidden sm:block">
                  <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 transition focus-within:border-slate-300 focus-within:bg-white">
                    <Search size={16} className="shrink-0 text-slate-400" />
                    <input
                      ref={searchRef}
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && searchMatches[0]) {
                          setQuery('')
                          router.push(searchMatches[0].href)
                        }
                        if (e.key === 'Escape') {
                          setQuery('')
                          e.currentTarget.blur()
                        }
                      }}
                      placeholder="Search"
                      aria-label="Search pages"
                      className="w-32 bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400 lg:w-44"
                    />
                    <kbd className="hidden rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-400 lg:inline-block">
                      Ctrl
                    </kbd>
                    <kbd className="hidden rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-400 lg:inline-block">
                      K
                    </kbd>
                  </div>

                  {trimmedQuery.length > 0 && (
                    <div className="absolute right-0 top-full z-30 mt-2 w-64 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                      {searchMatches.length === 0 ? (
                        <p className="px-3 py-2 text-xs text-slate-400">
                          No pages found
                        </p>
                      ) : (
                        searchMatches.map((item) => {
                          const Icon = item.icon
                          return (
                            <Link
                              key={item.href}
                              href={item.href}
                              onClick={() => setQuery('')}
                              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-700 transition hover:bg-slate-50"
                            >
                              <Icon size={16} className="text-slate-400" />
                              {item.label}
                            </Link>
                          )
                        })
                      )}
                    </div>
                  )}
                </div>

                <NotificationBell />
              </div>
            </div>
          </header>

          <main className="min-w-0 flex-1">
            <div className="mx-auto w-full max-w-[1400px] px-4 py-6 md:px-8 md:py-8">
              {children}
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}
