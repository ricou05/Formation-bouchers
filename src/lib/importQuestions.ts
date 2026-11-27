import * as XLSX from 'xlsx'
import { MODULES, NIVEAUX, TYPES_QUESTION, type Lettre, type Module } from './types'
import { normaliser } from './texte'

export interface QuestionImport {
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
}

export interface ResultatAnalyse {
  valides: QuestionImport[]
  /** Lignes au statut « Validée » mais inexploitables (donnée manquante ou incohérente). */
  erreurs: { ligne: number; numero: string; raison: string }[]
  /** N° des lignes dont le statut n'est pas « Validée » (non importées). */
  nonValidees: { ligne: number; numero: number | null; statut: string }[]
  colonnesManquantes: string[]
}

export const COLONNES = [
  'N°', 'Module', 'Question', 'Réponse A', 'Réponse B', 'Réponse C', 'Réponse D',
  'Bonne réponse', 'Explication (fiche de formation)', 'Type', 'Niveau', 'Source', 'Statut',
] as const
type Colonne = (typeof COLONNES)[number]

const ALIAS: Record<Colonne, string[]> = {
  'N°': ['n°', 'n', 'no', 'numero', 'num', 'n o'],
  Module: ['module', 'theme'],
  Question: ['question'],
  'Réponse A': ['reponse a'],
  'Réponse B': ['reponse b'],
  'Réponse C': ['reponse c'],
  'Réponse D': ['reponse d'],
  'Bonne réponse': ['bonne reponse'],
  'Explication (fiche de formation)': ['explication (fiche de formation)', 'explication', 'fiche de formation'],
  Type: ['type'],
  Niveau: ['niveau'],
  Source: ['source'],
  Statut: ['statut'],
}

function trouverColonne(entetes: string[], col: Colonne): number {
  const norm = entetes.map(normaliser)
  for (const a of ALIAS[col]) {
    const i = norm.indexOf(a)
    if (i >= 0) return i
  }
  if (col === 'Explication (fiche de formation)') return norm.findIndex((h) => h.startsWith('explication'))
  return -1
}

export function estValidee(statut: unknown): boolean {
  return normaliser(statut) === 'validee'
}

function texte(v: unknown): string {
  return v === null || v === undefined ? '' : String(v).trim()
}

export function normaliserModule(v: unknown): Module | null {
  const n = normaliser(v)
  return MODULES.find((m) => normaliser(m) === n) ?? null
}

export function normaliserType(v: unknown): string | null {
  const n = normaliser(v).replace(/\s*\/\s*/g, '/')
  if (n === '') return 'QCM'
  if (n === 'vrai/faux' || n === 'vrai ou faux' || n === 'vf') return 'Vrai / Faux'
  return TYPES_QUESTION.find((t) => normaliser(t).replace(/\s*\/\s*/g, '/') === n) ?? null
}

export function normaliserNiveau(v: unknown): string | null {
  const n = normaliser(v)
  if (n === '') return 'Débutant'
  return NIVEAUX.find((x) => normaliser(x) === n) ?? null
}

