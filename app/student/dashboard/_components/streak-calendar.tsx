'use client'

import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']

export function StreakCalendar() {
  const today = new Date()
  const [cursor, setCursor] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1)
  )

  const year = cursor.getFullYear()
  const month = cursor.getMonth()
  const firstWeekday = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const cells: (number | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ]

  const monthLabel = cursor.toLocaleString('en-US', {
    month: 'long',
    year: 'numeric',
  })

  const shiftMonth = (delta: number) =>
    setCursor(new Date(year, month + delta, 1))

  return (
    <div className="rounded-2xl bg-white p-4">
      <div className="flex items-center justify-between pb-3">
        <button
          type="button"
          onClick={() => shiftMonth(-1)}
          aria-label="Previous month"
          className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-50 hover:text-slate-700"
        >
          <ChevronLeft size={16} />
        </button>
        <p className="text-sm font-semibold text-slate-900">{monthLabel}</p>
        <button
          type="button"
          onClick={() => shiftMonth(1)}
          aria-label="Next month"
          className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-50 hover:text-slate-700"
        >
          <ChevronRight size={16} />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-y-2 text-center">
        {WEEKDAYS.map((day) => (
          <span key={day} className="text-[11px] font-medium text-slate-400">
            {day}
          </span>
        ))}

        {cells.map((day, index) => {
          if (day === null) return <span key={`blank-${index}`} />

          const date = new Date(year, month, day)
          const isToday =
            date.getFullYear() === today.getFullYear() &&
            date.getMonth() === today.getMonth() &&
            date.getDate() === today.getDate()
          const isFuture = date.getTime() > today.getTime()

          return (
            <span key={`day-${day}`} className="flex justify-center">
              <span
                className={cn(
                  'flex h-8 w-8 items-center justify-center rounded-full text-[13px]',
                  isToday
                    ? 'bg-slate-900 font-semibold text-white'
                    : isFuture
                      ? 'text-slate-300'
                      : 'text-slate-600'
                )}
              >
                {day}
              </span>
            </span>
          )
        })}
      </div>
    </div>
  )
}
