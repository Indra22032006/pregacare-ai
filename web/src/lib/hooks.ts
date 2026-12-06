import { useMemo, useEffect } from 'react'
import { useApp } from './store'
import { METRICS, Metric, analyse, valid } from './demo'
import { pregInfo, startOfDay, dayKey, uid } from './util'
import type { Reading } from './types'

export type Freshness = 'simulated' | 'live' | 'stale' | 'unavailable'
export function useSensors() {
  const { s, readings, readingsStatus } = useApp()
  return useMemo(() => {
    const latest: Partial<Record<Metric, { v: number; ts: number }>> = {}
    for (const m of METRICS) for (let i = readings.length - 1; i >= 0; i--) if (valid(readings[i], m.key)) { latest[m.key] = { v: readings[i][m.key] as number, ts: readings[i].ts }; break }
    const last = readings.length ? readings[readings.length - 1].ts : null
    let fresh: Freshness
    if (s.dataMode === 'demo') fresh = last && Date.now() - last < 40 * 60000 ? 'simulated' : last ? 'stale' : 'unavailable'
    else fresh = readingsStatus !== 'ok' || !last ? 'unavailable' : Date.now() - last > 30 * 60000 ? 'stale' : 'live'
    const spark = (m: Metric) => readings.filter(r => r.ts > Date.now() - 6 * 3600000 && valid(r, m)).filter((_, i) => i % 3 === 0).map(r => r[m] as number)
    return { latest, last, fresh, spark, analysis: analyse(readings), simulated: s.dataMode === 'demo' }
  }, [readings, s.dataMode, readingsStatus])
}
export const usePreg = () => { const { s } = useApp(); return pregInfo(s.profile) }

// Record a stored alert (once per 3h) when the baseline comparison reports an unusual pattern.
export function useAlertRecorder() {
  const { s, up } = useApp(); const { analysis, simulated } = useSensors()
  useEffect(() => {
    if (analysis.state !== 'unusual') return
    const recent = s.alerts.find(a => Date.now() - a.ts < 3 * 3600000 && a.text.startsWith('Unusual pattern'))
    if (recent) return
    const d = analysis.details.map(x => `${x.metric === 'hr' ? 'heart rate' : x.metric === 'temp' ? 'temperature' : x.metric === 'spo2' ? 'SpO₂' : 'movement'} ${x.current.toFixed(x.metric === 'temp' ? 1 : 0)} vs usual ${x.baseline.toFixed(x.metric === 'temp' ? 1 : 0)}`).join('; ')
    up(p => ({ alerts: [{ id: uid(), ts: Date.now(), level: 'notice' as const, text: `Unusual pattern compared with your own baseline: ${d}.`, source: (simulated ? 'simulated' : 'measured') as 'simulated' | 'measured' }, ...p.alerts].slice(0, 100) }))
  }, [analysis.state]) // eslint-disable-line
}
export const todayTotals = (s: ReturnType<typeof useApp>['s']) => {
  const t0 = startOfDay()
  return {
    water: s.water.filter(w => w.ts >= t0).reduce((a, b) => a + b.ml, 0),
    sleep: s.sleep.find(x => x.date === dayKey(Date.now()))?.hours ?? null,
    mood: [...s.moods].reverse().find(m => m.ts >= t0)?.mood ?? null,
    activity: s.activities.filter(a => a.ts >= t0).reduce((a, b) => a + b.minutes, 0),
  }
}
export type { Reading }
