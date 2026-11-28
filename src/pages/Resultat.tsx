import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Correction } from '../components/Correction'
import { useAuth } from '../lib/auth'
import { chargerQuestions, chargerReponses, chargerTests } from '../lib/donnees'
import { pourcentagesParModule } from '../lib/quiz'
import { formatDuree, note } from '../lib/texte'
import { EMOJI_MODULE, type Module, type Question, type ReponseTest, type Test } from '../lib/types'

export function Resultat() {
  const { id } = useParams()
  const { employe } = useAuth()
  const [test, setTest] = useState<Test | null>(null)
  const [tous, setTous] = useState<Test[]>([])
  const [reponses, setReponses] = useState<ReponseTest[]>([])
  const [questions, setQuestions] = useState<Map<number, Question>>(new Map())

  useEffect(() => {
    if (!employe) return
    Promise.all([chargerTests(employe.id), chargerReponses({ testId: Number(id) }), chargerQuestions()]).then(([t, r, q]) => {
      setTous(t)
      setTest(t.find((x) => x.id === Number(id)) ?? null)
      setReponses(r)
      setQuestions(new Map(q.map((x) => [x.id, x])))
    })
  }, [employe, id])

  if (!test) return <main className="page centre discret">Chargement du résultat…</main>

  const erreurs = reponses.filter((r) => !r.correcte)
  const parModule = pourcentagesParModule(reponses)
  const nouveauBadge =
    test.type === 'module' && test.valide &&
    !tous.some((t) => t.id !== test.id && t.type === 'module' && t.module === test.module && t.valide && t.fin < test.fin)

  return (
    <main className="page etroite">
      <div className="carte centre">
        <p className="discret">{test.type === 'complet' ? 'Test complet' : test.type === 'rattrapage' ? 'Quiz de rattrapage' : test.module}</p>
        <div className="note-geante">{note(test.note_sur_20)}<small>/20</small></div>
        <p style={{ marginTop: 10 }}>
          {test.nb_bonnes} bonne{test.nb_bonnes > 1 ? 's' : ''} réponse{test.nb_bonnes > 1 ? 's' : ''} sur {test.nb_questions} · {formatDuree(test.duree_sec)}
        </p>
        {test.type !== 'rattrapage' && (test.valide
          ? <span className="badge ok" style={{ fontSize: 17 }}>✅ Validé (seuil {note(test.seuil)}/20)</span>
          : <span className="badge ko" style={{ fontSize: 17 }}>Pas encore validé (seuil {note(test.seuil)}/20)</span>)}
        {nouveauBadge && (
          <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
            <div className="medaille">{EMOJI_MODULE[test.module as Module]}</div>
            <strong>Nouveau badge : {test.module} !</strong>
          </div>
        )}
      </div>

      {parModule.length > 0 && (
        <div className="carte">
          <h3>Réussite par module</h3>
          {parModule.map((m) => (
            <div key={m.module} style={{ marginBottom: 12 }}>
              <div className="ligne espace"><span>{EMOJI_MODULE[m.module]} {m.module}</span><strong>{m.pct} %</strong></div>
              <div className="barre sapin"><div style={{ width: `${m.pct}%` }} /></div>
            </div>
          ))}
        </div>
      )}

      {erreurs.length === 0 ? (
        <div className="alerte ok">Bravo, aucune erreur ! 🎉</div>
      ) : (
        <>
          <div className="carte">
            <h3>Se former sur ses erreurs</h3>
            <p>Vous avez fait {erreurs.length} erreur{erreurs.length > 1 ? 's' : ''}. {test.type !== 'rattrapage' && 'Ces questions reviendront dans vos tests à J+3 puis J+7, jusqu’à deux bonnes réponses d’affilée.'}</p>
            <div className="grille-2">
              <Link to={`/revision/${test.id}`} className="bouton fromage">📖 Parcours de révision</Link>
              <Link to={`/test/rattrapage?depuis=${test.id}`} className="bouton sapin">🔁 Quiz de rattrapage</Link>
            </div>
          </div>
          <h3>Détail des erreurs</h3>
          {erreurs.map((r) => {
            const q = questions.get(r.question_id)
            return q ? <Correction key={r.id} q={q} donnee={r.reponse_donnee} /> : null
          })}
        </>
      )}
      <Link to="/fromage" className="bouton secondaire large">Retour aux tests fromage</Link>
    </main>
  )
}
