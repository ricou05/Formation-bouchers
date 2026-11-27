import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Badges } from '../components/Badges'
import { Courbe } from '../components/Courbe'
import { useAuth } from '../lib/auth'
import { chargerQuestions, chargerRevisions, chargerSeuil, chargerTests } from '../lib/donnees'
import { modulesValides, moyenne, testsNotes } from '../lib/stats'
import { formatDate, formatDateHeure, formatDuree, note } from '../lib/texte'
import type { Question, Revision, Test } from '../lib/types'

export function Progression() {
  const { employe } = useAuth()
  const navigate = useNavigate()
  const [tests, setTests] = useState<Test[]>([])
  const [revs, setRevs] = useState<Revision[]>([])
  const [questions, setQuestions] = useState<Map<number, Question>>(new Map())
  const [seuil, setSeuil] = useState(15)

  useEffect(() => {
    if (!employe) return
    Promise.all([chargerTests(employe.id), chargerRevisions(employe.id), chargerQuestions(), chargerSeuil()]).then(([t, r, q, s]) => {
      setTests(t); setRevs(r); setQuestions(new Map(q.map((x) => [x.id, x]))); setSeuil(s)
    })
  }, [employe])

  const notes = testsNotes(tests)
  const enCours = revs.filter((r) => !r.terminee).sort((a, b) => a.prochaine_date.localeCompare(b.prochaine_date))
  const moy = moyenne(tests)

  return (
    <main className="page">
      <h1>Ma progression</h1>
      <div className="grille" style={{ marginBottom: 16 }}>
        <div className="carte"><div className="discret">Dernière note</div><div className="chiffre">{notes[0] ? `${note(notes[0].note_sur_20)}/20` : '–'}</div></div>
        <div className="carte"><div className="discret">Moyenne</div><div className="chiffre">{moy !== null ? `${note(moy)}/20` : '–'}</div></div>
        <div className="carte"><div className="discret">Tests passés</div><div className="chiffre">{notes.length}</div></div>
        <div className="carte"><div className="discret">Questions à revoir</div><div className="chiffre">{enCours.length}</div></div>
      </div>
      <div className="carte"><h3>Mes badges</h3><Badges valides={modulesValides(tests, seuil)} /></div>
      <div className="carte"><h3>Évolution de mes notes</h3><Courbe points={[...notes].reverse().map((t) => ({ date: t.fin, note: Number(t.note_sur_20) }))} seuil={seuil} /></div>

      {enCours.length > 0 && (
        <div className="carte">
          <h3>Mes formations en cours</h3>
          <p className="discret">Ces questions reviennent dans vos tests jusqu’à deux bonnes réponses d’affilée.</p>
          <div className="table-wrap"><table>
            <thead><tr><th>Question</th><th>Module</th><th>Revient le</th><th>Bonnes d’affilée</th></tr></thead>
            <tbody>{enCours.map((r) => {
              const q = questions.get(r.question_id)
              return <tr key={r.id}><td>{q?.question ?? '—'}</td><td>{q?.module}</td><td>{formatDate(r.prochaine_date)}</td><td>{r.bonnes_consecutives} / 2</td></tr>
            })}</tbody>
          </table></div>
        </div>
      )}

      <div className="carte">
        <h3>Historique de mes tests</h3>
        {tests.length === 0 ? <p className="discret">Aucun test pour l’instant.</p> : (
          <div className="table-wrap"><table>
            <thead><tr><th>Date</th><th>Test</th><th>Note</th><th>Durée</th><th></th></tr></thead>
            <tbody>{tests.map((t) => (
              <tr key={t.id} className="cliquable" onClick={() => navigate(`/test-detail/${t.id}`)}>
                <td>{formatDateHeure(t.fin)}</td>
                <td>{t.type === 'complet' ? 'Test complet' : t.type === 'rattrapage' ? 'Rattrapage' : t.module}</td>
                <td><strong>{note(t.note_sur_20)}/20</strong></td>
                <td>{formatDuree(t.duree_sec)}</td>
                <td>{t.type !== 'rattrapage' && (t.valide ? <span className="badge ok">Validé</span> : <span className="badge ko">Non validé</span>)}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </div>
    </main>
  )
}
