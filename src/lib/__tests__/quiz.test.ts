import { describe, expect, it } from 'vitest'
import { choixDisponibles, noteSur20, tirerQuestions, tirageRattrapage } from '../quiz'
import { MODULES, type Question, type Revision } from '../types'

let n = 0
const q = (module: Question['module'], extra: Partial<Question> = {}): Question => ({
  id: ++n, numero: n, module, question: `Q${n}`, reponse_a: 'a', reponse_b: 'b', reponse_c: 'c', reponse_d: 'd',
  bonne_reponse: 'A', explication: null, type: 'QCM', niveau: 'Débutant', source: null, statut: 'Validée', actif: true, ...extra,
})
const banque = MODULES.flatMap((m) => Array.from({ length: 12 }, () => q(m)))

describe('tirage', () => {
  it('test de module : 10 questions du module', () => {
    const t = tirerQuestions(banque, { module: 'Pierrade', parModule: 10 })
    expect(t).toHaveLength(10)
    expect(t.every((x) => x.question.module === 'Pierrade')).toBe(true)
    expect(new Set(t.map((x) => x.question.id)).size).toBe(10)
  })
  it('test complet : 20 questions, 5 par module', () => {
    const t = tirerQuestions(banque, { parModule: 5 })
    expect(t).toHaveLength(20)
    for (const m of MODULES) expect(t.filter((x) => x.question.module === m)).toHaveLength(5)
  })
  it('les révisions dues passent en priorité', () => {
    const cible = banque.filter((x) => x.module === 'Raclette').slice(0, 3)
    const revs = cible.map((c, i) => ({ id: i, employe_id: 'e', question_id: c.id, date_erreur: '', prochaine_date: '', bonnes_consecutives: 0, terminee: false })) as Revision[]
    for (let k = 0; k < 20; k++) {
      const t = tirerQuestions(banque, { parModule: 5 }, revs)
      for (const c of cible) expect(t.some((x) => x.question.id === c.id && x.enRevision)).toBe(true)
    }
  })
  it('ignore les questions désactivées', () => {
    const b = [q('Raclette'), q('Raclette', { actif: false })]
    expect(tirerQuestions(b, { module: 'Raclette', parModule: 10 })).toHaveLength(1)
  })
  it('mélange les réponses sans en perdre', () => {
    const t = tirageRattrapage([banque[0]])
    expect(t[0].choix.map((c) => c.lettre).sort()).toEqual(['A', 'B', 'C', 'D'])
  })
})

describe('réponses', () => {
  it('Vrai / Faux : seules A et B sont affichées', () => {
    expect(choixDisponibles(q('Raclette', { type: 'Vrai / Faux', reponse_a: 'Vrai', reponse_b: 'Faux', reponse_c: null, reponse_d: '  ' })).map((c) => c.lettre)).toEqual(['A', 'B'])
  })
  it('note sur 20', () => {
    expect(noteSur20(7, 10)).toBe(14)
    expect(noteSur20(13, 20)).toBe(13)
    expect(noteSur20(2, 3)).toBe(13.3)
  })
})
