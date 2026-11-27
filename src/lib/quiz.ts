import { LETTRES, MODULES, type Lettre, type Module, type Question, type Revision } from './types'

export function melanger<T>(tab: T[], alea: () => number = Math.random): T[] {
  const r = [...tab]
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(alea() * (i + 1))
    ;[r[i], r[j]] = [r[j], r[i]]
  }
  return r
}

export interface Choix {
  lettre: Lettre // lettre d'origine dans la banque
  texte: string
}

/** Réponses non vides de la question (les Vrai / Faux n'ont que A et B). */
export function choixDisponibles(q: Question): Choix[] {
  const textes: Record<Lettre, string | null> = { A: q.reponse_a, B: q.reponse_b, C: q.reponse_c, D: q.reponse_d }
  return LETTRES.filter((l) => (textes[l] ?? '').trim() !== '').map((l) => ({ lettre: l, texte: textes[l]!.trim() }))
}

export function texteReponse(q: Question, l: Lettre | null): string {
  if (!l) return 'Pas de réponse'
  return choixDisponibles(q).find((c) => c.lettre === l)?.texte ?? l
}

export interface QuestionTirage {
  question: Question
  choix: Choix[] // ordre mélangé
  enRevision: boolean
}

function preparer(q: Question, enRevision: boolean, alea: () => number): QuestionTirage {
  return { question: q, choix: melanger(choixDisponibles(q), alea), enRevision }
}

/**
 * Tire les questions d'un test.
 * Les questions en révision arrivées à échéance (J+3, J+7) passent en priorité,
 * le reste est complété au hasard. Ordre des questions et des réponses mélangé.
 */
export function tirerQuestions(
  banque: Question[],
  options: { module?: Module; parModule: number },
  revisionsDues: Revision[] = [],
  alea: () => number = Math.random,
): QuestionTirage[] {
  const actives = banque.filter((q) => q.actif)
  const dues = new Set(revisionsDues.map((r) => r.question_id))
  const modules = options.module ? [options.module] : [...MODULES]
  const tirage: QuestionTirage[] = []
  for (const m of modules) {
    const duModule = actives.filter((q) => q.module === m)
    const prioritaires = melanger(duModule.filter((q) => dues.has(q.id)), alea).slice(0, options.parModule)
    const autres = melanger(duModule.filter((q) => !dues.has(q.id)), alea).slice(0, options.parModule - prioritaires.length)
    for (const q of prioritaires) tirage.push(preparer(q, true, alea))
    for (const q of autres) tirage.push(preparer(q, false, alea))
  }
  return melanger(tirage, alea)
}

/** Remélange une liste de questions (quiz de rattrapage). */
export function tirageRattrapage(questions: Question[], alea: () => number = Math.random): QuestionTirage[] {
  return melanger(questions, alea).map((q) => preparer(q, false, alea))
}

export function noteSur20(bonnes: number, total: number): number {
  if (total === 0) return 0
  return Math.round((bonnes * 20 * 10) / total) / 10
}

export interface ReponseLocale {
  question: Question
  reponse: Lettre | null
  temps_ms: number
}

export function pourcentagesParModule(reponses: { module: string; correcte: boolean }[]) {
  const res: { module: Module; total: number; bonnes: number; pct: number }[] = []
  for (const m of MODULES) {
    const duModule = reponses.filter((r) => r.module === m)
    if (duModule.length === 0) continue
    const bonnes = duModule.filter((r) => r.correcte).length
    res.push({ module: m, total: duModule.length, bonnes, pct: Math.round((bonnes / duModule.length) * 100) })
  }
  return res
}
