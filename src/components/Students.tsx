import { useState } from 'react'
import { useApp } from '../app'
import { Button, Input, Label, Notice } from './ui'

interface Student { student_id: string; pseudonym: string; decisions?: number; course?: string | null }

/** Lehrkraft: Pseudonyme einer Klasse und „Neues Passwort“. Das Passwort wird nur einmal gezeigt. */
export default function Students({ classId, onChange }: { classId: string; onChange: () => Promise<void> }) {
  const { backend, t, tError } = useApp()
  const [list, setList] = useState<Student[] | null>(null)
  const [result, setResult] = useState<{ pseudonym: string; password: string } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [removing, setRemoving] = useState<Student | null>(null)   // braucht getippte Bestätigung
  const [typed, setTyped] = useState('')

  async function load(open: boolean) {
    if (!open) { setResult(null); setRemoving(null); return }               // beim Zuklappen verschwindet das Passwort
    setError(null)
    try { setList(await backend.rpc<Student[]>('class_students', { p_class: classId })) } catch (e) { setError(tError(e)) }
  }
  async function reset(s: Student) {
    if (!confirm(t('confirmReset_pw', { name: s.pseudonym }))) return
    setError(null); setResult(null)
    try {
      const password = await backend.rpc<string>('teacher_reset_student_password', { p_student: s.student_id })
      setResult({ pseudonym: s.pseudonym, password })
    } catch (e) { setError(tError(e)) }
  }

  async function setCourse(s: Student, course: string) {
    setError(null)
    try { await backend.rpc('teacher_set_course', { p_student: s.student_id, p_course: course }); await load(true) } catch (e) { setError(tError(e)) }
  }

  async function remove(s: Student, confirmName: string | null) {
    setError(null); setResult(null)
    try {
      await backend.rpc('remove_student', { p_student: s.student_id, p_confirm: confirmName })
      setRemoving(null); setTyped('')
      await load(true); await onChange()
    } catch (e) { setError(tError(e)) }
  }
  function askRemove(s: Student) {
    setTyped('')
    if (s.decisions) setRemoving(s)
    else if (confirm(t('confirmRemove', { name: s.pseudonym }))) remove(s, null)
  }

  return (
    <details className="mt-1" onToggle={e => load((e.target as HTMLDetailsElement).open)}>
      <summary className="cursor-pointer text-sm font-medium text-slate-600">{t('studentsPasswords')}</summary>
      <div className="mt-2 space-y-2">
        {result && (
          <Notice kind="ok">
            {t('tempPasswordFor', { name: result.pseudonym })}{' '}
            <code className="font-mono text-base font-bold" data-testid="temp-password">{result.password}</code>
            <span className="mt-1 block text-xs">{t('tempPasswordHint')}</span>
            <Button variant="ghost" onClick={() => setResult(null)}>{t('hide')}</Button>
          </Notice>
        )}
        {error && <Notice kind="error">{error}</Notice>}
        {list?.length === 0 && <p className="text-sm text-slate-600">{t('noStudentsYet')}</p>}
        <ul className="divide-y divide-slate-100">
          {list?.map(s => (
            <li key={s.student_id} className="py-1.5 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>{s.pseudonym}</span>
                <span className="flex gap-2">
                  <select aria-label={`${t('courseCol')} ${s.pseudonym}`} className="rounded-lg border border-slate-300 bg-white px-2 text-sm"
                    value={s.course ?? ''} onChange={e => setCourse(s, e.target.value)}>
                    <option value="">{t('courseNone')}</option>
                    <option value="A">{t('courseA')}</option>
                    <option value="B">{t('courseB')}</option>
                  </select>
                  <Button variant="secondary" onClick={() => reset(s)}>{t('newPassword')}</Button>
                  <Button variant="danger" onClick={() => askRemove(s)}>{t('removeStudent')}</Button>
                </span>
              </div>
              {removing?.student_id === s.student_id && (
                <div className="mt-2 space-y-2 rounded-lg bg-slate-50 p-3">
                  <Notice kind="warn">{t('removeWarning', { name: s.pseudonym, n: s.decisions ?? 0 })}</Notice>
                  <Label htmlFor={`rm-${s.student_id}`}>{t('typePseudonym', { name: s.pseudonym })}</Label>
                  <Input id={`rm-${s.student_id}`} value={typed} onChange={e => setTyped(e.target.value)} autoComplete="off" />
                  <div className="flex gap-2">
                    <Button variant="danger" disabled={typed.trim() !== s.pseudonym} onClick={() => remove(s, typed)}>{t('removeForever')}</Button>
                    <Button variant="ghost" onClick={() => setRemoving(null)}>{t('cancel')}</Button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </details>
  )
}
