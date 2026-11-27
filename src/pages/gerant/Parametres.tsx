import { useEffect, useState } from 'react'
import { chargerSeuil } from '../../lib/donnees'
import { messageErreur, supabase } from '../../lib/supabase'

export function Parametres() {
  const [seuil, setSeuil] = useState('15')
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null)
  useEffect(() => { chargerSeuil().then((s) => setSeuil(String(s).replace('.', ','))) }, [])

  async function enregistrer() {
    const v = Number(seuil.replace(',', '.'))
    if (!Number.isFinite(v) || v <= 0 || v > 20) return setMsg({ ok: false, t: 'Le seuil doit être compris entre 0 et 20.' })
    const { error } = await supabase.from('parametres').update({ valeur: String(v) }).eq('cle', 'seuil_validation')
    setMsg(error ? { ok: false, t: messageErreur(error) } : { ok: true, t: `Seuil de validation enregistré : ${String(v).replace('.', ',')}/20.` })
  }

  return (
    <main className="page etroite">
      <h1>Réglages</h1>
      <div className="carte">
        <h3>Seuil de validation</h3>
        <p className="discret">Note minimale sur 20 pour valider un test et obtenir le badge d’un module. S’applique aux prochains tests.</p>
        {msg && <div className={'alerte ' + (msg.ok ? 'ok' : 'erreur')}>{msg.t}</div>}
        <div className="ligne">
          <input style={{ maxWidth: 140 }} inputMode="decimal" value={seuil} onChange={(e) => setSeuil(e.target.value)} />
          <span>/ 20</span>
          <button className="bouton" onClick={enregistrer}>Enregistrer</button>
        </div>
      </div>
    </main>
  )
}
