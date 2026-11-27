// Usage : npx vite-node scripts/analyser-banque.ts chemin/vers/banque.xlsx [sortie.json]
import * as XLSX from 'xlsx'
import { readFileSync, writeFileSync } from 'node:fs'
import { analyserLignes } from '../src/lib/importQuestions'
import { normaliser } from '../src/lib/texte'

const [, , fichier, sortie] = process.argv
const wb = XLSX.read(readFileSync(fichier), { type: 'buffer' })
let lignes: unknown[][] = []
for (const n of wb.SheetNames) {
  const l = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[n], { header: 1, defval: '', raw: false })
  console.log(`Feuille « ${n} » : ${l.length} lignes`)
  if (!lignes.length && l.some((r) => r.some((c) => normaliser(c) === 'question') && r.some((c) => normaliser(c) === 'statut'))) lignes = l
}
const r = analyserLignes(lignes)
console.log('Colonnes manquantes :', r.colonnesManquantes)
console.log('Validées importables :', r.valides.length)
const parModule: Record<string, number> = {}
for (const v of r.valides) parModule[v.module] = (parModule[v.module] ?? 0) + 1
console.log('Par module :', parModule)
const parType: Record<string, number> = {}
for (const v of r.valides) parType[v.type] = (parType[v.type] ?? 0) + 1
console.log('Par type :', parType)
console.log('Non validées :', r.nonValidees.length, [...new Set(r.nonValidees.map((n) => n.statut))])
console.log('Erreurs :', r.erreurs)
if (sortie) writeFileSync(sortie, JSON.stringify(r.valides, null, 2))
