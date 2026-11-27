import { describe, expect, it } from 'vitest'
import { analyserLignes } from '../importQuestions'

const E = ['N°', 'Module', 'Question', 'Réponse A', 'Réponse B', 'Réponse C', 'Réponse D', 'Bonne réponse', 'Explication (fiche de formation)', 'Type', 'Niveau', 'Source', 'Statut']

describe('import de la banque', () => {
  it('ne garde que les lignes « Validée » et contrôle les données', () => {
    const r = analyserLignes([
      ['BANQUE DE QUESTIONS'],
      E,
      ['1', 'Raclette', 'Q1 ?', 'a', 'b', 'c', 'd', 'B', 'expl', 'QCM', 'Débutant', 'src', 'Validée'],
      ['2', 'raclette', 'Q2 ?', 'Vrai', 'Faux', '', '', 'a', '', 'Vrai/Faux', 'confirme', '', 'VALIDEE'],
      ['3', 'Pierrade', 'Q3 ?', 'a', 'b', '', '', 'C', '', 'QCM', 'Débutant', '', 'Validée'],
      ['4', 'Fondue', 'Q4 ?', 'a', 'b', '', '', 'A', '', 'QCM', 'Débutant', '', 'Validée'],
      ['5', 'Pierrade', 'Q5 ?', 'a', 'b', '', '', 'A', '', 'QCM', 'Débutant', '', 'À relire'],
      ['', '', '', '', '', '', '', '', '', '', '', '', ''],
      ['6', 'Fondue bourguignonne', 'Q6 ?', 'a', 'b', '', '', 'A', '', 'Mise en situation', 'Débutant', '', 'Validée'],
    ])
    expect(r.colonnesManquantes).toEqual([])
    expect(r.valides.map((v) => v.numero)).toEqual([1, 2, 6])
    expect(r.valides[1]).toMatchObject({ module: 'Raclette', type: 'Vrai / Faux', niveau: 'Confirmé', bonne_reponse: 'A', reponse_c: null })
    expect(r.erreurs.map((e) => e.numero)).toEqual(['3', '4'])
    expect(r.nonValidees).toEqual([{ ligne: 7, numero: 5, statut: 'À relire' }])
  })
  it('signale les colonnes manquantes', () => {
    const r = analyserLignes([['Question', 'Statut']])
    expect(r.colonnesManquantes).toContain('Bonne réponse')
  })
})
