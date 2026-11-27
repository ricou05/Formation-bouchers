import { MODULES, type Module, type ReponseTest, type Test } from './types'

/** Tests qui comptent pour la note (le rattrapage immédiat est exclu). */
export const testsNotes = (tests: Test[]) => tests.filter((t) => t.type !== 'rattrapage')

export function modulesValides(tests: Test[], seuil: number): Set<Module> {
  const s = new Set<Module>()
  for (const t of tests) {
    if (t.type === 'module' && t.module && Number(t.note_sur_20) >= seuil) s.add(t.module as Module)
  }
  return s
}

export function moyenne(tests: Test[]): number | null {
  const n = testsNotes(tests)
  if (!n.length) return null
  return Math.round((n.reduce((s, t) => s + Number(t.note_sur_20), 0) / n.length) * 10) / 10
}

export function questionsLesPlusRatees(reponses: ReponseTest[], testsCompte: Set<number>, limite = 10) {
  const m = new Map<number, { question_id: number; erreurs: number; total: number }>()
  for (const r of reponses) {
    if (!testsCompte.has(r.test_id)) continue
    const e = m.get(r.question_id) ?? { question_id: r.question_id, erreurs: 0, total: 0 }
    e.total++
    if (!r.correcte) e.erreurs++
    m.set(r.question_id, e)
  }
  return [...m.values()]
    .filter((e) => e.erreurs > 0)
    .sort((a, b) => b.erreurs - a.erreurs || b.erreurs / b.total - a.erreurs / a.total)
    .slice(0, limite)
}

export { MODULES }
