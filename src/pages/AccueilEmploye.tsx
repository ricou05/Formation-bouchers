import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badges } from '../components/Badges'
import { useAuth } from '../lib/auth'
import { chargerRevisions, chargerSeuil, chargerTests, revisionsDues } from '../lib/donnees'
import { modulesValides } from '../lib/stats'
import { supabase } from '../lib/supabase'
import { note } from '../lib/texte'
import type { Revision, Test } from '../lib/types'

/** Accueil salarié : deux choix seulement, dans l'ordre conseillé. */
export function AccueilEmploye() {
  const { employe } = useAuth()
  const [tests, setTests] = useState<Test[]>([])
  const [revs, setRevs] = useState<Revision[]>([])
  const [seuil, setSeuil] = useState(15)
  const [haccpValide, setHaccpValide] = useState(false)
  const [pret, setPret] = useState(false)

  useEffect(() => {
    if (!employe) return
    Promise.all([chargerTests(employe.id), chargerRevisions(employe.id), chargerSeuil()]).then(([t, r, s]) => {
      setTests(t); setRevs(r); setSeuil(s); setPret(true)
    })
    void supabase.from('haccp_completions').select('id').eq('employe_id', employe.id).eq('passed', true).limit(1)
      .then(({ data }) => setHaccpValide((data?.length ?? 0) > 0))
  }, [employe])

  const valides = modulesValides(tests, seuil)
  const dues = revisionsDues(revs)
  const completFait = tests.some((t) => t.type === 'complet')

  return (
    <main className="page">
      <h1>Bonjour {employe?.prenom} 👋</h1>
      <p className="intro">Choisissez votre test. Si c’est votre première fois, suivez l’ordre 1 puis 2.</p>

      {pret && dues.length > 0 && (
        <div className="alerte info">
          🔁 {dues.length} question{dues.length > 1 ? 's' : ''} ratée{dues.length > 1 ? 's' : ''} reviennent aujourd’hui dans vos tests fromage.
        </div>
      )}

      <div className="choix-accueil">
        <Link to="/fromage" className="choix-principal fromage">
          <span className="pastille">1</span>
          <span className="emoji">🧀</span>
          <span className="texte">
            <span className="nom">Test rayon fromage traditionnel</span>
            <span className="detail">Raclette, fondues, pierrade. Commencez par le test complet.</span>
            {completFait && <span className="badge ok">✓ Test complet déjà passé</span>}
          </span>
          <span className="fleche" aria-hidden="true">›</span>
        </Link>

        <Link to="/haccp" className="choix-principal hygiene">
          <span className="pastille">2</span>
          <span className="emoji">🧼</span>
          <span className="texte">
            <span className="nom">Test hygiène (HACCP)</span>
            <span className="detail">Formation en 6 modules, puis 2 niveaux de quiz (photo, puis expert).</span>
            {haccpValide && <span className="badge ok">✓ Niveau 1 validé</span>}
          </span>
          <span className="fleche" aria-hidden="true">›</span>
        </Link>
      </div>

      <div className="carte" style={{ marginTop: 28 }}>
        <div className="ligne espace">
          <h2 style={{ margin: 0 }}>Mes badges</h2>
          <Link to="/progression" className="bouton petit secondaire">Voir ma progression</Link>
        </div>
        <p className="discret" style={{ marginTop: 8 }}>Un badge s’obtient en réussissant le test d’un produit avec au moins {note(seuil)}/20.</p>
        <Badges valides={valides} />
      </div>
    </main>
  )
}
