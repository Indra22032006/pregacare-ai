import { useState, useMemo } from 'react'
import { ChevronLeft, ChevronRight, Baby, Trash2, Plus, Stethoscope, Lightbulb, HeartHandshake, MessageCircleQuestion } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { useApp } from '../lib/store'
import { usePreg } from '../lib/hooks'
import { weekContent, TRIMESTERS, SOURCES } from '../lib/content'
import { Page, Tabs, Notice, Empty, SourceBadge } from '../components/ui'
import { clsx, uid, fmtTime, startOfDay, dayKey, fmtDate, go } from '../lib/util'

export default function Journey({ tab: t0 }: { tab: string }) {
  const [tab, setTab] = useState<'weeks' | 'movement'>(t0 === 'movement' ? 'movement' : 'weeks')
  return (
    <Page title="My Journey" sub="Week-by-week education and your own movement log">
      <Tabs value={tab} onChange={setTab} items={[{ v: 'weeks', l: 'Weeks' }, { v: 'movement', l: 'Baby movement log' }]} />
      {tab === 'weeks' ? <Weeks /> : <Movement />}
    </Page>
  )
}

function Weeks() {
  const preg = usePreg(); const [w, setW] = useState(preg?.week ?? 12)
  const c = weekContent(w)
  return (
    <div className="space-y-5">
      {!preg && <Notice>No due date yet, so no week is calculated. Browse any week below, or <button className="underline" onClick={() => go('/profile')}>add your dates</button>.</Notice>}
      <div className="card !p-3"><div className="flex gap-1.5 overflow-x-auto pb-1" role="listbox" aria-label="Pregnancy weeks">
        {Array.from({ length: 42 }, (_, i) => i + 1).map(n => <button key={n} role="option" aria-selected={n === w} ref={el => { if (n === w && el) el.scrollIntoView({ inline: 'center', block: 'nearest' }) }} onClick={() => setW(n)} className={clsx('relative h-10 w-10 shrink-0 rounded-full text-sm font-medium', n === w ? 'bg-forest text-white' : 'bg-ivory text-mute hover:bg-sage/25', preg?.week === n && n !== w && 'ring-2 ring-rose')}>{n}</button>)}
      </div><div className="mt-2 flex justify-between px-1 text-[11px] text-mute"><span>{TRIMESTERS[0].range}</span><span>{TRIMESTERS[1].range}</span><span>{TRIMESTERS[2].range}</span></div></div>
      <div className="card space-y-5 bg-gradient-to-br from-white to-blush/40">
        <div className="flex items-center justify-between"><div><div className="text-xs uppercase tracking-wide text-rose">{TRIMESTERS[c.trimester - 1].name}</div><h2 className="font-display text-3xl font-semibold text-forest">Week {c.week}</h2>{preg?.week === c.week && <span className="chip mt-1 bg-forest text-white">Your estimated week</span>}</div>
          <div className="flex gap-1"><button aria-label="Previous week" className="btn-ghost !p-2" onClick={() => setW(Math.max(1, w - 1))}><ChevronLeft size={18} /></button><button aria-label="Next week" className="btn-ghost !p-2" onClick={() => setW(Math.min(42, w + 1))}><ChevronRight size={18} /></button></div></div>
        <div className="grid gap-3 md:grid-cols-2">
          {[[Baby, 'General baby development', c.development], [HeartHandshake, 'Common experiences', c.maternal], [Lightbulb, 'Wellness tip', c.tip], [MessageCircleQuestion, 'Ask your care team', c.question]].map(([I, l, t]: any) => <div key={l} className="rounded-2xl bg-white p-4"><div className="mb-1.5 flex items-center gap-2 text-sm font-medium text-forest"><I size={16} />{l}</div><p className="text-sm leading-relaxed text-ink/80">{t}</p></div>)}
        </div>
        <p className="text-xs text-mute">General education only; every pregnancy is different. No fetal measurements are shown. Sources: <a className="underline" target="_blank" rel="noreferrer" href={SOURCES.nhs.url}>NHS</a>, <a className="underline" target="_blank" rel="noreferrer" href={SOURCES.cdc.url}>CDC</a>, <a className="underline" target="_blank" rel="noreferrer" href={SOURCES.who.url}>WHO</a>. This sample content should be reviewed by a clinician before real use.</p>
      </div>
      <div className="card"><h3 className="mb-4 font-medium">Journey timeline</h3>
        <ol className="relative space-y-5 border-l-2 border-sage/40 pl-6">{TRIMESTERS.map(t => { const cur = preg?.trimester === t.n; return <li key={t.n} className="relative"><span className={clsx('absolute -left-[33px] top-0.5 h-4 w-4 rounded-full border-2 bg-white', cur ? 'border-forest bg-forest' : 'border-sage')} /><div className="font-medium">{t.name} {cur && <span className="chip ml-1 bg-forest/10 text-forest">You are here</span>}</div><div className="text-sm text-mute">{t.range}</div><button className="mt-1 text-xs text-forest underline" onClick={() => setW(t.n === 1 ? 4 : t.n === 2 ? 14 : 28)}>View weeks</button></li> })}</ol></div>
    </div>
  )
}

