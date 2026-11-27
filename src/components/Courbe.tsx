import { formatDate, note } from '../lib/texte'

/** Évolution des notes dans le temps (SVG simple, sans dépendance). */
export function Courbe({ points, seuil }: { points: { date: string; note: number }[]; seuil: number }) {
  if (points.length === 0) return <p className="discret">Pas encore de test.</p>
  const L = 600, H = 200, m = { g: 34, d: 12, h: 12, b: 26 }
  const w = L - m.g - m.d, h = H - m.h - m.b
  const x = (i: number) => m.g + (points.length === 1 ? w / 2 : (i * w) / (points.length - 1))
  const y = (n: number) => m.h + h - (n / 20) * h
  const chemin = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.note).toFixed(1)}`).join(' ')
  return (
    <svg viewBox={`0 0 ${L} ${H}`} style={{ width: '100%', height: 'auto' }} role="img" aria-label="Évolution des notes">
      {[0, 5, 10, 15, 20].map((g) => (
        <g key={g}>
          <line x1={m.g} x2={L - m.d} y1={y(g)} y2={y(g)} stroke="#e4d6c1" strokeWidth="1" />
          <text x={m.g - 8} y={y(g) + 4} fontSize="12" textAnchor="end" fill="#7a716a">{g}</text>
        </g>
      ))}
      <line x1={m.g} x2={L - m.d} y1={y(seuil)} y2={y(seuil)} stroke="#3d5a3a" strokeDasharray="6 5" strokeWidth="2" />
      <text x={L - m.d} y={y(seuil) - 6} fontSize="12" textAnchor="end" fill="#3d5a3a">Seuil {note(seuil)}</text>
      <path d={chemin} fill="none" stroke="#7a2e1f" strokeWidth="3" strokeLinejoin="round" />
      {points.map((p, i) => (
        <circle key={i} cx={x(i)} cy={y(p.note)} r="6" fill={p.note >= seuil ? '#3d5a3a' : '#7a2e1f'} stroke="#fff" strokeWidth="2">
          <title>{`${formatDate(p.date)} : ${note(p.note)}/20`}</title>
        </circle>
      ))}
      {points.length > 1 && (
        <>
          <text x={x(0)} y={H - 6} fontSize="12" fill="#7a716a">{formatDate(points[0].date)}</text>
          <text x={x(points.length - 1)} y={H - 6} fontSize="12" textAnchor="end" fill="#7a716a">{formatDate(points[points.length - 1].date)}</text>
        </>
      )}
    </svg>
  )
}
