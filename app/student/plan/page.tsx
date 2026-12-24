'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  CalendarClock,
  Check,
  Compass,
  Loader2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'

type Plan = {
  id: string
  slug: string
  name: string
  tagline: string | null
  description: string | null
  price: number
  currency: string
  interval: string
  features: string[]
  isFeatured: boolean
}

type StudentPlan = {
  id: string
  status: string
  source: string
  startedAt: string
  currentPeriodEnd: string
  cancelledAt: string | null
  plan: Plan
}

type PlanResponse = {
  active: StudentPlan | null
  history: StudentPlan[]
  planActive: boolean
  availablePlans: Plan[]
}

function formatPrice(plan: Plan) {
  const amount = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: plan.currency || 'INR',
    maximumFractionDigits: 0,
  }).format(plan.price)
  return `${amount} / ${plan.interval === 'year' ? 'year' : 'month'}`
}

function formatDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

export default function StudentPlanPage() {
  const [data, setData] = useState<PlanResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [busySlug, setBusySlug] = useState<string | null>(null)
  const [cancelling, setCancelling] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/me/plan', { cache: 'no-store' })
      const payload = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(payload?.error || 'Could not load your plan')
      setData(payload)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not load your plan')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const activate = async (slug: string) => {
    setBusySlug(slug)
    setMessage(null)
    try {
      const res = await fetch('/api/me/plan/activate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planSlug: slug }),
      })
      const payload = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(payload?.error || 'Could not activate this plan')
      await load()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not activate this plan')
    } finally {
      setBusySlug(null)
    }
  }

  const cancel = async () => {
    setCancelling(true)
    setMessage(null)
    try {
      const res = await fetch('/api/me/plan/cancel', { method: 'POST' })
      const payload = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(payload?.error || 'Could not cancel your plan')
      await load()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not cancel your plan')
    } finally {
      setCancelling(false)
    }
  }

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    )
  }

  const active = data?.active ?? null
  const plans = data?.availablePlans ?? []

  // Determine if plan is active or cancelled but still valid until period end
  const now = new Date()
  const periodEnd = active?.currentPeriodEnd ? new Date(active.currentPeriodEnd) : null
  const hasValidPeriodEnd = periodEnd != null && periodEnd > now
  const planActive = active?.status !== 'cancelled' || hasValidPeriodEnd
  const isCancelledButValid = active?.status === 'cancelled' && hasValidPeriodEnd

  // Use a narrowed active plan for safe rendering
  const activePlan = active ?? null
  const isActiveOrCancelledValid = planActive || isCancelledButValid

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
          Membership
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">
          My plan
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          One plan unlocks every course and career pathway. Switch or cancel whenever you
          like.
        </p>
      </div>

      {message && (
        <Card className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {message}
        </Card>
      )}

      {isActiveOrCancelledValid ? (
        <Card className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-white">
                <ShieldCheck className="h-3.5 w-3.5" />
                {activePlan ? (activePlan.status !== 'cancelled' ? 'Active' : 'Cancelled (access until)') : 'Active'}
              </span>
              <h2 className="mt-3 text-2xl font-semibold text-slate-900">
                {activePlan?.plan?.name ?? 'Plan'}
              </h2>
              <p className="mt-1 text-sm text-slate-700">
                {activePlan?.plan ? formatPrice(activePlan.plan) : '₹0 / month'}
              </p>
            </div>
            <div className="text-sm text-slate-700">
              <p className="flex items-center gap-2 font-medium">
                <CalendarClock className="h-4 w-4 text-emerald-700" />
                {activePlan ? (activePlan.status === 'active' ? 'Renews on' : 'Access until') : 'Renews on'}
                {activePlan?.currentPeriodEnd ? formatDate(activePlan.currentPeriodEnd) : '—'}
              </p>
              <p className="mt-1 text-xs uppercase tracking-widest text-slate-500">
                Source: {activePlan?.source ?? 'self'}
              </p>
            </div>
          </div>

          <ul className="mt-5 grid gap-2 sm:grid-cols-2">
            {activePlan?.plan?.features.map((feature) => (
              <li key={feature} className="flex items-start gap-2 text-sm text-slate-700">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                {feature}
              </li>
            ))}
          </ul>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/student/career-paths">
              <Button variant="outline" className="rounded-xl border-slate-300">
                <Compass className="mr-2 h-4 w-4" /> Browse career paths
              </Button>
            </Link>
            {activePlan ? (
              activePlan.status === 'active' ? (
                <Button
                  variant="ghost"
                  className="rounded-xl text-slate-600"
                  onClick={cancel}
                  disabled={cancelling}
                >
                  {cancelling ? 'Cancelling…' : 'Cancel plan'}
                </Button>
              ) : (
                <p className="self-center text-xs text-slate-600">
                  Your plan has been cancelled and will not renew.
                </p>
              )
            ) : (
              <p className="self-center text-xs text-slate-600">
                Your plan has been cancelled and will not renew.
              </p>
            )}
          </div>
        </Card>
      ) : (
        <Card className="rounded-2xl border border-dashed border-slate-300 bg-white p-8">
          <span className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-blue-700">
            <Sparkles className="h-3.5 w-3.5" /> No active plan
          </span>
          <h2 className="mt-3 text-xl font-semibold text-slate-900">
            Choose a plan to unlock every course
          </h2>
          <p className="mt-1 max-w-xl text-sm text-slate-600">
            Plans replace per-course purchase. While a plan is active you can enroll in any
            course in any career pathway, in the pathway's recommended order.
          </p>
        </Card>
      )}

      <div>
        <h2 className="text-sm font-semibold uppercase tracking-widest text-slate-500">
          {planActive || isCancelledButValid ? 'Switch plan' : 'Available plans'}
        </h2>
        <div className="mt-4 grid gap-5 md:grid-cols-3">
          {plans.map((plan) => {
            const isCurrent = active?.plan.slug === plan.slug
            return (
              <div
                key={plan.id}
                className={`flex flex-col rounded-2xl border p-6 ${
                  plan.isFeatured ? 'border-blue-300 bg-white shadow-md' : 'border-slate-200 bg-white'
                }`}
              >
                <h3 className="text-lg font-semibold text-slate-900">{plan.name}</h3>
                {plan.tagline && <p className="mt-1 text-sm text-slate-500">{plan.tagline}</p>}
                <p className="mt-4 text-2xl font-bold text-slate-900">{formatPrice(plan)}</p>
                <ul className="mt-4 flex-1 space-y-2">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2 text-sm text-slate-700">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      {feature}
                    </li>
                  ))}
                </ul>
                <Button
                  className="mt-5 h-11 w-full rounded-xl bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60"
                  disabled={isCurrent || busySlug !== null}
                  onClick={() => activate(plan.slug)}
                >
                  {isCurrent ? (
                    'Current plan'
                  ) : busySlug === plan.slug ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : planActive ? (
                    'Switch to this plan'
                  ) : (
                    'Choose this plan'
                  )}
                </Button>
              </div>
            )
          })}
        </div>
        <p className="mt-4 text-xs text-slate-500">
          Payment is simulated in this environment; choosing a plan activates it immediately.
        </p>
      </div>

      {data && data.history.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-widest text-slate-500">
            Plan history
          </h2>
          <div className="mt-3 overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-widest text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Plan</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Started</th>
                  <th className="px-5 py-3 font-medium">Period end</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.history.map((entry) => (
                  <tr key={entry.id}>
                    <td className="px-5 py-3 font-medium text-slate-800">{entry.plan.name}</td>
                    <td className="px-5 py-3 capitalize text-slate-600">{entry.status}</td>
                    <td className="px-5 py-3 text-slate-600">{formatDate(entry.startedAt)}</td>
                    <td className="px-5 py-3 text-slate-600">{formatDate(entry.currentPeriodEnd)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}