import { useState } from 'react'
import { Download, Printer } from 'lucide-react'
import { useApp } from '../lib/store'
import { useSensors } from '../lib/hooks'
import { METRICS, quality, validSeries } from '../lib/demo'
import { Page, Tabs, SourceBadge, Notice, Section } from '../components/ui'
import { useRange } from './Monitor'
import { fmtDate, fmtDateTime, mean, go, startOfDay } from '../lib/util'
import { monitoringSummary } from '../lib/ai'

export default function Reports() {
  const [range, setRange] = useState<'today' | '7d' | '30d'>('7d'); const { s, readings } = useApp(); const sen = useSensors(); const { rs, from, to } = useRange(range); const q = quality(rs, from, to)
  const src = sen.simulated ? 'simulated' : 'measured'
  const alerts = s.alerts.filter(a => a.ts >= from); const t = (a: number[]) => a.length ? { mean: mean(a), min: Math.min(...a), max: Math.max(...a), n: a.length } : null
  const csv = () => {
    const head = 'timestamp_iso,heart_rate_bpm,spo2_pct,temperature_c,motion_g,gsr_us,signal_quality,data_source\n'
    const body = rs.map(r => [new Date(r.ts).toISOString(), r.hr ?? '', r.spo2 ?? '', r.temp ?? '', r.motion ?? '', r.gsr ?? '', r.quality ?? '', src.toUpperCase()].join(',')).join('\n')
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([head + body], { type: 'text/csv' })); a.download = `pregacare-readings-${range}.csv`; a.click(); URL.revokeObjectURL(a.href)
  }
  const days = Math.max(1, range === 'today' ? 1 : range === '7d' ? 7 : 30)
  const manual = { water: s.water.filter(w => w.ts >= from).reduce((a, b) => a + b.ml, 0) / days, sleep: s.sleep.filter(x => new Date(x.date + 'T00:00').getTime() >= startOfDay(from)), moves: s.movements.filter(m => m.ts >= from).length, acts: s.activities.filter(a => a.ts >= from).reduce((a, b) => a + b.minutes, 0) }
  return (
    <Page title="Reports & History" back={() => go('/home')} sub={`${fmtDate(from)} – ${fmtDate(to)}`}
      right={<div className="flex gap-2 print:hidden"><button className="btn-ghost !px-3" onClick={csv} disabled={!rs.length}><Download size={16} /><span className="hidden sm:inline">CSV</span></button><button className="btn-ghost !px-3" onClick={() => window.print()}><Printer size={16} /><span className="hidden sm:inline">PDF</span></button></div>}>
      <div className="print:hidden"><Tabs value={range} onChange={setRange} items={[{ v: 'today', l: 'Daily' }, { v: '7d', l: 'Weekly' }, { v: '30d', l: '30 days' }]} /></div>
      <Notice>Report period: <b>{fmtDateTime(from)}</b> to <b>{fmtDateTime(to)}</b>. Sections are labelled by origin: <b>{src === 'simulated' ? 'Simulated' : 'Measured'}</b> sensor data, <b>Self-reported</b> entries and <b>AI-generated</b> text. This report is not a medical record or clinical assessment.</Notice>
      <Section title="Sensor summary" action={<SourceBadge s={src} />}>
        {rs.length === 0 ? <p className="card text-sm text-mute">No sensor data in this period.</p> : <div className="card overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left text-xs text-mute"><th className="pb-2">Measure</th><th>Mean</th><th>Min</th><th>Max</th><th>Valid</th></tr></thead><tbody>
          {METRICS.map(m => { const x = t(validSeries(rs, m.key)); return <tr key={m.key} className="border-t border-black/5"><td className="py-2">{m.label} <span className="text-xs text-mute">{m.unit.split(' ')[0]}</span></td>{x ? <><td>{x.mean.toFixed(m.dp + 1)}</td><td>{x.min.toFixed(m.dp)}</td><td>{x.max.toFixed(m.dp)}</td><td>{x.n}</td></> : <td colSpan={4} className="text-mute">Unavailable</td>}</tr> })}</tbody></table></div>}
      </Section>
      <Section title="Data quality"><div className="card text-sm">{q.received} of ~{q.expected} expected readings received · {q.missing} missing · {Object.values(q.invalid).reduce((a, b) => a + b, 0)} invalid values excluded · {q.noisy} low-signal readings{q.unavailable.length ? ` · unavailable: ${q.unavailable.join(', ')}` : ''}.</div></Section>
      <Section title="Self-reported" action={<SourceBadge s="manual" />}><div className="card grid grid-cols-2 gap-3 text-sm md:grid-cols-4"><div><div className="text-xs text-mute">Avg water / day</div>{Math.round(manual.water)} ml</div><div><div className="text-xs text-mute">Avg sleep logged</div>{manual.sleep.length ? (mean(manual.sleep.map(x => x.hours))).toFixed(1) + ' h' : '—'}</div><div><div className="text-xs text-mute">Activity logged</div>{manual.acts} min</div><div><div className="text-xs text-mute">Movements recorded</div>{manual.moves}</div></div></Section>
      <Section title="Wellness summary" action={<SourceBadge s="ai" />}><div className="card text-sm leading-relaxed">{monitoringSummary(readings, sen.simulated)}</div></Section>
      <Section title="Recorded alerts">{alerts.length ? <div className="card space-y-3">{alerts.map(a => <div key={a.id} className="text-sm"><div className="mb-0.5 flex items-center gap-2"><SourceBadge s={a.source} /><span className="text-xs text-mute">{fmtDateTime(a.ts)}</span></div>{a.text}</div>)}</div> : <p className="card text-sm text-mute">No alerts recorded in this period.</p>}</Section>
    </Page>
  )
}
