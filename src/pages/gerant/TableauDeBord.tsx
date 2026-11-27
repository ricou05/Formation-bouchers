import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { telecharger, versCsv } from '../../lib/csv'
import { chargerEmployes, chargerQuestions, chargerReponses, chargerSeuil, chargerTests } from '../../lib/donnees'
import { modulesValides, moyenne, questionsLesPlusRatees, testsNotes } from '../../lib/stats'
import { formatDate, formatDateHeure, joursDepuis, note } from '../../lib/texte'
import { EMOJI_MODULE, MODULES, type Employe, type Question, type ReponseTest, type Test } from '../../lib/types'
import { texteReponse } from '../../lib/quiz'

export function TableauDeBord() {
  const navigate = useNavigate()
  const [employes, setEmployes] = useState<Employe[]>([])
  const [tests, setTests] = useState<Test[]>([])
  const [reponses, setReponses] = useState<ReponseTest[]>([])
  const [questions, setQuestions] = useState<Map<number, Question>>(new Map())
  const [seuil, setSeuil] = useState(15)
  const [pret, setPret] = useState(false)

  useEffect(() => {
    Promise.all([chargerEmployes(), chargerTests(), chargerReponses(), chargerQuestions(), chargerSeuil()]).then(([e, t, r, q, s]) => {
      setEmployes(e.filter((x) => x.role === 'employe')); setTests(t); setReponses(r)
      setQuestions(new Map(q.map((x) => [x.id, x]))); setSeuil(s); setPret(true)
    })
  }, [])

  const lignes = useMemo(() => employes.map((e) => {
    const t = tests.filter((x) => x.employe_id === e.id)
    const n = testsNotes(t)
    return { e, tests: t, derniere: n[0] ?? null, moyenne: moyenne(t), valides: modulesValides(t, seuil) }
  }), [employes, tests, seuil])

  const actifs = lignes.filter((l) => l.e.actif)
  const alertes = actifs.filter((l) => !l.derniere || joursDepuis(l.derniere.fin) >= 30)
  const idsNotes = new Set(testsNotes(tests).map((t) => t.id))
  const ratees = questionsLesPlusRatees(reponses, idsNotes, 10)
  const prenom = new Map(employes.map((e) => [e.id, e.prenom]))

  function exporterResultats() {
    const n = [...tests].sort((a, b) => a.fin.localeCompare(b.fin))
    telecharger(`resultats-tests-${new Date().toISOString().slice(0, 10)}.csv`, versCsv(
      ['Date', 'Employé', 'Type de test', 'Module', 'Note /20', 'Bonnes réponses', 'Nombre de questions', 'Durée (s)', 'Seuil', 'Validé'],
      n.map((t) => [formatDateHeure(t.fin), prenom.get(t.employe_id) ?? '', t.type, t.module ?? '', String(t.note_sur_20).replace('.', ','), t.nb_bonnes, t.nb_questions, t.duree_sec, t.seuil, t.valide ? 'Oui' : 'Non']),
    ))
  }
  function exporterReponses() {
    const parTest = new Map(tests.map((t) => [t.id, t]))
    telecharger(`detail-reponses-${new Date().toISOString().slice(0, 10)}.csv`, versCsv(
      ['Date', 'Employé', 'Test n°', 'Type de test', 'Ordre', 'Module', 'N° question', 'Question', 'Réponse donnée', 'Bonne réponse', 'Correcte', 'Temps (s)'],
      reponses.map((r) => {
        const t = parTest.get(r.test_id), q = questions.get(r.question_id)
        return [t ? formatDateHeure(t.fin) : '', prenom.get(r.employe_id) ?? '', r.test_id, t?.type ?? '', r.ordre, r.module, q?.numero ?? '', q?.question ?? '',
          q ? texteReponse(q, r.reponse_donnee) : r.reponse_donnee ?? '', q ? texteReponse(q, r.bonne_reponse) : r.bonne_reponse, r.correcte ? 'Oui' : 'Non', Math.round(r.temps_ms / 100) / 10]
      }),
    ))
  }

  if (!pret) return <main className="page centre discret">Chargement du tableau de bord…</main>

  return (
    <main className="page">
      <div className="ligne espace">
        <h1 style={{ margin: 0 }}>Tableau de bord</h1>
        <div className="ligne">
          <button className="bouton petit secondaire" onClick={exporterResultats} disabled={!tests.length}>⬇ Export CSV des résultats</button>
          <button className="bouton petit secondaire" onClick={exporterReponses} disabled={!reponses.length}>⬇ Export du détail des réponses</button>
        </div>
      </div>

      <div className="grille" style={{ margin: '16px 0' }}>
        <div className="carte"><div className="discret">Employés actifs</div><div className="chiffre">{actifs.length}</div></div>
        <div className="carte"><div className="discret">Tests passés</div><div className="chiffre">{idsNotes.size}</div></div>
        <div className="carte"><div className="discret">Moyenne de l’équipe</div><div className="chiffre">{moyenne(tests) !== null ? `${note(moyenne(tests)!)}/20` : '–'}</div></div>
        <div className="carte"><div className="discret">Sans test depuis 30 jours</div><div className="chiffre" style={{ color: alertes.length ? 'var(--erreur)' : undefined }}>{alertes.length}</div></div>
      </div>

      {alertes.length > 0 && (
        <div className="alerte erreur">
          ⚠️ Pas de test depuis 30 jours ou plus :{' '}
          {alertes.map((l, i) => (
            <span key={l.e.id}>{i > 0 && ', '}<a href="#" onClick={(ev) => { ev.preventDefault(); navigate(`/gerant/employe/${l.e.id}`) }}>{l.e.prenom}</a>
              {' '}({l.derniere ? `dernier le ${formatDate(l.derniere.fin)}` : 'jamais testé'})</span>
          ))}
        </div>
      )}

      <div className="carte">
        <h3>Par employé</h3>
        {actifs.length === 0 ? <p className="discret">Aucun employé. Ajoutez-en dans l’onglet Employés.</p> : (
          <div className="table-wrap"><table>
            <thead><tr><th>Employé</th><th>Dernière note</th><th>Moyenne</th><th>Tests</th><th>Modules validés</th><th>Dernier test</th></tr></thead>
            <tbody>{actifs.map((l) => (
              <tr key={l.e.id} className="cliquable" onClick={() => navigate(`/gerant/employe/${l.e.id}`)}>
                <td><strong>{l.e.prenom}</strong></td>
                <td>{l.derniere ? <span className={'badge ' + (l.derniere.valide ? 'ok' : 'ko')}>{note(l.derniere.note_sur_20)}/20</span> : '–'}</td>
                <td>{l.moyenne !== null ? `${note(l.moyenne)}/20` : '–'}</td>
                <td>{testsNotes(l.tests).length}</td>
                <td>{MODULES.map((m) => <span key={m} title={m} style={{ opacity: l.valides.has(m) ? 1 : 0.2, fontSize: 22 }}>{EMOJI_MODULE[m]}</span>)} <span className="discret">{l.valides.size}/4</span></td>
                <td>{l.derniere ? `${formatDate(l.derniere.fin)} (il y a ${joursDepuis(l.derniere.fin)} j)` : <span className="badge ko">Jamais</span>}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </div>

      <div className="carte">
        <h3>Questions les plus ratées par l’équipe</h3>
        {ratees.length === 0 ? <p className="discret">Pas encore de données.</p> : (
          <div className="table-wrap"><table>
            <thead><tr><th>Question</th><th>Module</th><th>Erreurs</th><th>Taux d’erreur</th></tr></thead>
            <tbody>{ratees.map((r) => {
              const q = questions.get(r.question_id)
              return <tr key={r.question_id}><td>{q?.numero != null && <span className="discret">N° {q.numero} · </span>}{q?.question}</td><td>{q?.module}</td><td>{r.erreurs} / {r.total}</td><td><strong>{Math.round((r.erreurs / r.total) * 100)} %</strong></td></tr>
            })}</tbody>
          </table></div>
        )}
      </div>
    </main>
  )
}