/** Analyse un tableau de lignes (1re ligne = en-têtes). */
export function analyserLignes(lignes: unknown[][]): ResultatAnalyse {
  const res: ResultatAnalyse = { valides: [], erreurs: [], nonValidees: [], colonnesManquantes: [] }
  const iEntete = lignes.findIndex((l) => l.some((c) => normaliser(c) === 'question') && l.some((c) => normaliser(c) === 'statut'))
  if (iEntete < 0) {
    res.colonnesManquantes = [...COLONNES]
    return res
  }
  const entetes = lignes[iEntete].map((c) => texte(c))
  const idx = {} as Record<Colonne, number>
  for (const c of COLONNES) {
    idx[c] = trouverColonne(entetes, c)
    if (idx[c] < 0 && c !== 'Source') res.colonnesManquantes.push(c)
  }
  if (res.colonnesManquantes.length) return res

  const val = (l: unknown[], c: Colonne) => (idx[c] >= 0 ? texte(l[idx[c]]) : '')
  const numerosVus = new Set<number>()

  for (let i = iEntete + 1; i < lignes.length; i++) {
    const l = lignes[i]
    if (!l || l.every((c) => texte(c) === '')) continue
    const ligne = i + 1
    const numTxt = val(l, 'N°')
    const numero = numTxt === '' ? null : Number(numTxt.replace(',', '.'))
    const statut = val(l, 'Statut')
    if (!estValidee(statut)) {
      res.nonValidees.push({ ligne, numero: numero !== null && Number.isFinite(numero) ? numero : null, statut })
      continue
    }
    const erreur = (raison: string) => res.erreurs.push({ ligne, numero: numTxt, raison })

    if (numero !== null && !Number.isInteger(numero)) { erreur('N° invalide'); continue }
    if (numero !== null && numerosVus.has(numero)) { erreur('N° en double dans le fichier'); continue }
    const module = normaliserModule(val(l, 'Module'))
    if (!module) { erreur(`Module inconnu : « ${val(l, 'Module')} »`); continue }
    const question = val(l, 'Question')
    if (!question) { erreur('Question vide'); continue }
    const type = normaliserType(val(l, 'Type'))
    if (!type) { erreur(`Type inconnu : « ${val(l, 'Type')} »`); continue }
    const niveau = normaliserNiveau(val(l, 'Niveau'))
    if (!niveau) { erreur(`Niveau inconnu : « ${val(l, 'Niveau')} »`); continue }
    const rep = { A: val(l, 'Réponse A'), B: val(l, 'Réponse B'), C: val(l, 'Réponse C'), D: val(l, 'Réponse D') }
    if (!rep.A || !rep.B) { erreur('Réponses A et B obligatoires'); continue }
    const bonne = val(l, 'Bonne réponse').toUpperCase().replace(/[^A-D]/g, '').charAt(0) as Lettre | ''
    if (!bonne) { erreur(`Bonne réponse invalide : « ${val(l, 'Bonne réponse')} »`); continue }
    if (!rep[bonne]) { erreur(`La bonne réponse ${bonne} est vide`); continue }

    if (numero !== null) numerosVus.add(numero)
    res.valides.push({
      numero,
      module,
      question,
      reponse_a: rep.A,
      reponse_b: rep.B,
      reponse_c: rep.C || null,
      reponse_d: rep.D || null,
      bonne_reponse: bonne,
      explication: val(l, 'Explication (fiche de formation)') || null,
      type,
      niveau,
      source: val(l, 'Source') || null,
      statut: 'Validée',
    })
  }
  return res
}

/** Lit un fichier CSV ou XLSX choisi par le gérant. */
export async function lireFichier(fichier: File): Promise<unknown[][]> {
  const nom = fichier.name.toLowerCase()
  let classeur: XLSX.WorkBook
  if (nom.endsWith('.csv') || nom.endsWith('.txt')) {
    const octets = new Uint8Array(await fichier.arrayBuffer())
    let txt = new TextDecoder('utf-8').decode(octets)
    if (txt.includes('�')) txt = new TextDecoder('windows-1252').decode(octets)
    const premiere = txt.split(/\r?\n/)[0] ?? ''
    const sep = (premiere.match(/;/g)?.length ?? 0) > (premiere.match(/,/g)?.length ?? 0) ? ';' : ','
    classeur = XLSX.read(txt.replace(/^﻿/, ''), { type: 'string', FS: sep, raw: true })
  } else {
    classeur = XLSX.read(await fichier.arrayBuffer(), { type: 'array' })
  }
  // Première feuille qui contient les en-têtes attendus
  for (const nomFeuille of classeur.SheetNames) {
    const lignes = XLSX.utils.sheet_to_json<unknown[]>(classeur.Sheets[nomFeuille], { header: 1, defval: '', raw: false })
    if (lignes.some((l) => l.some((c) => normaliser(c) === 'question') && l.some((c) => normaliser(c) === 'statut'))) return lignes
  }
  return XLSX.utils.sheet_to_json<unknown[]>(classeur.Sheets[classeur.SheetNames[0]], { header: 1, defval: '', raw: false })
}
