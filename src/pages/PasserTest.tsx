import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { chargerQuestions, chargerReponses, chargerRevisions, revisionsDues } from '../lib/donnees'
import { tirageRattrapage, tirerQuestions, type QuestionTirage } from '../lib/quiz'
import { messageErreur, supabase } from '../lib/supabase'
import { EMOJI_MODULE, MODULES, type Lettre, type Module } from '../lib/types'

interface Reponse { question_id: number; reponse: Lettre | null; temps_ms: number; ordre: number }

export function PasserTest() {
  const { mode = '' } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { employe } = useAuth()
  const [tirage, setTirage] = useState<QuestionTirage[] | null>(null)
  const [index, setIndex] = useState(0)
  const [choisi, setChoisi] = useState<Lettre | null>(null)
  const [reponses, setReponses] = useState<Reponse[]>([])
  const [erreur, setErreur] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const debut = useRef(new Date())
  const debutQuestion = useRef(Date.now())

  const module = MODULES.find((m) => m === decodeURIComponent(mode)) as Module | undefined
  const type = mode === 'complet' ? 'complet' : mode === 'rattrapage' ? 'rattrapage' : 'module'
  const titre = type === 'complet' ? 'Test complet' : type === 'rattrapage' ? 'Quiz de rattrapage' : module ?? ''

  useEffect(() => {
    if (!employe) return
    ;(async () => {
      try {
        const banque = await chargerQuestions()
        let t: QuestionTirage[]
        if (type === 'rattrapage') {
          const depuis = Number(params.get('depuis'))
          const rep = await chargerReponses({ testId: depuis })
          const ids = new Set(rep.filter((r) => !r.correcte).map((r) => r.question_id))
          t = tirageRattrapage(banque.filter((q) => ids.has(q.id)))
        } else {
          if (type === 'module' && !module) { setErreur('Module inconnu.'); return }
          const dues = revisionsDues(await chargerRevisions(employe.id))
          t = tirerQuestions(banque, type === 'complet' ? { parModule: 5 } : { module, parModule: 10 }, dues)
        }
        if (t.length === 0) { setErreur('Aucune question disponible pour ce test.'); return }
        setTirage(t)
        debut.current = new Date()
        debutQuestion.current = Date.now()
      } catch (e) {
        setErreur(messageErreur(e))
      }
    })()
  }, [employe, mode]) // eslint-disable-line react-hooks/exhaustive-deps

  async function suivant() {
    if (!tirage) return
    const q = tirage[index]
    const nouvelles = [...reponses, { question_id: q.question.id, reponse: choisi, temps_ms: Date.now() - debutQuestion.current, ordre: index + 1 }]
    setReponses(nouvelles)
    setChoisi(null)
    if (index + 1 < tirage.length) {
      setIndex(index + 1)
      debutQuestion.current = Date.now()
      window.scrollTo({ top: 0 })
      return
    }
    setEnvoi(true)
    const { data, error } = await supabase.rpc('enregistrer_test', {
      p_type: type,
      p_module: type === 'module' ? module : null,
      p_debut: debut.current.toISOString(),
      p_reponses: nouvelles,
    })
    if (error) {
      setEnvoi(false)
      setErreur('Enregistrement impossible : ' + messageErreur(error) + '. Vérifiez la connexion et réessayez.')
      setReponses(reponses)
      return
    }
    navigate(`/resultat/${data}`, { replace: true })
  }

  if (erreur) {
    return (
      <main className="page etroite">
        <div className="alerte erreur">{erreur}</div>
        <button className="bouton secondaire" onClick={() => navigate('/fromage')}>Retour aux tests fromage</button>
      </main>
    )
  }
  if (!tirage) return <main className="page centre discret">Préparation du test…</main>

  const q = tirage[index]
  const progression = (index / tirage.length) * 100
  return (
    <main className="page etroite">
      <div className="ligne espace" style={{ marginBottom: 10 }}>
        <strong>{titre}</strong>
        <span className="discret">Question {index + 1} / {tirage.length}</span>
      </div>
      <div className="barre"><div style={{ width: `${progression}%` }} /></div>

      <div className="carte" style={{ marginTop: 16 }}>
        <div className="ligne">
          <span className="badge">{EMOJI_MODULE[q.question.module]} {q.question.module}</span>
          <span className="badge gris">{q.question.type}</span>
          {q.enRevision && <span className="badge">🔁 Question à revoir</span>}
        </div>
        <div className="enonce">{q.question.question}</div>
        <div className="choix">
          {q.choix.map((c, i) => (
            <button key={c.lettre} className={choisi === c.lettre ? 'choisi' : ''} onClick={() => setChoisi(c.lettre)} aria-pressed={choisi === c.lettre}>
              <span className="pastille">{'ABCD'[i]}</span>
              <span>{c.texte}</span>
            </button>
          ))}
        </div>
      </div>

      <button className="bouton large" disabled={!choisi || envoi} onClick={suivant}>
        {envoi ? 'Enregistrement…' : index + 1 < tirage.length ? 'Question suivante →' : 'Terminer le test'}
      </button>
      <div className="centre" style={{ marginTop: 14 }}>
        <button className="bouton petit secondaire" onClick={() => { if (confirm('Abandonner ce test ? Vos réponses ne seront pas enregistrées.')) navigate('/fromage') }}>
          Abandonner
        </button>
      </div>
    </main>
  )
}
