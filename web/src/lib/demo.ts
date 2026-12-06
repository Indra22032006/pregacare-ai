import type { Reading, Scenario } from './types'
import { mean, std } from './util'

// SIMULATED data only. Deterministic seeded generator so demo charts are stable between reloads.
function rng(seed: number) { return () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296 } }
const STEP = 10 * 60000

export function generateDemo(scenario: Scenario, days = 30, now = Date.now()): Reading[] {
  const out: Reading[] = []
  const start = Math.floor((now - days * 86400000) / STEP) * STEP
  const r = rng(42)
  for (let t = start; t <= now; t += STEP) {
    const d = new Date(t), h = d.getHours() + d.getMinutes() / 60
    const asleep = h < 6.5 || h > 22.5
    const active = !asleep && ((h > 8 && h < 9.5) || (h > 17 && h < 18.5))
    const trend = (t - start) / (days * 86400000)
    let hr = 78 + trend * 4 - (asleep ? 10 : 0) + (active ? 12 : 0) + Math.sin(h / 24 * 6.28) * 2 + (r() - 0.5) * 5
    let spo2 = 97.5 + (r() - 0.5) * 1.6
    let temp = 36.6 + Math.sin((h - 4) / 24 * 6.28) * 0.25 + (r() - 0.5) * 0.12
    let motion = asleep ? r() * 0.04 : active ? 0.35 + r() * 0.3 : 0.08 + r() * 0.12
    let gsr = 3.2 + (active ? 0.8 : 0) + (r() - 0.5) * 0.6
    let q: number | null = 0.9 - r() * 0.15
    const age = now - t
    // Realistic imperfections: occasional gaps, invalid values, motion noise
    const x = r()
    let rec: Reading | null = { ts: t, hr, spo2, temp, motion, gsr, quality: q }
    if (x < 0.012) rec = null
    else if (x < 0.02) rec = { ...rec, hr: null, spo2: null, quality: 0.2 }
    else if (x < 0.024) rec = { ...rec, spo2: 0 }
    else if (x < 0.03 && active) rec = { ...rec, hr: hr + 28, quality: 0.35 }
    if (rec && scenario === 'unusual' && age < 3 * 3600000) rec = { ...rec, hr: (rec.hr ?? 80) + 24, temp: (rec.temp ?? 36.6) + 0.9, motion: 0.02 }
    if (rec && scenario === 'dropout' && age < 90 * 60000) rec = null
    if (rec && scenario === 'dropout' && age < 4 * 3600000 && age >= 90 * 60000) rec = { ...rec, temp: null }
    if (rec) out.push(rec)
  }
  return out
}

export const isValid = {
  hr: (v: number | null) => v !== null && v >= 40 && v <= 200,
  spo2: (v: number | null) => v !== null && v >= 70 && v <= 100,
  temp: (v: number | null) => v !== null && v >= 33 && v <= 40,
  motion: (v: number | null) => v !== null && v >= 0 && v <= 4,
  gsr: (v: number | null) => v !== null && v >= 0 && v <= 50,
}
export type Metric = 'hr' | 'spo2' | 'temp' | 'motion' | 'gsr'
export const METRICS: { key: Metric; label: string; unit: string; dp: number; sensor: string; note: string }[] = [
  { key: 'hr', label: 'Heart rate', unit: 'BPM', dp: 0, sensor: 'MAX30102', note: 'Optical readings are sensitive to movement and finger or skin placement.' },
  { key: 'spo2', label: 'Blood oxygen', unit: '% SpO₂', dp: 0, sensor: 'MAX30102', note: 'Consumer-grade optical estimate; not a medical-grade oximeter.' },
  { key: 'temp', label: 'Temperature', unit: '°C', dp: 1, sensor: 'DS18B20', note: 'Skin-contact temperature can differ from core body temperature.' },
  { key: 'motion', label: 'Movement', unit: 'g (activity)', dp: 2, sensor: 'MPU6050', note: 'Measures the wearer’s motion and acceleration, not fetal movement.' },
  { key: 'gsr', label: 'Skin conductance', unit: 'µS', dp: 1, sensor: 'GSR', note: 'Reflects skin conductance only; it cannot diagnose stress.' },
]
export const valid = (r: Reading, m: Metric) => isValid[m](r[m])
export const validSeries = (rs: Reading[], m: Metric) => rs.filter(r => valid(r, m)).map(r => r[m] as number)

