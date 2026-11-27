export const MODULES = ['Raclette', 'Fondue savoyarde', 'Fondue bourguignonne', 'Pierrade'] as const
export type Module = (typeof MODULES)[number]
export const TYPES_QUESTION = ['QCM', 'Vrai / Faux', 'Calcul', 'Mise en situation'] as const
export const NIVEAUX = ['Débutant', 'Confirmé'] as const
export type Lettre = 'A' | 'B' | 'C' | 'D'
export const LETTRES: Lettre[] = ['A', 'B', 'C', 'D']

export interface Question {
  id: number
  numero: number | null
  module: Module
  question: string
  reponse_a: string
  reponse_b: string
  reponse_c: string | null
  reponse_d: string | null
  bonne_reponse: Lettre
  explication: string | null
  type: string
  niveau: string
  source: string | null
  statut: string
  actif: boolean
}

export interface Employe {
  id: string
  prenom: string
  role: 'employe' | 'gerant'
  actif: boolean
  login_email: string
  created_at: string
}

export type TypeTest = 'module' | 'complet' | 'rattrapage'

export interface Test {
  id: number
  employe_id: string
  type: TypeTest
  module: string | null
  debut: string
  fin: string
  duree_sec: number
  nb_questions: number
  nb_bonnes: number
  note_sur_20: number
  seuil: number
  valide: boolean
}

export interface ReponseTest {
  id: number
  test_id: number
  employe_id: string
  question_id: number
  module: Module
  ordre: number
  reponse_donnee: Lettre | null
  bonne_reponse: Lettre
  correcte: boolean
  temps_ms: number
}

export interface Revision {
  id: number
  employe_id: string
  question_id: number
  date_erreur: string
  prochaine_date: string
  bonnes_consecutives: number
  terminee: boolean
}

export const EMOJI_MODULE: Record<Module, string> = {
  Raclette: '🧀',
  'Fondue savoyarde': '🫕',
  'Fondue bourguignonne': '🥩',
  Pierrade: '🪨',
}
