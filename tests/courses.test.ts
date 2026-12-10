import { describe, it, expect } from 'vitest'
import { world, activeRound, rpc, setNow, assetId, putPrices, decision, newUser } from './helpers'

describe('Kursvergleich', () => {
  it('zeigt nur Durchschnitte je Kurs, ab 3 Personen', async () => {
    const w = await world(4)
    const round = await activeRound(w)
    await setNow(w.db, '2026-11-30T09:00:00Z')
    const aapl = await assetId(w.db, 'AAPL')
    const d = decision()
    for (const s of ['s1', 's2', 's3', 's4']) {
      await rpc(w.db, w.students[s], 'submit_decision', round, 'buy', aapl, 2, d.expectation, d.reasoning, d.evidence, d.risks)
      await rpc(w.db, w.teacher, 'teacher_set_course', w.students[s], s === 's4' ? 'B' : 'A')
    }
    await putPrices(w.db, '2026-11-20', {}).catch(() => {})
    await setNow(w.db, '2026-12-01T09:00:00Z')
    await w.db.query(`select settle_round_day($1, '2026-11-30', true)`, [round])
    const rows: any[] = await rpc(w.db, w.students.s1, 'course_comparison', round)
    expect(rows.map(r => [r.course, r.students])).toEqual([['A', 3], ['B', 1]])
    expect(rows[0].return_invested).not.toBeNull()
    expect(rows[1].return_invested).toBeNull()
    expect(JSON.stringify(rows)).not.toContain('s1')

    const top: any[] = await rpc(w.db, w.students.s1, 'top_five', round)
    expect(top).toHaveLength(4)
    expect(Object.keys(top[0]).sort()).toEqual(['course', 'pseudonym', 'return_portfolio'])

    const stranger = await newUser(w.db, 'x')
    await expect(rpc(w.db, stranger, 'course_comparison', round)).rejects.toThrow(/forbidden/)
    await expect(rpc(w.db, stranger, 'top_five', round)).rejects.toThrow(/forbidden/)
    await expect(rpc(w.db, w.students.s1, 'teacher_set_course', w.students.s2, 'B')).rejects.toThrow(/forbidden/)
  })
})
