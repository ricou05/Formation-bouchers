import { useEffect, useState, type FormEvent } from 'react'
import * as XLSX from 'xlsx'
import { telecharger, versCsv } from '../../lib/csv'
import { chargerQuestions } from '../../lib/donnees'
import { COLONNES, analyserLignes, lireFichier, type ResultatAnalyse } from '../../lib/importQuestions'
import { choixDisponibles } from '../../lib/quiz'
import { messageErreur, supabase } from '../../lib/supabase'
import { LETTRES, MODULES, NIVEAUX, TYPES_QUESTION, type Question } from '../../lib/types'

type Brouillon = Omit<Question, 'id' | 'actif'> & { id?: number; actif?: boolean }

const vide: Brouillon = {
  numero: null, module: 'Raclette', question: '', reponse_a: '', reponse_b: '', reponse_c: '', reponse_d: '',
  bonne_reponse: 'A', explication: '', type: 'QCM', niveau: 'Débutant', source: '', statut: 'Validée',
}

export function Questions() {
  const [questions, setQuestions] = useState<Question[]>([])
  const [filtre, setFiltre] = useState<string>('Tous')
  const [edition, setEdition] = useState<Brouillon | null>(null)
  const [analyse, setAnalyse] = useState<{ nom: string; res: ResultatAnalyse } | null>(null)
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null)
  const [occupe, setOccupe] = useState(false)

  const recharger = () => chargerQuestions().then(setQuestions)
  useEffect(() => { void recharger() }, [])

  const affichees = questions.filter((q) => filtre === 'Tous' || q.module === filtre)

  async function choisirFichier(f: File | undefined) {
    if (!f) return
    setMsg(null)
    try {
      const res = analyserLignes(await lireFichier(f))
      setAnalyse({ nom: f.name, res })
    } catch (e) {
      setMsg({ ok: false, t: 'Fichier illisible : ' + messageErreur(e) })
    }
  }

  async function confirmerImport() {
    if (!analyse) return
    setOccupe(true)
    setMsg(null)
    try {
      const { valides, nonValidees } = analyse.res
      const avecNumero = valides.filter((v) => v.numero !== null).map((v) => ({ ...v, actif: true, updated_at: new Date().toISOString() }))
      const sansNumero = valides.filter((v) => v.numero === null).map((v) => ({ ...v, actif: true }))
      if (avecNumero.length) {
        const { error } = await supabase.from('questions').upsert(avecNumero, { onConflict: 'numero' })
        if (error) throw error
      }
      if (sansNumero.length) {
        const { error } = await supabase.from('questions').insert(sansNumero)
        if (error) throw error
      }
      // Une question qui n'est plus « Validée » dans le fichier est désactivée
      const aDesactiver = nonValidees.map((n) => n.numero).filter((n): n is number => n !== null)
      let desactivees = 0
      if (aDesactiver.length) {
        const { data, error } = await supabase.from('questions').update({ actif: false }).in('numero', aDesactiver).eq('actif', true).select('id')
        if (error) throw error
        desactivees = data?.length ?? 0
      }
      setMsg({ ok: true, t: `Import terminé : ${valides.length} question(s) validée(s) importée(s) ou mises à jour${desactivees ? `, ${desactivees} désactivée(s) car plus « Validée »` : ''}.` })
      setAnalyse(null)
      await recharger()
    } catch (e) {
      setMsg({ ok: false, t: 'Import impossible : ' + messageErreur(e) })
    } finally {
      setOccupe(false)
    }
  }

  async function enregistrer(e: FormEvent) {
    e.preventDefault()
    if (!edition) return
    const b = edition
    const ligne = {
      numero: b.numero, module: b.module, question: b.question.trim(), reponse_a: b.reponse_a.trim(), reponse_b: b.reponse_b.trim(),
      reponse_c: b.reponse_c?.trim() || null, reponse_d: b.reponse_d?.trim() || null, bonne_reponse: b.bonne_reponse,
      explication: b.explication?.trim() || null, type: b.type, niveau: b.niveau, source: b.source?.trim() || null,
      statut: 'Validée', updated_at: new Date().toISOString(),
    }
    const textes = { A: ligne.reponse_a, B: ligne.reponse_b, C: ligne.reponse_c, D: ligne.reponse_d }
    if (!textes[ligne.bonne_reponse]) return setMsg({ ok: false, t: `La bonne réponse ${ligne.bonne_reponse} est vide.` })
    const r = b.id
      ? await supabase.from('questions').update(ligne).eq('id', b.id)
      : await supabase.from('questions').insert({ ...ligne, actif: true })
    if (r.error) return setMsg({ ok: false, t: messageErreur(r.error) })
    setMsg({ ok: true, t: b.id ? 'Question modifiée.' : 'Question ajoutée.' })
    setEdition(null)
    void recharger()
  }

  async function basculer(q: Question) {
    const { error } = await supabase.from('questions').update({ actif: !q.actif }).eq('id', q.id)
    if (error) setMsg({ ok: false, t: messageErreur(error) })
    else setQuestions(questions.map((x) => (x.id === q.id ? { ...x, actif: !x.actif } : x)))
  }

  const lignesBanque = () => questions.map((q) => [q.numero ?? '', q.module, q.question, q.reponse_a, q.reponse_b, q.reponse_c ?? '', q.reponse_d ?? '',
    q.bonne_reponse, q.explication ?? '', q.type, q.niveau, q.source ?? '', q.actif ? 'Validée' : 'Désactivée'])

  function exporter() {
    telecharger(`banque-questions-${new Date().toISOString().slice(0, 10)}.csv`, versCsv([...COLONNES], lignesBanque()))
  }

  // Export Excel au format exact de l'import : on modifie le fichier puis on le réimporte
  function exporterExcel() {
    const ws = XLSX.utils.aoa_to_sheet([[...COLONNES], ...lignesBanque()])
    ws['!cols'] = [6, 20, 60, 28, 28, 28, 28, 10, 60, 16, 12, 30, 12].map((wch) => ({ wch }))
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Questions')
    XLSX.writeFile(wb, `Banque de questions boucherie ${new Date().toISOString().slice(0, 10)}.xlsx`)
  }

  const nbParModule = (m: string) => questions.filter((q) => q.actif && q.module === m).length

  return (
    <main className="page">
      <div className="ligne espace">
        <h1 style={{ margin: 0 }}>Banque de questions</h1>
        <div className="ligne">
          <label className="bouton petit" style={{ margin: 0 }}>
            ⬆ Importer un fichier Excel (ou CSV)
            <input type="file" accept=".csv,.xlsx,.xls,.txt" hidden onChange={(e) => { void choisirFichier(e.target.files?.[0]); e.target.value = '' }} />
          </label>
          <button className="bouton petit secondaire" onClick={() => setEdition({ ...vide })}>＋ Ajouter une question</button>
          <button className="bouton petit secondaire" onClick={exporterExcel} disabled={!questions.length}>⬇ Exporter en Excel</button>
          <button className="bouton petit secondaire" onClick={exporter} disabled={!questions.length}>⬇ CSV</button>
        </div>
      </div>
      <p className="discret" style={{ marginTop: 10 }}>
        Colonnes attendues : {COLONNES.join(' | ')}. Pour modifier la banque : « Exporter en Excel », modifiez le fichier, puis réimportez-le. Seules les lignes au statut « Validée » sont importées ; un N° déjà connu met la question à jour ; une ligne passée à un autre statut (« À corriger »…) est désactivée.
      </p>
      {msg && <div className={'alerte ' + (msg.ok ? 'ok' : 'erreur')}>{msg.t}</div>}

      <div className="grille" style={{ marginBottom: 16 }}>
        {MODULES.map((m) => (
          <div className="carte" key={m} style={{ margin: 0 }}>
            <div className="discret">{m}</div>
            <div className="chiffre">{nbParModule(m)}</div>
            <div className="discret">questions actives {nbParModule(m) < 10 && <span className="badge ko">moins de 10</span>}</div>
          </div>
        ))}
      </div>

      <div className="onglets">
        {['Tous', ...MODULES].map((m) => <button key={m} className={filtre === m ? 'actif' : ''} onClick={() => setFiltre(m)}>{m}</button>)}
      </div>
      <div className="carte">
        <div className="table-wrap"><table>
          <thead><tr><th>N°</th><th>Question</th><th>Module</th><th>Type</th><th>Niveau</th><th>Bonne rép.</th><th></th></tr></thead>
          <tbody>{affichees.map((q) => (
            <tr key={q.id} className={q.actif ? '' : 'inactif'}>
              <td>{q.numero ?? '–'}</td>
              <td>{q.question}<div className="discret">{choixDisponibles(q).length} réponses</div></td>
              <td>{q.module}</td><td>{q.type}</td><td>{q.niveau}</td><td><strong>{q.bonne_reponse}</strong></td>
              <td style={{ whiteSpace: 'nowrap' }}>
                <button className="bouton petit secondaire" onClick={() => setEdition({ ...q })}>Modifier</button>{' '}
                <button className={'bouton petit ' + (q.actif ? 'danger' : 'sapin')} onClick={() => basculer(q)}>{q.actif ? 'Désactiver' : 'Activer'}</button>
              </td>
            </tr>
          ))}</tbody>
        </table></div>
        {affichees.length === 0 && <p className="discret">Aucune question. Importez le fichier de la banque de questions.</p>}
      </div>

      {analyse && (
        <div className="modale-fond" onClick={() => !occupe && setAnalyse(null)}>
          <div className="modale" onClick={(e) => e.stopPropagation()}>
            <h2>Import de « {analyse.nom} »</h2>
            {analyse.res.colonnesManquantes.length > 0 ? (
              <div className="alerte erreur">Colonnes introuvables : {analyse.res.colonnesManquantes.join(', ')}. Vérifiez la ligne d’en-tête du fichier.</div>
            ) : (
              <>
                <div className="alerte ok">{analyse.res.valides.length} question(s) « Validée » prête(s) à importer.</div>
                <div className="grille" style={{ marginBottom: 12 }}>
                  {MODULES.map((m) => <div key={m}><strong>{m}</strong> : {analyse.res.valides.filter((v) => v.module === m).length}</div>)}
                </div>
                {analyse.res.nonValidees.length > 0 && (
                  <div className="alerte info">{analyse.res.nonValidees.length} ligne(s) ignorée(s) car leur statut n’est pas « Validée » ({[...new Set(analyse.res.nonValidees.map((n) => n.statut || 'vide'))].join(', ')}).</div>
                )}
                {analyse.res.erreurs.length > 0 && (
                  <div className="alerte erreur">
                    {analyse.res.erreurs.length} ligne(s) « Validée » non importée(s) :
                    <ul style={{ margin: '6px 0 0' }}>{analyse.res.erreurs.map((e) => <li key={e.ligne}>Ligne {e.ligne}{e.numero && ` (N° ${e.numero})`} : {e.raison}</li>)}</ul>
                  </div>
                )}
              </>
            )}
            <div className="ligne" style={{ justifyContent: 'flex-end' }}>
              <button className="bouton secondaire" onClick={() => setAnalyse(null)} disabled={occupe}>Annuler</button>
              <button className="bouton" onClick={confirmerImport} disabled={occupe || !analyse.res.valides.length}>{occupe ? 'Import…' : 'Importer'}</button>
            </div>
          </div>
        </div>
      )}

      {edition && (
        <div className="modale-fond">
          <form className="modale" onSubmit={enregistrer}>
            <h2>{edition.id ? 'Modifier la question' : 'Nouvelle question'}</h2>
            <div className="grille">
              <div className="champ"><label>N°</label><input inputMode="numeric" value={edition.numero ?? ''} onChange={(e) => setEdition({ ...edition, numero: e.target.value === '' ? null : Number(e.target.value.replace(/\D/g, '')) })} /></div>
              <div className="champ"><label>Module</label><select value={edition.module} onChange={(e) => setEdition({ ...edition, module: e.target.value as Question['module'] })}>{MODULES.map((m) => <option key={m}>{m}</option>)}</select></div>
              <div className="champ"><label>Type</label><select value={edition.type} onChange={(e) => setEdition({ ...edition, type: e.target.value })}>{TYPES_QUESTION.map((m) => <option key={m}>{m}</option>)}</select></div>
              <div className="champ"><label>Niveau</label><select value={edition.niveau} onChange={(e) => setEdition({ ...edition, niveau: e.target.value })}>{NIVEAUX.map((m) => <option key={m}>{m}</option>)}</select></div>
            </div>
            <div className="champ"><label>Question</label><textarea required value={edition.question} onChange={(e) => setEdition({ ...edition, question: e.target.value })} /></div>
            <div className="grille">
              {LETTRES.map((l) => {
                const cle = `reponse_${l.toLowerCase()}` as 'reponse_a'
                return <div className="champ" key={l}><label>Réponse {l}{l > 'B' && ' (facultative)'}</label>
                  <input required={l <= 'B'} value={(edition[cle] as string | null) ?? ''} onChange={(e) => setEdition({ ...edition, [cle]: e.target.value })} /></div>
              })}
            </div>
            <div className="champ"><label>Bonne réponse</label><select value={edition.bonne_reponse} onChange={(e) => setEdition({ ...edition, bonne_reponse: e.target.value as Question['bonne_reponse'] })}>{LETTRES.map((l) => <option key={l}>{l}</option>)}</select></div>
            <div className="champ"><label>Explication (fiche de formation)</label><textarea value={edition.explication ?? ''} onChange={(e) => setEdition({ ...edition, explication: e.target.value })} /></div>
            <div className="champ"><label>Source</label><input value={edition.source ?? ''} onChange={(e) => setEdition({ ...edition, source: e.target.value })} /></div>
            <div className="ligne" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="bouton secondaire" onClick={() => setEdition(null)}>Annuler</button>
              <button className="bouton">Enregistrer</button>
            </div>
          </form>
        </div>
      )}
    </main>
  )
}
