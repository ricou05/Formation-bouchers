import { useState, type FormEvent } from 'react'
import { useAuth } from '../lib/auth'
import { messageErreur } from '../lib/supabase'

export function Connexion() {
  const { connexionEmploye, connexionGerant } = useAuth()
  const [mode, setMode] = useState<'employe' | 'gerant'>('employe')
  const [prenom, setPrenom] = useState('')
  const [pin, setPin] = useState('')
  const [email, setEmail] = useState('')
  const [mdp, setMdp] = useState('')
  const [erreur, setErreur] = useState('')
  const [envoi, setEnvoi] = useState(false)

  async function valider(p = pin) {
    setErreur('')
    setEnvoi(true)
    try {
      if (mode === 'employe') await connexionEmploye(prenom.trim(), p)
      else await connexionGerant(email.trim(), mdp)
    } catch (e) {
      setErreur(messageErreur(e))
      setPin('')
    } finally {
      setEnvoi(false)
    }
  }

  function touche(c: string) {
    if (envoi) return
    if (c === '⌫') return setPin(pin.slice(0, -1))
    if (pin.length >= 4) return
    const p = pin + c
    setPin(p)
    if (p.length === 4 && prenom.trim()) void valider(p)
  }

  const soumettre = (e: FormEvent) => { e.preventDefault(); void valider() }

  return (
    <main className="page etroite">
      <div className="carte">
        <h1 className="centre">Bonjour !</h1>
        <p className="centre discret">Testez vos connaissances et progressez sur vos erreurs.</p>
        <div className="onglets" style={{ justifyContent: 'center' }}>
          <button className={mode === 'employe' ? 'actif' : ''} onClick={() => { setMode('employe'); setErreur('') }}>Je suis boucher</button>
          <button className={mode === 'gerant' ? 'actif' : ''} onClick={() => { setMode('gerant'); setErreur('') }}>Espace gérant</button>
        </div>
        {erreur && <div className="alerte erreur">{erreur}</div>}

        {mode === 'employe' ? (
          <form onSubmit={soumettre}>
            <div className="champ">
              <label htmlFor="prenom">Votre prénom</label>
              <input id="prenom" autoComplete="given-name" autoCapitalize="words" value={prenom} onChange={(e) => setPrenom(e.target.value)} placeholder="Ex. : Julien" />
            </div>
            <label className="centre">Votre code PIN</label>
            <div className="pin" aria-label="Code PIN">
              {[0, 1, 2, 3].map((i) => <span key={i} className={pin[i] ? 'rempli' : ''}>{pin[i] ? '•' : ''}</span>)}
            </div>
            <div className="clavier">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((c, i) =>
                c === '' ? <span key={i} /> : <button type="button" key={i} onClick={() => touche(c)} aria-label={c === '⌫' ? 'Effacer' : c}>{c}</button>,
              )}
            </div>
            <button className="bouton large" style={{ marginTop: 18 }} disabled={envoi || !prenom.trim() || pin.length !== 4}>
              {envoi ? 'Connexion…' : 'Se connecter'}
            </button>
          </form>
        ) : (
          <form onSubmit={soumettre}>
            <div className="champ">
              <label htmlFor="email">E-mail</label>
              <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="champ">
              <label htmlFor="mdp">Mot de passe</label>
              <input id="mdp" type="password" autoComplete="current-password" value={mdp} onChange={(e) => setMdp(e.target.value)} />
            </div>
            <button className="bouton large" disabled={envoi || !email || !mdp}>{envoi ? 'Connexion…' : 'Se connecter'}</button>
          </form>
        )}
      </div>
    </main>
  )
}
