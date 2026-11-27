import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { chargerEmployes } from '../../lib/donnees'
import { messageErreur, supabase } from '../../lib/supabase'
import { formatDate } from '../../lib/texte'
import type { Employe } from '../../lib/types'

export function Employes() {
  const navigate = useNavigate()
  const [liste, setListe] = useState<Employe[]>([])
  const [prenom, setPrenom] = useState('')
  const [pin, setPin] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null)
  const [envoi, setEnvoi] = useState(false)

  const recharger = () => chargerEmployes().then((e) => setListe(e.filter((x) => x.role === 'employe')))
  useEffect(() => { void recharger() }, [])

  async function creer(e: FormEvent) {
    e.preventDefault()
    setMsg(null); setEnvoi(true)
    const { error } = await supabase.rpc('creer_employe', { p_prenom: prenom.trim(), p_pin: pin })
    setEnvoi(false)
    if (error) return setMsg({ ok: false, t: messageErreur(error) })
    setMsg({ ok: true, t: `${prenom.trim()} peut maintenant se connecter avec son prénom et le PIN ${pin}.` })
    setPrenom(''); setPin('')
    void recharger()
  }

  return (
    <main className="page">
      <h1>Employés</h1>
      <div className="carte">
        <h3>Ajouter un employé</h3>
        {msg && <div className={'alerte ' + (msg.ok ? 'ok' : 'erreur')}>{msg.t}</div>}
        <form onSubmit={creer} className="grille" style={{ alignItems: 'end' }}>
          <div className="champ" style={{ margin: 0 }}><label htmlFor="p">Prénom</label><input id="p" value={prenom} onChange={(e) => setPrenom(e.target.value)} /></div>
          <div className="champ" style={{ margin: 0 }}><label htmlFor="pin">Code PIN (4 chiffres)</label>
            <input id="pin" inputMode="numeric" maxLength={4} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))} /></div>
          <button className="bouton" disabled={envoi || !prenom.trim() || pin.length !== 4}>Ajouter</button>
        </form>
      </div>
      <div className="carte">
        <div className="table-wrap"><table>
          <thead><tr><th>Prénom</th><th>Statut</th><th>Créé le</th></tr></thead>
          <tbody>{liste.map((e) => (
            <tr key={e.id} className={'cliquable' + (e.actif ? '' : ' inactif')} onClick={() => navigate(`/gerant/employe/${e.id}`)}>
              <td><strong>{e.prenom}</strong></td>
              <td>{e.actif ? <span className="badge ok">Actif</span> : <span className="badge gris">Désactivé</span>}</td>
              <td>{formatDate(e.created_at)}</td>
            </tr>
          ))}</tbody>
        </table></div>
        {liste.length === 0 && <p className="discret">Aucun employé pour l’instant.</p>}
      </div>
    </main>
  )
}
