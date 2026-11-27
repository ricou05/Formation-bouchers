import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { chargerQuestions, chargerReponses } from '../lib/donnees'
import { texteReponse } from '../lib/quiz'
import { EMOJI_MODULE, type Question, type ReponseTest } from '../lib/types'

/** Parcours de révision : une fiche par question ratée, puis le quiz de rattrapage. */
export function Revision() {
  const { id } = useParams()
  const [items, setItems] = useState<{ r: ReponseTest; q: Question }[] | null>(null)
  const [i, setI] = useState(0)

  useEffect(() => {
    Promise.all([chargerReponses({ testId: Number(id) }), chargerQuestions()]).then(([rep, qs]) => {
      const m = new Map(qs.map((q) => [q.id, q]))
      setItems(rep.filter((r) => !r.correcte && m.has(r.question_id)).map((r) => ({ r, q: m.get(r.question_id)! })))
    })
  }, [id])

  if (!items) return <main className="page centre discret">Chargement…</main>
  if (items.length === 0) return <main className="page etroite"><div className="alerte ok">Rien à réviser pour ce test.</div><Link to="/" className="bouton">Accueil</Link></main>

  const fini = i >= items.length
  if (fini) {
    return (
      <main className="page etroite">
        <div className="carte centre">
          <h2>Révision terminée 💪</h2>
          <p>Vérifiez maintenant que c’est acquis avec un quiz rapide sur ces {items.length} question{items.length > 1 ? 's' : ''}, réponses remélangées.</p>
          <Link to={`/test/rattrapage?depuis=${id}`} className="bouton sapin large">🔁 Lancer le quiz de rattrapage</Link>
        </div>
        <button className="bouton secondaire large" onClick={() => setI(0)}>Revoir les fiches</button>
      </main>
    )
  }
  const { r, q } = items[i]
  return (
    <main className="page etroite">
      <div className="ligne espace" style={{ marginBottom: 10 }}>
        <strong>Parcours de révision</strong>
        <span className="discret">Fiche {i + 1} / {items.length}</span>
      </div>
      <div className="barre"><div style={{ width: `${(i / items.length) * 100}%` }} /></div>
      <div className="carte" style={{ marginTop: 16 }}>
        <span className="badge">{EMOJI_MODULE[q.module]} {q.module}</span>
        <div className="enonce">{q.question}</div>
        <p>❌ Vous aviez répondu : <span className="rep-donnee">{texteReponse(q, r.reponse_donnee)}</span></p>
        <p>✅ La bonne réponse : <span className="rep-bonne">{texteReponse(q, q.bonne_reponse)}</span></p>
        <div className="fiche">
          <h4>Fiche de formation</h4>
          <div style={{ whiteSpace: 'pre-line' }}>{q.explication || 'Pas d’explication renseignée pour cette question.'}</div>
          {q.source && <p className="discret" style={{ marginTop: 8, marginBottom: 0 }}>Source : {q.source}</p>}
        </div>
      </div>
      <div className="grille-2">
        <button className="bouton secondaire" disabled={i === 0} onClick={() => setI(i - 1)}>← Précédente</button>
        <button className="bouton" onClick={() => setI(i + 1)}>{i + 1 < items.length ? 'J’ai compris, suivante →' : 'Terminer la révision'}</button>
      </div>
    </main>
  )
}
