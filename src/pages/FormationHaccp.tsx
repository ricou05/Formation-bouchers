import { useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../lib/auth'
import { COURS_HACCP, NIVEAUX_HACCP, SEUIL_HACCP } from '../lib/haccp'
import { messageErreur, supabase } from '../lib/supabase'
import { formatDate } from '../lib/texte'

type Etape = 'identite' | 'cours' | 'quiz' | 'resultat'
interface Passage { id: number; niveau: number | null; score: number; total_questions: number; passed: boolean; completed_at: string }

const CLE_NOM = 'haccp-nom'
const lireNom = () => { try { return localStorage.getItem(CLE_NOM) ?? '' } catch { return '' } }
const ecrireNom = (n: string) => { try { localStorage.setItem(CLE_NOM, n) } catch { /* sans importance */ } }

export function FormationHaccp() {
  const { employe } = useAuth()
  const [etape, setEtape] = useState<Etape>('identite')
  const [nom, setNom] = useState(lireNom)
  const [page, setPage] = useState(0)
  const [num, setNum] = useState(0)
  const [choix, setChoix] = useState<string | null>(null)
  const [bonnes, setBonnes] = useState(0)
  const [reponses, setReponses] = useState<string[]>([])
  const [enreg, setEnreg] = useState<{ ok: boolean; t: string } | null>(null)
  const [historique, setHistorique] = useState<Passage[]>([])
  const [niveau, setNiveau] = useState(1)

  const niv = NIVEAUX_HACCP.find((n) => n.niveau === niveau) ?? NIVEAUX_HACCP[0]
  const QUIZ = niv.questions
  const total = QUIZ.length
  const niveauValide = (n: number) => historique.some((h) => (h.niveau ?? 1) === n && h.passed)
  const niveauOuvert = (n: number) => n === 1 || niveauValide(n - 1)
  const nomComplet = `${employe?.prenom ?? ''} ${nom.trim()}`.trim()

  const chargerHistorique = () => {
    if (!employe) return
    void supabase.from('haccp_completions').select('*')
      .eq('employe_id', employe.id).order('completed_at', { ascending: false }).limit(20)
      .then(({ data }) => setHistorique((data as Passage[]) ?? []))
  }
  useEffect(chargerHistorique, [employe])
  useEffect(() => { window.scrollTo(0, 0) }, [etape, page, num])

  function commencer(e: FormEvent) {
    e.preventDefault()
    if (!nom.trim()) return
    ecrireNom(nom.trim())
    setPage(0)
    setEtape('cours')
  }

  function lancerQuiz(n = niveau) {
    setNiveau(n)
    setNum(0); setChoix(null); setBonnes(0); setReponses([]); setEnreg(null)
    setEtape('quiz')
  }

  function repondre(l: string) {
    if (choix) return
    setChoix(l)
    setReponses((r) => [...r, l])
    if (l === QUIZ[num].bonne) setBonnes((b) => b + 1)
  }

  async function suivante() {
    if (num + 1 < total) { setNum(num + 1); setChoix(null); return }
    setEtape('resultat')
    // La note est recalculée et enregistrée par la base (fonction enregistrer_haccp)
    let { error } = await supabase.rpc('enregistrer_haccp', { p_nom: nomComplet, p_reponses: reponses, p_niveau: niveau })
    if (error && niveau === 1 && /PGRST202|function/i.test(error.message + (error.code ?? ''))) {
      // Base pas encore passée aux niveaux : ancienne fonction (niveau 1 uniquement)
      ;({ error } = await supabase.rpc('enregistrer_haccp', { p_nom: nomComplet, p_reponses: reponses }))
    }
    setEnreg(error ? { ok: false, t: 'Résultat non enregistré : ' + messageErreur(error) } : { ok: true, t: 'Résultat enregistré dans le registre HACCP.' })
    chargerHistorique()
  }

  if (etape === 'identite') {
    return (
      <main className="page etroite">
        <h1>🧼 Formation HACCP</h1>
        <p>Formation interne Hygiène &amp; HACCP : {COURS_HACCP.length} modules de cours, puis un quiz par niveau. Il faut 80 % de bonnes réponses pour valider un niveau ; le niveau 2 se débloque une fois le niveau 1 validé.</p>
        <form className="carte" onSubmit={commencer}>
          <div className="champ">
            <label>Prénom</label>
            <input value={employe?.prenom ?? ''} disabled />
          </div>
          <div className="champ">
            <label htmlFor="nom">Nom</label>
            <input id="nom" value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Votre nom de famille" autoComplete="family-name" required />
          </div>
          <button className="bouton large" disabled={!nom.trim()}>Commencer la formation</button>
        </form>
        <div className="carte">
          <h3>Les niveaux</h3>
          {NIVEAUX_HACCP.map((n) => (
            <div key={n.niveau} className="ligne espace" style={{ padding: '8px 0', gap: 12 }}>
              <div>
                <b>{n.titre}</b> {niveauValide(n.niveau) && <span className="badge ok">Validé</span>}
                <div className="discret">{n.description} {n.questions.length} questions, {Math.ceil(SEUIL_HACCP * n.questions.length)}/{n.questions.length} pour valider.</div>
              </div>
              <button className="bouton petit secondaire" disabled={!nom.trim() || !niveauOuvert(n.niveau)} onClick={() => { ecrireNom(nom.trim()); lancerQuiz(n.niveau) }}>
                {niveauOuvert(n.niveau) ? 'Quiz direct' : '🔒 Verrouillé'}
              </button>
            </div>
          ))}
        </div>
        {historique.length > 0 && (
          <div className="carte">
            <h3>Mes passages</h3>
            {historique.map((h) => (
              <div key={h.id} className="ligne espace" style={{ padding: '6px 0' }}>
                <span>{formatDate(h.completed_at)} · Niveau {h.niveau ?? 1}</span>
                <span className={'badge ' + (h.passed ? 'ok' : 'ko')}>{h.score}/{h.total_questions} {h.passed ? '· Validé' : '· Non validé'}</span>
              </div>
            ))}
          </div>
        )}
      </main>
    )
  }

  if (etape === 'cours') {
    const m = COURS_HACCP[page]
    const dernier = page === COURS_HACCP.length - 1
    return (
      <main className="page etroite">
        <div className="ligne espace">
          <span className="badge">Module {page + 1} / {COURS_HACCP.length}</span>
          <button className="bouton petit secondaire" onClick={() => lancerQuiz(niveauOuvert(2) ? 2 : 1)}>Passer au quiz</button>
        </div>
        <div className="barre" style={{ margin: '12px 0 18px' }}><div style={{ width: `${((page + 1) / COURS_HACCP.length) * 100}%` }} /></div>
        <div className="carte">
          <h2>{m.titre}</h2>
          <ul style={{ paddingLeft: 20, margin: '0 0 12px' }}>
            {m.points.map((p, i) => <li key={i} style={{ marginBottom: 10 }}>{p}</li>)}
          </ul>
          <div className="fiche"><h4>À retenir</h4>{m.aRetenir}</div>
        </div>
        <div className="ligne espace">
          <button className="bouton secondaire" onClick={() => setPage(page - 1)} disabled={page === 0}>← Précédent</button>
          {dernier
            ? <button className="bouton fromage" onClick={() => lancerQuiz(niveauOuvert(2) ? 2 : 1)}>Quiz {niveauOuvert(2) ? 'niveau 2' : 'niveau 1'} →</button>
            : <button className="bouton" onClick={() => setPage(page + 1)}>Suivant →</button>}
        </div>
      </main>
    )
  }

  if (etape === 'quiz') {
    const qu = QUIZ[num]
    const juste = choix === qu.bonne
    return (
      <main className="page etroite">
        <div className="ligne espace">
          <span className="badge">Niveau {niveau} · Question {num + 1} / {total}</span>
          <span className="discret">{qu.module}</span>
        </div>
        <div className="barre" style={{ margin: '12px 0 14px' }}><div style={{ width: `${((num + (choix ? 1 : 0)) / total) * 100}%` }} /></div>
        {qu.photo
          ? <img src={qu.photo} alt={qu.alt ?? ''} style={{ width: '100%', borderRadius: 16, display: 'block', aspectRatio: '4 / 3', objectFit: 'cover', background: '#eadfcd' }} />
          : <div className="badge" style={{ marginBottom: 4 }}>Cas pratique</div>}
        <div className="enonce">{qu.question}</div>
        <div className="choix">
          {qu.choix.map((c) => {
            const cls = !choix ? '' : c.lettre === qu.bonne ? 'juste' : c.lettre === choix ? 'faux' : ''
            return (
              <button key={c.lettre} className={cls} onClick={() => repondre(c.lettre)} disabled={!!choix && cls === ''}>
                <span className="pastille">{c.lettre}</span>{c.texte}
              </button>
            )
          })}
        </div>
        {choix && (
          <>
            <div className={'alerte ' + (juste ? 'ok' : 'erreur')} style={{ marginTop: 16 }}>
              {juste ? '✅ Bonne réponse !' : `❌ Mauvaise réponse. La bonne réponse était ${qu.bonne}.`}
            </div>
            <div className="fiche" style={{ marginBottom: 16 }}><h4>Explication</h4>{qu.explication}</div>
            <button className="bouton large" onClick={() => void suivante()}>{num + 1 < total ? 'Question suivante →' : 'Voir mon résultat'}</button>
          </>
        )}
      </main>
    )
  }

  const reussi = bonnes / total >= SEUIL_HACCP
  return (
    <main className="page etroite">
      <div className="carte centre">
        <div className="medaille" style={{ margin: '0 auto 12px', ...(reussi ? {} : { filter: 'grayscale(1)', opacity: 0.55 }) }}>🧼</div>
        <div className="note-geante">{bonnes}<small>/{total}</small></div>
        <h2 style={{ marginTop: 10 }}>{reussi ? `Niveau ${niveau} validé` : `Niveau ${niveau} pas encore validé`}</h2>
        <p>{nomComplet} · {Math.round((bonnes / total) * 100)} % de bonnes réponses (minimum {Math.round(SEUIL_HACCP * 100)} %).</p>
        {enreg && <div className={'alerte ' + (enreg.ok ? 'ok' : 'erreur')}>{enreg.t}</div>}
        {!reussi && <button className="bouton fromage large" onClick={() => lancerQuiz()}>Recommencer le quiz</button>}
        {reussi && niveau < NIVEAUX_HACCP.length && <button className="bouton fromage large" onClick={() => lancerQuiz(niveau + 1)}>Passer au niveau {niveau + 1} →</button>}
        <div className="ligne" style={{ justifyContent: 'center', marginTop: 12 }}>
          <button className="bouton secondaire" onClick={() => { setPage(0); setEtape('cours') }}>Revoir le cours</button>
          <button className="bouton secondaire" onClick={() => setEtape('identite')}>Terminer</button>
        </div>
      </div>
    </main>
  )
}
