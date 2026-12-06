'use client'

import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  Loader2,
  ShieldAlert,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'

interface AssessmentDetail {
  assessment: {
    id: string
    title: string
    passScore: number
    questionCount: number
    timeLimitMinutes: number | null
    skillName: string
  }
  attempt: { id: string; attemptNo: number } | null
  attempts: {
    id: string
    attemptNo: number
    score: number
    totalQuestions: number
    percentage: number
    passed: boolean
    submittedAt: string | null
  }[]
  maxAttempts: number
  skill: {
    status: 'not_attempted' | 'in_progress' | 'verified' | 'exhausted'
    attemptsUsed: number
    attemptsLeft: number
    verifiedRating: number | null
  } | null
  questions: { id: string; prompt: string; options: string[]; topic: string | null }[]
}

interface ReviewItem {
  id: string
  prompt: string
  options: string[]
  selectedIndex: number | null
  correctIndex: number
  explanation: string | null
  correct: boolean
}

interface SubmitResult {
  passed: boolean
  passScore: number
  attempt: { attemptNo: number; score: number; totalQuestions: number; percentage: number }
  review: ReviewItem[]
}

export default function StudentAssessmentPage() {
  const params = useParams<{ id: string }>()
  const assessmentId = params?.id
  const [detail, setDetail] = useState<AssessmentDetail | null>(null)
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [result, setResult] = useState<SubmitResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    if (!assessmentId) return
    try {
      const res = await fetch(`/api/me/assessments/${assessmentId}`, { cache: 'no-store' })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body?.error ?? `Failed to load assessment (${res.status})`)
      }
      setDetail(await res.json())
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to load assessment')
    } finally {
      setLoading(false)
    }
  }, [assessmentId])

  useEffect(() => {
    void load()
  }, [load])

  const startAttempt = async () => {
    if (!assessmentId) return
    setBusy(true)
    try {
      const res = await fetch(`/api/me/assessments/${assessmentId}/attempts`, {
        method: 'POST',
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body?.error ?? `Failed to start attempt (${res.status})`)
      }
      setAnswers({})
      setResult(null)
      await load()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to start attempt')
    } finally {
      setBusy(false)
    }
  }

  const submit = async () => {
    if (!assessmentId || !detail) return
    const unanswered = detail.questions.filter((question) => answers[question.id] === undefined)
    if (unanswered.length > 0) {
      toast.error(`Answer all questions first (${unanswered.length} left).`)
      return
    }

    setBusy(true)
    try {
      const res = await fetch(`/api/me/assessments/${assessmentId}/attempts`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers }),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body?.error ?? `Failed to submit (${res.status})`)
      }
      const data = await res.json()
      setResult(data)
      toast[data.passed ? 'success' : 'error'](
        data.passed
          ? `Verified ${detail.assessment.skillName} at ${data.attempt.percentage}%`
          : `Scored ${data.attempt.percentage}%. ${data.passScore}% needed to verify.`
      )
      await load()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to submit attempt')
    } finally {
      setBusy(false)
    }
  }

  if (loading) {
    return (
      <div className="h-64 flex items-center justify-center text-slate-400 gap-2 text-sm">
        <Loader2 size={16} className="animate-spin" /> Loading assessment...
      </div>
    )
  }

  if (!detail) {
    return (
      <div className="max-w-3xl mx-auto space-y-4">
        <p className="text-slate-600">This assessment could not be loaded.</p>
        <Link href="/student/skills" className="text-blue-600 font-semibold text-sm">
          Back to skills portfolio
        </Link>
      </div>
    )
  }

  const { assessment, attempt, skill, attempts, questions, maxAttempts } = detail
  const verified = skill?.status === 'verified'

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-16">
      <Link
        href="/student/skills"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-blue-600"
      >
        <ArrowLeft size={14} /> Back to skills portfolio
      </Link>

      <div className="space-y-2">
        <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
          {assessment.title}
        </h1>
        <p className="text-sm text-slate-500">
          {assessment.questionCount} questions · {assessment.passScore}% to pass ·{' '}
          {attempts.length} of {maxAttempts} attempts used
          {assessment.timeLimitMinutes ? ` · ~${assessment.timeLimitMinutes} min` : ''}
        </p>
      </div>

      {verified ? (
        <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-3">
          <BadgeCheck className="text-emerald-600" size={26} />
          <div>
            <p className="font-bold text-emerald-900">
              {assessment.skillName} is verified
              {skill?.verifiedRating != null ? ` at ${skill.verifiedRating}%` : ''}
            </p>
            <p className="text-xs text-emerald-700">
              Verified skills cannot be reassessed or removed.
            </p>
          </div>
        </div>
      ) : skill?.attemptsLeft === 0 ? (
        <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 flex items-center gap-3">
          <ShieldAlert className="text-rose-600" size={24} />
          <div>
            <p className="font-bold text-rose-900">No attempts remaining</p>
            <p className="text-xs text-rose-700">
              All {maxAttempts} attempts for {assessment.skillName} have been used.
            </p>
          </div>
        </div>
      ) : !attempt ? (
        <Card className="border border-slate-200 bg-white rounded-2xl">
          <CardContent className="p-6 space-y-4">
            <p className="text-sm text-slate-600">
              You have {skill?.attemptsLeft ?? maxAttempts} attempt
              {(skill?.attemptsLeft ?? maxAttempts) === 1 ? '' : 's'} left for this skill. The
              assessment is scored on the server; answers are revealed after submission.
            </p>
            <Button
              onClick={() => void startAttempt()}
              disabled={busy}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {busy ? <Loader2 size={15} className="animate-spin" /> : null}
              Start attempt
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-xs font-semibold text-blue-800">
            Attempt {attempt.attemptNo} of {maxAttempts} in progress
          </div>

          {questions.map((question, index) => (
            <Card key={question.id} className="border border-slate-200 bg-white rounded-2xl">
              <CardContent className="p-5 space-y-3">
                <p className="text-sm font-semibold text-slate-900">
                  {index + 1}. {question.prompt}
                </p>
                <div className="space-y-2">
                  {question.options.map((option, optionIndex) => {
                    const selected = answers[question.id] === optionIndex
                    return (
                      <label
                        key={optionIndex}
                        className={`flex items-start gap-3 px-3 py-2 rounded-lg border text-sm cursor-pointer transition-colors ${
                          selected
                            ? 'border-blue-500 bg-blue-50 text-blue-900'
                            : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <input
                          type="radio"
                          name={question.id}
                          checked={selected}
                          onChange={() =>
                            setAnswers((prev) => ({ ...prev, [question.id]: optionIndex }))
                          }
                          className="mt-0.5 accent-blue-600"
                        />
                        <span>{option}</span>
                      </label>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          ))}

          <Button
            onClick={() => void submit()}
            disabled={busy}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            {busy ? <Loader2 size={15} className="animate-spin" /> : null}
            Submit attempt
          </Button>
        </div>
      )}

      {result ? (
        <Card className="border border-slate-200 bg-white rounded-2xl">
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center gap-3">
              {result.passed ? (
                <CheckCircle2 className="text-emerald-600" size={24} />
              ) : (
                <XCircle className="text-rose-600" size={24} />
              )}
              <div>
                <p className="font-black text-slate-900">
                  Attempt {result.attempt.attemptNo}: {result.attempt.percentage}%
                </p>
                <p className="text-xs text-slate-500">
                  {result.attempt.score} / {result.attempt.totalQuestions} correct · pass mark{' '}
                  {result.passScore}%
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {result.review.map((item, index) => (
                <div
                  key={item.id}
                  className={`p-4 rounded-xl border text-sm ${
                    item.correct
                      ? 'border-emerald-200 bg-emerald-50/60'
                      : 'border-rose-200 bg-rose-50/60'
                  }`}
                >
                  <p className="font-semibold text-slate-900">
                    {index + 1}. {item.prompt}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Your answer: {item.selectedIndex != null ? item.options[item.selectedIndex] : 'Not answered'}
                  </p>
                  {!item.correct ? (
                    <p className="text-xs text-emerald-700 font-semibold">
                      Correct: {item.options[item.correctIndex]}
                    </p>
                  ) : null}
                  {item.explanation ? (
                    <p className="mt-1 text-xs text-slate-500">{item.explanation}</p>
                  ) : null}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : null}

      {attempts.length > 0 ? (
        <Card className="border border-slate-200 bg-white rounded-2xl">
          <CardContent className="p-6">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-3">
              Attempt history
            </h2>
            <div className="space-y-2">
              {attempts.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between text-sm text-slate-600"
                >
                  <span>Attempt {item.attemptNo}</span>
                  <span className={item.passed ? 'text-emerald-700 font-semibold' : ''}>
                    {item.submittedAt ? `${item.percentage}%` : 'in progress'}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  )
}
