import { texteReponse } from '../lib/quiz'
import type { Lettre, Question } from '../lib/types'

/** Une erreur : question, réponse donnée, bonne réponse et fiche de formation. */
export function Correction({ q, donnee }: { q: Question; donnee: Lettre | null }) {
  return (
    <div className="carte">
      <div className="ligne espace">
        <span className="badge">{q.module}</span>
        <span className="discret">{q.type} · {q.niveau}</span>
      </div>
      <p style={{ fontWeight: 800, fontSize: 20, marginTop: 10 }}>{q.question}</p>
      <p>Votre réponse : <span className="rep-donnee">{texteReponse(q, donnee)}</span></p>
      <p>Bonne réponse : <span className="rep-bonne">{texteReponse(q, q.bonne_reponse)}</span></p>
      {q.explication && (
        <div className="fiche">
          <h4>Fiche de formation</h4>
          <div style={{ whiteSpace: 'pre-line' }}>{q.explication}</div>
        </div>
      )}
    </div>
  )
}
