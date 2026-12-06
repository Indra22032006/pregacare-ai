import type { ChatMsg, Reading } from './types'
import { aiChat, AI_API_URL } from './api'
import { FALLBACK, TOPICS, URGENT_REPLY, URGENT_WORDS, weekContent, SOURCES } from './content'
import { METRICS, validSeries, analyse } from './demo'
import { mean, uid } from './util'

export const aiIsLive = !!AI_API_URL
export function monitoringSummary(rs: Reading[], simulated: boolean): string {
  const now = Date.now(), day = rs.filter(r => r.ts > now - 86400000)
  if (day.length < 6) return 'There are not enough readings from the last 24 hours to summarise.'
  const a = analyse(rs)
  const parts = METRICS.filter(m => m.key !== 'gsr').map(m => { const v = validSeries(day, m.key); return v.length ? `${m.label.toLowerCase()} averaged ${mean(v).toFixed(m.dp)} ${m.unit.split(' ')[0]}` : '' }).filter(Boolean)
  return `${simulated ? '[Simulated demo data] ' : ''}In the last 24 hours ${parts.join(', ')}. ${a.headline}. ${a.reason}`
}

export async function ask(question: string, history: ChatMsg[], ctx: { week: number | null; readings: Reading[]; simulated: boolean }): Promise<Omit<ChatMsg, 'id' | 'ts' | 'role'>> {
  if (URGENT_WORDS.test(question)) return { text: URGENT_REPLY, mode: 'safety', sources: [SOURCES.nhs, SOURCES.who] }
  if (aiIsLive) { const r = await aiChat(question, history); return { text: r.text, sources: r.sources, mode: 'live' } }
  await new Promise(r => setTimeout(r, 700 + Math.random() * 500))
  if (/summar|monitor|reading/i.test(question)) return { text: monitoringSummary(ctx.readings, ctx.simulated) + '\n\nThis summary is generated from sensor numbers only. It can’t tell you whether you are well.', mode: 'demo' }
  if (/week|happening|development|baby/i.test(question)) {
    if (!ctx.week) return { text: 'Add your due date or last period in Profile so I can show your pregnancy week, or browse weeks in My Journey.', mode: 'demo' }
    const w = weekContent(ctx.week)
    return { text: `Around week ${w.week} (an estimate): ${w.development} Common experience: ${w.maternal} A general tip: ${w.tip}`, mode: 'demo', sources: [SOURCES.nhs, SOURCES.cdc] }
  }
  const t = TOPICS.find(t => t.match.test(question))
  return t ? { text: t.text, sources: t.sources, mode: 'demo' } : { text: FALLBACK, mode: 'demo' }
}
export const mk = (role: ChatMsg['role'], text: string, extra: Partial<ChatMsg> = {}): ChatMsg => ({ id: uid(), role, text, ts: Date.now(), ...extra })
