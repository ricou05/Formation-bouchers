import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badges } from '../components/Badges'
import { useAuth } from '../lib/auth'
import { chargerQuestions, chargerRevisions, chargerSeuil, chargerTests, revisionsDues } from '../lib/donnees'
import { modulesValides } from '../lib/stats'
import { note } from '../lib/texte'
import { EMOJI_MODULE, MODULES, type Module, type Question, type Revision, type Test } from '../lib/types'

export function AccueilEmploye() {
  const { employe } = useAuth()
  const [tests, setTests] = useState<Test[]>([])
  const [revs, setRevs] = useState<Revision[]>([])
  const [questions, setQuestions] = useState<Question[]>([])
  const [seuil, setSeuil] = useState(15)
  const [pret, setPret] = useState(false)

  useEffect(() => {
    if (!employe) return
    Promise.all([chargerTests(employe.id), chargerRevisions(employe.id), chargerQuestions(), chargerSeuil()]).then(([t, r, q, s]) => {
      setTests(t); setRevs(r); setQuestions(q); setSeuil(s); setPret(true)
    })
  }, [employe])

  const valides = modulesValides(tests, seuil)
  const dues = revisionsDues(revs)
  const meilleure = (m: Module) => {
    const n = tests.filter((t) => t.type === 'module' && t.module === m).map((t) => Number(t.note_sur_20))
    return n.length ? Math.max(...n) : null
  }
  const nbQuestions = (m: Module) => questions.filter((q) => q.actif && q.module === m).length

  return (
    <main className="page">
      <h1>Bonjour {employe?.prenom} 👋</h1>
      {pret && dues.length > 0 && (
        <div className="alerte info">
          🔁 {dues.length} question{dues.length > 1 ? 's' : ''} ratée{dues.length > 1 ? 's' : ''} reviennent aujourd’hui dans vos tests. Lancez un test pour les retravailler.
        </div>
      )}
      {pret && questions.length === 0 && <div className="alerte info">La banque de questions est vide pour le moment. Votre gérant doit l’importer.</div>}

      <h2 style={{ marginTop: 20 }}>Choisir un test</h2>
      <div className="grille">
        {MODULES.map((m) => {
          const best = meilleure(m)
          const nb = nbQuestions(m)
          const dm = dues.filter((r) => questions.find((q) => q.id === r.question_id)?.module === m).length
          return (
            <Link key={m} to={`/test/${encodeURIComponent(m)}`} className="tuile-module" aria-disabled={nb === 0}
              onClick={(e) => nb === 0 && e.preventDefault()} style={nb === 0 ? { opacity: 0.5 } : undefined}>
              <span className="emoji">{EMOJI_MODULE[m]}</span>
              <span className="nom">{m}</span>
              <span className="discret">{Math.min(10, nb)} questions</span>
              <span className="ligne">
                {valides.has(m) ? <span className="badge ok">🏅 Validé</span> : best !== null ? <span className="badge">Meilleure note {note(best)}/20</span> : <span className="badge gris">Jamais passé</span>}
                {dm > 0 && <span className="badge">🔁 {dm} à revoir</span>}
              </span>
            </Link>
          )
        })}
        <Link to="/test/complet" className="tuile-module complet">
          <span className="emoji">🏔️</span>
          <span className="nom">Test complet</span>
          <span>20 questions : 5 par module, tirées au hasard</span>
        </Link>
      </div>

      <h2 style={{ marginTop: 24 }}>Hygiène</h2>
      <div className="grille">
        <Link to="/haccp" className="tuile-module">
          <span className="emoji">🧼</span>
          <span className="nom">Formation HACCP</span>
          <span className="discret">5 modules de cours + quiz photo de 10 questions (8/10 pour valider)</span>
        </Link>
      </div>

      <div className="carte" style={{ marginTop: 24 }}>
        <div className="ligne espace">
          <h2 style={{ margin: 0 }}>Mes badges</h2>
          <Link to="/progression" className="bouton petit secondaire">Voir ma progression</Link>
        </div>
        <p className="discret" style={{ marginTop: 8 }}>Un badge s’obtient en réussissant le test d’un module avec au moins {note(seuil)}/20.</p>
        <Badges valides={valides} />
      </div>
    </main>
  )
}
