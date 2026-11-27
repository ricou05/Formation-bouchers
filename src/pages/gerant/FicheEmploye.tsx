import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Badges } from '../../components/Badges'
import { Courbe } from '../../components/Courbe'
import { chargerQuestions, chargerReponses, chargerRevisions, chargerSeuil, chargerTests } from '../../lib/donnees'
import { pourcentagesParModule } from '../../lib/quiz'
import { modulesValides, moyenne, questionsLesPlusRatees, testsNotes } from '../../lib/stats'
import { messageErreur, supabase } from '../../lib/supabase'
import { formatDate, formatDateHeure, formatDuree, joursDepuis, note } from '../../lib/texte'
import type { Employe, Question, ReponseTest, Revision, Test } from '../../lib/types'

export function FicheEmploye() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const [emp, setEmp] = useState<Employe | null>(null)
  const [tests, setTests] = useState<Test[]>([])
  const [reponses, setReponses] = useState<ReponseTest[]>([])
  const [revs, setRevs] = useState<Revision[]>([])
  const [questions, setQuestions] = useState<Map<number, Question>>(new Map())
  const [seuil, setSeuil] = useState(15)
  const [pin, setPin] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null)

  useEffect(() => {
    Promise.all([
      supabase.from('employes').select('*').eq('id', id).maybeSingle(),
      chargerTests(id), chargerReponses({ employeId: id }), chargerRevisions(id), chargerQuestions(), chargerSeuil(),
    ]).then(([e, t, r, rv, q, s]) => {
      setEmp(e.data as Employe | null); setTests(t); setReponses(r); setRevs(rv)
      setQuestions(new Map(q.map((x) => [x.id, x]))); setSeuil(s)
    })
  }, [id])

  if (!emp) return <main className="page centre discret">Chargement…</main>

  const notes = testsNotes(tests)
  const idsNotes = new Set(notes.map((t) => t.id))
  const ratees = questionsLesPlusRatees(reponses, idsNotes, 10)
  const parModule = pourcentagesParModule(reponses.filter((r) => idsNotes.has(r.test_id)))
  const moy = moyenne(tests)

  async function changerPin() {
    setMsg(null)
    const { error } = await supabase.rpc('changer_pin', { p_employe: id, p_pin: pin })
    setMsg(error ? { ok: false, t: messageErreur(error) } : { ok: true, t: 'Code PIN modifié.' })
    if (!error) setPin('')
  }
  async function basculerActif() {
    const { error } = await supabase.from('employes').update({ actif: !emp!.actif }).eq('id', id)
    if (error) setMsg({ ok: false, t: messageErreur(error) })
    else setEmp({ ...emp!, actif: !emp!.actif })
  }

  return (
    <main className="page">
      <button className="bouton petit secondaire" onClick={() => navigate(-1)}>← Retour</button>
      <div className="ligne espace" style={{ marginTop: 14 }}>
        <h1 style={{ margin: 0 }}>{emp.prenom} {!emp.actif && <span className="badge gris">Désactivé</span>}</h1>
      </div>
      <div className="grille" style={{ margin: '16px 0' }}>
        <div className="carte"><div className="discret">Dernière note</div><div className="chiffre">{notes[0] ? `${note(notes[0].note_sur_20)}/20` : '–'}</div></div>
        <div className="carte"><div className="discret">Moyenne</div><div className="chiffre">{moy !== null ? `${note(moy)}/20` : '–'}</div></div>
        <div className="carte"><div className="discret">Tests passés</div><div className="chiffre">{notes.length}</div></div>
        <div className="carte"><div className="discret">Dernier test</div><div className="chiffre" style={{ fontSize: 22, color: notes[0] && joursDepuis(notes[0].fin) < 30 ? undefined : 'var(--erreur)' }}>{notes[0] ? `il y a ${joursDepuis(notes[0].fin)} j` : 'Jamais'}</div></div>
      </div>
      <div className="carte"><h3>Modules validés</h3><Badges valides={modulesValides(tests, seuil)} /></div>
      <div className="grille-2">
        <div className="carte"><h3>Évolution dans le temps</h3><Courbe points={[...notes].reverse().map((t) => ({ date: t.fin, note: Number(t.note_sur_20) }))} seuil={seuil} /></div>
        <div className="carte">
          <h3>Réussite par module (tous tests)</h3>
          {parModule.length === 0 ? <p className="discret">Pas encore de données.</p> : parModule.map((m) => (
            <div key={m.module} style={{ marginBottom: 12 }}>
              <div className="ligne espace"><span>{m.module}</span><strong>{m.pct} %</strong></div>
              <div className="barre sapin"><div style={{ width: `${m.pct}%` }} /></div>
            </div>
          ))}
        </div>
      </div>

      <div className="carte">
        <h3>Ses questions les plus ratées</h3>
        {ratees.length === 0 ? <p className="discret">Aucune erreur enregistrée.</p> : (
          <div className="table-wrap"><table>
            <thead><tr><th>Question</th><th>Module</th><th>Erreurs</th><th>En révision</th></tr></thead>
            <tbody>{ratees.map((r) => {
              const q = questions.get(r.question_id)
              const rv = revs.find((x) => x.question_id === r.question_id)
              return <tr key={r.question_id}><td>{q?.question}</td><td>{q?.module}</td><td>{r.erreurs} / {r.total}</td>
                <td>{rv ? (rv.terminee ? <span className="badge ok">Acquise</span> : <span className="badge">Revient le {formatDate(rv.prochaine_date)} ({rv.bonnes_consecutives}/2)</span>) : '–'}</td></tr>
            })}</tbody>
          </table></div>
        )}
      </div>

      <div className="carte">
        <h3>Historique détaillé des tests</h3>
        {tests.length === 0 ? <p className="discret">Aucun test.</p> : (
          <div className="table-wrap"><table>
            <thead><tr><th>Date</th><th>Test</th><th>Note</th><th>Durée</th><th></th></tr></thead>
            <tbody>{tests.map((t) => (
              <tr key={t.id} className="cliquable" onClick={() => navigate(`/gerant/test/${t.id}`)}>
                <td>{formatDateHeure(t.fin)}</td>
                <td>{t.type === 'complet' ? 'Test complet' : t.type === 'rattrapage' ? 'Rattrapage' : t.module}</td>
                <td><strong>{note(t.note_sur_20)}/20</strong></td>
                <td>{formatDuree(t.duree_sec)}</td>
                <td>{t.type !== 'rattrapage' && (t.valide ? <span className="badge ok">Validé</span> : <span className="badge ko">Non validé</span>)}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </div>

      <div className="carte">
        <h3>Compte</h3>
        {msg && <div className={'alerte ' + (msg.ok ? 'ok' : 'erreur')}>{msg.t}</div>}
        <div className="ligne">
          <input style={{ maxWidth: 200 }} inputMode="numeric" maxLength={4} placeholder="Nouveau PIN" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))} />
          <button className="bouton petit" disabled={pin.length !== 4} onClick={changerPin}>Changer le PIN</button>
          <button className={'bouton petit ' + (emp.actif ? 'danger' : 'sapin')} onClick={basculerActif}>{emp.actif ? 'Désactiver l’employé' : 'Réactiver l’employé'}</button>
        </div>
      </div>
    </main>
  )
}
