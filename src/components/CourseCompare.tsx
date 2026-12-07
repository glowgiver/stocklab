import { useEffect, useState } from 'react'
import { useApp } from '../app'
import { Card, H2 } from './ui'

interface Row { course: 'A' | 'B'; students: number; return_invested: number | null; return_portfolio: number | null; invested_share: number | null }

/** Wettbewerb Kurs gegen Kurs: nur Durchschnitte, nie Einzelwerte. Fuehrung = Ø Rendite auf investiertes Geld. */
export default function CourseCompare({ roundId }: { roundId: string }) {
  const { backend, t, locale } = useApp()
  const [rows, setRows] = useState<Row[]>([])
  useEffect(() => {
    backend.rpc<Row[]>('course_comparison', { p_round: roundId }).then(setRows).catch(() => setRows([]))
  }, [backend, roundId])

  if (rows.length < 2) return null
  const num = (v: number, d: number) => v.toLocaleString(locale === 'de' ? 'de-DE' : 'en-US', { minimumFractionDigits: d, maximumFractionDigits: d })
  const pct = (v: number | null) => v === null ? '–' : `${v > 0 ? '+' : ''}${num(Number(v), 2)} %`
  const name = (c: Row['course']) => t(c === 'A' ? 'courseA' : 'courseB')
  const scored = rows.filter(r => r.return_invested !== null).map(r => ({ course: r.course, v: Number(r.return_invested) }))
  const [first, second] = [...scored].sort((a, b) => b.v - a.v)
  const gap = second ? first.v - second.v : null
  const leader = gap !== null && gap >= 0.005 ? first.course : null
  return (
    <Card>
      <H2>{t('coursesTitle')}</H2>
      {gap !== null && (
        <p className="mb-3 text-base font-semibold" data-testid="course-lead">
          {leader ? `🏆 ${t('courseLeads', { name: name(leader), gap: num(gap, 2) })}` : `🤝 ${t('courseTie')}`}
        </p>
      )}
      <div className="mb-3 grid grid-cols-2 gap-3">
        {rows.map(r => (
          <div key={r.course} className={`rounded-xl border-2 p-3 text-center ${leader === r.course ? 'border-amber-400 bg-amber-50' : 'border-slate-200'}`}>
            <div className="text-sm font-medium">{name(r.course)}</div>
            <div className={`text-2xl font-bold tabular-nums ${Number(r.return_invested) < 0 ? 'text-red-700' : 'text-teal-800'}`}>{pct(r.return_invested)}</div>
          </div>
        ))}
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-slate-600">
            <th className="py-1">{t('courseCol')}</th>
            <th className="py-1 text-right">{t('coursePlayers')}</th>
            <th className="py-1 text-right">{t('courseReturnInvested')}</th>
            <th className="py-1 text-right">{t('courseReturnPortfolio')}</th>
            <th className="py-1 text-right">{t('courseShare')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.course} className="border-t border-slate-100 tabular-nums">
              <td className="py-1.5 font-medium">{name(r.course)}</td>
              <td className="py-1.5 text-right">{r.students}</td>
              <td className="py-1.5 text-right">{pct(r.return_invested)}</td>
              <td className="py-1.5 text-right">{pct(r.return_portfolio)}</td>
              <td className="py-1.5 text-right">{r.invested_share === null ? '–' : `${num(Number(r.invested_share), 0)} %`}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-slate-600">{t('coursesHint')}</p>
    </Card>
  )
}
