import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../lib/auth'

export function Montagnes() {
  return (
    <svg className="montagnes" viewBox="0 0 1200 34" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 34 L0 22 L90 8 L170 20 L260 2 L360 22 L430 12 L520 26 L610 6 L700 20 L790 10 L880 24 L960 4 L1060 20 L1130 12 L1200 22 L1200 34 Z" fill="#f7efe2" />
      <path d="M250 4 L262 2 L272 9 L258 10 Z M602 8 L610 6 L620 12 L606 13 Z M952 6 L960 4 L970 10 L956 11 Z" fill="#fff" />
    </svg>
  )
}

export function Entete() {
  const { employe, deconnexion } = useAuth()
  const gerant = employe?.role === 'gerant'
  const lien = ({ isActive }: { isActive: boolean }) => 'bouton-entete' + (isActive ? ' actif' : '')
  return (
    <header className="entete">
      <div className="entete-contenu">
        <Link to="/" className="marque">
          Formation Bouchers
          <small>Raclette · Fondues · Pierrade · HACCP</small>
        </Link>
        {employe && (
          <nav className="actions">
            {gerant ? (
              <>
                <NavLink to="/gerant" end className={lien}>Tableau de bord</NavLink>
                <NavLink to="/gerant/employes" className={lien}>Employés</NavLink>
                <NavLink to="/gerant/questions" className={lien}>Questions</NavLink>
                <NavLink to="/gerant/haccp" className={lien}>Registre HACCP</NavLink>
                <NavLink to="/haccp" className={lien}>Formation HACCP</NavLink>
                <NavLink to="/gerant/parametres" className={lien}>Réglages</NavLink>
              </>
            ) : (
              <>
                <NavLink to="/" end className={lien}>Accueil</NavLink>
                <NavLink to="/haccp" className={lien}>Formation HACCP</NavLink>
                <NavLink to="/progression" className={lien}>Ma progression</NavLink>
              </>
            )}
            <button className="bouton-entete" onClick={deconnexion}>Quitter</button>
          </nav>
        )}
      </div>
      <Montagnes />
    </header>
  )
}
