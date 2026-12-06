import { useState, useMemo } from 'react'
import { Droplets, Moon, Smile, Footprints, Utensils, Trash2 } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'
import { useApp } from '../lib/store'
import { Page, Tabs, Field, Notice, SourceBadge, Empty } from '../components/ui'
import { uid, startOfDay, fmtTime, fmtDate, dayKey, clsx, pad, go } from '../lib/util'
import { SOURCES } from '../lib/content'

type T = 'hydration' | 'sleep' | 'mood' | 'activity' | 'nutrition'
const TABS: { v: T; l: string }[] = [{ v: 'hydration', l: 'Hydration' }, { v: 'sleep', l: 'Sleep' }, { v: 'mood', l: 'Mood' }, { v: 'activity', l: 'Activity' }, { v: 'nutrition', l: 'Nutrition' }]
const last7 = () => [...Array(7)].map((_, i) => startOfDay(Date.now() - (6 - i) * 86400000))
const Chart = ({ data, color, unit, goal: r }: { data: { d: string; v: number }[]; color: string; unit: string; goal?: number }) => (
  <div className="h-44"><ResponsiveContainer><BarChart data={data} margin={{ left: -18 }}><XAxis dataKey="d" tick={{ fontSize: 11, fill: '#777B80' }} tickLine={false} axisLine={false} /><YAxis tick={{ fontSize: 11, fill: '#777B80' }} tickLine={false} axisLine={false} /><Tooltip formatter={(v: number) => [`${v} ${unit}`, 'Recorded']} contentStyle={{ borderRadius: 12, fontSize: 12 }} />{r ? <ReferenceLine y={r} stroke="#40594A" strokeDasharray="4 4" /> : null}<Bar dataKey="v" fill={color} radius={[8, 8, 0, 0]} /></BarChart></ResponsiveContainer></div>
)
const Del = ({ onClick }: { onClick: () => void }) => <button aria-label="Delete entry" onClick={onClick} className="text-mute hover:text-sos"><Trash2 size={15} /></button>

