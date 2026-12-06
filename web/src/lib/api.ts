import type { Reading, ChatMsg } from './types'
// In development Vite proxies /api to the FastAPI service; set VITE_API_URL for a separately hosted API.
export const API_URL: string = (import.meta as any).env?.VITE_API_URL || ''
export const AI_API_URL: string = (import.meta as any).env?.VITE_AI_API_URL || ''
const token = () => { try { return localStorage.getItem('pregacare.token') || '' } catch { return '' } }

export interface MaternalRiskInput {
  Age: number
  SystolicBP: number
  DiastolicBP: number
  BS: number
  BodyTemp: number
  HeartRate: number
}

export interface MaternalRiskPrediction {
  risk_level: 'low risk' | 'mid risk' | 'high risk'
  risk_probability: number
  requires_medical_attention: boolean
  could_require_medical_attention: boolean
  recommendation: string
  disclaimer: string
}

async function call(path: string, init?: RequestInit, baseUrl = API_URL) {
  const res = await fetch(baseUrl + path, { ...init, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token()}`, ...(init?.headers || {}) } })
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`)
  return res.json()
}

export function predictMaternalRisk(values: MaternalRiskInput): Promise<MaternalRiskPrediction> {
  return call('/api/risk/predict', { method: 'POST', body: JSON.stringify(values) })
}

export async function fetchReadings(days: number): Promise<Reading[]> {
  const from = new Date(Date.now() - days * 86400000).toISOString()
  const d = await call(`/api/readings?from=${encodeURIComponent(from)}`)
  return (d.readings as any[]).map(r => ({ ts: new Date(r.recorded_at).getTime(), hr: r.heart_rate, spo2: r.spo2, temp: r.temperature_c, motion: r.motion_g, gsr: r.gsr_us, quality: r.signal_quality }))
}
export async function aiChat(question: string, history: ChatMsg[]): Promise<{ text: string; sources: { label: string; url: string }[] }> {
  const d = await call('/api/ai/chat', { method: 'POST', body: JSON.stringify({ question, history: history.slice(-8).map(m => ({ role: m.role, text: m.text })) }) }, AI_API_URL)
  return { text: d.answer, sources: d.sources || [] }
}
