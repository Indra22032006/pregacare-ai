import { useMemo, useState } from 'react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, BarChart, Bar } from 'recharts'
import { RefreshCw, Link2, Info, Cpu, Loader2, Sparkles, CheckCircle2, AlertCircle, HelpCircle, CloudOff } from 'lucide-react'
import { useApp } from '../lib/store'
import { useSensors, usePreg } from '../lib/hooks'
import { METRICS, Metric, valid, validSeries, quality } from '../lib/demo'
import { Page, Tabs, Modal, Notice, Empty, SourceBadge, Section, Field } from '../components/ui'
import { FreshChip } from './Home'
import { fmtDateTime, fmtTime, ago, mean, clsx, startOfDay, dayKey, fmtDate } from '../lib/util'
import { predictMaternalRisk } from '../lib/api'
import type { MaternalRiskInput, MaternalRiskPrediction } from '../lib/api'
import { monitoringSummary } from '../lib/ai'
import type { Scenario } from '../lib/types'

type Range = 'today' | '7d' | '30d'
const RANGE_MS = { today: 0, '7d': 7 * 86400000, '30d': 30 * 86400000 }
export function useRange(range: Range) {
  const { readings } = useApp()
  const from = range === 'today' ? startOfDay() : Date.now() - RANGE_MS[range], to = Date.now()
  return { from, to, rs: useMemo(() => readings.filter(r => r.ts >= from), [readings, range]) } // eslint-disable-line
}
export const TABS = [{ v: 'readings', l: 'Readings' }, { v: 'intel', l: 'Intelligence' }, { v: 'quality', l: 'Data quality' }, { v: 'device', l: 'Device' }] as const

export default function Monitor() {
  const q = new URLSearchParams(location.hash.split('?')[1] || '')
  const [tab, setTab] = useState<(typeof TABS)[number]['v']>((q.get('tab') as any) || 'readings')
  const { s, up, refresh, readingsStatus, readingsError } = useApp()
  const sen = useSensors()
  return (
    <Page title="Monitor" sub="Wearable readings, data quality and personal-baseline analysis"
      right={<button className="btn-ghost !px-3" onClick={refresh} aria-label="Refresh readings">{readingsStatus === 'loading' ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}<span className="hidden sm:inline">Refresh</span></button>}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={tab} onChange={setTab} items={[...TABS]} />
        <div className="flex items-center gap-2 text-xs"><FreshChip f={sen.fresh} />{sen.last && <span className="text-mute">Last reading {ago(sen.last)}</span>}</div>
      </div>
      {s.dataMode === 'hardware' && readingsStatus === 'unconfigured' && <Notice tone="warn"><b>Hardware readings are not connected in this prototype.</b> The FastAPI service currently provides the educational risk-classifier endpoint, not authenticated sensor-history storage. No readings are simulated in hardware mode.</Notice>}
      {readingsStatus === 'error' && <Notice tone="urgent"><b>Couldn’t load readings.</b> {readingsError}. <button className="underline" onClick={refresh}>Try again</button></Notice>}
      {tab === 'readings' && <Readings />}
      {tab === 'intel' && <Intelligence />}
      {tab === 'quality' && <Quality />}
      {tab === 'device' && <Device />}
    </Page>
  )
}

