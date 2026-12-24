'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { useUser } from '@/hooks/useUser'
import { Check, Loader2, Sparkles } from 'lucide-react'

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

function formatPrice(plan: Plan) {
  const amount = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: plan.currency || 'INR',
    maximumFractionDigits: 0,
  }).format(plan.price)
  return `${amount}/${plan.interval === 'year' ? 'year' : 'month'}`
}

export default function PlansPage() {
  const { user, isLoaded } = useUser()
  const [plans, setPlans] = useState<Plan[]>([])
  const [activePlanSlug, setActivePlanSlug] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isLoaded) return
    let active = true

    const load = async () => {
      try {
        const [plansRes, myPlanRes] = await Promise.all([
          fetch('/api/catalog/plans', { cache: 'no-store' }),
          user ? fetch('/api/me/plan', { cache: 'no-store' }) : Promise.resolve(null),
        ])

        const plansData = await plansRes.json().catch(() => ({}))
        if (!active) return
        setPlans(plansData.plans ?? [])

        if (myPlanRes?.ok) {
          const myPlanData = await myPlanRes.json().catch(() => ({}))
          setActivePlanSlug(myPlanData?.active?.plan?.slug ?? null)
        }
      } catch (error) {
        console.error('Could not load plans', error)
      } finally {
        if (active) setLoading(false)
      }
    }

    void load()
    return () => {
      active = false
    }
  }, [user, isLoaded])

  return (
    <div className="mx-auto max-w-6xl px-6 py-16">
      <div className="mx-auto max-w-2xl text-center">
        <span className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-blue-700">
          <Sparkles className="h-3.5 w-3.5" /> All-access membership
        </span>
        <h1 className="mt-5 text-4xl font-bold tracking-tight text-slate-900">
          One plan. Every course and career path.
        </h1>
        <p className="mt-3 text-base leading-relaxed text-slate-600">
          Pick a plan once and unlock the full catalogue, every career pathway and a
          certificate for each course you finish. No per-course fees.
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center py-24">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        </div>
      ) : plans.length === 0 ? (
        <p className="mt-16 text-center text-sm text-slate-500">
          Plans are being updated. Please check back shortly.
        </p>
      ) : (
        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {plans.map((plan) => {
            const isCurrent = activePlanSlug === plan.slug
            return (
              <div
                key={plan.id}
                className={`relative flex flex-col rounded-2xl border p-7 ${
                  plan.isFeatured
                    ? 'border-blue-300 bg-white shadow-lg shadow-blue-100'
                    : 'border-slate-200 bg-white'
                }`}
              >
                {plan.isFeatured && (
                  <span className="absolute -top-3 left-7 rounded-full bg-blue-600 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-white">
                    Most popular
                  </span>
                )}
                <h2 className="text-lg font-semibold text-slate-900">{plan.name}</h2>
                {plan.tagline && (
                  <p className="mt-1 text-sm text-slate-500">{plan.tagline}</p>
                )}
                <p className="mt-5 text-3xl font-bold text-slate-900">
                  {formatPrice(plan)}
                </p>
                {plan.description && (
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">
                    {plan.description}
                  </p>
                )}
                <ul className="mt-5 space-y-2.5">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2 text-sm text-slate-700">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      {feature}
                    </li>
                  ))}
                </ul>

                <div className="mt-7 pt-2">
                  {isCurrent ? (
                    <Button disabled className="h-11 w-full rounded-xl bg-emerald-50 text-emerald-700">
                      Your current plan
                    </Button>
                  ) : user ? (
                    <Link href="/student/plan" className="block">
                      <Button className="h-11 w-full rounded-xl bg-blue-600 text-white hover:bg-blue-700">
                        {activePlanSlug ? 'Change plan' : 'Choose this plan'}
                      </Button>
                    </Link>
                  ) : (
                    <Link href="/login?redirect_url=/student/plan" className="block">
                      <Button className="h-11 w-full rounded-xl bg-blue-600 text-white hover:bg-blue-700">
                        Get started
                      </Button>
                    </Link>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      <p className="mt-10 text-center text-xs text-slate-500">
        Prices in INR. Plans renew automatically and can be cancelled at any time; access
        continues until the end of the paid period.
      </p>
    </div>
  )
}