export default function Wellness({ tab: t0 }: { tab: string }) {
  const [tab, setTab] = useState<T>((TABS.find(x => x.v === t0)?.v) || 'hydration')
  return (
    <Page title="Daily Wellness" sub="Everything here is self-reported" back={() => go('/home')}>
      <div className="-mx-1 overflow-x-auto px-1"><Tabs value={tab} onChange={setTab} items={TABS} /></div>
      {tab === 'hydration' && <Hydration />}{tab === 'sleep' && <Sleep />}{tab === 'mood' && <Mood />}{tab === 'activity' && <Activity />}{tab === 'nutrition' && <Nutrition />}
    </Page>
  )
}
function Hydration() {
  const { s, up } = useApp(); const [custom, setCustom] = useState(''); const [goal, setGoal] = useState(String(s.waterGoal))
  const t0 = startOfDay(); const today = s.water.filter(w => w.ts >= t0); const total = today.reduce((a, b) => a + b.ml, 0)
  const add = (ml: number) => { if (ml > 0 && ml <= 2000) up(p => ({ water: [...p.water, { id: uid(), ts: Date.now(), ml }] })) }
  const data = last7().map(d => ({ d: fmtDate(d).slice(0, 6), v: s.water.filter(w => w.ts >= d && w.ts < d + 86400000).reduce((a, b) => a + b.ml, 0) }))
  return (
    <div className="space-y-5">
      <div className="card space-y-4"><div className="flex items-end justify-between"><div><div className="text-sm text-mute">Recorded today</div><div className="text-4xl font-semibold">{total}<span className="text-base font-normal text-mute"> / {s.waterGoal} ml</span></div></div><Droplets className="text-forest" /></div>
        <div className="h-2.5 rounded-full bg-sage/25"><div className="h-full rounded-full bg-forest transition-all" style={{ width: `${Math.min(100, total / s.waterGoal * 100)}%` }} /></div>
        <div className="flex flex-wrap gap-2">{[150, 250, 500].map(n => <button key={n} className="btn-soft" onClick={() => add(n)}>+{n} ml</button>)}
          <input className="input !w-28" type="number" min={1} max={2000} placeholder="Custom ml" value={custom} onChange={e => setCustom(e.target.value)} aria-label="Custom amount in ml" /><button className="btn-ghost" disabled={!+custom} onClick={() => { add(+custom); setCustom('') }}>Add</button></div></div>
      <div className="grid gap-5 md:grid-cols-2">
        <div className="card"><h3 className="mb-2 font-medium">Last 7 days</h3><Chart data={data} color="#A8B8A0" unit="ml" goal={s.waterGoal} /></div>
        <div className="card space-y-3"><Field label="Daily goal (ml)" hint="Choose a goal that matches your care team’s advice."><div className="flex gap-2"><input className="input" type="number" min={500} max={6000} step={50} value={goal} onChange={e => setGoal(e.target.value)} /><button className="btn-primary" onClick={() => +goal >= 500 && +goal <= 6000 && up({ waterGoal: +goal })}>Save</button></div></Field>
          <h3 className="pt-2 text-sm font-medium">Today’s entries</h3>{today.length ? today.slice().reverse().map(w => <div key={w.id} className="flex justify-between text-sm"><span>{fmtTime(w.ts)} · {w.ml} ml</span><Del onClick={() => up(p => ({ water: p.water.filter(x => x.id !== w.id) }))} /></div>) : <p className="text-sm text-mute">No water logged yet.</p>}</div>
      </div>
      <Notice>Fluids help support the extra blood volume of pregnancy. There is no single right amount for everyone — ask your clinician. <a className="underline" href={SOURCES.nhs.url} target="_blank" rel="noreferrer">NHS guidance</a></Notice>
    </div>
  )
}
function Sleep() {
  const { s, up } = useApp(); const [bed, setBed] = useState('22:30'), [wake, setWake] = useState('06:30'), [date, setDate] = useState(dayKey(Date.now())), [err, setErr] = useState('')
  const dur = (b: string, w: string) => { const [bh, bm] = b.split(':').map(Number), [wh, wm] = w.split(':').map(Number); let m = (wh * 60 + wm) - (bh * 60 + bm); if (m <= 0) m += 1440; return m / 60 }
  const save = () => { if (!bed || !wake) return setErr('Enter both times.'); setErr(''); up(p => ({ sleep: [...p.sleep.filter(x => x.date !== date), { id: uid(), date, bed, wake, hours: +dur(bed, wake).toFixed(2) }] })) }
  const data = last7().map(d => ({ d: fmtDate(d).slice(0, 6), v: s.sleep.find(x => x.date === dayKey(d))?.hours ?? 0 }))
  return (
    <div className="space-y-5"><div className="grid gap-5 md:grid-cols-2">
      <div className="card space-y-4"><h3 className="flex items-center gap-2 font-medium"><Moon size={18} className="text-forest" />Record sleep</h3>
        <Field label="Wake-up date"><input className="input" type="date" value={date} max={dayKey(Date.now())} onChange={e => setDate(e.target.value)} /></Field>
        <div className="grid grid-cols-2 gap-3"><Field label="Went to bed"><input className="input" type="time" value={bed} onChange={e => setBed(e.target.value)} /></Field><Field label="Woke up"><input className="input" type="time" value={wake} onChange={e => setWake(e.target.value)} /></Field></div>
        <div className="text-sm text-mute">Recorded duration: <b className="text-ink">{bed && wake ? dur(bed, wake).toFixed(1) : '—'} h</b></div>{err && <p className="text-xs text-sos">{err}</p>}
        <button className="btn-primary w-full" onClick={save}>Save sleep</button></div>
      <div className="card"><h3 className="mb-2 font-medium">Last 7 days (hours)</h3><Chart data={data} color="#C98297" unit="h" /></div></div>
      <div className="card"><h3 className="mb-2 font-medium">Recent entries</h3>{s.sleep.length ? [...s.sleep].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7).map(x => <div key={x.id} className="flex justify-between border-b border-black/5 py-2 text-sm last:border-0"><span>{fmtDate(x.date + 'T00:00')} · {x.bed}–{x.wake}</span><span className="flex items-center gap-3">{x.hours.toFixed(1)} h<Del onClick={() => up(p => ({ sleep: p.sleep.filter(y => y.id !== x.id) }))} /></span></div>) : <p className="text-sm text-mute">No sleep recorded.</p>}</div></div>
  )
}
const MOODS = [['😣', 'Low'], ['😕', 'Down'], ['😐', 'Okay'], ['🙂', 'Good'], ['😊', 'Great']]
function Mood() {
  const { s, up } = useApp(); const [mood, setMood] = useState(0), [note, setNote] = useState(''), [relax, setRelax] = useState('')
  const REL = ['Deep breathing', 'Gentle stretching', 'Meditation', 'Listening to music', 'Warm bath', 'Prenatal yoga']
  const data = last7().map(d => { const m = s.moods.filter(x => x.ts >= d && x.ts < d + 86400000); return { d: fmtDate(d).slice(0, 6), v: m.length ? +(m.reduce((a, b) => a + b.mood, 0) / m.length).toFixed(1) : 0 } })
  return (
    <div className="space-y-5"><div className="grid gap-5 md:grid-cols-2">
      <div className="card space-y-4"><h3 className="flex items-center gap-2 font-medium"><Smile size={18} className="text-forest" />How are you feeling?</h3>
        <div className="flex justify-between" role="radiogroup" aria-label="Mood">{MOODS.map(([e, l], i) => <button key={l} role="radio" aria-checked={mood === i + 1} onClick={() => setMood(i + 1)} className={clsx('flex flex-col items-center gap-1 rounded-2xl px-2.5 py-2 text-xs', mood === i + 1 ? 'bg-blush ring-2 ring-rose' : 'hover:bg-black/5')}><span className="text-2xl">{e}</span>{l}</button>)}</div>
        <Field label="Journal note (optional)"><textarea className="input" rows={3} value={note} onChange={e => setNote(e.target.value)} maxLength={500} /></Field>
        <Field label="Relaxation activity (optional)"><select className="input" value={relax} onChange={e => setRelax(e.target.value)}><option value="">None</option>{REL.map(r => <option key={r}>{r}</option>)}</select></Field>
        <button className="btn-primary w-full" disabled={!mood} onClick={() => { up(p => ({ moods: [...p.moods, { id: uid(), ts: Date.now(), mood, note: note.trim(), relax }] })); setMood(0); setNote(''); setRelax('') }}>Save check-in</button></div>
      <div className="card"><h3 className="mb-2 font-medium">Average mood (1–5)</h3><Chart data={data} color="#E8AE55" unit="" /></div></div>
      <div className="card space-y-2"><h3 className="font-medium">Journal</h3>{s.moods.length ? [...s.moods].reverse().slice(0, 8).map(m => <div key={m.id} className="flex justify-between gap-3 border-b border-black/5 py-2 text-sm last:border-0"><div><span className="mr-1">{MOODS[m.mood - 1][0]}</span><b>{MOODS[m.mood - 1][1]}</b><span className="text-xs text-mute"> · {fmtDate(m.ts)} {fmtTime(m.ts)}{m.relax && ` · ${m.relax}`}</span>{m.note && <p className="text-mute">{m.note}</p>}</div><Del onClick={() => up(p => ({ moods: p.moods.filter(x => x.id !== m.id) }))} /></div>) : <p className="text-sm text-mute">No check-ins yet.</p>}
        <Notice tone="warn">If low mood or anxiety persists or feels overwhelming, please talk to your midwife, doctor or a mental health professional. Support is available and common in pregnancy.</Notice></div></div>
  )
}
function Activity() {
  const { s, up } = useApp(); const [type, setType] = useState('Walking'), [min, setMin] = useState('20')
  const data = last7().map(d => ({ d: fmtDate(d).slice(0, 6), v: s.activities.filter(a => a.ts >= d && a.ts < d + 86400000).reduce((x, y) => x + y.minutes, 0) }))
  return (
    <div className="space-y-5"><div className="grid gap-5 md:grid-cols-2">
      <div className="card space-y-4"><h3 className="flex items-center gap-2 font-medium"><Footprints size={18} className="text-forest" />Log activity</h3>
        <Field label="Activity"><select className="input" value={type} onChange={e => setType(e.target.value)}>{['Walking', 'Prenatal yoga', 'Swimming', 'Stretching', 'Light strength', 'Household activity', 'Other'].map(x => <option key={x}>{x}</option>)}</select></Field>
        <Field label="Minutes" error={+min < 1 || +min > 300 ? 'Enter 1–300 minutes.' : undefined}><input className="input" type="number" value={min} onChange={e => setMin(e.target.value)} /></Field>
        <button className="btn-primary w-full" disabled={+min < 1 || +min > 300} onClick={() => up(p => ({ activities: [...p.activities, { id: uid(), ts: Date.now(), type, minutes: +min }] }))}>Add</button>
        <p className="text-xs text-mute">Manual entries only. Sensor motion data is shown in Monitor and is not merged in here.</p></div>
      <div className="card"><h3 className="mb-2 font-medium">Minutes per day <SourceBadge s="manual" /></h3><Chart data={data} color="#A8B8A0" unit="min" /></div></div>
      <div className="card"><h3 className="mb-2 font-medium">Recent</h3>{s.activities.length ? [...s.activities].reverse().slice(0, 8).map(a => <div key={a.id} className="flex justify-between border-b border-black/5 py-2 text-sm last:border-0"><span>{a.type} · {a.minutes} min <span className="text-xs text-mute">{fmtDate(a.ts)} {fmtTime(a.ts)}</span></span><Del onClick={() => up(p => ({ activities: p.activities.filter(x => x.id !== a.id) }))} /></div>) : <p className="text-sm text-mute">Nothing logged yet.</p>}
        <Notice>Moderate activity is generally encouraged in uncomplicated pregnancies, but check with your clinician and stop if you feel unwell.</Notice></div></div>
  )
}
function Nutrition() {
  const { s, up } = useApp(); const [meal, setMeal] = useState('Breakfast'), [text, setText] = useState('')
  const today = s.meals.filter(m => m.ts >= startOfDay())
  return (
    <div className="space-y-5"><div className="grid gap-5 md:grid-cols-2">
      <div className="card space-y-4"><h3 className="flex items-center gap-2 font-medium"><Utensils size={18} className="text-forest" />Food journal</h3>
        <Field label="Meal"><select className="input" value={meal} onChange={e => setMeal(e.target.value)}>{['Breakfast', 'Lunch', 'Dinner', 'Snack'].map(x => <option key={x}>{x}</option>)}</select></Field>
        <Field label="What did you eat?"><textarea className="input" rows={2} value={text} onChange={e => setText(e.target.value)} maxLength={300} /></Field>
        <button className="btn-primary w-full" disabled={!text.trim()} onClick={() => { up(p => ({ meals: [...p.meals, { id: uid(), ts: Date.now(), meal, text: text.trim() }] })); setText('') }}>Add to journal</button></div>
      <div className="card space-y-2"><h3 className="font-medium">Today</h3>{today.length ? today.map(m => <div key={m.id} className="flex justify-between gap-3 text-sm"><span><b>{m.meal}</b> <span className="text-xs text-mute">{fmtTime(m.ts)}</span><br /><span className="text-mute">{m.text}</span></span><Del onClick={() => up(p => ({ meals: p.meals.filter(x => x.id !== m.id) }))} /></div>) : <p className="text-sm text-mute">No meals logged today.</p>}</div></div>
      <div className="card space-y-2"><h3 className="font-medium">General nutrition education</h3><ul className="list-disc space-y-1.5 pl-5 text-sm text-ink/80"><li>Aim for variety: vegetables, fruit, wholegrains, protein, and dairy or alternatives.</li><li>Ask your clinician about folic acid, vitamin D and other supplements.</li><li>Ask which foods to avoid or limit (some raw or unpasteurised foods, caffeine, alcohol).</li><li>Food safety matters: wash produce and cook meat and eggs thoroughly.</li></ul><p className="text-xs text-mute">General information only; needs vary. Sources: <a className="underline" href={SOURCES.nhs.url} target="_blank" rel="noreferrer">NHS</a>, <a className="underline" href={SOURCES.who.url} target="_blank" rel="noreferrer">WHO</a>.</p></div></div>
  )
}
