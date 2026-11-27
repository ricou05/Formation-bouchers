export function versCsv(entetes: string[], lignes: (string | number | boolean | null | undefined)[][]): string {
  const echapper = (v: unknown) => {
    const s = v === null || v === undefined ? '' : String(v)
    return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  // Séparateur « ; » pour une ouverture directe dans Excel en français
  return '﻿' + [entetes, ...lignes].map((l) => l.map(echapper).join(';')).join('\r\n')
}

export function telecharger(nom: string, contenu: string) {
  const blob = new Blob([contenu], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nom
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
