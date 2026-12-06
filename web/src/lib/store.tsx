import { createContext, useContext, useEffect, useMemo, useState, ReactNode, useCallback } from 'react'
import type { State, Reading } from './types'
import { generateDemo } from './demo'
import { fetchReadings, API_URL } from './api'

const KEY = 'pregacare.v1'
export const initial: State = {
  authed: null, onboarded: false,
  profile: { name: '', dob: '', lmp: '', edd: '', weekKnown: '', emergencyName: '', emergencyPhone: '', health: '' },
  dataMode: 'demo', scenario: 'typical', deviceConnected: false,
  waterGoal: 2000, water: [], sleep: [], moods: [], activities: [], meals: [], movements: [],
  reminders: [], appointments: [], alerts: [], chat: [],
  consent: { enabled: false, caregiverName: '', caregiverEmail: '', scopes: { readings: true, trends: true, summaries: true, alerts: true, appointments: true, notes: false } },
  notif: { inApp: true, push: false, reminders: true, summaries: true },
  sosLog: [], lastSync: null,
}
function load(): State {
  try { const raw = localStorage.getItem(KEY); if (raw) return { ...initial, ...JSON.parse(raw) } } catch { /* storage unavailable */ }
  return initial
}
type Up = (p: Partial<State> | ((s: State) => Partial<State>)) => void
interface Ctx {
  s: State; up: Up
  readings: Reading[]; readingsStatus: 'ok' | 'loading' | 'error' | 'unconfigured'; readingsError: string
  refresh: () => void; reset: () => void
}
const C = createContext<Ctx>(null as unknown as Ctx)
export const useApp = () => useContext(C)

export function Provider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<State>(load)
  const [hw, setHw] = useState<Reading[]>([])
  const [status, setStatus] = useState<Ctx['readingsStatus']>('ok')
  const [err, setErr] = useState('')
  const [tick, setTick] = useState(0)
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* ignore */ } }, [s])
  const up: Up = useCallback(p => setS(prev => ({ ...prev, ...(typeof p === 'function' ? p(prev) : p) })), [])

  useEffect(() => {
    if (s.dataMode !== 'hardware') { setStatus('ok'); return }
    if (!API_URL) { setStatus('unconfigured'); setHw([]); return }
    let live = true; setStatus('loading')
    fetchReadings(30).then(r => { if (live) { setHw(r); setStatus('ok'); setErr(''); up({ lastSync: Date.now() }) } })
      .catch(e => { if (live) { setStatus('error'); setErr(String(e.message || e)) } })
    return () => { live = false }
  }, [s.dataMode, tick, up])

  const demo = useMemo(() => generateDemo(s.scenario, 30, Math.floor(Date.now() / 600000) * 600000), [s.scenario, tick])
  const readings = s.dataMode === 'demo' ? demo : hw
  const value: Ctx = { s, up, readings, readingsStatus: status, readingsError: err, refresh: () => setTick(t => t + 1), reset: () => { try { localStorage.removeItem(KEY) } catch { /* */ } setS(initial) } }
  return <C.Provider value={value}>{children}</C.Provider>
}
