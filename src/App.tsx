import { Navigate, Route, Routes } from 'react-router-dom'
import { Entete } from './components/Entete'
import { useAuth } from './lib/auth'
import { supabaseConfigure } from './lib/supabase'
import { Connexion } from './pages/Connexion'
import { AccueilEmploye } from './pages/AccueilEmploye'
import { MenuFromage } from './pages/MenuFromage'
import { PasserTest } from './pages/PasserTest'
import { Resultat } from './pages/Resultat'
import { Revision } from './pages/Revision'
import { Progression } from './pages/Progression'
import { TableauDeBord } from './pages/gerant/TableauDeBord'
import { Employes } from './pages/gerant/Employes'
import { FicheEmploye } from './pages/gerant/FicheEmploye'
import { Questions } from './pages/gerant/Questions'
import { Parametres } from './pages/gerant/Parametres'
import { DetailTest } from './pages/DetailTest'
import { FormationHaccp } from './pages/FormationHaccp'
import { RegistreHaccp } from './pages/gerant/RegistreHaccp'

export function App() {
  const { employe, chargement } = useAuth()

  if (!supabaseConfigure) {
    return (
      <>
        <Entete />
        <main className="page etroite">
          <div className="carte">
            <h2>Configuration requise</h2>
            <p>Renseignez les variables <code>VITE_SUPABASE_URL</code> et <code>VITE_SUPABASE_ANON_KEY</code> (voir le fichier README).</p>
          </div>
        </main>
      </>
    )
  }
  if (chargement) return <><Entete /><main className="page centre discret">Chargement…</main></>
  if (!employe) return <><Entete /><Connexion /></>

  const gerant = employe.role === 'gerant'
  return (
    <>
      <Entete />
      <Routes>
        {gerant ? (
          <>
            <Route path="/gerant" element={<TableauDeBord />} />
            <Route path="/gerant/employes" element={<Employes />} />
            <Route path="/gerant/employe/:id" element={<FicheEmploye />} />
            <Route path="/gerant/questions" element={<Questions />} />
            <Route path="/gerant/parametres" element={<Parametres />} />
            <Route path="/gerant/test/:id" element={<DetailTest />} />
            <Route path="/gerant/haccp" element={<RegistreHaccp />} />
            <Route path="/haccp" element={<FormationHaccp />} />
            <Route path="*" element={<Navigate to="/gerant" replace />} />
          </>
        ) : (
          <>
            <Route path="/" element={<AccueilEmploye />} />
            <Route path="/fromage" element={<MenuFromage />} />
            <Route path="/test/:mode" element={<PasserTest />} />
            <Route path="/resultat/:id" element={<Resultat />} />
            <Route path="/revision/:id" element={<Revision />} />
            <Route path="/progression" element={<Progression />} />
            <Route path="/haccp" element={<FormationHaccp />} />
            <Route path="/test-detail/:id" element={<DetailTest />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </>
        )}
      </Routes>
    </>
  )
}
