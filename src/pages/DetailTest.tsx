import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { chargerQuestions, chargerReponses } from '../lib/donnees'
import { texteReponse } from '../lib/quiz'
import { supabase } from '../lib/supabase'
import { formatDateHeure, formatDuree, note } from '../lib/texte'
import type { Employe, Question, ReponseTest, Test } from '../lib/types'

/** Historique détaillé d'un test : questions, réponses, temps passé. */
export function DetailTest() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [test, setTest] = useState<Test | null>(null)
  const [emp, setEmp] = useState<Employe | null>(null)
  const [reponses, setReponses] = useState<ReponseTest[]>([])
  const [questions, setQuestions] = useState<Map<number, Question>>(new Map())
  const [introuvable, setIntrouvable] = useState(false)

  useEffect(() => {
    ;(async () => {
      const { data } = await supabase.from('tests').select('*').eq('id', Number(id)).maybeSingle()
      if (!data) return setIntrouvable(true)
      const t = data as Test
      setTest(t)
      const [r, q, e] = await Promise.all([
        chargerReponses({ testId: t.id }),
        chargerQuestions(),
        supabase.from('employes').select('*').eq('id', t.employe_id).maybeSingle(),
      ])
      setReponses(r)
      setQuestions(new Map(q.map((x) => [x.id, x])))
      setEmp(e.data as Employe | null)
    })()
  }, [id])

  if (introuvable) return <main className="page etroite"><div className="alerte erreur">Test introuvable.</div></main>
  if (!test) return <main className="page centre discret">Chargement…</main>

  return (
    <main className="page">
      <button className="bouton petit secondaire" onClick={() => navigate(-1)}>← Retour</button>
      <div className="carte" style={{ marginTop: 14 }}>
        <h2>{test.type === 'complet' ? 'Test complet' : test.type === 'rattrapage' ? 'Quiz de rattrapage' : test.module}</h2>
        <p>{emp?.prenom} · {formatDateHeure(test.fin)} · {formatDuree(test.duree_sec)}</p>
        <div className="ligne">
          <span className="chiffre">{note(test.note_sur_20)}/20</span>
          <span>{test.nb_bonnes} / {test.nb_questions} bonnes réponses</span>
          {test.type !== 'rattrapage' && (test.valide ? <span className="badge ok">Validé</span> : <span className="badge ko">Non validé (seuil {note(test.seuil)})</span>)}
        </div>
      </div>
      <div className="carte">
        <div className="table-wrap"><table>
          <thead><tr><th>#</th><th>Question</th><th>Réponse donnée</th><th>Bonne réponse</th><th>Temps</th></tr></thead>
          <tbody>{reponses.map((r) => {
            const q = questions.get(r.question_id)
            return (
              <tr key={r.id}>
                <td>{r.ordre}</td>
                <td><div className="discret">{r.module}{q?.numero != null ? ` · N° ${q.numero}` : ''}</div>{q?.question ?? '—'}</td>
                <td className={r.correcte ? 'rep-bonne' : 'rep-donnee'}>{r.correcte ? '✅ ' : '❌ '}{q ? texteReponse(q, r.reponse_donnee) : r.reponse_donnee}</td>
                <td>{q ? texteReponse(q, r.bonne_reponse) : r.bonne_reponse}</td>
                <td>{formatDuree(r.temps_ms / 1000)}</td>
              </tr>
            )
          })}</tbody>
        </table></div>
      </div>
    </main>
  )
}