function bucketed(rs: ReturnType<typeof useRange>['rs'], m: Metric, range: Range) {
  const size = range === 'today' ? 600000 : range === '7d' ? 3600000 : 3 * 3600000
  const map = new Map<number, number[]>()
  for (const r of rs) if (valid(r, m)) { const k = Math.floor(r.ts / size) * size; (map.get(k) ?? map.set(k, []).get(k)!).push(r[m] as number) }
  return [...map.entries()].sort((a, b) => a[0] - b[0]).map(([ts, v]) => ({ ts, v: +mean(v).toFixed(3) }))
}
function Readings() {
  const q = new URLSearchParams(location.hash.split('?')[1] || '')
  const [m, setM] = useState<Metric>((q.get('m') as Metric) || 'hr'); const [range, setRange] = useState<Range>('today')
  const { rs } = useRange(range); const sen = useSensors(); const meta = METRICS.find(x => x.key === m)!
  const data = useMemo(() => bucketed(rs, m, range), [rs, m, range])
  const l = sen.latest[m]
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">{METRICS.map(x => <button key={x.key} onClick={() => setM(x.key)} className={clsx('rounded-full px-3.5 py-1.5 text-xs font-medium', m === x.key ? 'bg-forest text-white' : 'bg-white text-mute border border-black/5')}>{x.label}</button>)}</div>
      <div className="card space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-sm text-mute">{meta.label} · {meta.sensor} {sen.simulated && <SourceBadge s="simulated" />}</div>
            {l ? <div className="mt-1 flex items-baseline gap-1.5"><span className="text-4xl font-semibold">{l.v.toFixed(meta.dp)}</span><span className="text-sm text-mute">{meta.unit}</span></div> : <div className="mt-1 text-xl text-mute">No valid reading</div>}
            {l && <div className="text-xs text-mute">Measured {fmtDateTime(l.ts)}</div>}
          </div>
          <Tabs value={range} onChange={setRange} items={[{ v: 'today', l: 'Today' }, { v: '7d', l: '7 days' }, { v: '30d', l: '30 days' }]} />
        </div>
        {data.length < 2 ? <Empty icon={<CloudOff size={20} />} title="No readings in this range" body="When valid readings arrive they will appear here. Try a longer time range." /> :
          <div className="h-64" role="img" aria-label={`${meta.label} chart for ${range}`}>
            <ResponsiveContainer><LineChart data={data} margin={{ left: -10, right: 8, top: 8 }}>
              <CartesianGrid stroke="#000" strokeOpacity=".05" vertical={false} />
              <XAxis dataKey="ts" type="number" domain={['dataMin', 'dataMax']} scale="time" tickFormatter={t => range === 'today' ? fmtTime(t) : fmtDate(t).slice(0, 6)} tick={{ fontSize: 11, fill: '#777B80' }} tickLine={false} axisLine={false} minTickGap={40} />
              <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11, fill: '#777B80' }} tickLine={false} axisLine={false} width={44} />
              <Tooltip labelFormatter={t => fmtDateTime(+t)} formatter={(v: number) => [`${v.toFixed(meta.dp + 1)} ${meta.unit}`, meta.label]} contentStyle={{ borderRadius: 12, border: '1px solid #0001', fontSize: 12 }} />
              <Line type="monotone" dataKey="v" stroke="#40594A" strokeWidth={2} dot={false} isAnimationActive={false} />
            </LineChart></ResponsiveContainer>
          </div>}
        <p className="flex gap-2 text-xs text-mute"><Info size={14} className="mt-0.5 shrink-0" />{meta.note} {range !== 'today' && 'Longer ranges show averages per time bucket.'}</p>
      </div>
    </div>
  )
}

