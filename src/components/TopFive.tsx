import { useEffect, useState } from 'react'
import { useApp } from '../app'
import { Card, H2 } from './ui'

interface Row { pseudonym: string; course: 'A' | 'B'; return_portfolio: number }

/** Top 5 beider Kurse zusammen. Wer nicht dabei ist, sieht keinen eigenen Platz. */
export default function TopFive({ roundId }: { roundId: string }) {
  const { backend, t, locale } = useApp()
  const [rows, setRows] = useState<Row[]>([])
  useEffect(() => {
    backend.rpc<Row[]>('top_five', { p_round: roundId }).then(setRows).catch(() => setRows([]))
  }, [backend, roundId])

  if (rows.length === 0) return null
  const pct = (v: number) => `${v > 0 ? '+' : ''}${Number(v).toLocaleString(locale === 'de' ? 'de-DE' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} %`
  return (
    <Card>
      <H2>{t('topTitle')}</H2>
      <table className="w-full text-sm" data-testid="top-five">
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.pseudonym} className="border-t border-slate-100 tabular-nums">
              <td className="w-8 py-1.5">{i + 1}.</td>
              <td className="py-1.5 font-medium">{r.pseudonym}</td>
              <td className="py-1.5 text-slate-600">{t(r.course === 'A' ? 'courseA' : 'courseB')}</td>
              <td className={`py-1.5 text-right ${Number(r.return_portfolio) < 0 ? 'text-red-700' : 'text-teal-800'}`}>{pct(r.return_portfolio)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-slate-600">{t('topHint')}</p>
    </Card>
  )
}