export interface Quality { expected: number; received: number; missing: number; invalid: Record<Metric, number>; unavailable: Metric[]; avgSignal: number | null; noisy: number }
export function quality(rs: Reading[], from: number, to: number): Quality {
  const expected = Math.max(1, Math.floor((to - from) / STEP))
  const inv = { hr: 0, spo2: 0, temp: 0, motion: 0, gsr: 0 } as Record<Metric, number>
  const na: Metric[] = []
  for (const m of METRICS) {
    for (const r of rs) if (r[m.key] !== null && !valid(r, m.key)) inv[m.key]++
    if (rs.length && rs.every(r => r[m.key] === null)) na.push(m.key)
  }
  const q = rs.map(r => r.quality).filter((x): x is number => typeof x === 'number')
  return { expected, received: rs.length, missing: Math.max(0, expected - rs.length), invalid: inv, unavailable: na, avgSignal: q.length ? mean(q) : null, noisy: q.filter(x => x < 0.5).length }
}

// ---- Rule-based personal-baseline comparison (statistics, NOT a diagnostic model). The FastAPI service replaces this. ----
export type AnomalyState = 'normal' | 'unusual' | 'insufficient' | 'unavailable'
export interface Baseline { metric: Metric; mean: number; sd: number; n: number }
export interface AnomalyResult { state: AnomalyState; headline: string; details: { metric: Metric; current: number; baseline: number; z: number }[]; baselines: Baseline[]; reason: string }
export function analyse(rs: Reading[], now = Date.now()): AnomalyResult {
  const recent = rs.filter(r => r.ts > now - 3 * 3600000)
  const hist = rs.filter(r => r.ts <= now - 3 * 3600000 && r.ts > now - 8 * 86400000)
  if (rs.length === 0 || recent.length < 3)
    return { state: 'unavailable', headline: 'Sensor data unavailable', details: [], baselines: [], reason: 'No usable readings were received in the last 3 hours, so nothing can be compared.' }
  const baselines: Baseline[] = []
  const details: AnomalyResult['details'] = []
  for (const m of METRICS.filter(x => x.key !== 'gsr')) {
    const h = validSeries(hist, m.key)
    if (h.length < 100) continue
    const b = { metric: m.key, mean: mean(h), sd: Math.max(std(h), m.key === 'temp' ? 0.12 : m.key === 'hr' ? 3 : 0.05), n: h.length }
    baselines.push(b)
    const c = validSeries(recent, m.key)
    if (c.length < 3) continue
    const cur = mean(c), z = (cur - b.mean) / b.sd
    if (m.key !== 'motion' && m.key !== 'spo2' && Math.abs(z) >= 3 || m.key === 'spo2' && z <= -3) details.push({ metric: m.key, current: cur, baseline: b.mean, z })
  }
  if (baselines.length === 0) return { state: 'insufficient', headline: 'Not enough data yet', details: [], baselines, reason: 'A personal baseline needs roughly a week of valid readings. Keep wearing the belt and check back.' }
  if (details.length) return { state: 'unusual', headline: 'Unusual pattern detected', details, baselines, reason: 'Recent readings differ from your own recent average. This can be caused by exercise, sensor placement, or normal variation, and it is not a diagnosis.' }
  return { state: 'normal', headline: 'No unusual pattern detected', details: [], baselines, reason: 'Recent readings are within your usual range. This does not confirm that you or your baby are well; always follow how you feel.' }
}
