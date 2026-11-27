import { EMOJI_MODULE, MODULES, type Module } from '../lib/types'

export function Badges({ valides }: { valides: Set<Module> }) {
  return (
    <div className="tableau-badges">
      {MODULES.map((m) => (
        <div key={m}>
          <div className={'medaille' + (valides.has(m) ? '' : ' eteinte')} title={valides.has(m) ? 'Module validé' : 'Pas encore validé'}>
            {EMOJI_MODULE[m]}
          </div>
          <span>{m}</span>
          {valides.has(m) ? <span className="badge ok">Validé</span> : <span className="badge gris">À valider</span>}
        </div>
      ))}
    </div>
  )
}