function Intelligence() {
  const { readings } = useApp(); const sen = useSensors(); const a = sen.analysis; const preg = usePreg()
  const day = useRange('today'); const last24 = readings.filter(r => r.ts > Date.now() - 86400000)
  const ql = quality(last24, Date.now() - 86400000, Date.now())
  const completeness = Math.round(Math.min(1, (ql.received - last24.filter(r => !METRICS.slice(0, 4).every(x => valid(r, x.key))).length * 0.5) / ql.expected) * 100)
  const days = [...Array(7)].map((_, i) => { const t0 = startOfDay(Date.now() - (6 - i) * 86400000); const v = validSeries(readings.filter(r => r.ts >= t0 && r.ts < t0 + 86400000), 'motion'); return { d: fmtDate(t0).slice(0, 6), v: v.length ? +mean(v).toFixed(3) : 0 } })
  const icon = { normal: <CheckCircle2 />, unusual: <AlertCircle />, insufficient: <HelpCircle />, unavailable: <CloudOff /> }[a.state]
  const tone = { normal: 'bg-sage/20 text-forest', unusual: 'bg-amber/20 text-[#7a4f0c]', insufficient: 'bg-lav text-[#463a6b]', unavailable: 'bg-black/5 text-mute' }[a.state]
  return (
    <div className="space-y-5">
      <div className="card space-y-4 bg-gradient-to-br from-white to-lav/40">
        <div className="flex items-center justify-between"><h2 className="flex items-center gap-2 font-display text-lg font-semibold text-forest"><Sparkles size={18} className="text-rose" />PregaCare Intelligence</h2><SourceBadge s="ai" /></div>
        <div className={clsx('flex items-start gap-3 rounded-2xl p-4', tone)}>
          <div className="mt-0.5 shrink-0 [&>svg]:h-5 [&>svg]:w-5">{icon}</div>
          <div><div className="font-medium">{a.headline}</div><p className="mt-1 text-sm opacity-90">{a.reason}</p>
            {a.details.map(d => <p key={d.metric} className="mt-2 text-sm">• {METRICS.find(x => x.key === d.metric)!.label}: recent average {d.current.toFixed(d.metric === 'temp' ? 1 : 0)} vs your usual {d.baseline.toFixed(d.metric === 'temp' ? 1 : 0)}.</p>)}</div>
        </div>
        <Notice tone="warn">Experimental statistical comparison against your own recent readings. It is not a diagnosis and does not infer pregnancy complications. A result of “no unusual pattern” does not mean you or your baby are safe. If you feel unwell or worried, contact your care provider.</Notice>
        <p className="text-xs text-mute">These personal-baseline comparisons run locally in the browser. The maternal risk classifier below is a separate research model and requires manually entered measurements.</p>
      </div>

      <Section title="Personal baseline">
        {a.baselines.length === 0 ? <Empty icon={<HelpCircle size={20} />} title="Baseline not available yet" body="A personal baseline is only generated after about a week of valid readings." /> :
          <div className="grid gap-3 sm:grid-cols-3">{a.baselines.map(b => { const meta = METRICS.find(x => x.key === b.metric)!, cur = sen.latest[b.metric]
            const recent = validSeries(readings.filter(r => r.ts > Date.now() - 3 * 3600000), b.metric)
            return <div key={b.metric} className="card !p-4"><div className="text-xs text-mute">{meta.label}</div><div className="mt-1 text-2xl font-semibold">{recent.length ? mean(recent).toFixed(meta.dp) : cur?.v.toFixed(meta.dp) ?? '—'} <span className="text-xs font-normal text-mute">recent avg</span></div><div className="text-sm text-mute">Your usual: {b.mean.toFixed(meta.dp)} ± {b.sd.toFixed(meta.dp + 1)} {meta.unit.split(' ')[0]}</div><div className="mt-1 text-[11px] text-mute">from {b.n} valid readings</div></div> })}</div>}
      </Section>

      <Section title="Activity trend (7 days)">
        <div className="card"><div className="h-44"><ResponsiveContainer><BarChart data={days} margin={{ left: -20 }}><XAxis dataKey="d" tick={{ fontSize: 11, fill: '#777B80' }} tickLine={false} axisLine={false} /><YAxis tick={{ fontSize: 11, fill: '#777B80' }} tickLine={false} axisLine={false} /><Tooltip formatter={(v: number) => [`${v} g`, 'Avg motion']} contentStyle={{ borderRadius: 12, fontSize: 12 }} /><Bar dataKey="v" fill="#A8B8A0" radius={[8, 8, 0, 0]} /></BarChart></ResponsiveContainer></div><p className="mt-2 text-xs text-mute">Average wrist/belt motion from the MPU6050. This reflects your movement, not baby’s.</p></div>
      </Section>

      <Section title="Wellness summary" action={<SourceBadge s="ai" />}>
        <div className="card text-sm leading-relaxed">{monitoringSummary(readings, sen.simulated)}<p className="mt-3 text-xs text-mute">AI-style text generated from the numbers above and shown separately from verified measurements.</p></div>
      </Section>

      <RiskAssessment />

      <Section title="Monitoring Completeness">
        <div className="card flex items-center gap-5"><div className="font-display text-4xl font-semibold text-forest">{Math.max(0, completeness)}%</div>
          <p className="text-sm text-mute">How many of the expected 10-minute readings in the last 24 h arrived with all four main sensors valid (partial readings count half). It describes data coverage only. It is <b>not</b> a health or risk score and a high value does not mean the pregnancy is healthy.</p></div>
      </Section>
    </div>
  )
}

