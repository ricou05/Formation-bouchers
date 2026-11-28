import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { chargerQuestions, chargerRevisions, chargerSeuil, chargerTests, revisionsDues } from '../lib/donnees'
import { modulesValides } from '../lib/stats'
import { note } from '../lib/texte'
import { EMOJI_MODULE, MODULES, type Module, type Question, type Revision, type Test } from '../lib/types'

/** Menu du rayon fromage traditionnel : test complet conseillé en premier, puis un test par spécialité. */
export function MenuFromage() {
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
  const complets = tests.filter((t) => t.type === 'complet').map((t) => Number(t.note_sur_20))
  const meilleurComplet = complets.length ? Math.max(...complets) : null

  return (
    <main className="page">
      <Link to="/" className="retour">← Retour à l’accueil</Link>
      <h1>🧀 Test rayon fromage traditionnel</h1>
      {pret && questions.length === 0 && <div className="alerte info">La banque de questions est vide pour le moment. Votre gérant doit l’importer.</div>}

      <h2 className="titre-etape"><span className="pastille">1</span> Commencez par le test complet</h2>
      <Link to="/test/complet" className="choix-principal conseille">
        <span className="etiquette">⭐ Conseillé</span>
        <span className="emoji">🏔️</span>
        <span className="texte">
          <span className="nom">Test complet</span>
          <span className="detail">20 questions sur tout le rayon : raclette, fondues et pierrade</span>
          {meilleurComplet !== null
            ? <span className="badge">Meilleure note {note(meilleurComplet)}/20</span>
            : <span className="badge">Jamais passé</span>}
        </span>
        <span className="fleche" aria-hidden="true">›</span>
      </Link>

      <h2 className="titre-etape"><span className="pastille">2</span> Ou entraînez-vous par spécialité</h2>
      <p className="discret" style={{ marginTop: -4 }}>10 questions sur un seul produit. Badge à partir de {note(seuil)}/20.</p>
      <div className="grille grille-rayons">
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
      </div>
    </main>
  )
}
