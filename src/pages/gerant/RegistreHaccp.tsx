import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { telecharger, versCsv } from '../../lib/csv'
import { messageErreur, supabase } from '../../lib/supabase'
import { formatDateHeure } from '../../lib/texte'

interface Ligne { id: number; niveau: number | null; employe_id: string | null; employee_name: string; score: number; total_questions: number; passed: boolean; completed_at: string }

export function RegistreHaccp() {
  const [lignes, setLignes] = useState<Ligne[]>([])
  const [erreur, setErreur] = useState<string | null>(null)
  const [filtre, setFiltre] = useState<'tous' | 'valides' | 'echecs'>('tous')
  const niv = (l: Ligne) => l.niveau ?? 1

  useEffect(() => {
    supabase.from('haccp_completions').select('*').order('completed_at', { ascending: false }).limit(2000)
      .then(({ data, error }) => (error ? setErreur(messageErreur(error)) : setLignes((data as Ligne[]) ?? [])))
  }, [])

  const affichees = lignes.filter((l) => filtre === 'tous' || (filtre === 'valides' ? l.passed : !l.passed))
  // Dernier passage validé par employé (statut PMS)
  const formes = (n: number) => new Set(lignes.filter((l) => l.passed && niv(l) === n).map((l) => l.employe_id ?? l.employee_name)).size

  function exporter() {
    telecharger(`registre-haccp-${new Date().toISOString().slice(0, 10)}.csv`,
      versCsv(['Date', 'Employé', 'Niveau', 'Score', 'Total', 'Pourcentage', 'Validé'],
        lignes.map((l) => [formatDateHeure(l.completed_at), l.employee_name, niv(l), l.score, l.total_questions,
          Math.round((l.score / l.total_questions) * 100) + ' %', l.passed ? 'Oui' : 'Non'])))
  }

  return (
    <main className="page">
      <div className="ligne espace">
        <h1 style={{ margin: 0 }}>Registre HACCP</h1>
        <div className="ligne">
          <Link to="/haccp" className="bouton petit secondaire">Voir la formation</Link>
          <button className="bouton petit" onClick={exporter} disabled={!lignes.length}>⬇ Exporter en CSV</button>
        </div>
      </div>
      <p className="discret" style={{ marginTop: 10 }}>Chaque passage du quiz HACCP (niveaux 1 et 2) est enregistré ici (validation à 80 %), pour le Plan de Maîtrise Sanitaire.</p>
      {erreur && <div className="alerte erreur">{erreur}</div>}

      <div className="grille" style={{ marginBottom: 16 }}>
        <div className="carte" style={{ margin: 0 }}><div className="discret">Niveau 1 validé</div><div className="chiffre">{formes(1)}</div><div className="discret">employés · niveau 2 validé : {formes(2)}</div></div>
        <div className="carte" style={{ margin: 0 }}><div className="discret">Passages</div><div className="chiffre">{lignes.length}</div><div className="discret">dont {lignes.filter((l) => !l.passed).length} non validés</div></div>
      </div>

      <div className="onglets">
        {([['tous', 'Tous'], ['valides', 'Validés'], ['echecs', 'Non validés']] as const).map(([k, t]) => (
          <button key={k} className={filtre === k ? 'actif' : ''} onClick={() => setFiltre(k)}>{t}</button>
        ))}
      </div>
      <div className="carte table-wrap">
        {affichees.length === 0 ? <p className="discret">Aucun passage pour le moment.</p> : (
          <table>
            <thead><tr><th>Date</th><th>Employé</th><th>Niveau</th><th>Score</th><th>Résultat</th></tr></thead>
            <tbody>
              {affichees.map((l) => (
                <tr key={l.id}>
                  <td>{formatDateHeure(l.completed_at)}</td>
                  <td>{l.employee_name}</td>
                  <td>{niv(l)}</td>
                  <td>{l.score}/{l.total_questions} ({Math.round((l.score / l.total_questions) * 100)} %)</td>
                  <td><span className={'badge ' + (l.passed ? 'ok' : 'ko')}>{l.passed ? 'Validé' : 'Non validé'}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </main>
  )
}