function Movement() {
  const { s, up } = useApp(); const [note, setNote] = useState(''); const [flag, setFlag] = useState(false)
  const t0 = startOfDay(); const today = s.movements.filter(m => m.ts >= t0).sort((a, b) => a.ts - b.ts)
  const days = useMemo(() => [...Array(7)].map((_, i) => { const d = startOfDay(Date.now() - (6 - i) * 86400000); return { d: fmtDate(d).slice(0, 6), n: s.movements.filter(m => m.ts >= d && m.ts < d + 86400000).length } }), [s.movements])
  const add = () => { up(p => ({ movements: [...p.movements, { id: uid(), ts: Date.now(), note: note.trim() }] })); setNote('') }
  const grouped = useMemo(() => { const g: Record<string, typeof s.movements> = {}; for (const m of [...s.movements].sort((a, b) => b.ts - a.ts)) (g[dayKey(m.ts)] ??= []).push(m); return Object.entries(g).slice(0, 7) }, [s.movements])
  return (
    <div className="space-y-5">
      <Notice><b>Manual log only.</b> This is not a fetal monitor and the belt’s motion sensor does not detect baby’s movements. There is no “normal” number here.</Notice>
      <div className="card space-y-4 text-center">
        <div className="text-sm text-mute">Today</div><div className="font-display text-5xl font-semibold text-forest">{today.length}</div><div className="text-sm text-mute">movements you recorded</div>
        <input className="input mx-auto max-w-sm" placeholder="Optional note (e.g. after lunch, strong kick)" value={note} onChange={e => setNote(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} aria-label="Movement note" />
        <button onClick={add} className="btn-primary mx-auto !px-8 !py-3.5 text-base"><Plus size={18} />Record Movement</button>
      </div>
      <div className={clsx('card space-y-3', flag && 'border-sos/40')}>
        <button className="text-sm text-forest underline" onClick={() => setFlag(!flag)}>Noticing fewer or different movements?</button>
        {flag && <Notice tone="urgent"><b>Contact your maternity care provider or hospital maternity unit straight away.</b> Don’t wait for tomorrow and don’t rely on this log or graph. If you can’t reach them, use your local emergency number. <button className="mt-2 block underline" onClick={() => go('/sos')}>Open emergency help</button></Notice>}
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <div className="card"><h3 className="mb-3 font-medium">Recorded this week <SourceBadge s="manual" /></h3><div className="h-40"><ResponsiveContainer><BarChart data={days} margin={{ left: -24 }}><XAxis dataKey="d" tick={{ fontSize: 11, fill: '#777B80' }} tickLine={false} axisLine={false} /><YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#777B80' }} tickLine={false} axisLine={false} /><Tooltip formatter={(v: number) => [v, 'Entries']} contentStyle={{ borderRadius: 12, fontSize: 12 }} /><Bar dataKey="n" fill="#C98297" radius={[8, 8, 0, 0]} /></BarChart></ResponsiveContainer></div></div>
        <div className="card"><h3 className="mb-3 font-medium">Today’s entries</h3>{today.length ? <ul className="max-h-40 space-y-2 overflow-y-auto">{today.map(m => <li key={m.id} className="flex items-center justify-between text-sm"><span><b>{fmtTime(m.ts)}</b>{m.note && <span className="text-mute"> · {m.note}</span>}</span><button aria-label="Delete entry" onClick={() => up(p => ({ movements: p.movements.filter(x => x.id !== m.id) }))} className="text-mute hover:text-sos"><Trash2 size={15} /></button></li>)}</ul> : <p className="text-sm text-mute">Nothing recorded yet today.</p>}</div>
      </div>
      <div className="card"><h3 className="mb-3 font-medium">History</h3>{grouped.length === 0 ? <Empty icon={<Baby size={20} />} title="No history yet" body="Recorded movements are grouped by day here." /> : grouped.map(([k, v]) => <div key={k} className="flex justify-between border-b border-black/5 py-2 text-sm last:border-0"><span>{fmtDate(k + 'T00:00')}</span><span className="text-mute">{v.length} entries · {fmtTime(v[v.length - 1].ts)}–{fmtTime(v[0].ts)}</span></div>)}</div>
    </div>
  )
}