const RISK_FIELDS: { key: keyof MaternalRiskInput; label: string; min: number; max: number; step: number }[] = [
  { key: 'Age', label: 'Age (years)', min: 10, max: 100, step: 1 },
  { key: 'SystolicBP', label: 'Systolic blood pressure (mmHg)', min: 40, max: 300, step: 1 },
  { key: 'DiastolicBP', label: 'Diastolic blood pressure (mmHg)', min: 20, max: 200, step: 1 },
  { key: 'BS', label: 'Blood sugar (model input)', min: 0, max: 40, step: 0.1 },
  { key: 'BodyTemp', label: 'Body temperature (°F)', min: 80, max: 115, step: 0.1 },
  { key: 'HeartRate', label: 'Heart rate (BPM)', min: 20, max: 250, step: 1 },
]

function RiskAssessment() {
  const [values, setValues] = useState<Record<keyof MaternalRiskInput, string>>({
    Age: '', SystolicBP: '', DiastolicBP: '', BS: '', BodyTemp: '', HeartRate: '',
  })
  const [prediction, setPrediction] = useState<MaternalRiskPrediction | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setPrediction(null)
    setBusy(true)
    try {
      const input: MaternalRiskInput = {
        Age: Number(values.Age),
        SystolicBP: Number(values.SystolicBP),
        DiastolicBP: Number(values.DiastolicBP),
        BS: Number(values.BS),
        BodyTemp: Number(values.BodyTemp),
        HeartRate: Number(values.HeartRate),
      }
      setPrediction(await predictMaternalRisk(input))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The model request failed.')
    } finally {
      setBusy(false)
    }
  }

  const resultTone = prediction?.risk_level === 'high risk'
    ? 'bg-sos/10 text-sos'
    : prediction?.risk_level === 'mid risk'
      ? 'bg-amber/20 text-[#7a4f0c]'
      : 'bg-sage/30 text-forest'

  return (
    <Section title="Maternal health risk model">
      <div className="card space-y-4">
        <p className="text-sm text-mute">Optional educational estimate from the connected research model. Enter the measurements yourself; this does not use or infer missing wearable data.</p>
        <Notice tone="warn">Research prototype only—not a diagnosis or a substitute for clinical care. Enter temperature in °F and use the same scale as the model’s training data for blood sugar.</Notice>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {RISK_FIELDS.map(field => (
              <Field key={field.key} label={field.label}>
                <input
                  className="input"
                  type="number"
                  min={field.min}
                  max={field.max}
                  step={field.step}
                  required
                  value={values[field.key]}
                  onChange={event => setValues(current => ({ ...current, [field.key]: event.target.value }))}
                />
              </Field>
            ))}
          </div>
          <button className="btn-primary" type="submit" disabled={busy}>
            {busy && <Loader2 size={16} className="animate-spin" />}
            {busy ? 'Calculating…' : 'Run educational estimate'}
          </button>
        </form>
        {error && <Notice tone="warn">Couldn’t reach the model: {error}</Notice>}
        {prediction && (
          <div className="space-y-2 rounded-2xl bg-ivory p-4" aria-live="polite">
            <div className="flex flex-wrap items-center gap-2">
              <span className={clsx('chip capitalize', resultTone)}>{prediction.risk_level}</span>
              <span className="text-xs text-mute">{Math.round(prediction.risk_probability * 100)}% model confidence</span>
            </div>
            <p className="text-sm">{prediction.recommendation}</p>
            <p className="text-xs leading-relaxed text-mute">{prediction.disclaimer}</p>
          </div>
        )}
      </div>
    </Section>
  )
}

function Quality() {
  const [range, setRange] = useState<Range>('today'); const { rs, from, to } = useRange(range); const q = quality(rs, from, to)
  return (
    <div className="space-y-4">
      <Tabs value={range} onChange={setRange} items={[{ v: 'today', l: 'Today' }, { v: '7d', l: '7 days' }, { v: '30d', l: '30 days' }]} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[['Expected', q.expected], ['Received', q.received], ['Missing', q.missing], ['Low signal / noisy', q.noisy]].map(([l, v]) => <div key={l as string} className="card !p-4"><div className="text-xs text-mute">{l}</div><div className="text-2xl font-semibold">{v}</div></div>)}
      </div>
      <div className="card space-y-3"><h3 className="font-medium">Invalid values by sensor</h3>
        {METRICS.map(m => <div key={m.key} className="flex items-center justify-between border-b border-black/5 pb-2 text-sm last:border-0"><span>{m.label} <span className="text-xs text-mute">({m.sensor})</span></span><span className={q.unavailable.includes(m.key) ? 'text-sos' : q.invalid[m.key] ? 'text-[#8a5a10]' : 'text-forest'}>{q.unavailable.includes(m.key) ? 'Unavailable' : `${q.invalid[m.key]} invalid`}</span></div>)}
        <div className="flex items-center justify-between text-sm"><span>Average signal quality</span><span>{q.avgSignal === null ? 'Not reported' : `${Math.round(q.avgSignal * 100)}%`}</span></div></div>
      <Notice>Valid ranges: HR 40–200 BPM, SpO₂ 70–100%, temperature 33–40 °C. Values outside are excluded from charts and analysis. Signal quality is only shown when the device provides it.</Notice>
    </div>
  )
}

