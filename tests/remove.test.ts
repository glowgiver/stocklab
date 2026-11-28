import { describe, it, expect } from 'vitest'
import { world, activeRound, rpc, asService, setNow, putPrices, decision, newUser, teacherCode } from './helpers'

const MON = '2026-11-30'

async function withSettledDecision() {
  const w = await world(2)
  await setNow(w.db, '2026-11-30T09:00:00Z')
  const round = await activeRound(w, { external: true })
  await putPrices(w.db, MON, {})
  const d = decision()
  const aapl = (await w.db.query<{ id: string }>(`select id from assets where symbol='AAPL'`)).rows[0].id
  for (const s of ['s1', 's2']) {
    await rpc(w.db, w.students[s], 'submit_decision', round, 'buy', aapl, 1, d.expectation, d.reasoning, d.evidence, d.risks)
  }
  await setNow(w.db, '2026-11-30T22:00:00Z')
  await asService(w.db, `select settle_round_day($1, $2)`, [round, MON])
  return { w, round }
}
const n = async (w: any, sql: string, p: unknown[] = []) => ((await w.db.query(`select count(*)::int n from ${sql}`, p)).rows[0] as any).n

describe('Schüler entfernen', () => {
  it('ohne Entscheidungen direkt; Konto weg, Pseudonym wieder frei', async () => {
    const w = await world(1)
    await rpc(w.db, w.teacher, 'remove_student', w.students.s1, null)
    expect(await n(w, `auth.users where id=$1`, [w.students.s1])).toBe(0)
    expect(await n(w, `class_members`)).toBe(0)
    const again = await newUser(w.db, 'again')
    await rpc(w.db, again, 'join_class', w.joinCode, 's1')
  })

  it('mit Entscheidungen nur mit getipptem Pseudonym; die anderen bleiben unberührt', async () => {
    const { w } = await withSettledDecision()
    const list: any[] = await rpc(w.db, w.teacher, 'class_students', w.classId)
    expect(list.map(x => x.decisions)).toEqual([1, 1])
    await expect(rpc(w.db, w.teacher, 'remove_student', w.students.s1, null)).rejects.toThrow(/invalid_confirmation/)
    await expect(rpc(w.db, w.teacher, 'remove_student', w.students.s1, 's2')).rejects.toThrow(/invalid_confirmation/)
    expect(await n(w, `decisions`)).toBe(2)
    await rpc(w.db, w.teacher, 'remove_student', w.students.s1, 's1')
    for (const t of ['decisions', 'portfolios', 'orders', 'executions', 'holdings', 'class_members']) {
      expect(await n(w, t), t).toBe(1)
    }
    await expect(w.db.query(`delete from cash_movements`)).rejects.toThrow(/immutable_record/)   // Schutz wieder aktiv
  })

  it('nur die eigene Lehrkraft; Lehrkraft-Konten sind nie Ziel', async () => {
    const w = await world(2)
    const other = await newUser(w.db, 'other')
    await rpc(w.db, other, 'register_teacher', await teacherCode(w.db))
    for (const [caller, target] of [[w.students.s1, w.students.s2], [w.students.s1, w.students.s1], [other, w.students.s1], [w.teacher, w.teacher], [w.teacher, other]]) {
      await expect(rpc(w.db, caller, 'remove_student', target, 's1')).rejects.toThrow(/forbidden/)
    }
    expect(await n(w, `auth.users`)).toBe(4)
  })
})
