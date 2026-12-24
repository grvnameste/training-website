'use client'

import React, { useCallback, useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Award,
  BadgeCheck,
  ChevronLeft,
  Loader2,
  Plus,
  ShieldCheck,
  X,
} from 'lucide-react'
import { toast } from 'sonner'

const QuizSkills = dynamic(() => import('@/components/QuizSkills'), {
  ssr: false,
  loading: () => (
    <div className="h-40 flex items-center justify-center animate-pulse text-slate-400 font-medium text-sm">
      Loading practice quizzes...
    </div>
  ),
})

type SkillStatus = 'not_attempted' | 'in_progress' | 'verified' | 'exhausted'

interface Skill {
  id: string
  name: string
  slug: string
  category: string | null
  selfRating: number
  level: string
  verifiedRating: number | null
  status: SkillStatus
  attemptsUsed: number
  attemptsLeft: number
  assessmentId: string | null
  passScore: number | null
  questionCount: number | null
}

const statusStyles: Record<SkillStatus, string> = {
  verified: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  in_progress: 'bg-blue-50 text-blue-700 border-blue-200',
  exhausted: 'bg-rose-50 text-rose-700 border-rose-200',
  not_attempted: 'bg-slate-50 text-slate-600 border-slate-200',
}

const statusLabels: Record<SkillStatus, string> = {
  verified: 'Verified',
  in_progress: 'In progress',
  exhausted: 'Attempts used',
  not_attempted: 'Not verified',
}