function Device() {
  const { s, up, refresh, readings } = useApp(); const sen = useSensors(); const [open, setOpen] = useState(false)
  const [sync, setSync] = useState(false)
  const doSync = async () => { setSync(true); await new Promise(r => setTimeout(r, 800)); refresh(); up({ lastSync: Date.now() }); setSync(false) }
  const recent = (m: Metric) => readings.some(r => r.ts > Date.now() - 3 * 3600000 && valid(r, m))
  const scen: { v: Scenario; l: string }[] = [{ v: 'typical', l: 'Typical day' }, { v: 'unusual', l: 'Unusual pattern' }, { v: 'dropout', l: 'Sensor dropout' }]
  return (
    <div className="space-y-4">
      <div className="card space-y-4">
        <div className="flex items-center justify-between"><h3 className="font-medium">Data source</h3></div>
        <Tabs value={s.dataMode} onChange={v => up({ dataMode: v })} items={[{ v: 'demo', l: 'Demonstration data' }, { v: 'hardware', l: 'Connected hardware' }]} />
        <p className="text-xs text-mute">Demonstration data is synthetic and always labelled “Simulated”. The two sources are never mixed.</p>
        {s.dataMode === 'demo' && <div><div className="label">Demo scenario</div><Tabs value={s.scenario} onChange={v => up({ scenario: v })} items={scen} /></div>}
      </div>
      <div className="card space-y-3">
        <h3 className="flex items-center gap-2 font-medium"><Cpu size={18} className="text-forest" />Pregnancy Monitoring Belt (Pico W)</h3>
        {[['Connection', s.dataMode === 'demo' ? 'Not connected (demo data shown)' : sen.fresh === 'live' ? 'Connected' : sen.fresh === 'stale' ? 'No recent data' : 'Disconnected'], ['Last successful sync', s.lastSync ? fmtDateTime(s.lastSync) : 'Never'], ['Last data received', sen.last ? fmtDateTime(sen.last) : '—'], ['Battery', 'Not reported by this hardware']].map(([k, v]) => <div key={k} className="flex justify-between gap-3 border-b border-black/5 pb-2 text-sm last:border-0"><span className="text-mute">{k}</span><span className="text-right">{v}</span></div>)}
        <div><div className="label mt-2">Sensor availability (last 3 h)</div>
          <div className="grid gap-2 sm:grid-cols-2">{METRICS.map(m => { const ok = recent(m.key); return <div key={m.key} className="flex items-center justify-between rounded-xl bg-ivory p-3 text-sm"><span>{m.sensor} <span className="text-xs text-mute">· {m.label}</span></span><span className={clsx('chip', ok ? 'bg-sage/30 text-forest' : 'bg-black/5 text-mute')}>{ok ? 'Receiving' : 'No data'}</span></div> })}</div></div>
        <div className="flex flex-wrap gap-2 pt-2">
          <button className="btn-primary" onClick={() => setOpen(true)}><Link2 size={16} />Connect device</button>
          <button className="btn-soft" onClick={doSync} disabled={sync}>{sync ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}Synchronize</button>
          <button className="btn-ghost" onClick={refresh}>Refresh readings</button>
        </div>
      </div>
      <Notice tone="warn">Hardware ingestion and device registration are not connected to the current FastAPI service. Use demonstration data in this prototype; no real device readings are received.</Notice>
      <Modal open={open} onClose={() => setOpen(false)} title="Device connection">
        <Notice tone="warn">Device pairing is not available in this version. The connected FastAPI service supports the educational risk-classifier endpoint; sensor readings shown in demo mode are generated in this browser.</Notice>
      </Modal>
    </div>
  )
}
