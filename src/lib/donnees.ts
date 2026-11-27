import { supabase } from './supabase'
import type { Employe, Question, ReponseTest, Revision, Test } from './types'

async function tout<T>(requete: (de: number, a: number) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  const res: T[] = []
  const page = 1000
  for (let de = 0; ; de += page) {
    const { data, error } = await requete(de, de + page - 1)
    if (error) throw error
    res.push(...(data ?? []))
    if (!data || data.length < page) break
  }
  return res
}

export const chargerQuestions = () =>
  tout<Question>((de, a) => supabase.from('questions').select('*').order('module').order('numero', { nullsFirst: false }).range(de, a))

export const chargerTests = (employeId?: string) =>
  tout<Test>((de, a) => {
    let q = supabase.from('tests').select('*').order('fin', { ascending: false })
    if (employeId) q = q.eq('employe_id', employeId)
    return q.range(de, a)
  })

export const chargerReponses = (filtre: { testId?: number; employeId?: string } = {}) =>
  tout<ReponseTest>((de, a) => {
    let q = supabase.from('reponses_test').select('*').order('test_id').order('ordre')
    if (filtre.testId) q = q.eq('test_id', filtre.testId)
    if (filtre.employeId) q = q.eq('employe_id', filtre.employeId)
    return q.range(de, a)
  })

export const chargerRevisions = (employeId: string) =>
  tout<Revision>((de, a) => supabase.from('revisions_planifiees').select('*').eq('employe_id', employeId).range(de, a))

export const chargerEmployes = () =>
  tout<Employe>((de, a) => supabase.from('employes').select('*').order('prenom').range(de, a))

export async function chargerSeuil(): Promise<number> {
  const { data } = await supabase.from('parametres').select('valeur').eq('cle', 'seuil_validation').maybeSingle()
  const v = Number((data as { valeur: string } | null)?.valeur)
  return Number.isFinite(v) && v > 0 ? v : 15
}

export function aujourdhui(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const revisionsDues = (revs: Revision[]) => revs.filter((r) => !r.terminee && r.prochaine_date <= aujourdhui())