export default function StudentSkillsPage() {
  const router = useRouter()
  const [skills, setSkills] = useState<Skill[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [skillText, setSkillText] = useState('')

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/me/skills', { cache: 'no-store' })
      if (!res.ok) throw new Error(`Failed to load skills (${res.status})`)
      const data = await res.json()
      setSkills(Array.isArray(data.skills) ? data.skills : [])
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to load skills')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function readError(res: Response) {
    try {
      const body = await res.json()
      return body?.error ?? `Request failed (${res.status})`
    } catch {
      return `Request failed (${res.status})`
    }
  }

  const addSkill = async (raw?: string) => {
    const name = (raw ?? skillText).trim()
    if (!name) {
      toast.error('Please enter a skill name.')
      return
    }
    if (skills.some((skill) => skill.name.toLowerCase() === name.toLowerCase())) {
      toast.info(`"${name}" is already in your portfolio.`)
      return
    }

    setBusy(true)
    try {
      const res = await fetch('/api/me/skills', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      })
      if (!res.ok) throw new Error(await readError(res))
      setSkillText('')
      toast.success(`Added "${name}" to your skill portfolio.`)
      await load()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to add skill')
    } finally {
      setBusy(false)
    }
  }

  const rateSkill = async (skill: Skill, selfRating: number) => {
    setSkills((prev) =>
      prev.map((item) => (item.id === skill.id ? { ...item, selfRating } : item))
    )
    try {
      const res = await fetch('/api/me/skills', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: skill.id, selfRating }),
      })
      if (!res.ok) throw new Error(await readError(res))
      const data = await res.json()
      setSkills((prev) =>
        prev.map((item) => (item.id === skill.id ? { ...item, ...data.skill } : item))
      )
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to save rating')
      await load()
    }
  }

  const removeSkill = async (skill: Skill) => {
    setBusy(true)
    try {
      const res = await fetch(`/api/me/skills?id=${encodeURIComponent(skill.id)}`, {
        method: 'DELETE',
      })
      if (!res.ok) throw new Error(await readError(res))
      toast.success(`Removed "${skill.name}".`)
      await load()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to remove skill')
    } finally {
      setBusy(false)
    }
  }

  const startAssessment = async (skill: Skill) => {
    if (!skill.assessmentId) {
      toast.info(`No verified assessment is available for ${skill.name} yet.`)
      return
    }
    setBusy(true)
    try {
      const res = await fetch(`/api/me/assessments/${skill.assessmentId}/attempts`, {
        method: 'POST',
      })
      if (!res.ok) throw new Error(await readError(res))
      router.push(`/student/skills/assessments/${skill.assessmentId}`)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to start assessment')
    } finally {
      setBusy(false)
    }
  }

  const verifiedCount = skills.filter((skill) => skill.status === 'verified').length
  const suggestions = ['JavaScript', 'TypeScript', 'React', 'Node.js', 'Appium', 'SQL']

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-4 border-b border-slate-200">
        <div className="space-y-2">
          <Link
            href="/student/dashboard"
            className="group inline-flex items-center text-xs font-bold text-slate-500 hover:text-blue-600 transition-colors"
          >
            <ChevronLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
            Back to Student Dashboard
          </Link>
          <h1 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight">
            Verified <span className="text-blue-600">Skills Portfolio</span>
          </h1>
          <p className="text-slate-500 text-sm md:text-base max-w-xl leading-relaxed">
            Rate yourself, then prove it. Each skill allows three assessment attempts and needs
            70% or more to earn a verified badge.
          </p>
        </div>

        <div className="bg-white p-4 rounded-2xl shadow-xs border border-slate-200 flex items-center gap-4 self-start md:self-auto">
          <div className="h-12 w-12 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-sm">
            <Award size={24} />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              Verified skills
            </p>
            <p className="text-lg font-black text-slate-900">
              {verifiedCount} / {skills.length}
            </p>
          </div>
        </div>
      </div>

      <Card className="border border-slate-200 shadow-xs bg-white rounded-2xl overflow-hidden">
        <CardContent className="p-6 md:p-8 space-y-6">
          <div className="relative">
            <Input
              value={skillText}
              onChange={(e) => setSkillText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && void addSkill()}
              placeholder="Add a skill, e.g. PostgreSQL"
              className="h-14 pr-32 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-base bg-slate-50/50"
            />
            <Button
              onClick={() => void addSkill()}
              disabled={busy}
              className="absolute right-2 top-2 h-10 px-5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs gap-1.5"
            >
              <Plus size={15} /> Add Skill
            </Button>
          </div>

          <div className="flex flex-wrap gap-2">
            {suggestions.map((suggestion) => {
              const added = skills.some(
                (skill) => skill.name.toLowerCase() === suggestion.toLowerCase()
              )
              return (
                <button
                  key={suggestion}
                  type="button"
                  disabled={added || busy}
                  onClick={() => void addSkill(suggestion)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                    added
                      ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-default'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-900 hover:text-white hover:border-slate-900'
                  }`}
                >
                  {added ? `✓ ${suggestion}` : `+ ${suggestion}`}
                </button>
              )
            })}
          </div>
        </CardContent>
      </Card>

      <Card className="border border-slate-200 shadow-xs bg-white rounded-2xl overflow-hidden">
        <CardContent className="p-0">
          {loading ? (
            <div className="h-40 flex items-center justify-center text-slate-400 text-sm gap-2">
              <Loader2 size={16} className="animate-spin" /> Loading your portfolio...
            </div>
          ) : skills.length === 0 ? (
            <p className="p-8 text-slate-400 italic text-sm">
              No skills yet. Add the technologies you want to be assessed on.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="text-left px-6 py-3 font-bold">Skill</th>
                    <th className="text-left px-4 py-3 font-bold">Self rating</th>
                    <th className="text-left px-4 py-3 font-bold">Level</th>
                    <th className="text-left px-4 py-3 font-bold">Verified</th>
                    <th className="text-left px-4 py-3 font-bold">Attempts</th>
                    <th className="text-left px-4 py-3 font-bold">Status</th>
                    <th className="text-right px-6 py-3 font-bold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {skills.map((skill) => (
                    <tr key={skill.id} className="hover:bg-slate-50/60">
                      <td className="px-6 py-4">
                        <p className="font-semibold text-slate-900">{skill.name}</p>
                        {skill.category ? (
                          <p className="text-[11px] text-slate-400 uppercase tracking-wide">
                            {skill.category}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-4 py-4 min-w-[160px]">
                        <div className="flex items-center gap-2">
                          <input
                            type="range"
                            min={0}
                            max={100}
                            step={5}
                            value={skill.selfRating}
                            onChange={(e) => void rateSkill(skill, Number(e.target.value))}
                            className="w-24 accent-blue-600"
                            aria-label={`Self rating for ${skill.name}`}
                          />
                          <span className="text-xs font-bold text-slate-700 w-8">
                            {skill.selfRating}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-4 capitalize text-slate-600">{skill.level}</td>
                      <td className="px-4 py-4">
                        {skill.verifiedRating != null ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                            <BadgeCheck size={15} /> {skill.verifiedRating}%
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-slate-600">
                        {skill.attemptsUsed} / {skill.attemptsUsed + skill.attemptsLeft}
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`px-2 py-1 rounded-md text-[11px] font-bold border ${statusStyles[skill.status]}`}
                        >
                          {statusLabels[skill.status]}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-2">
                          {skill.status === 'verified' ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                              <ShieldCheck size={14} /> Verified
                            </span>
                          ) : (
                            <Button
                              size="sm"
                              disabled={busy || !skill.assessmentId || skill.attemptsLeft === 0}
                              onClick={() => void startAssessment(skill)}
                              className="bg-blue-600 hover:bg-blue-700 text-white text-xs"
                            >
                              {skill.status === 'in_progress' ? 'Resume' : 'Get verified'}
                            </Button>
                          )}
                          <button
                            type="button"
                            disabled={busy || skill.status === 'verified'}
                            onClick={() => void removeSkill(skill)}
                            title={
                              skill.status === 'verified'
                                ? 'Verified skills cannot be removed'
                                : `Remove ${skill.name}`
                            }
                            className="text-slate-400 hover:text-rose-600 p-1 rounded disabled:opacity-40 disabled:hover:text-slate-400"
                          >
                            <X size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="space-y-4 pt-4">
        <div>
          <h2 className="text-xl md:text-2xl font-black text-slate-900 tracking-tight">
            Practice Quizzes
          </h2>
          <p className="text-xs md:text-sm text-slate-500">
            Unlimited practice with the quiz engine. Practice does not affect your verified
            rating.
          </p>
        </div>

        <Card className="border border-slate-200 shadow-xs bg-white rounded-2xl p-6 md:p-8">
          <QuizSkills skills={skills.map((skill) => skill.name)} />
        </Card>
      </div>
    </div>
  )
}
