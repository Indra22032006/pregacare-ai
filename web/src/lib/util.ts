export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
export const pad = (n: number) => String(n).padStart(2, '0')
export const dayKey = (d: Date | number) => { const x = new Date(d); return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}` }
export const startOfDay = (d: Date | number = Date.now()) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x.getTime() }
export const fmtTime = (ts: number) => new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
export const fmtDate = (ts: number | string) => new Date(ts).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })
export const fmtDateTime = (ts: number | string) => new Date(ts).toLocaleString([], { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
export const ago = (ts: number) => {
  const m = Math.round((Date.now() - ts) / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m} min ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h} h ago`
  return `${Math.round(h / 24)} d ago`
}
export const mean = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN)
export const std = (a: number[]) => { if (a.length < 2) return NaN; const m = mean(a); return Math.sqrt(mean(a.map(v => (v - m) ** 2))) }
export const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening' }
export const clsx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ')

// Pregnancy dates. Everything here is an ESTIMATE that the user can correct.
export interface PregInfo { week: number; day: number; trimester: 1 | 2 | 3; edd: Date; basis: 'edd' | 'lmp' | 'manual'; progress: number }
export function pregInfo(p: { lmp: string; edd: string; weekKnown: string }): PregInfo | null {
  const DAY = 86400000
  let lmp: number | null = null, edd: number | null = null, basis: PregInfo['basis'] = 'lmp'
  if (p.edd) { edd = new Date(p.edd + 'T00:00').getTime(); lmp = edd - 280 * DAY; basis = 'edd' }
  else if (p.lmp) { lmp = new Date(p.lmp + 'T00:00').getTime(); edd = lmp + 280 * DAY }
  else if (p.weekKnown && +p.weekKnown >= 1 && +p.weekKnown <= 42) { lmp = startOfDay() - +p.weekKnown * 7 * DAY; edd = lmp + 280 * DAY; basis = 'manual' }
  if (lmp === null || edd === null) return null
  const days = Math.floor((Date.now() - lmp) / DAY)
  if (days < 0 || days > 301) return null
  const week = Math.max(1, Math.min(42, Math.floor(days / 7)))
  return { week, day: days % 7, trimester: week < 14 ? 1 : week < 28 ? 2 : 3, edd: new Date(edd), basis, progress: Math.min(1, days / 280) }
}
export const go = (p: string) => { location.hash = p }
